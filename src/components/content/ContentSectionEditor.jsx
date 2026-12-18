import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, History, Languages, Loader2, RotateCcw, Save, Send, X } from 'lucide-react';
import TreeEditor from './TreeEditor';
import { getSection } from '../../data/contentRegistry';
import { contentStore, getContentAdmin } from '../../lib/contentApp';
import { deepClone, missingTranslations, safeSection, sameShape } from '../../lib/contentCore';
import { confirmDialog, noticeDialog } from '../../lib/dialog';
import { useEditAccess } from '../../lib/editAccess';
import { proposalSentMessage } from '../../lib/permissions';
import { fetchPendingProposalsFor, proposalErrorMessage, submitProposal } from '../../lib/proposals';
import { translateTree } from '../../lib/translateApi';
import { useEscapeKey } from '../../lib/useEscapeKey';
import { useTr, timeAgo } from '../../lib/tr';

function Btn({ onClick, icon: Icon, children, tone = 'plain', disabled, id, busy, spinning }) {
  return (
    <button
      type="button"
      id={id}
      onClick={onClick}
      disabled={disabled || Boolean(busy)}
      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold disabled:opacity-60 ${
        tone === 'primary'
          ? 'bg-orange-700 text-white hover:bg-orange-800'
          : tone === 'danger'
            ? 'border border-red-200 bg-white text-red-600 hover:bg-red-50'
            : 'border border-slate-200 bg-white text-slate-700 hover:border-brand'
      }`}
    >
      {spinning ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
      {children}
    </button>
  );
}

/**
 * Cửa sổ sửa MỘT phần nội dung:
 *  - Ban Điều hành / Ban Dev: nháp, xuất bản, đặt lại về bản gốc, lịch sử 20 bản, sửa mã JSON, gợi ý dịch.
 *  - Trưởng / Phó ban: sửa theo mẫu / JSON, gợi ý dịch, ghi lý do và gửi đề xuất chờ Ban Điều hành duyệt.
 */
export default function ContentSectionEditor({ sectionKey, onClose }) {
  const tr = useTr();
  const { contentEditMode } = useEditAccess();
  const isPropose = contentEditMode === 'propose';
  const section = getSection(sectionKey);
  const admin = useMemo(() => getContentAdmin(tr), [tr]);
  const base = section ? section.base : undefined;
  const current = useMemo(() => (section ? safeSection(base, contentStore.get(sectionKey, undefined)) : undefined), [section, base, sectionKey]);
  const [work, setWork] = useState(() => deepClone(current));
  const [dirty, setDirty] = useState(false);
  const [mode, setMode] = useState('form'); // form | json | history
  const [jsonText, setJsonText] = useState('');
  const [jsonError, setJsonError] = useState('');
  const [proposalNote, setProposalNote] = useState('');
  const [busy, setBusy] = useState('');
  const [history, setHistory] = useState({ loading: false, items: [], error: '' });
  const [draftInfo, setDraftInfo] = useState(null);
  const [pendingList, setPendingList] = useState([]);

  useEffect(() => {
    if (contentEditMode === 'hidden') return undefined;
    let alive = true;
    fetchPendingProposalsFor('site_content', sectionKey).then((list) => {
      if (alive) setPendingList(list);
    });
    return () => {
      alive = false;
    };
  }, [sectionKey, contentEditMode]);

  // Chỉ Ban Điều hành / Ban Dev mới có bảng nháp riêng trên máy chủ.
  useEffect(() => {
    if (isPropose || contentEditMode === 'hidden') return undefined;
    let alive = true;
    admin.loadDraft(sectionKey).then((r) => {
      if (alive && r.ok && r.draft !== null && r.draft !== undefined && sameShape(base, r.draft)) {
        setDraftInfo({ value: r.draft, at: r.at });
      }
    });
    return () => {
      alive = false;
    };
  }, [admin, sectionKey, base, isPropose, contentEditMode]);

  const edit = useCallback((v) => {
    setWork(v);
    setDirty(true);
  }, []);

  const missing = useMemo(() => (work === undefined ? [] : missingTranslations(work)), [work]);

  const requestClose = useCallback(async () => {
    if (dirty) {
      const ok = await confirmDialog({
        title: tr('Đóng mà chưa lưu?', 'Close without saving?', '不保存就关闭？'),
        message: isPropose
          ? tr(
              'Những chỗ bạn vừa sửa chưa được gửi đề xuất và sẽ mất nếu đóng cửa sổ.',
              'Your changes have not been submitted as a proposal yet and will be lost.',
              '您刚做的修改尚未提交提案，关闭窗口后将会丢失。'
            )
          : tr(
              'Những chỗ bạn vừa sửa sẽ mất. Bạn có thể bấm "Lưu nháp" để giữ lại.',
              'Your changes will be lost. You can press “Save draft” to keep them.',
              '您刚做的修改将会丢失。可点击“保存草稿”保留。'
            ),
        tone: 'warning',
      });
      if (!ok) return;
    }
    onClose();
  }, [dirty, isPropose, tr, onClose]);
  useEscapeKey(requestClose);

  if (!section || contentEditMode === 'hidden') return null;

  function parseJson() {
    try {
      const parsed = JSON.parse(jsonText);
      if (!sameShape(base, parsed)) {
        setJsonError(
          tr(
            'Cấu trúc không khớp bản gốc (sai kiểu hoặc thiếu trường).',
            'The structure does not match the original (wrong type or missing field).',
            '结构与原始内容不匹配（类型错误或缺少字段）。'
          )
        );
        return { ok: false };
      }
      setJsonError('');
      return { ok: true, value: parsed };
    } catch {
      setJsonError(tr('Mã JSON chưa hợp lệ.', 'The JSON is not valid.', 'JSON 格式无效。'));
      return { ok: false };
    }
  }

  function applyJson() {
    const r = parseJson();
    if (!r.ok) return false;
    setWork(r.value);
    setDirty(true);
    return true;
  }

  const publish = async () => {
    let value = work;
    if (mode === 'json') {
      const r = parseJson();
      if (!r.ok) return;
      value = r.value;
      setWork(value);
    }
    const missingNow = missingTranslations(value);
    if (missingNow.length) {
      const ok = await confirmDialog({
        title: tr('Còn thiếu bản dịch', 'Translations missing', '缺少翻译'),
        message: tr(
          `Có ${missingNow.length} ô chưa có bản EN hoặc ZH. Khách đổi sang EN/ZH sẽ thấy chữ tiếng Việt ở những ô đó. Vẫn xuất bản?`,
          `${missingNow.length} fields have no EN or ZH text. Visitors using EN/ZH will see Vietnamese in those fields. Publish anyway?`,
          `有 ${missingNow.length} 处缺少英文或中文。使用英/中文的访客在这些位置会看到越南语。仍要发布吗？`
        ),
        tone: 'warning',
      });
      if (!ok) return;
    }
    setBusy('publish');
    const r = await admin.publish(sectionKey, value, base);
    setBusy('');
    if (r.ok) {
      setDirty(false);
      noticeDialog({
        message: tr(
          'Đã xuất bản. Trang đang mở của mọi người sẽ tự cập nhật.',
          'Published. Open pages will update by themselves.',
          '已发布，大家已打开的页面会自动更新。'
        ),
        tone: 'success',
      });
      onClose();
    } else {
      noticeDialog({ title: tr('Chưa lưu được', 'Not saved', '未能保存'), message: r.message, tone: 'error' });
    }
  };

  const submitContentProposal = async () => {
    let value = work;
    if (mode === 'json') {
      const r = parseJson();
      if (!r.ok) return;
      value = r.value;
      setWork(value);
    }
    if (!sameShape(base, value)) {
      noticeDialog({
        title: tr('Nội dung chưa hợp lệ', 'Invalid content', '内容格式无效'),
        message: tr(
          'Cấu trúc nội dung không khớp mẫu gốc nên chưa gửi đề xuất được.',
          'The content structure does not match the original schema.',
          '内容结构与原始模板不匹配，无法提交提案。'
        ),
        tone: 'error',
      });
      return;
    }
    if (JSON.stringify(value) === JSON.stringify(current)) {
      noticeDialog({
        message: tr(
          'Bạn chưa thay đổi nội dung nào so với bản đang hiển thị.',
          'You haven’t changed anything compared to the live version.',
          '与当前公开版本相比尚未做任何修改。'
        ),
        tone: 'info',
      });
      return;
    }
    const missingNow = missingTranslations(value);
    if (missingNow.length) {
      const ok = await confirmDialog({
        title: tr('Còn thiếu bản dịch', 'Translations missing', '缺少翻译'),
        message: tr(
          `Có ${missingNow.length} ô chưa có bản EN hoặc ZH. Bạn có thể bấm "Gợi ý dịch" trước, hoặc vẫn gửi đề xuất ngay?`,
          `${missingNow.length} fields are missing EN or ZH text. You can use “Suggest translations” first, or submit the proposal anyway?`,
          `有 ${missingNow.length} 处缺少英文或中文。您可以先点击“建议翻译”，或直接提交提案？`
        ),
        tone: 'warning',
      });
      if (!ok) return;
    }

    const sectionTitle = tr(section.label.vi, section.label.en, section.label.zh);
    const cleanNote = proposalNote.trim().slice(0, 220);
    const summary = cleanNote
      ? tr(
          `Đề xuất sửa "${sectionTitle}": ${cleanNote}`,
          `Propose edit to "${sectionTitle}": ${cleanNote}`,
          `建议修改“${sectionTitle}”：${cleanNote}`
        )
      : tr(`Đề xuất sửa nội dung "${sectionTitle}"`, `Propose edit to "${sectionTitle}"`, `建议修改内容“${sectionTitle}”`);

    setBusy('propose');
    try {
      await submitProposal({
        kind: 'site_content',
        target: sectionKey,
        summary,
        payload: {
          key: sectionKey,
          sectionTitle,
          label: section.label,
          before: current,
          value,
          note: cleanNote,
        },
      });
      setBusy('');
      setDirty(false);
      noticeDialog({ message: proposalSentMessage(tr), tone: 'success' });
      onClose();
    } catch (err) {
      setBusy('');
      const msg = String(err?.message || err || '');
      const isKindConstraint = err?.code === '23514' && /proposals_kind_check/i.test(msg);
      noticeDialog({
        title: tr('Chưa gửi được đề xuất', 'Could not send proposal', '提案提交失败'),
        message: isKindConstraint
          ? tr(
              'Máy chủ chưa bật loại đề xuất sửa nội dung trang. Ban Dev cần chạy tệp supabase/dot-11-proposals-content.sql trước.',
              'The server has not enabled page-content proposals yet. The Dev team needs to run supabase/dot-11-proposals-content.sql first.',
              '服务器尚未启用页面内容修改提案，请开发组先运行 supabase/dot-11-proposals-content.sql。'
            )
          : proposalErrorMessage(err, tr),
        tone: 'error',
      });
    }
  };

  const saveDraft = async () => {
    setBusy('draft');
    const r = await admin.saveDraft(sectionKey, work);
    setBusy('');
    noticeDialog(
      r.ok
        ? { message: tr('Đã lưu nháp (chưa hiện ra ngoài).', 'Draft saved (not public yet).', '草稿已保存（尚未公开）。'), tone: 'success' }
        : { message: r.message, tone: 'error' }
    );
    if (r.ok) setDirty(false);
  };

  const reset = async () => {
    const ok = await confirmDialog({
      title: tr('Đặt lại về nội dung gốc?', 'Reset to the original?', '恢复为原始内容？'),
      message: tr(
        'Phần này sẽ trở về nội dung viết sẵn trong mã nguồn. Bản đang dùng vẫn nằm trong lịch sử 20 bản.',
        'This section goes back to the text shipped with the code. The current version stays in the 20-version history.',
        '此部分将恢复为代码中自带的内容。当前版本仍保留在 20 个版本的历史中。'
      ),
      tone: 'danger',
    });
    if (!ok) return;
    setBusy('reset');
    const r = await admin.reset(sectionKey);
    setBusy('');
    if (r.ok) {
      noticeDialog({ message: tr('Đã đặt lại về nội dung gốc.', 'Reset to the original content.', '已恢复为原始内容。'), tone: 'success' });
      onClose();
    } else {
      noticeDialog({ message: r.message, tone: 'error' });
    }
  };

  const suggestAll = async () => {
    setBusy('translate');
    const r = await translateTree(work);
    setBusy('');
    if (!r.ok) {
      noticeDialog({ message: r.message, tone: 'warning' });
    } else {
      edit(r.value);
      noticeDialog({
        message: tr(
          `Đã gợi ý ${r.count} ô. Hãy đọc lại trước khi gửi.`,
          `Suggested ${r.count} fields. Please review them before saving.`,
          `已建议 ${r.count} 处翻译，保存前请先通读。`
        ),
        tone: 'info',
      });
    }
  };

  const openJson = () => {
    setJsonText(JSON.stringify(work, null, 2));
    setJsonError('');
    setMode('json');
  };

  const openHistory = async () => {
    setMode('history');
    setHistory({ loading: true, items: [], error: '' });
    const r = await admin.history(sectionKey);
    setHistory({ loading: false, items: r.items || [], error: r.ok ? '' : r.message || '' });
  };

  const restore = async (item) => {
    if (!sameShape(base, item.value)) {
      noticeDialog({
        message: tr(
          'Bản này không còn khớp cấu trúc hiện tại nên không khôi phục được.',
          'This version no longer matches the current structure.',
          '此版本与当前结构不再匹配，无法恢复。'
        ),
        tone: 'warning',
      });
      return;
    }
    const ok = await confirmDialog({
      title: tr('Hoàn tác về bản này?', 'Restore this version?', '恢复到此版本？'),
      message: tr(
        'Bản này sẽ được xuất bản ngay và thay bản đang dùng.',
        'This version is published right away and replaces the current one.',
        '此版本将立即发布并替换当前版本。'
      ),
    });
    if (!ok) return;
    setBusy('restore');
    const r = await admin.publish(sectionKey, item.value, base);
    setBusy('');
    if (r.ok) {
      noticeDialog({ message: tr('Đã hoàn tác.', 'Restored.', '已恢复。'), tone: 'success' });
      onClose();
    } else {
      noticeDialog({ message: r.message, tone: 'error' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      data-testid="content-editor"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={tr(section.label.vi, section.label.en, section.label.zh)}
        className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            <p className={`text-[11px] font-extrabold uppercase tracking-wider ${isPropose ? 'text-amber-700' : 'text-brand'}`}>
              {isPropose
                ? tr('Đề xuất chỉnh sửa', 'Propose edit', '提交修改建议')
                : tr('Sửa nội dung', 'Edit content', '编辑内容')}
            </p>
            <h2 className="truncate text-base font-extrabold text-slate-900">
              {tr(section.label.vi, section.label.en, section.label.zh)}
            </h2>
            <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
              {tr(section.hint.vi, section.hint.en, section.hint.zh)}
            </p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label={tr('Đóng', 'Close', '关闭')}
            className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <nav className="flex gap-1 border-b border-slate-100 px-4 py-2 text-xs font-bold" aria-label={tr('Chế độ sửa', 'Edit mode', '编辑模式')}>
          <button
            type="button"
            onClick={() => (mode === 'json' ? applyJson() && setMode('form') : setMode('form'))}
            className={`rounded-full px-3 py-1.5 ${mode === 'form' ? 'bg-orange-50 text-brand' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            {tr('Sửa theo mẫu', 'Form', '表单')}
          </button>
          <button
            type="button"
            onClick={openJson}
            className={`rounded-full px-3 py-1.5 ${mode === 'json' ? 'bg-orange-50 text-brand' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            {tr('Sửa mã JSON', 'Edit JSON', '编辑 JSON')}
          </button>
          {!isPropose ? (
            <button
              type="button"
              onClick={openHistory}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 ${mode === 'history' ? 'bg-orange-50 text-brand' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              <History className="h-3 w-3" aria-hidden="true" />
              {tr('Lịch sử', 'History', '历史')}
            </button>
          ) : null}
        </nav>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {isPropose ? (
            <div className="mb-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs text-amber-900">
              {tr(
                'Bạn đang chỉnh sửa với quyền Trưởng/Phó ban. Thay đổi sẽ được gửi tới Ban Điều hành và Ban Dev để duyệt trước khi hiển thị công khai.',
                'You are editing as a Department Head. Your changes will be sent to the Executive Board and Dev team for approval before going live.',
                '您正在以部门负责人身份编辑。修改将提交给执行委员会和开发组审核，通过后才会公开发布。'
              )}
            </div>
          ) : null}
          {pendingList.length > 0 && (
            <div className="mb-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span>
                {isPropose
                  ? tr(
                      `Mục này hiện đang có ${pendingList.length} đề xuất chờ duyệt (${pendingList.map((x) => x.author_name).filter(Boolean).join(', ') || 'thành viên'}). Nếu bạn gửi đề xuất mới cho cùng mục này, bản cũ do chính bạn gửi sẽ được cập nhật thay thế.`,
                      `This section currently has ${pendingList.length} pending proposal(s). Submitting a new one will replace your own previous pending proposal for this section.`,
                      `此板块当前有 ${pendingList.length} 条待审核提案。重新提交将覆盖您自己此前提交的同板块待审提案。`
                    )
                  : tr(
                      `Lưu ý: Mục này đang có ${pendingList.length} đề xuất chỉnh sửa chờ duyệt trong Hộp thư đề xuất. Hãy xem Hộp thư trước nếu không muốn ghi đè lên đề xuất của Trưởng/Phó ban.`,
                      `Note: This section has ${pendingList.length} pending proposal(s) in the Proposals Inbox. Review them first to avoid overwriting proposed edits.`,
                      `注意：此板块在提案箱中有 ${pendingList.length} 条待审核修改，直接发布前建议先查看提案箱。`
                    )}
              </span>
            </div>
          )}

          {!isPropose && draftInfo && mode === 'form' ? (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
              <span>
                {tr(
                  `Có bản nháp đã lưu ${timeAgo(draftInfo.at, tr)}.`,
                  `A draft was saved ${timeAgo(draftInfo.at, tr)}.`,
                  `有一份 ${timeAgo(draftInfo.at, tr)} 保存的草稿。`
                )}
              </span>
              <button
                type="button"
                className="rounded-full bg-white px-3 py-1 font-extrabold text-amber-800 hover:bg-amber-100"
                onClick={() => {
                  setWork(deepClone(draftInfo.value));
                  setDirty(true);
                  setDraftInfo(null);
                }}
              >
                {tr('Mở bản nháp', 'Open draft', '打开草稿')}
              </button>
            </div>
          ) : null}

          {mode === 'form' && work !== undefined ? <TreeEditor value={work} base={base} onChange={edit} tr={tr} rootKey={sectionKey} /> : null}

          {isPropose && mode !== 'history' ? (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
              <label htmlFor="proposal-note-input" className="block text-xs font-bold text-slate-700">
                {tr('Ghi chú lý do chỉnh sửa (không bắt buộc)', 'Reason for this edit (optional)', '修改原因说明（选填）')}
              </label>
              <textarea
                id="proposal-note-input"
                rows={2}
                maxLength={220}
                value={proposalNote}
                onChange={(e) => setProposalNote(e.target.value)}
                placeholder={tr(
                  'Ví dụ: Cập nhật lại địa điểm tổ chức và thời gian check-in mới nhất…',
                  'E.g. Updated venue address and latest check-in schedule…',
                  '例如：更新最新活动地点与签到时间…'
                )}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-brand"
              />
            </div>
          ) : null}

          {mode === 'json' ? (
            <div>
              <textarea
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                spellCheck={false}
                rows={18}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] outline-none focus:border-brand"
                aria-label="JSON"
              />
              {jsonError ? <p className="mt-1 text-xs font-semibold text-red-600">{jsonError}</p> : null}
              <button
                type="button"
                onClick={() => applyJson() && setMode('form')}
                className="mt-2 rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:border-brand"
              >
                {tr('Áp dụng và về chế độ mẫu', 'Apply and back to form', '应用并返回表单')}
              </button>
            </div>
          ) : null}

          {!isPropose && mode === 'history' ? (
            <div>
              {history.loading ? <p className="text-xs text-slate-500">{tr('Đang tải…', 'Loading…', '加载中…')}</p> : null}
              {history.error ? <p className="text-xs font-semibold text-red-600">{history.error}</p> : null}
              {!history.loading && !history.items.length && !history.error ? (
                <p className="text-xs text-slate-500">{tr('Chưa có bản nào được lưu.', 'No saved versions yet.', '尚无保存的版本。')}</p>
              ) : null}
              <ul className="space-y-2">
                {history.items.map((it) => (
                  <li key={it.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 px-4 py-2.5">
                    <span className="text-xs font-semibold text-slate-700">
                      {new Date(it.saved_at).toLocaleString(tr.lang === 'zh' ? 'zh-CN' : tr.lang === 'en' ? 'en-GB' : 'vi-VN')}{' '}
                      <span className="text-slate-400">· {timeAgo(it.saved_at, tr)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => restore(it)}
                      disabled={Boolean(busy)}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-[11px] font-extrabold text-slate-700 hover:border-brand disabled:opacity-60"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      {tr('Hoàn tác về bản này', 'Restore this version', '恢复此版本')}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
          <div className="flex flex-wrap gap-2">
            <Btn onClick={suggestAll} icon={Languages} spinning={busy === 'translate'} busy={busy} disabled={!missing.length}>
              {tr(`Gợi ý dịch (${missing.length})`, `Suggest translations (${missing.length})`, `建议翻译（${missing.length}）`)}
            </Btn>
            {!isPropose ? (
              <Btn onClick={reset} icon={RotateCcw} tone="danger" busy={busy} spinning={busy === 'reset'}>
                {tr('Đặt lại về gốc', 'Reset to original', '恢复原始')}
              </Btn>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            {isPropose ? (
              <Btn onClick={submitContentProposal} icon={Send} tone="primary" id="content-propose" busy={busy} spinning={busy === 'propose'}>
                {tr('Gửi đề xuất chỉnh sửa', 'Submit edit proposal', '提交修改建议')}
              </Btn>
            ) : (
              <>
                <Btn onClick={saveDraft} icon={Save} busy={busy} spinning={busy === 'draft'}>
                  {tr('Lưu nháp', 'Save draft', '保存草稿')}
                </Btn>
                <Btn onClick={publish} icon={Send} tone="primary" id="content-publish" busy={busy} spinning={busy === 'publish'}>
                  {tr('Xuất bản', 'Publish', '发布')}
                </Btn>
              </>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}