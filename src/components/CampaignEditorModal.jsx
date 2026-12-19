import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Award,
  BarChart3,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Copy,
  DollarSign,
  FileCheck2,
  FileText,
  Heading2,
  ImagePlus,
  Link2,
  ListChecks,
  Loader2,
  PieChart,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { optimizeCloudinaryUrl, uploadErrorMessage, uploadImageToCloudinary } from '../lib/cloudinary';
import { confirmDialog } from '../lib/dialog';
import { formatMoneyInput, moneyHint, parseMoneyInput } from '../lib/moneyInput';
import { CAMPAIGN_CAUSES, cleanCauses } from '../lib/campaignCauses';
import { EXPENSE_GROUPS } from '../lib/expenseGroups';
import { MAX_IMAGE_DESCRIPTION } from '../lib/imageDescription';
import { POST_IMAGE_OPTS } from '../lib/socialUpload';
import { getDaysLeftFromEndDate, isValidIsoDate } from '../lib/time';
import { EMPTY_FORM, EMPTY_POST_REPORT, buildCampaignPayload, buildFormFromCampaign, isObj, validateCampaignForm } from '../lib/campaignForm';
import { useEscapeKey } from '../lib/useEscapeKey';
import ReceiptMasker from './ReceiptMasker';
import { useTr } from '../lib/tr';

const BLOCK_TYPES = [
  { type: 'heading', label: 'Tiêu đề mục', icon: Heading2 },
  { type: 'paragraph', label: 'Đoạn nội dung', icon: FileText },
  { type: 'image', label: 'Hình ảnh', icon: ImagePlus },
  { type: 'checklist', label: 'Danh sách / Quyền lợi', icon: ListChecks },
  { type: 'timeline', label: 'Mốc thời gian', icon: Calendar },
  { type: 'budget', label: 'Bảng giá / Gói ủng hộ', icon: DollarSign },
];

