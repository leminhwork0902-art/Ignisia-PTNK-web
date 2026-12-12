import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Globe,
  Image as ImageIcon,
  Landmark,
  Loader2,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { isCloudinaryConfigured, uploadImageToCloudinary } from '../lib/cloudinary';
import { useEscapeKey } from '../lib/useEscapeKey';
import { confirmDialog } from '../lib/dialog';
import { useTr } from '../lib/tr';

function cloneContacts(list) {
  return Array.isArray(list) ? list.map((c) => ({ ...c })) : [];
}

function mergeClubConfig(base, override) {
  if (!override) {
    return {
      ...base,
      aboutPillars: { ...base.aboutPillars },
      fundAccount: { ...base.fundAccount },
      socials: { ...base.socials },
      executiveContacts: cloneContacts(base.executiveContacts),
      adminEmails: Array.isArray(base.adminEmails) ? base.adminEmails : [],
      socialEmbeds: Array.isArray(base.socialEmbeds) ? base.socialEmbeds : [],
    };
  }
  return {
    ...base,
    ...override,
    aboutPillars: {
      ...base.aboutPillars,
      ...(override.aboutPillars || {}),
    },
    fundAccount: {
      ...base.fundAccount,
      ...(override.fundAccount || {}),
    },
    socials: {
      ...base.socials,
      ...(override.socials || {}),
    },
    executiveContacts: Array.isArray(override.executiveContacts)
      ? cloneContacts(override.executiveContacts)
      : cloneContacts(base.executiveContacts),
    adminEmails: Array.isArray(override.adminEmails)
      ? override.adminEmails
      : base.adminEmails || [],
    socialEmbeds: Array.isArray(override.socialEmbeds)
      ? override.socialEmbeds
      : base.socialEmbeds || [],
  };
}

