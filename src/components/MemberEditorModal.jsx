import React, { useEffect, useState } from 'react';
import { Award, Eye, EyeOff, ImagePlus, Save, UserPlus, X } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { DEPARTMENT_LABELS, DEPARTMENT_ORDER, ROLE_OPTIONS } from '../data/orgMembers';
import { useEscapeKey } from '../lib/useEscapeKey';

const EMPTY_FORM = {
  fullName: '',
  department: 'WEB DEVELOPER',
  role: 'Member',
  gradeSchool: '',
  studentId: '',
  avatarUrl: '',
  bio: '',
  achievements: '',
  facebookUrl: '',
  tiktokUrl: '',
  isPublic: true,
};

export default function MemberEditorModal({ isOpen, initialMember, onClose, onSave }) {
  useEscapeKey(onClose);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    if (initialMember) {
      setForm({
        fullName: initialMember.fullName || '',
        department: initialMember.department || 'HR-ER',
        role: initialMember.role || 'Member',
        gradeSchool: initialMember.gradeSchool || '',
        studentId: initialMember.studentId || '',
        avatarUrl: initialMember.avatarUrl || '',
        bio: initialMember.bio || '',
        achievements: initialMember.achievements || '',
        facebookUrl: initialMember.facebookUrl || '',
        tiktokUrl: initialMember.tiktokUrl || '',
        isPublic: initialMember.isPublic !== false,
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [initialMember, isOpen]);

  if (!isOpen) return null;

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, avatarUrl: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.fullName.trim()) return;
    onSave({
      id: initialMember?.id || `member-${Date.now()}`,
      ...form,
      fullName: form.fullName.trim(),
      gradeSchool: form.gradeSchool.trim(),
      studentId: form.studentId.trim(),
      avatarUrl: form.avatarUrl.trim(),
      bio: form.bio.trim(),
      achievements: form.achievements.trim(),
      facebookUrl: form.facebookUrl.trim(),
      tiktokUrl: form.tiktokUrl.trim(),
      isPublic: Boolean(form.isPublic),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Hộp thoại hồ sơ thành viên"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8"
      >
        <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-100 text-[#FF6B2C]">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                {initialMember ? 'Cập nhật hồ sơ thành viên' : 'Thêm thành viên mới vào tổ chức'}
              </h3>
              <p className="text-xs text-slate-500">
                Chế độ Ban Điều Hành • Nếu để trống ảnh, hệ thống tự dùng Logo IGNISIA
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nút gạt quyền riêng tư học sinh dưới 18 tuổi */}
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-orange-200/80 bg-orange-50/50 p-4">
            <div className="flex items-start gap-2.5">
              {form.isPublic ? (
                <Eye className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B2C]" />
              ) : (
                <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              )}
              <div>
                <p className="text-xs font-extrabold text-slate-900">
                  Công khai hồ sơ trên trang Tổ chức
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                  Bảo vệ quyền riêng tư học sinh dưới 18 tuổi: khi tắt, ảnh đại diện và tiểu sử chỉ
                  hiển thị trong nội bộ CLB. Mã số học sinh luôn được ẩn với khách ngoài.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={form.isPublic}
              onClick={() => setForm((prev) => ({ ...prev, isPublic: !prev.isPublic }))}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                form.isPublic ? 'bg-[#FF6B2C]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-200 ${
                  form.isPublic ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Xem trước khung ảnh đại diện */}
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:flex-row">
            <img
              src={form.avatarUrl || CLUB_CONFIG.logo}
              alt="Preview"
              onError={(e) => {
                e.currentTarget.src = CLUB_CONFIG.logo;
              }}
              className="h-20 w-20 shrink-0 rounded-2xl border-2 border-white object-cover shadow-md"
            />
            <div className="w-full space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Ảnh đại diện (Dán link ảnh hoặc tải ảnh từ máy)
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={form.avatarUrl}
                  onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
                  placeholder="https://... (để trống sẽ dùng Logo IGNISIA)"
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs outline-none focus:border-[#FF6B2C]"
                />
                <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2 text-xs font-bold text-[#FF6B2C] hover:bg-orange-100">
                  <ImagePlus className="h-4 w-4" />
                  <span>Chọn ảnh</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Họ và tên *</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="VD: Lê Minh"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#FF6B2C]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Mã số học sinh (chỉ hiện nội bộ)
              </label>
              <input
                type="text"
                value={form.studentId}
                onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                placeholder="VD: 250123"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#FF6B2C]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Ban trực thuộc</label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-[#FF6B2C]"
              >
                {DEPARTMENT_ORDER.filter((d) => d !== 'ALL').map((dept) => (
                  <option key={dept} value={dept}>
                    {DEPARTMENT_LABELS[dept] || dept}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Chức vụ (tự phân màu thẻ)
              </label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-[#FF6B2C]"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Lớp / Trường</label>
              <input
                type="text"
                value={form.gradeSchool}
                onChange={(e) => setForm({ ...form, gradeSchool: e.target.value })}
                placeholder="VD: 11 Toán"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#FF6B2C]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Link Facebook</label>
              <input
                type="url"
                value={form.facebookUrl}
                onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
                placeholder="https://www.facebook.com/..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#FF6B2C]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Mô tả bản thân / Vai trò trong CLB
            </label>
            <textarea
              rows={2}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Giới thiệu ngắn gọn về công việc, sở thích hoặc đóng góp của thành viên..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-[#FF6B2C]"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Award className="h-3.5 w-3.5 text-[#FF6B2C]" />
              <span>Thành tích / Dấu ấn nổi bật</span>
            </label>
            <textarea
              rows={2}
              value={form.achievements}
              onChange={(e) => setForm({ ...form, achievements: e.target.value })}
              placeholder="VD: Trưởng Web Developer, Giải thưởng học thuật, Đóng góp chiến dịch..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-[#FF6B2C]"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full bg-[#FF6B2C] px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-200 hover:bg-[#e85a1d]"
            >
              <Save className="h-4 w-4" />
              <span>Lưu thông tin</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}