function createEmptyBlock(type) {
  const id = `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case 'heading':
      return { id, type: 'heading', text: '' };
    case 'paragraph':
      return { id, type: 'paragraph', title: '', text: '' };
    case 'image':
      return { id, type: 'image', url: '', caption: '' };
    case 'checklist':
      return { id, type: 'checklist', title: 'Chi tiết quyền lợi / Thành phần set', items: [''] };
    case 'timeline':
      return {
        id,
        type: 'timeline',
        title: 'Lộ trình triển khai',
        rows: [{ time: '', activity: '' }],
      };
    case 'budget':
      return {
        id,
        type: 'budget',
        title: 'Các gói ủng hộ / Bảng giá ấn phẩm',
        rows: [{ item: '', amount: '' }],
      };
    default:
      return { id, type: 'paragraph', title: '', text: '' };
  }
}

/* Bản nháp trên máy: đóng nhầm cửa sổ / mất mạng / lỗi lưu thì nội dung vẫn còn, lần sau mở lại có thể khôi phục. */
const DRAFT_PREFIX = 'ignisia:campaign-draft:v1:';
function readCampaignDraft(key) {
  try {
    const raw = window.localStorage.getItem(DRAFT_PREFIX + key);
    if (!raw) return null;
    const d = JSON.parse(raw);
    return isObj(d?.form) ? d : null;
  } catch {
    return null;
  }
}
function writeCampaignDraft(key, form) {
  try {
    window.localStorage.setItem(DRAFT_PREFIX + key, JSON.stringify({ form, savedAt: Date.now() }));
  } catch {
    /* bộ nhớ đầy hoặc bị chặn: bỏ qua */
  }
}
function clearCampaignDraft(key) {
  try {
    window.localStorage.removeItem(DRAFT_PREFIX + key);
  } catch {
    /* bỏ qua */
  }
}

export default function CampaignEditorModal({ isOpen, initialCampaign, proposeMode = false, onClose, onSave }) {
  const tr = useTr();
  const [form, setForm] = useState(EMPTY_FORM);
  const [editorTab, setEditorTab] = useState('basic'); // 'basic' | 'story' | 'plan' | 'report'
  const [maskerIdx, setMaskerIdx] = useState(null); // dòng chi đang thêm ảnh hóa đơn (null: không mở)
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingBlockId, setUploadingBlockId] = useState('');
  const [uploadingReportTarget, setUploadingReportTarget] = useState(''); // 'letter' | 'gallery'
  const [uploadError, setUploadError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const [draftOffer, setDraftOffer] = useState(null);
  const snapshotRef = useRef('');
  const newIdRef = useRef('');
  const aliveRef = useRef(true);
  const draftKey = initialCampaign?.id ? `edit:${initialCampaign.id}` : 'new';

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  useEffect(() => {
    setEditorTab('basic');
    setUploadError('');
    setUploadingImage(false);
    setUploadingBlockId('');
    setUploadingReportTarget('');
    setFieldErrors({});
    setSubmitError('');
    setSaving(false);

    const next = initialCampaign ? buildFormFromCampaign(initialCampaign) : EMPTY_FORM;
    newIdRef.current = initialCampaign?.id || `camp-${Date.now()}`;
    snapshotRef.current = JSON.stringify(next);
    setForm(next);
    // Có bản nháp chưa lưu từ lần trước và khác với nội dung hiện tại thì hỏi có khôi phục không (không tự ghi đè).
    const draft = isOpen ? readCampaignDraft(initialCampaign?.id ? `edit:${initialCampaign.id}` : 'new') : null;
    setDraftOffer(draft && JSON.stringify(draft.form) !== snapshotRef.current ? draft : null);
  }, [initialCampaign, isOpen]);

  // Tự lưu bản nháp sau khi ngừng sửa ~1 giây (chỉ khi có thay đổi so với lúc mở, và không đang chờ người dùng chọn khôi phục).
  useEffect(() => {
    if (!isOpen || saving || draftOffer) return undefined;
    const t = setTimeout(() => {
      try {
        if (JSON.stringify(form) !== snapshotRef.current) writeCampaignDraft(draftKey, form);
      } catch {
        /* bỏ qua */
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [form, isOpen, saving, draftOffer, draftKey]);

  const isDirty = () => {
    try {
      return JSON.stringify(form) !== snapshotRef.current;
    } catch {
      return false;
    }
  };

  // Đóng cửa sổ: nếu đang sửa dở thì hỏi lại. Nội dung vẫn được giữ thành bản nháp trên máy này.
  const requestClose = async () => {
    if (saving) return;
    if (isDirty()) {
      writeCampaignDraft(draftKey, form);
      const ok = await confirmDialog({
        title: tr('Đóng mà chưa lưu?', 'Close without saving?', '不保存就关闭？'),
        message: tr(
          'Nội dung chưa lưu sẽ được giữ thành bản nháp trên máy này. Lần sau mở lại, bạn có thể khôi phục.',
          'Unsaved content is kept as a draft on this device. You can restore it next time.',
          '未保存的内容会作为草稿保留在此设备上，下次打开时可以恢复。'
        ),
        confirmLabel: tr('Đóng', 'Close', '关闭'),
        cancelLabel: tr('Quay lại sửa', 'Keep editing', '继续编辑'),
      });
      if (!ok) return;
    }
    onClose();
  };
  useEscapeKey(requestClose, isOpen);

  if (!isOpen) return null;

  const isBusyUploading =
    uploadingImage || Boolean(uploadingBlockId) || Boolean(uploadingReportTarget);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setUploadingImage(true);
    try {
      const secureUrl = await uploadImageToCloudinary(file, POST_IMAGE_OPTS);
      setForm((prev) => ({ ...prev, image: secureUrl }));
    } catch (err) {
      setUploadError(uploadErrorMessage(err, tr));
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleBlockImageUpload = async (blockId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setUploadingBlockId(blockId);
    try {
      const secureUrl = await uploadImageToCloudinary(file, POST_IMAGE_OPTS);
      updateBlock(blockId, { url: secureUrl });
    } catch (err) {
      setUploadError(uploadErrorMessage(err, tr));
    } finally {
      setUploadingBlockId('');
      e.target.value = '';
    }
  };

  // --- Quản lý các khối nội dung động (+) trong Tab 2 ---
  const addBlock = (type) => {
    setForm((prev) => ({
      ...prev,
      contentBlocks: [...prev.contentBlocks, createEmptyBlock(type)],
    }));
  };

  const updateBlock = (blockId, patch) => {
    setForm((prev) => ({
      ...prev,
      contentBlocks: prev.contentBlocks.map((b) =>
        b.id === blockId ? { ...b, ...patch } : b
      ),
    }));
  };

  const duplicateBlock = (index) => {
    setForm((prev) => {
      const target = prev.contentBlocks[index];
      if (!target) return prev;
      const copy = {
        ...JSON.parse(JSON.stringify(target)),
        id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      const next = [...prev.contentBlocks];
      next.splice(index + 1, 0, copy);
      return { ...prev, contentBlocks: next };
    });
  };

  const moveBlock = (index, direction) => {
    setForm((prev) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= prev.contentBlocks.length) return prev;
      const next = [...prev.contentBlocks];
      const [moved] = next.splice(index, 1);
      next.splice(nextIndex, 0, moved);
      return { ...prev, contentBlocks: next };
    });
  };

  const removeBlock = (blockId) => {
    setForm((prev) => ({
      ...prev,
      contentBlocks: prev.contentBlocks.filter((b) => b.id !== blockId),
    }));
  };

  // --- Quản lý Mốc hoạt động & Cơ cấu chi (Tab 3) ---
  const addActivity = () => {
    setForm((prev) => ({
      ...prev,
      activities: [...prev.activities, { date: '', title: '', desc: '' }],
    }));
  };

  const updateActivity = (idx, field, value) => {
    setForm((prev) => ({
      ...prev,
      activities: prev.activities.map((item, i) =>
        i === idx ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeActivity = (idx) => {
    setForm((prev) => ({
      ...prev,
      activities: prev.activities.filter((_, i) => i !== idx),
    }));
  };

  const addExpenseItem = () => {
    setForm((prev) => ({
      ...prev,
      expenseBreakdown: [...prev.expenseBreakdown, { label: '', amount: '' }],
    }));
  };

  const updateExpenseItem = (idx, field, value) => {
    setForm((prev) => ({
      ...prev,
      expenseBreakdown: prev.expenseBreakdown.map((item, i) =>
        i === idx ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeExpenseItem = (idx) => {
    setForm((prev) => ({
      ...prev,
      expenseBreakdown: prev.expenseBreakdown.filter((_, i) => i !== idx),
    }));
  };

  // --- Quản lý Báo cáo Tổng kết & Nghiệm thu (Tab 4 - Chặng 3) ---
  const updatePostReport = (patch) => {
    setForm((prev) => ({
      ...prev,
      postReport: {
        ...prev.postReport,
        ...patch,
      },
    }));
  };

  const addImpactStat = () => {
    updatePostReport({
      impactStats: [
        ...(form.postReport.impactStats || []),
        { id: `stat-${Date.now()}`, value: '', label: '' },
      ],
    });
  };

  const updateImpactStat = (idx, field, value) => {
    const next = (form.postReport.impactStats || []).map((st, i) =>
      i === idx ? { ...st, [field]: value } : st
    );
    updatePostReport({ impactStats: next });
  };

  const removeImpactStat = (idx) => {
    const next = (form.postReport.impactStats || []).filter((_, i) => i !== idx);
    updatePostReport({ impactStats: next });
  };

  const handleThankYouLetterUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setUploadingReportTarget('letter');
    try {
      const secureUrl = await uploadImageToCloudinary(file, POST_IMAGE_OPTS);
      updatePostReport({ thankYouLetterUrl: secureUrl, isVerified: true });
    } catch (err) {
      setUploadError(uploadErrorMessage(err, tr));
    } finally {
      setUploadingReportTarget('');
      e.target.value = '';
    }
  };

  const handleGalleryMultiUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadError('');
    setUploadingReportTarget('gallery');
    // Ảnh nào lên được thì giữ lại; ảnh lỗi chỉ báo, không làm mất cả lô.
    const uploadedItems = [];
    let firstError = null;
    let failed = 0;
    for (const file of files) {
      try {
        const secureUrl = await uploadImageToCloudinary(file, POST_IMAGE_OPTS);
        uploadedItems.push({
          id: `gal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: secureUrl,
          caption: '',
        });
      } catch (err) {
        failed += 1;
        if (!firstError) firstError = err;
      }
    }
    if (aliveRef.current) {
      if (uploadedItems.length) {
        setForm((prev) => ({
          ...prev,
          postReport: {
            ...prev.postReport,
            gallery: [...(prev.postReport?.gallery || []), ...uploadedItems],
            isVerified: true,
          },
        }));
      }
      if (failed) {
        setUploadError(
          `${uploadErrorMessage(firstError, tr)} ${tr(`(${failed}/${files.length} ảnh bị lỗi, các ảnh còn lại đã thêm.)`, `(${failed}/${files.length} image(s) failed, the rest were added.)`, `（${failed}/${files.length} 张失败，其余已添加。）`)}`
        );
      }
      setUploadingReportTarget('');
    }
    e.target.value = '';
  };

  const addManualGalleryUrl = () => {
    updatePostReport({
      gallery: [
        ...(form.postReport.gallery || []),
        {
          id: `gal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: '',
          caption: '',
        },
      ],
    });
  };

  const updateGalleryItem = (idx, field, value) => {
    const next = (form.postReport.gallery || []).map((g, i) =>
      i === idx ? { ...g, [field]: value } : g
    );
    updatePostReport({ gallery: next });
  };

  const removeGalleryItem = (idx) => {
    const next = (form.postReport.gallery || []).filter((_, i) => i !== idx);
    updatePostReport({ gallery: next });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || isBusyUploading) return;
    setSubmitError('');
    const { errors, firstTab } = validateCampaignForm(form);
    setFieldErrors(errors);
    if (firstTab) {
      // Chuyển sang tab có lỗi và nói rõ lỗi gì, thay vì im lặng như trước.
      setEditorTab(firstTab);
      const first = Object.values(errors)[0];
      setSubmitError(tr(first.vi, first.en, first.zh));
      return;
    }
    const payload = buildCampaignPayload(form, { id: newIdRef.current || `camp-${Date.now()}` });
    setSaving(true);
    let ok = true;
    try {
      ok = await onSave(payload);
    } catch {
      ok = false;
    }
    if (!aliveRef.current) return;
    setSaving(false);
    if (ok === false) {
      // Không đóng cửa sổ: nội dung còn nguyên để bấm Lưu lại.
      writeCampaignDraft(draftKey, form);
      setSubmitError(
        tr(
          'Chưa lưu được. Nội dung của bạn vẫn còn trong cửa sổ này (và được giữ thành bản nháp), hãy bấm Lưu lại sau khi kiểm tra mạng.',
          'Could not save. Your content is still in this window (and kept as a draft); press Save again after checking your connection.',
          '未能保存。你的内容仍保留在此窗口中（并保存为草稿），检查网络后请再次点击保存。'
        )
      );
      return;
    }
    clearCampaignDraft(draftKey);
    onClose();
  };

  const errCls = (key) => (fieldErrors[key] ? 'border-red-400 focus:border-red-500' : 'border-slate-200 focus:border-brand');
  const fieldError = (key) =>
    fieldErrors[key] ? (
      <p role="alert" className="mt-1 text-[11px] font-semibold text-red-600">
        {tr(fieldErrors[key].vi, fieldErrors[key].en, fieldErrors[key].zh)}
      </p>
    ) : null;
  // Gõ xong ô tiền thì tự định dạng 1.500.000; không hiểu thì giữ nguyên để người dùng sửa.
  const reformatMoney = (key) =>
    setForm((prev) => {
      const n = parseMoneyInput(prev[key]);
      return n === null ? prev : { ...prev, [key]: formatMoneyInput(n) };
    });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Hộp thoại chỉnh sửa chiến dịch"
        className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-7"
      >
        <button
          type="button"
          onClick={requestClose}
          className="absolute right-4 top-4 rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          aria-label={tr('Đóng', 'Close', '关闭')}
        >
          <X className="h-5 w-5" />
        </button>

        <h3 className="text-xl font-extrabold text-slate-900">
          {initialCampaign
            ? 'Chỉnh sửa chiến dịch / Workshop / Merch'
            : 'Tạo Dự án / Workshop / Merch mới'}
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Ảnh được lưu trên Cloudinary, tải nhanh hơn và không làm nặng website.
        </p>
        {proposeMode && (
          <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
            <Send className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              {tr(
                'Bạn đang gửi đề xuất. Chiến dịch chỉ hiện lên website sau khi Ban điều hành duyệt, và bạn sẽ nhận kết quả trong chuông thông báo.',
                'You are sending a proposal. The campaign only goes live after the Executive Board approves it, and you will get the result in the notification bell.',
                '你正在提交提案。该项目经执行委员会批准后才会显示在网站上，结果会通过通知铃铛告知你。'
              )}
            </p>
          </div>
        )}

        {/* 4 Tabs điều hướng biểu mẫu */}
        <div className="mt-4 flex flex-wrap gap-2 rounded-2xl bg-slate-100 p-1.5 text-xs font-bold">
          <button
            type="button"
            onClick={() => setEditorTab('basic')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition ${
              editorTab === 'basic'
                ? 'bg-white text-brand shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>1. Thông tin &amp; Mục tiêu</span>
          </button>
          <button
            type="button"
            onClick={() => setEditorTab('story')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition ${
              editorTab === 'story'
                ? 'bg-white text-brand shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>
              2. Câu chuyện &amp; Khối chi tiết{' '}
              {form.contentBlocks.length > 0 ? `(+${form.contentBlocks.length})` : ''}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setEditorTab('plan')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition ${
              editorTab === 'plan'
                ? 'bg-white text-brand shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PieChart className="h-3.5 w-3.5" />
            <span>
              3. Hoạt động &amp; Cơ cấu chi ({form.activities.length + form.expenseBreakdown.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setEditorTab('report')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition ${
              editorTab === 'report'
                ? 'bg-emerald-700 text-white shadow-2xs'
                : 'text-emerald-700 hover:bg-emerald-50'
            }`}
          >
            <FileCheck2 className="h-3.5 w-3.5" />
            <span>
              4. Nghiệm thu &amp; Thư cảm ơn
              {form.postReport?.gallery?.length > 0
                ? ` (${form.postReport.gallery.length} ảnh)`
                : ''}
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4 text-sm">
          {draftOffer && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
              <span>
                {tr(
                  'Có bản nháp chưa lưu từ lần sửa trước trên máy này. Khôi phục lại?',
                  'There is an unsaved draft from your last edit on this device. Restore it?',
                  '此设备上有上次编辑未保存的草稿。要恢复吗？'
                )}
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setForm({ ...EMPTY_FORM, ...draftOffer.form, postReport: { ...EMPTY_POST_REPORT, ...(draftOffer.form.postReport || {}) } });
                    setDraftOffer(null);
                  }}
                  className="rounded-full bg-amber-600 px-3 py-1 font-bold text-white hover:bg-amber-700"
                >
                  {tr('Khôi phục', 'Restore', '恢复')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearCampaignDraft(draftKey);
                    setDraftOffer(null);
                  }}
                  className="rounded-full border border-amber-400 px-3 py-1 font-bold hover:bg-amber-100"
                >
                  {tr('Bỏ nháp', 'Discard', '丢弃')}
                </button>
              </span>
            </div>
          )}
          {submitError && (
            <div role="alert" className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
              <AlertCircle className="mt-px h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{submitError}</p>
            </div>
          )}
          {/* TAB 1: THÔNG TIN CƠ BẢN */}
          {editorTab === 'basic' && (
            <div className="space-y-4">
              <div className="grid gap-4 rounded-2xl border border-orange-100 bg-orange-50/40 p-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Hiển thị ở thẻ *
                  </label>
                  <select
                    value={form.itemType}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        itemType: nextType,
                        category:
                          nextType === 'merch_workshop'
                            ? 'Ấn phẩm gây quỹ'
                            : 'Trẻ em & Giáo dục',
                      }));
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-brand"
                  >
                    <option value="project">Dự án gây quỹ thiện nguyện</option>
                    <option value="merch_workshop">Ấn phẩm &amp; Workshop gây quỹ</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Trạng thái hoạt động *
                  </label>
                  <select
                    value={form.isCompleted ? 'completed' : 'active'}
                    onChange={(e) => {
                      const completed = e.target.value === 'completed';
                      setForm((prev) => ({
                        ...prev,
                        isCompleted: completed,
                        daysLeft: completed ? '0' : prev.daysLeft === '0' ? '30' : prev.daysLeft,
                        endDate: completed ? '' : prev.endDate,
                      }));
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-brand"
                  >
                    <option value="active">Đang mở / Đang gây quỹ (Mở nút VietQR)</option>
                    <option value="completed">Đã diễn ra (Khóa nút chuyển khoản)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600">
                  Tên chiến dịch / Workshop / Ấn phẩm *
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="VD: Xuân Yêu Thương 2026 / Workshop Làm Nến Thơm..."
                  aria-invalid={Boolean(fieldErrors.title)}
                  className={`mt-1 w-full rounded-xl border px-3.5 py-2.5 outline-none ${errCls('title')}`}
                />
                {fieldError('title')}
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600">{tr('Mã cú pháp CK (tự tạo nếu bỏ trống)', 'Transfer code (auto if empty)', '转账备注码（留空则自动生成）')}</label>
                  <input
                    type="text"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder="VD: XUANYT2026"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono uppercase outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600">Danh mục</label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="Trẻ em & Giáo dục / Workshop / Ấn phẩm gây quỹ"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600">
                    Địa điểm thực hiện
                  </label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="VD: TP. Hồ Chí Minh"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 outline-none focus:border-brand"
                  />
                </div>
              </div>

              <fieldset data-testid="campaign-causes">
                <legend className="text-xs font-bold text-slate-600">
                  {tr('Lĩnh vực hỗ trợ (để người xem lọc; bỏ trống thì web suy ra từ tên và tóm tắt)', 'Cause (used by filters; leave empty to infer it from the title and summary)', '支持领域（用于筛选；留空则根据标题和摘要判断）')}
                </legend>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {CAMPAIGN_CAUSES.map((c) => {
                    const on = cleanCauses(form.causes).includes(c.id);
                    return (
                      <label key={c.id} className={`inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border px-3 text-xs font-bold ${on ? 'border-orange-200 bg-orange-50 text-brand' : 'border-slate-200 bg-white text-slate-700'}`}>
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() =>
                            setForm((prev) => {
                              const cur = cleanCauses(prev.causes);
                              return { ...prev, causes: cur.includes(c.id) ? cur.filter((x) => x !== c.id) : [...cur, c.id] };
                            })
                          }
                          className="accent-orange-700"
                        />
                        {tr(c.label.vi, c.label.en, c.label.zh)}
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-600">
                    {tr('Địa chỉ nơi diễn ra (hiện trên Bản đồ)', 'Event address (shown on the Map)', '活动地址（显示在地图上）')}
                  </label>
                  <input
                    type="text"
                    value={form.eventAddress}
                    onChange={(e) => setForm({ ...form, eventAddress: e.target.value })}
                    placeholder={tr('VD: Hội trường PTNK, 153 Nguyễn Chí Thanh, Quận 5', 'e.g. PTNK Hall, 153 Nguyen Chi Thanh, District 5', '例：PTNK 礼堂，阮志青路153号，5郡')}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600">
                    {tr('Địa chỉ nơi nhận / bàn giao (nếu có)', 'Handover address (if any)', '接收 / 交接地址（如有）')}
                  </label>
                  <input
                    type="text"
                    value={form.recipientAddress}
                    onChange={(e) => setForm({ ...form, recipientAddress: e.target.value })}
                    placeholder={tr('VD: Mái ấm Hoa Hồng, Bình Thạnh', 'e.g. Hoa Hong Shelter, Binh Thanh', '例：玫瑰之家，平盛郡')}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 outline-none focus:border-brand"
                  />
                </div>
                <p className="text-[11px] text-slate-500 sm:col-span-2">
                  {tr(
                    'Mỗi địa chỉ sẽ thành một ghim trên Bản đồ thiện nguyện, và địa chỉ trùng với lịch CLB được gộp làm một. Để trống thì dùng “Địa điểm thực hiện”.',
                    'Each address becomes a pin on the Charity Map, and addresses shared with the club schedule are merged into one. Leave empty to use “Location”.',
                    '每个地址都会成为慈善地图上的一个标记，与社团日程相同的地址会合并。留空则使用“地点”。'
                  )}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-600">
                    Tổ chức / Đơn vị tiếp nhận quỹ
                  </label>
                  <input
                    type="text"
                    value={form.recipientOrg}
                    onChange={(e) => setForm({ ...form, recipientOrg: e.target.value })}
                    placeholder="VD: Mái ấm Thiện Duyên / Quỹ Thiện nguyện IGNISIA PTNK"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600">
                    Link Form đăng ký Workshop / Đặt Merch (nếu có)
                  </label>
                  <div className="relative mt-1">
                    <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      inputMode="url"
                      value={form.registrationUrl}
                      onChange={(e) => setForm({ ...form, registrationUrl: e.target.value })}
                      placeholder="https://forms.gle/..."
                      aria-invalid={Boolean(fieldErrors.registrationUrl)}
                      className={`w-full rounded-xl border py-2 pl-8 pr-3 text-xs outline-none ${errCls('registrationUrl')}`}
                    />
                  </div>
                  {fieldError('registrationUrl')}
                </div>
              </div>

              <div>
                <label htmlFor="campaign-sponsors" className="block text-xs font-bold text-slate-600">
                  {tr('Nhà tài trợ và đơn vị đồng hành (mỗi dòng một đơn vị)', 'Sponsors and partners (one per line)', '赞助方与合作单位（每行一个）')}
                </label>
                <textarea
                  id="campaign-sponsors"
                  rows={3}
                  value={form.sponsorsText}
                  onChange={(e) => setForm({ ...form, sponsorsText: e.target.value })}
                  placeholder={tr('Công ty Ánh Sáng | Tài trợ quà\nQuán Nắng', 'Anh Sang Co. | Gift sponsor\nNang Cafe', '光明公司 | 赞助礼品\n阳光咖啡')}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-brand"
                  data-testid="campaign-sponsors"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  {tr(
                    'Chỉ ghi đơn vị đã đồng ý được nêu tên công khai. Tên hiện ở trang chiến dịch và có trang riêng tại /nha-tai-tro. Thêm “ | vai trò” sau tên nếu muốn. Tối đa 12 đơn vị.',
                    'Only list organisations that agreed to be named in public. Names show on the campaign page and get their own page under /nha-tai-tro. Add “ | role” after a name if you like. Up to 12.',
                    '只填写已同意公开署名的单位。名称会显示在项目页面，并在 /nha-tai-tro 下有独立页面。需要时可在名称后加“ | 角色”。最多 12 个。'
                  )}
                </p>
              </div>

              <div>
                <p className="block text-xs font-bold text-slate-600">
                  {tr('Đơn vị tác động (tùy chọn)', 'Impact unit (optional)', '影响单位（可选）')}
                </p>
                <div className="mt-1 grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={form.impactUnitLabel}
                    maxLength={40}
                    onChange={(e) => setForm({ ...form, impactUnitLabel: e.target.value })}
                    placeholder={tr('VD: suất ăn', 'e.g. meal', '例如：一份餐')}
                    aria-label={tr('Tên đơn vị tác động', 'Impact unit name', '影响单位名称')}
                    aria-invalid={Boolean(fieldErrors.impactUnit)}
                    className={`w-full rounded-xl border px-3.5 py-2 text-sm outline-none ${errCls('impactUnit')}`}
                    data-testid="campaign-impact-label"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.impactUnitCost}
                    onChange={(e) => setForm({ ...form, impactUnitCost: e.target.value })}
                    onBlur={() => reformatMoney('impactUnitCost')}
                    placeholder={tr('Đơn giá mỗi đơn vị, VD: 25.000', 'Price per unit, e.g. 25,000', '每单位单价，例如 25,000')}
                    aria-label={tr('Đơn giá của đơn vị tác động (đồng)', 'Impact unit price (VND)', '影响单位单价（越南盾）')}
                    aria-invalid={Boolean(fieldErrors.impactUnit)}
                    className={`w-full rounded-xl border px-3.5 py-2 text-sm outline-none ${errCls('impactUnit')}`}
                    data-testid="campaign-impact-cost"
                  />
                </div>
                {fieldError('impactUnit')}
                <p className="mt-1 text-xs text-slate-500">
                  {tr(
                    'Chỉ để quy đổi cho dễ hình dung ("50.000 đ ≈ 2 suất ăn"). Chỉ hiện khi điền đủ cả hai ô, và chỉ ghi đơn giá thật của chiến dịch.',
                    'Only a way to picture an amount ("50,000 VND ≈ 2 meals"). It shows only when both boxes are filled, so enter the campaign\'s real unit price.',
                    '仅用于方便理解金额（“50,000 越南盾 ≈ 2 份餐”）。两项都填写才会显示，请填写项目的真实单价。'
                  )}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600">{tr('Mục tiêu (VNĐ)', 'Goal (VND)', '目标（越南盾）')}</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.goal}
                    onChange={(e) => setForm({ ...form, goal: e.target.value })}
                    onBlur={() => reformatMoney('goal')}
                    placeholder="20.000.000"
                    aria-invalid={Boolean(fieldErrors.goal)}
                    className={`mt-1 w-full rounded-xl border px-3.5 py-2 outline-none ${errCls('goal')}`}
                  />
                  {fieldError('goal') || (moneyHint(form.goal) && <p className="mt-1 text-[11px] text-slate-500">= {moneyHint(form.goal)}</p>)}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600">{tr('Đã nhận (VNĐ)', 'Raised (VND)', '已收（越南盾）')}</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.raised}
                    onChange={(e) => setForm({ ...form, raised: e.target.value })}
                    onBlur={() => reformatMoney('raised')}
                    aria-invalid={Boolean(fieldErrors.raised)}
                    className={`mt-1 w-full rounded-xl border px-3.5 py-2 outline-none ${errCls('raised')}`}
                  />
                  {fieldError('raised') || (moneyHint(form.raised) && <p className="mt-1 text-[11px] text-slate-500">= {moneyHint(form.raised)}</p>)}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600">{tr('Lượt ủng hộ', 'Supporters', '支持人数')}</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.supporters}
                    onChange={(e) => setForm({ ...form, supporters: e.target.value })}
                    aria-invalid={Boolean(fieldErrors.supporters)}
                    className={`mt-1 w-full rounded-xl border px-3.5 py-2 outline-none ${errCls('supporters')}`}
                  />
                  {fieldError('supporters')}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600">Số ngày còn lại</label>
                  <input
                    type="number"
                    min="0"
                    disabled={form.isCompleted || isValidIsoDate(form.endDate)}
                    value={
                      form.isCompleted
                        ? '0'
                        : isValidIsoDate(form.endDate)
                          ? String(getDaysLeftFromEndDate(form.endDate))
                          : form.daysLeft
                    }
                    onChange={(e) => setForm({ ...form, daysLeft: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 outline-none focus:border-brand disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="campaign-end-date" className="block text-xs font-bold text-slate-600">
                    Ngày kết thúc
                  </label>
                  <input
                    id="campaign-end-date"
                    type="date"
                    disabled={form.isCompleted}
                    value={form.isCompleted ? '' : form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 outline-none focus:border-brand disabled:bg-slate-100"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Không bắt buộc. Nếu điền, số ngày còn lại tự tính theo giờ Việt Nam.
                  </p>
                </div>
                {form.itemType === 'merch_workshop' && (
                  <div>
                    <label htmlFor="campaign-event-date" className="block text-xs font-bold text-slate-600">
                      Ngày diễn ra
                    </label>
                    <input
                      id="campaign-event-date"
                      type="date"
                      value={form.eventDate}
                      onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 outline-none focus:border-brand"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Không bắt buộc. Workshop sắp diễn ra được xếp lên đầu, đã qua xuống cuối.
                    </p>
                    <label htmlFor="campaign-event-time" className="mt-2 block text-xs font-bold text-slate-600">
                      {tr('Giờ bắt đầu (để thêm vào lịch)', 'Start time (for “Add to calendar”)', '开始时间（用于“添加到日历”）')}
                    </label>
                    <input
                      id="campaign-event-time"
                      type="time"
                      value={form.eventTime}
                      onChange={(e) => setForm({ ...form, eventTime: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 outline-none focus:border-brand"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600">
                  Ảnh bìa chiến dịch (Dán link ảnh hoặc tải lên Cloudinary)
                </label>
                <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                    placeholder="https://res.cloudinary.com/... hoặc /images/banner-ignisia.jpg"
                    className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
                  />
                  <label
                    className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 ${
                      uploadingImage ? 'pointer-events-none opacity-60' : ''
                    }`}
                  >
                    {uploadingImage ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-brand" />
                        <span>Đang tải Cloudinary...</span>
                      </>
                    ) : (
                      <>
                        <ImagePlus className="h-4 w-4 text-brand" />
                        <span>Tải ảnh lên Cloudinary</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingImage}
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {uploadError && (
                  <div className="mt-2 flex items-start gap-1.5 rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500" />
                    <span>{uploadError}</span>
                  </div>
                )}

                {form.image && (
                  <div className="mt-2.5 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                    <img
                      src={optimizeCloudinaryUrl(form.image, 'f_auto,q_auto,w_800')}
                      alt="Xem trước ảnh bìa"
                      className="h-36 w-full object-cover"
                    />
                  </div>
                )}

                <label htmlFor="campaign-image-description" className="mt-3 block text-xs font-bold text-slate-600">
                  {tr('Mô tả ảnh (không bắt buộc)', 'Image description (optional)', '图片说明（可选）')}
                </label>
                <textarea
                  id="campaign-image-description"
                  rows={2}
                  maxLength={MAX_IMAGE_DESCRIPTION}
                  value={form.imageDescription || ''}
                  onChange={(e) => setForm({ ...form, imageDescription: e.target.value })}
                  placeholder={tr(
                    'Ví dụ: Các bạn tình nguyện viên trao áo ấm cho học sinh vùng cao.',
                    'Example: Volunteers hand out warm coats to highland students.',
                    '例如：志愿者向高原地区的学生发放暖和的外套。'
                  )}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  {tr(
                    `Một hai câu. Giúp người khiếm thị đọc được ảnh và giúp Bé Lửa trả lời đúng về ảnh. (${(form.imageDescription || '').length}/${MAX_IMAGE_DESCRIPTION})`,
                    `One or two sentences. Helps people who cannot see the image, and helps Little Flame answer questions about it. (${(form.imageDescription || '').length}/${MAX_IMAGE_DESCRIPTION})`,
                    `写一两句即可。方便视障用户阅读图片，也能帮助小火苗正确回答与图片相关的问题。（${(form.imageDescription || '').length}/${MAX_IMAGE_DESCRIPTION}）`
                  )}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600">
                  Tóm tắt ngắn hiển thị trên thẻ chiến dịch
                </label>
                <textarea
                  rows={2}
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  placeholder="1–2 câu tóm tắt ngắn gọn về đối tượng thụ hưởng và mục đích hoạt động..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 outline-none focus:border-brand"
                />
              </div>
            </div>
          )}

          {/* TAB 2: CÂU CHUYỆN CHI TIẾT + THANH CÔNG CỤ (+) */}
          {editorTab === 'story' && (
            <div className="flex gap-3">
              <div className="min-w-0 flex-1 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600">
                    Tiêu đề câu chuyện (Hiển thị đầu tab Câu chuyện)
                  </label>
                  <input
                    type="text"
                    value={form.storyTitle}
                    onChange={(e) => setForm({ ...form, storyTitle: e.target.value })}
                    placeholder="VD: Góp từng ngọn lửa nhỏ sưởi ấm mùa xuân vùng cao"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600">
                    Nội dung câu chuyện chi tiết (Nhấn Enter để xuống đoạn mới)
                  </label>
                  <textarea
                    rows={6}
                    value={form.storyContent}
                    onChange={(e) => setForm({ ...form, storyContent: e.target.value })}
                    placeholder="Viết bài giới thiệu đầy đủ về hoàn cảnh nhân vật/địa điểm, thông tin workshop/merch, kế hoạch trao quà và cam kết minh bạch..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 leading-relaxed outline-none focus:border-brand"
                  />
                </div>

                {/* Thanh công cụ + ngang cho màn hình nhỏ */}
                <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-2.5 sm:hidden">
                  <span className="px-1 text-[11px] font-extrabold text-slate-500">+ Thêm khối:</span>
                  {BLOCK_TYPES.map((bt) => {
                    const Icon = bt.icon;
                    return (
                      <button
                        key={bt.type}
                        type="button"
                        onClick={() => addBlock(bt.type)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:border-brand hover:text-brand"
                      >
                        <Icon className="h-3.5 w-3.5 text-brand" />
                        <span>{bt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {uploadError && (
                  <div className="flex items-start gap-1.5 rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500" />
                    <span>{uploadError}</span>
                  </div>
                )}

                {form.contentBlocks.map((block, index) => (
                  <div
                    key={block.id}
                    className="rounded-2xl border border-slate-200 border-l-4 border-l-brand bg-slate-50/60 p-4"
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-slate-200/70 pb-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand">
                        Khối #{index + 1} •{' '}
                        {BLOCK_TYPES.find((b) => b.type === block.type)?.label || 'Nội dung'}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveBlock(index, -1)}
                          disabled={index === 0}
                          className="rounded-lg p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                          title="Đưa lên"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveBlock(index, 1)}
                          disabled={index === form.contentBlocks.length - 1}
                          className="rounded-lg p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                          title="Đưa xuống"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateBlock(index)}
                          className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-brand"
                          title="Nhân bản khối"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeBlock(block.id)}
                          className="rounded-lg p-1 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          title="Xóa khối"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {block.type === 'heading' && (
                      <input
                        type="text"
                        value={block.text || ''}
                        onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                        placeholder="Nhập tiêu đề mục (VD: Thông tin set ấn phẩm / Thể lệ Workshop)..."
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold outline-none focus:border-brand"
                      />
                    )}

                    {block.type === 'paragraph' && (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={block.title || ''}
                          onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                          placeholder="Tiêu đề đoạn (tùy chọn)..."
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold outline-none focus:border-brand"
                        />
                        <textarea
                          rows={3}
                          value={block.text || ''}
                          onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                          placeholder="Nhập nội dung chi tiết..."
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand"
                        />
                      </div>
                    )}

                    {block.type === 'image' && (
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          <input
                            type="url"
                            value={block.url || ''}
                            onChange={(e) => updateBlock(block.id, { url: e.target.value })}
                            placeholder="Dán link ảnh hoặc bấm Tải ảnh..."
                            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand"
                          />
                          <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-brand hover:bg-orange-100">
                            {uploadingBlockId === block.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Upload className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {uploadingBlockId === block.id ? 'Đang tải...' : 'Tải ảnh'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={Boolean(uploadingBlockId)}
                              onChange={(e) => handleBlockImageUpload(block.id, e)}
                              className="hidden"
                            />
                          </label>
                        </div>
                        <input
                          type="text"
                          value={block.caption || ''}
                          onChange={(e) => updateBlock(block.id, { caption: e.target.value })}
                          placeholder="Chú thích ảnh (tùy chọn)..."
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand"
                        />
                      </div>
                    )}

                    {block.type === 'checklist' && (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={block.title || ''}
                          onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                          placeholder="Tiêu đề danh sách..."
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold outline-none focus:border-brand"
                        />
                        {(block.items || []).map((item, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-slate-300" />
                            <input
                              type="text"
                              value={item}
                              onChange={(e) => {
                                const next = [...(block.items || [])];
                                next[idx] = e.target.value;
                                updateBlock(block.id, { items: next });
                              }}
                              placeholder={`Mục / Quyền lợi ${idx + 1}...`}
                              className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand"
                            />
                            <button
                              aria-label="Đóng"
                              type="button"
                              onClick={() => {
                                const next = (block.items || []).filter((_, i) => i !== idx);
                                updateBlock(block.id, { items: next.length ? next : [''] });
                              }}
                              className="p-1 text-slate-500 hover:text-red-500"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateBlock(block.id, { items: [...(block.items || []), ''] })
                          }
                          className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Thêm dòng</span>
                        </button>
                      </div>
                    )}

                    {block.type === 'timeline' && (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={block.title || ''}
                          onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                          placeholder="Tiêu đề lộ trình..."
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold outline-none focus:border-brand"
                        />
                        {(block.rows || []).map((row, idx) => (
                          <div key={idx} className="grid grid-cols-12 gap-2">
                            <input
                              type="text"
                              value={row.time}
                              onChange={(e) => {
                                const next = [...(block.rows || [])];
                                next[idx] = { ...next[idx], time: e.target.value };
                                updateBlock(block.id, { rows: next });
                              }}
                              placeholder="Thời gian"
                              className="col-span-4 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold outline-none focus:border-brand"
                            />
                            <input
                              type="text"
                              value={row.activity}
                              onChange={(e) => {
                                const next = [...(block.rows || [])];
                                next[idx] = { ...next[idx], activity: e.target.value };
                                updateBlock(block.id, { rows: next });
                              }}
                              placeholder="Nội dung diễn ra..."
                              className="col-span-7 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand"
                            />
                            <button
                              aria-label="Đóng"
                              type="button"
                              onClick={() => {
                                const next = (block.rows || []).filter((_, i) => i !== idx);
                                updateBlock(block.id, {
                                  rows: next.length ? next : [{ time: '', activity: '' }],
                                });
                              }}
                              className="col-span-1 flex items-center justify-center text-slate-500 hover:text-red-500"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateBlock(block.id, {
                              rows: [...(block.rows || []), { time: '', activity: '' }],
                            })
                          }
                          className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Thêm mốc</span>
                        </button>
                      </div>
                    )}

                    {block.type === 'budget' && (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={block.title || ''}
                          onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                          placeholder="Tiêu đề bảng giá / gói ủng hộ..."
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold outline-none focus:border-brand"
                        />
                        {(block.rows || []).map((row, idx) => (
                          <div key={idx} className="grid grid-cols-12 gap-2">
                            <input
                              type="text"
                              value={row.item}
                              onChange={(e) => {
                                const next = [...(block.rows || [])];
                                next[idx] = { ...next[idx], item: e.target.value };
                                updateBlock(block.id, { rows: next });
                              }}
                              placeholder="Tên gói / Set ấn phẩm..."
                              className="col-span-7 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand"
                            />
                            <input
                              type="text"
                              value={row.amount}
                              onChange={(e) => {
                                const next = [...(block.rows || [])];
                                next[idx] = { ...next[idx], amount: e.target.value };
                                updateBlock(block.id, { rows: next });
                              }}
                              placeholder="Mức ủng hộ (VD: 55.000đ)"
                              className="col-span-4 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold outline-none focus:border-brand"
                            />
                            <button
                              aria-label="Đóng"
                              type="button"
                              onClick={() => {
                                const next = (block.rows || []).filter((_, i) => i !== idx);
                                updateBlock(block.id, {
                                  rows: next.length ? next : [{ item: '', amount: '' }],
                                });
                              }}
                              className="col-span-1 flex items-center justify-center text-slate-500 hover:text-red-500"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateBlock(block.id, {
                              rows: [...(block.rows || []), { item: '', amount: '' }],
                            })
                          }
                          className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Thêm dòng</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Thanh công cụ + dọc bên phải */}
              <div className="hidden w-14 shrink-0 flex-col items-center gap-2 self-start rounded-2xl border border-slate-200 bg-slate-50 py-3 sm:flex">
                <span className="text-[10px] font-extrabold uppercase text-slate-500">+ Khối</span>
                {BLOCK_TYPES.map((bt) => {
                  const Icon = bt.icon;
                  return (
                    <button
                      key={bt.type}
                      type="button"
                      onClick={() => addBlock(bt.type)}
                      title={`Thêm ${bt.label}`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-brand hover:bg-orange-50 hover:text-brand"
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: HOẠT ĐỘNG & CƠ CẤU KHOẢN CHI */}
          {editorTab === 'plan' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-extrabold uppercase text-slate-800">
                      Các mốc hoạt động &amp; Tiến trình
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Hiển thị trong tab &quot;Hoạt động&quot; trên trang chi tiết chiến dịch
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addActivity}
                    className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-brand shadow-2xs ring-1 ring-orange-200 hover:bg-orange-50"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    <span>Thêm mốc</span>
                  </button>
                </div>

                <div className="mt-3 space-y-2.5">
                  {form.activities.length === 0 ? (
                    <p className="py-3 text-center text-xs text-slate-500">
                      Chưa có mốc hoạt động nào. Bấm &quot;Thêm mốc&quot; để nhập chặng triển khai.
                    </p>
                  ) : (
                    form.activities.map((act, idx) => (
                      <div
                        key={idx}
                        className="grid gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-12"
                      >
                        <input
                          type="text"
                          value={act.date}
                          onChange={(e) => updateActivity(idx, 'date', e.target.value)}
                          placeholder="Ngày (VD: 15/12/2026)"
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-brand sm:col-span-3"
                        />
                        <input
                          type="text"
                          value={act.title}
                          onChange={(e) => updateActivity(idx, 'title', e.target.value)}
                          placeholder="Tên hoạt động (VD: Khảo sát thực địa)"
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-brand sm:col-span-4"
                        />
                        <input
                          type="text"
                          value={act.desc}
                          onChange={(e) => updateActivity(idx, 'desc', e.target.value)}
                          placeholder="Mô tả ngắn..."
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-brand sm:col-span-4"
                        />
                        <button
                          aria-label="Xóa"
                          type="button"
                          onClick={() => removeActivity(idx)}
                          className="flex items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 sm:col-span-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-extrabold uppercase text-slate-800">
                      Cơ cấu khoản chi dự kiến
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Tự động vẽ biểu đồ tỷ lệ phân bổ ngân sách ở cột phải trang chi tiết
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addExpenseItem}
                    className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-brand shadow-2xs ring-1 ring-orange-200 hover:bg-orange-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Thêm hạng mục</span>
                  </button>
                </div>

                <div className="mt-3 space-y-2.5">
                  {form.expenseBreakdown.length === 0 ? (
                    <p className="py-3 text-center text-xs text-slate-500">
                      Chưa có hạng mục ngân sách nào. VD: Quà tặng hiện vật (12.000.000), Học bổng (8.000.000).
                    </p>
                  ) : (
                    form.expenseBreakdown.map((item, idx) => (
                      <div
                        key={idx}
                        className="grid gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-12"
                      >
                        <input
                          type="text"
                          value={item.label}
                          onChange={(e) => updateExpenseItem(idx, 'label', e.target.value)}
                          placeholder="Tên hạng mục chi (VD: Quà tặng & Nhu yếu phẩm)"
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-brand sm:col-span-7"
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          value={item.amount}
                          onChange={(e) => updateExpenseItem(idx, 'amount', e.target.value)}
                          onBlur={() => {
                            const n = parseMoneyInput(item.amount);
                            if (n !== null) updateExpenseItem(idx, 'amount', formatMoneyInput(n));
                          }}
                          placeholder={tr('Số tiền (VNĐ), VD 1.500.000', 'Amount (VND), e.g. 1,500,000', '金额（越南盾），如 1.500.000')}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold outline-none focus:border-brand sm:col-span-4"
                        />
                        <button
                          aria-label="Xóa"
                          type="button"
                          onClick={() => removeExpenseItem(idx)}
                          className="flex items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 sm:col-span-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                        <div className="flex flex-wrap items-center gap-2 sm:col-span-12" data-testid="expense-extras">
                          <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                            {tr('Ngày chi', 'Date', '支出日期')}
                            <input
                              type="date"
                              value={item.date || ''}
                              onChange={(e) => updateExpenseItem(idx, 'date', e.target.value)}
                              className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-normal outline-none focus:border-brand"
                              data-testid="expense-date"
                            />
                          </label>
                          <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                            {tr('Nhóm chi', 'Group', '支出分组')}
                            <select
                              value={item.group || ''}
                              onChange={(e) => updateExpenseItem(idx, 'group', e.target.value)}
                              className="max-w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-normal outline-none focus:border-brand"
                              data-testid="expense-group"
                            >
                              <option value="">{tr('Chưa chọn', 'Not set', '未选择')}</option>
                              {EXPENSE_GROUPS.map((g) => (
                                <option key={g.id} value={g.id}>{tr(g.label.vi, g.label.en, g.label.zh)}</option>
                              ))}
                            </select>
                          </label>
                          {item.receiptUrl ? (
                            <>
                              <a href={item.receiptUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-extrabold text-emerald-800" data-testid="expense-receipt-link">
                                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                {tr('Đã có hóa đơn (đã che)', 'Receipt attached (covered)', '已附凭证（已遮盖）')}
                              </a>
                              <button type="button" onClick={() => updateExpenseItem(idx, 'receiptUrl', '')} className="min-h-9 rounded-full px-3 text-[11px] font-bold text-slate-500 hover:bg-slate-100">
                                {tr('Gỡ ảnh', 'Remove', '移除')}
                              </button>
                            </>
                          ) : (
                            <button type="button" onClick={() => setMaskerIdx(idx)} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-extrabold text-slate-700 hover:border-orange-200 hover:text-brand" data-testid="expense-add-receipt">
                              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                              {tr('Thêm ảnh hóa đơn (che trước khi tải)', 'Add receipt photo (cover first)', '添加凭证照片（先遮盖）')}
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: BÁO CÁO TỔNG KẾT & NGHIỆM THU SAU CHIẾN DỊCH (CHẶNG 3) */}
          {editorTab === 'report' && (
            <div className="space-y-5">
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                  <div>
                    <h4 className="text-xs font-extrabold uppercase text-emerald-900">
                      Hồ sơ Nghiệm thu &amp; Minh bạch sau chiến dịch
                    </h4>
                    <p className="mt-0.5 text-[11px] text-emerald-800/80">
                      Khi nhập thông tin tại đây, thẻ chiến dịch sẽ gắn huy hiệu &quot;Đã nghiệm thu&quot; và hiển thị trang Hồ sơ Nghiệm thu cho nhà tài trợ.
                    </p>
                  </div>
                </div>
                <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-extrabold text-emerald-800 shadow-2xs">
                  <input
                    type="checkbox"
                    checked={Boolean(form.postReport?.isVerified)}
                    onChange={(e) => updatePostReport({ isVerified: e.target.checked })}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  <span>Công khai hồ sơ nghiệm thu</span>
                </label>
              </div>

              {uploadError && (
                <div className="flex items-start gap-1.5 rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500" />
                  <span>{uploadError}</span>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-600">
                    Ngày hoàn thành / Trao quà thực tế
                  </label>
                  <input
                    type="text"
                    value={form.postReport?.completedDate || ''}
                    onChange={(e) => updatePostReport({ completedDate: e.target.value })}
                    placeholder="VD: 24/01/2026"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600">
                    Tiêu đề / Lời trích Thư cảm ơn
                  </label>
                  <input
                    type="text"
                    value={form.postReport?.thankYouLetterCaption || ''}
                    onChange={(e) =>
                      updatePostReport({ thankYouLetterCaption: e.target.value })
                    }
                    placeholder="VD: Thư cảm ơn từ Mái ấm Thiện Duyên"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600">
                  Báo cáo tổng kết kết quả &amp; Lời tri ân
                </label>
                <textarea
                  rows={4}
                  value={form.postReport?.summary || ''}
                  onChange={(e) => updatePostReport({ summary: e.target.value })}
                  placeholder="Tóm tắt hành trình trao quà, số lượng phần quà đã bàn giao, tình hình giải ngân và lời cảm ơn gửi đến quý thầy cô, học sinh cùng các nhà hảo tâm..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs leading-relaxed outline-none focus:border-emerald-500"
                />
              </div>

              {/* Chỉ số tác động thực tế */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <BarChart3 className="h-4 w-4 text-emerald-700" />
                    <h4 className="text-xs font-extrabold uppercase text-slate-800">
                      Chỉ số tác động thực tế (Impact Numbers)
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={addImpactStat}
                    className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 shadow-2xs ring-1 ring-emerald-200 hover:bg-emerald-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Thêm chỉ số</span>
                  </button>
                </div>

                <div className="mt-3 space-y-2">
                  {(form.postReport?.impactStats || []).length === 0 ? (
                    <p className="py-2 text-center text-xs text-slate-500">
                      VD: &ldquo;150&rdquo; và &ldquo;Phần quà trao tận tay&rdquo;; &ldquo;12&rdquo; và &ldquo;Hộ gia đình được hỗ trợ&rdquo;.
                    </p>
                  ) : (
                    (form.postReport?.impactStats || []).map((st, idx) => (
                      <div key={st.id || idx} className="grid grid-cols-12 gap-2">
                        <input
                          type="text"
                          value={st.value}
                          onChange={(e) => updateImpactStat(idx, 'value', e.target.value)}
                          placeholder="Số liệu (VD: 150)"
                          className="col-span-4 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-extrabold text-emerald-700 outline-none focus:border-emerald-500"
                        />
                        <input
                          type="text"
                          value={st.label}
                          onChange={(e) => updateImpactStat(idx, 'label', e.target.value)}
                          placeholder="Ý nghĩa (VD: Em nhỏ nhận quà Tết)"
                          className="col-span-7 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-emerald-500"
                        />
                        <button
                          aria-label="Xóa"
                          type="button"
                          onClick={() => removeImpactStat(idx)}
                          className="col-span-1 flex items-center justify-center text-slate-500 hover:text-red-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Ảnh / Link Thư cảm ơn đối ngoại */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-brand" />
                  <h4 className="text-xs font-extrabold uppercase text-slate-800">
                    Thư cảm ơn / Giấy xác nhận tiếp nhận từ đơn vị thụ hưởng
                  </h4>
                </div>
                <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="url"
                    value={form.postReport?.thankYouLetterUrl || ''}
                    onChange={(e) =>
                      updatePostReport({ thankYouLetterUrl: e.target.value })
                    }
                    placeholder="Dán link ảnh scan hoặc link Google Drive thư cảm ơn..."
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs outline-none focus:border-emerald-500"
                  />
                  <label
                    className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 ${
                      uploadingReportTarget === 'letter'
                        ? 'pointer-events-none opacity-60'
                        : ''
                    }`}
                  >
                    {uploadingReportTarget === 'letter' ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Đang tải...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4" />
                        <span>Tải ảnh Thư cảm ơn</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isBusyUploading}
                      onChange={handleThankYouLetterUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {form.postReport?.thankYouLetterUrl &&
                  /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(
                    form.postReport.thankYouLetterUrl
                  ) && (
                    <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
                      <img
                        src={optimizeCloudinaryUrl(
                          form.postReport.thankYouLetterUrl,
                          'f_auto,q_auto,w_800'
                        )}
                        alt="Xem trước Thư cảm ơn"
                        className="max-h-48 w-full object-contain"
                      />
                    </div>
                  )}
              </div>

              {/* Thư viện ảnh nghiệm thu thực địa */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-extrabold uppercase text-slate-800">
                      Thư viện ảnh nghiệm thu thực địa ({form.postReport?.gallery?.length || 0})
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Có thể chọn cùng lúc nhiều ảnh trao quà, hóa đơn, khoảnh khắc thực tế để tải lên Cloudinary
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={addManualGalleryUrl}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      <span>Dán link ảnh</span>
                    </button>
                    <label
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-orange-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-orange-800 ${
                        uploadingReportTarget === 'gallery'
                          ? 'pointer-events-none opacity-60'
                          : ''
                      }`}
                    >
                      {uploadingReportTarget === 'gallery' ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Đang tải ảnh...</span>
                        </>
                      ) : (
                        <>
                          <ImagePlus className="h-3.5 w-3.5" />
                          <span>Tải nhiều ảnh nghiệm thu</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={isBusyUploading}
                        onChange={handleGalleryMultiUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {(form.postReport?.gallery || []).length === 0 ? (
                  <p className="py-5 text-center text-xs text-slate-500">
                    Chưa có ảnh nghiệm thu nào. Bấm &quot;Tải nhiều ảnh nghiệm thu&quot; để thêm hình ảnh trao quà thực tế.
                  </p>
                ) : (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {(form.postReport?.gallery || []).map((item, idx) => (
                      <div
                        key={item.id || idx}
                        className="space-y-2 rounded-xl border border-slate-200 bg-white p-2.5"
                      >
                        {item.url && (
                          <img
                            src={optimizeCloudinaryUrl(item.url, 'f_auto,q_auto,w_600')}
                            alt={item.caption || `Ảnh nghiệm thu ${idx + 1}`}
                            className="h-32 w-full rounded-lg object-cover"
                          />
                        )}
                        <input
                          type="url"
                          value={item.url}
                          onChange={(e) => updateGalleryItem(idx, 'url', e.target.value)}
                          placeholder="URL ảnh..."
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] outline-none focus:border-emerald-500"
                        />
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={item.caption || ''}
                            onChange={(e) =>
                              updateGalleryItem(idx, 'caption', e.target.value)
                            }
                            placeholder="Chú thích ảnh (VD: Trao 50 phần quà tại điểm trường...)"
                            className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] outline-none focus:border-emerald-500"
                          />
                          <button
                            type="button"
                            onClick={() => removeGalleryItem(idx)}
                            className="rounded-lg p-1 text-slate-500 hover:bg-red-50 hover:text-red-600"
                            title="Xóa ảnh"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={requestClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              {tr('Hủy', 'Cancel', '取消')}
            </button>
            <button
              type="submit"
              disabled={isBusyUploading || saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-orange-800 disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>
                {saving
                  ? tr('Đang lưu...', 'Saving...', '保存中...')
                  : isBusyUploading
                    ? tr('Đang chờ tải ảnh...', 'Waiting for the image upload...', '等待图片上传...')
                    : proposeMode
                      ? tr('Gửi đề xuất', 'Send proposal', '提交提案')
                      : tr('Lưu chiến dịch', 'Save campaign', '保存项目')}
              </span>
            </button>
          </div>
        </form>
      </div>
      {maskerIdx !== null && (
        <ReceiptMasker
          onClose={() => setMaskerIdx(null)}
          onDone={(url) => {
            updateExpenseItem(maskerIdx, 'receiptUrl', url);
            setMaskerIdx(null);
          }}
        />
      )}
    </div>
  );
}