export default function ClubSettingsModal({
  isOpen,
  initialConfig,
  leadsNeedingAdmin = [],
  onClose,
  onSave,
  onReset,
}) {
  useEscapeKey(onClose);
  const tr = useTr();
  const [activeTab, setActiveTab] = useState('general');
  const [form, setForm] = useState(() => mergeClubConfig(CLUB_CONFIG, initialConfig));
  const [uploadError, setUploadError] = useState('');
  const [uploadingField, setUploadingField] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newContact, setNewContact] = useState({ name: '', role: '', phone: '' });

  useEffect(() => {
    if (isOpen) {
      setForm(mergeClubConfig(CLUB_CONFIG, initialConfig));
      setUploadError('');
      setUploadingField('');
      setNewAdminEmail('');
      setNewContact({ name: '', role: '', phone: '' });
      setActiveTab('general');
    }
  }, [isOpen, initialConfig]);

  if (!isOpen) return null;

  const handleImageFileUpload = async (fieldKey, file) => {
    if (!file) return;
    setUploadError('');

    if (isCloudinaryConfigured) {
      try {
        setUploadingField(fieldKey);
        const secureUrl = await uploadImageToCloudinary(file);
        setForm((prev) => ({ ...prev, [fieldKey]: secureUrl }));
      } catch (err) {
        setUploadError(err.message || 'Tải ảnh lên thất bại.');
      } finally {
        setUploadingField('');
      }
      return;
    }

    if (file.size > 1.5 * 1024 * 1024) {
      setUploadError(
        'Ảnh tải trực tiếp nên nhỏ hơn 1.5MB (hoặc bạn có thể dán link ảnh trực tiếp).'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, [fieldKey]: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddAdminEmail = () => {
    const cleaned = newAdminEmail.trim().toLowerCase();
    if (!cleaned) return;
    const currentList = Array.isArray(form.adminEmails) ? form.adminEmails : [];
    if (!currentList.includes(cleaned)) {
      setForm((prev) => ({
        ...prev,
        adminEmails: [...currentList, cleaned],
      }));
    }
    setNewAdminEmail('');
  };

  const addAdminEmailDirect = (email) => {
    const cleaned = String(email || '').trim().toLowerCase();
    if (!cleaned) return;
    setForm((prev) => {
      const list = Array.isArray(prev.adminEmails) ? prev.adminEmails : [];
      return list.includes(cleaned) ? prev : { ...prev, adminEmails: [...list, cleaned] };
    });
  };

  const handleRemoveAdminEmail = (emailToRemove) => {
    setForm((prev) => ({
      ...prev,
      adminEmails: (prev.adminEmails || []).filter((item) => item !== emailToRemove),
    }));
  };

  const handleUpdateContact = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      executiveContacts: (prev.executiveContacts || []).map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const handleAddContact = () => {
    const name = newContact.name.trim();
    const role = newContact.role.trim();
    const phone = newContact.phone.trim();
    if (!name && !phone) return;
    setForm((prev) => ({
      ...prev,
      executiveContacts: [
        ...(prev.executiveContacts || []),
        { id: `exec-${Date.now()}`, name, role, phone },
      ],
    }));
    setNewContact({ name: '', role: '', phone: '' });
  };

  const handleRemoveContact = (index) => {
    setForm((prev) => ({
      ...prev,
      executiveContacts: (prev.executiveContacts || []).filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanedContacts = (form.executiveContacts || [])
      .map((item, idx) => ({
        id: item.id || `exec-${Date.now()}-${idx}`,
        name: String(item.name || '').trim(),
        role: String(item.role || '').trim(),
        phone: String(item.phone || '').trim(),
      }))
      .filter((item) => item.name || item.phone);
    onSave({ ...form, executiveContacts: cleanedContacts });
    onClose();
  };

  const handleResetClick = async () => {
    const ok = await confirmDialog({
      title: tr('Khôi phục cấu hình mặc định?', 'Restore the default settings?', '恢复默认设置？'),
      message: tr('Toàn bộ thông tin chung sẽ quay về giá trị ban đầu.', 'All general information goes back to its original values.', '所有基本信息将恢复为初始值。'),
      confirmLabel: tr('Khôi phục', 'Restore', '恢复'),
      tone: 'danger',
    });
    if (!ok) return;
    setForm(mergeClubConfig(CLUB_CONFIG, null));
    if (onReset) onReset();
    onClose();
  };

  const tabs = [
    { key: 'general', label: 'Thông tin & Giới thiệu', icon: Building2 },
    { key: 'media', label: 'Banner & Hình ảnh', icon: ImageIcon },
    { key: 'bank', label: 'Tài khoản Quỹ', icon: Landmark },
    { key: 'socials', label: 'Liên hệ & MXH', icon: Globe },
    { key: 'admins', label: 'Phân quyền Admin', icon: ShieldCheck },
  ];

  const envAdminEmails = (import.meta.env.VITE_ADMIN_EMAILS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Hộp thoại cài đặt câu lạc bộ"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-100 text-brand">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Cài đặt thông tin chung CLB
              </h3>
              <p className="text-xs text-slate-500">
                Chỉnh sửa trực tiếp nội dung hiển thị và quyền quản trị trên toàn trang web IGNISIA PTNK
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50/80 px-6 py-2.5 sm:px-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-brand text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-orange-50 hover:text-brand'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 sm:px-8">
          {uploadError && (
            <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
              {uploadError}
            </div>
          )}

          {activeTab === 'general' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Tên viết tắt CLB
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Nhiệm kỳ (Gen)
                  </label>
                  <input
                    type="text"
                    value={form.generation}
                    onChange={(e) => setForm({ ...form, generation: e.target.value })}
                    placeholder="VD: Gen 4.0"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Tên đầy đủ tổ chức
                </label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Khẩu hiệu (Slogan)
                </label>
                <input
                  type="text"
                  value={form.slogan}
                  onChange={(e) => setForm({ ...form, slogan: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Mô tả tổng quan CLB (hiển thị ở Trang chủ &amp; Giới thiệu)
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs leading-relaxed outline-none focus:border-brand"
                />
              </div>

              {/* 3 Khung giá trị cốt lõi hiển thị trong trang Giới thiệu */}
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <p className="text-xs font-extrabold text-slate-800">
                  3 Khung giá trị cốt lõi (Trang Tổ chức &amp; Nhân sự)
                </p>

                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                  <input
                    type="text"
                    value={form.aboutPillars?.missionTitle || ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        aboutPillars: { ...form.aboutPillars, missionTitle: e.target.value },
                      })
                    }
                    placeholder="Tiêu đề khung 1 (VD: Sứ mệnh Gen 4.0)"
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold outline-none focus:border-brand"
                  />
                  <textarea
                    rows={2}
                    value={form.aboutPillars?.missionDesc || ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        aboutPillars: { ...form.aboutPillars, missionDesc: e.target.value },
                      })
                    }
                    placeholder="Nội dung khung 1..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-brand"
                  />
                </div>

                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                  <input
                    type="text"
                    value={form.aboutPillars?.transparencyTitle || ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        aboutPillars: {
                          ...form.aboutPillars,
                          transparencyTitle: e.target.value,
                        },
                      })
                    }
                    placeholder="Tiêu đề khung 2 (VD: Sao kê công khai)"
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold outline-none focus:border-brand"
                  />
                  <textarea
                    rows={2}
                    value={form.aboutPillars?.transparencyDesc || ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        aboutPillars: { ...form.aboutPillars, transparencyDesc: e.target.value },
                      })
                    }
                    placeholder="Nội dung khung 2..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-brand"
                  />
                </div>

                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                  <input
                    type="text"
                    value={form.aboutPillars?.structureTitle || ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        aboutPillars: { ...form.aboutPillars, structureTitle: e.target.value },
                      })
                    }
                    placeholder="Tiêu đề khung 3 (VD: Cơ cấu tổ chức)"
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold outline-none focus:border-brand"
                  />
                  <textarea
                    rows={2}
                    value={form.aboutPillars?.structureDesc || ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        aboutPillars: { ...form.aboutPillars, structureDesc: e.target.value },
                      })
                    }
                    placeholder="Nội dung khung 3..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-brand"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'media' && (
            <div className="space-y-5">
              {/* Banner */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-800">
                    Ảnh bìa Banner chính thức
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-brand shadow-xs ring-1 ring-slate-200 hover:bg-orange-50">
                    {uploadingField === 'banner' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{uploadingField === 'banner' ? 'Đang tải...' : 'Tải ảnh từ máy'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={Boolean(uploadingField)}
                      className="hidden"
                      onChange={(e) => handleImageFileUpload('banner', e.target.files?.[0])}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={form.banner}
                  onChange={(e) => setForm({ ...form, banner: e.target.value })}
                  placeholder="/images/banner-ignisia.jpg hoặc https://..."
                  className="mt-2.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs outline-none focus:border-brand"
                />
                {form.banner && (
                  <img
                    src={form.banner}
                    alt="Xem trước Banner"
                    className="mt-3 h-36 w-full rounded-xl border border-slate-200 object-cover"
                  />
                )}
              </div>

              {/* Logo & QR */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-800">Logo CLB</label>
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-brand ring-1 ring-slate-200 hover:bg-orange-50">
                      {uploadingField === 'logo' ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Upload className="h-3 w-3" />
                      )}
                      <span>{uploadingField === 'logo' ? 'Đang tải...' : 'Tải ảnh'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={Boolean(uploadingField)}
                        className="hidden"
                        onChange={(e) => handleImageFileUpload('logo', e.target.files?.[0])}
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={form.logo}
                    onChange={(e) => setForm({ ...form, logo: e.target.value })}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand"
                  />
                  {form.logo && (
                    <img
                      src={form.logo}
                      alt="Xem trước Logo"
                      className="mt-3 h-20 w-20 rounded-2xl border border-slate-200 bg-white object-cover"
                    />
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-800">Ảnh mã QR Quyên góp</label>
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-brand ring-1 ring-slate-200 hover:bg-orange-50">
                      {uploadingField === 'qrImage' ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Upload className="h-3 w-3" />
                      )}
                      <span>{uploadingField === 'qrImage' ? 'Đang tải...' : 'Tải ảnh'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={Boolean(uploadingField)}
                        className="hidden"
                        onChange={(e) => handleImageFileUpload('qrImage', e.target.files?.[0])}
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={form.qrImage}
                    onChange={(e) => setForm({ ...form, qrImage: e.target.value })}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand"
                  />
                  {form.qrImage && (
                    <img
                      src={form.qrImage}
                      alt="Xem trước QR"
                      className="mt-3 h-20 w-20 rounded-2xl border border-slate-200 bg-white object-contain"
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'bank' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-800">
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  Tài khoản công khai trên Trang chủ &amp; Hộp thoại Quyên góp VietQR
                </span>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Tên chủ tài khoản nhận quỹ
                </label>
                <input
                  type="text"
                  required
                  value={form.fundAccount.owner}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      fundAccount: { ...form.fundAccount, owner: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold uppercase outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Ngân hàng / Ví điện tử
                </label>
                <input
                  type="text"
                  required
                  value={form.fundAccount.bank}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      fundAccount: { ...form.fundAccount, bank: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Số tài khoản / Mã quỹ
                </label>
                <input
                  type="text"
                  required
                  value={form.fundAccount.accountNumber}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      fundAccount: { ...form.fundAccount, accountNumber: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-xs font-bold outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Cú pháp chuyển khoản mặc định
                </label>
                <input
                  type="text"
                  value={form.fundAccount.defaultSyntax}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      fundAccount: { ...form.fundAccount, defaultSyntax: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-brand"
                />
              </div>
            </div>
          )}

          {activeTab === 'socials' && (
            <div className="space-y-5">
              <div className="space-y-3">
                <p className="text-xs font-extrabold text-slate-800">
                  Mạng xã hội &amp; Email chính thức
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Fanpage Facebook
                    </label>
                    <input
                      type="url"
                      value={form.socials.facebook || ''}
                      onChange={(e) =>
                        setForm({ ...form, socials: { ...form.socials, facebook: e.target.value } })
                      }
                      placeholder="https://www.facebook.com/ignisiaptnk"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Kênh TikTok
                    </label>
                    <input
                      type="url"
                      value={form.socials.tiktok || ''}
                      onChange={(e) =>
                        setForm({ ...form, socials: { ...form.socials, tiktok: e.target.value } })
                      }
                      placeholder="https://www.tiktok.com/@ignisia.ptnk_"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Instagram chính thức
                    </label>
                    <input
                      type="url"
                      value={form.socials.instagram || ''}
                      onChange={(e) =>
                        setForm({ ...form, socials: { ...form.socials, instagram: e.target.value } })
                      }
                      placeholder="https://www.instagram.com/ignisia.ptnk_"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Instagram Handmade
                    </label>
                    <input
                      type="url"
                      value={form.socials.instagramHandmade || ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          socials: { ...form.socials, instagramHandmade: e.target.value },
                        })
                      }
                      placeholder="https://www.instagram.com/ignisia.handmade_"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Email liên hệ CLB
                  </label>
                  <input
                    type="email"
                    value={form.socials.email || ''}
                    onChange={(e) =>
                      setForm({ ...form, socials: { ...form.socials, email: e.target.value } })
                    }
                    placeholder="ignisia@ptnk.edu.vn"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                  />
                </div>
              </div>

              {/* Danh bạ SĐT Ban Điều hành */}
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                    <Phone className="h-3.5 w-3.5 text-brand" />
                    <span>Đầu mối liên hệ Ban Điều hành ({(form.executiveContacts || []).length})</span>
                  </p>
                  <span className="text-[11px] text-slate-500">Hiển thị ở Chân trang &amp; Bé Lửa AI</span>
                </div>

                {(form.executiveContacts || []).length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 bg-white p-3 text-center text-xs text-slate-500">
                    Chưa có đầu mối liên hệ nào. Thêm bên dưới hoặc khôi phục mặc định.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {(form.executiveContacts || []).map((person, idx) => (
                      <div
                        key={person.id || idx}
                        className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-12"
                      >
                        <input
                          type="text"
                          value={person.name || ''}
                          onChange={(e) => handleUpdateContact(idx, 'name', e.target.value)}
                          placeholder="Họ và tên"
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-brand sm:col-span-4"
                        />
                        <input
                          type="text"
                          value={person.role || ''}
                          onChange={(e) => handleUpdateContact(idx, 'role', e.target.value)}
                          placeholder="Chức vụ (VD: President • Chủ nhiệm)"
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-brand sm:col-span-4"
                        />
                        <input
                          type="tel"
                          value={person.phone || ''}
                          onChange={(e) => handleUpdateContact(idx, 'phone', e.target.value)}
                          placeholder="Số điện thoại"
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs outline-none focus:border-brand sm:col-span-3"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveContact(idx)}
                          aria-label="Xóa liên hệ"
                          className="inline-flex items-center justify-center rounded-lg bg-red-50 px-2 py-1.5 text-red-600 transition hover:bg-red-100 sm:col-span-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Form thêm đầu mối mới */}
                <div className="grid grid-cols-1 gap-2 border-t border-slate-200/80 pt-3 sm:grid-cols-12">
                  <input
                    type="text"
                    value={newContact.name}
                    onChange={(e) => setNewContact((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Họ tên mới..."
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand sm:col-span-4"
                  />
                  <input
                    type="text"
                    value={newContact.role}
                    onChange={(e) => setNewContact((p) => ({ ...p, role: e.target.value }))}
                    placeholder="Chức vụ..."
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand sm:col-span-4"
                  />
                  <input
                    type="tel"
                    value={newContact.phone}
                    onChange={(e) => setNewContact((p) => ({ ...p, phone: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddContact();
                      }
                    }}
                    placeholder="SĐT..."
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-brand sm:col-span-2"
                  />
                  <button
                    type="button"
                    onClick={handleAddContact}
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-800 sm:col-span-2"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Thêm</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'admins' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-orange-200/80 bg-orange-50/60 p-3.5 text-xs leading-relaxed text-slate-700">
                <p className="font-extrabold text-brand">
                  Bàn giao &amp; Phân quyền Ban Điều Hành (Gen 4.0 → Gen 5.0+)
                </p>
                <p className="mt-1">
                  Các tài khoản đăng nhập bằng email thuộc danh sách dưới đây sẽ có quyền thêm/sửa/xóa Chiến dịch, Thời khóa biểu CLB, Nhân sự, Cài đặt chung và Ghim bài MXH.
                </p>
              </div>
              {(() => {
                const inList = new Set((form.adminEmails || []).map((e) => String(e).toLowerCase()));
                const pending = (leadsNeedingAdmin || []).filter((l) => l.email && !inList.has(String(l.email).toLowerCase()));
                if (pending.length === 0) return null;
                return (
                  <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
                    <p className="font-extrabold">
                      {tr(
                        'Có Trưởng/Phó ban Executive hoặc Web Developer chưa nằm trong danh sách quản trị',
                        'Some Executive or Web Developer heads are not in the admin list yet',
                        '有 Executive 或 Web Developer 的负责人尚未加入管理员名单'
                      )}
                    </p>
                    <p className="mt-1">
                      {tr(
                        'Họ hiện chỉ gửi được đề xuất, chưa sửa trực tiếp được nội dung website. Nếu muốn họ sửa trực tiếp, hãy thêm email vào danh sách quản trị.',
                        'For now they can only send proposals and cannot edit the website directly. Add their email to the admin list if they should edit directly.',
                        '他们目前只能提交提案，不能直接修改网站内容。如需让他们直接修改，请把邮箱加入管理员名单。'
                      )}
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {pending.map((l) => (
                        <li key={l.email} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/80 px-3 py-2">
                          <span>
                            <strong>{l.name || l.email}</strong>
                            <span className="text-amber-800"> · {l.department}</span>
                            <span className="block font-mono text-[11px] text-slate-500">{l.email}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => addAdminEmailDirect(l.email)}
                            className="rounded-full bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-amber-700"
                          >
                            {tr('Thêm vào danh sách quản trị', 'Add to admin list', '加入管理员名单')}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })()}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Thêm email quản trị viên mới
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddAdminEmail();
                      }
                    }}
                    placeholder="vd: ten.quantri@example.com"
                    className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
                  />
                  <button
                    type="button"
                    onClick={handleAddAdminEmail}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Thêm email</span>
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-2 block text-xs font-bold text-slate-700">
                  Danh sách Email Admin lưu trên web ({(form.adminEmails || []).length})
                </label>
                {!form.adminEmails || form.adminEmails.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center text-xs text-slate-500">
                    Chưa có email nào được thêm trực tiếp trên web.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {form.adminEmails.map((email) => (
                      <div
                        key={email}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                      >
                        <span className="font-mono font-semibold text-slate-800">{email}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveAdminEmail(email)}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 transition hover:bg-red-100"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Gỡ quyền</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {envAdminEmails.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
                  <span className="font-bold text-slate-700">
                    Email Admin cố định từ biến môi trường (.env):
                  </span>{' '}
                  <span className="font-mono">{envAdminEmails.join(', ')}</span>
                </div>
              )}
            </div>
          )}

          {/* Footer Buttons */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={handleResetClick}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Khôi phục mặc định</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={Boolean(uploadingField)}
                className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-200 transition hover:bg-brand-hover disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                <span>Lưu thông tin CLB</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}