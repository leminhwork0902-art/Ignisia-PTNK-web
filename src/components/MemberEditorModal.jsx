import React, { useEffect, useState } from 'react';
import { Award, Eye, EyeOff, ImagePlus, Loader2, Mail, Save, Send, UserPlus, X } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { DEPARTMENT_LABELS, DEPARTMENT_ORDER, ROLE_OPTIONS } from '../data/orgMembers';
import { useEscapeKey } from '../lib/useEscapeKey';
import { useTr } from '../lib/tr';
import { uploadOneImage } from '../lib/socialUpload';
import { uploadErrorMessage } from '../lib/cloudinary';
import { noticeDialog } from '../lib/dialog';

const EMPTY_FORM = {
  fullName: '',
  department: 'WEB DEVELOPER',
  secondaryDepartment: '',
  role: 'Member',
  gradeSchool: '',
  studentId: '',
  email: '',
  avatarUrl: '',
  bio: '',
  achievements: '',
  facebookUrl: '',
  tiktokUrl: '',
  isPublic: true,
};

export default function MemberEditorModal({ isOpen, initialMember, canEditEmail = false, proposeMode = false, onClose, onSave }) {
  useEscapeKey(onClose);
  const tr = useTr();
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (initialMember) {
      setForm({
        fullName: initialMember.fullName || '',
        department: initialMember.department || 'HR-ER',
        secondaryDepartment: initialMember.secondaryDepartment || '',
        role: initialMember.role || 'Member',
        gradeSchool: initialMember.gradeSchool || '',
        studentId: initialMember.studentId || '',
        email: initialMember.email || '',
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

  // Ảnh được tải lên Cloudinary và chỉ lưu đường link. Lưu thẳng ảnh vào bảng sẽ làm trang tải rất chậm.
  const handleImageUpload = async (e) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadOneImage(file);
      setForm((prev) => ({ ...prev, avatarUrl: url }));
    } catch (err) {
      noticeDialog({ message: uploadErrorMessage(err, tr), tone: 'warning' });
    } finally {
      setUploading(false);
      input.value = '';
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.fullName.trim()) return;
    const payload = {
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
    };
    // Email chỉ Ban điều hành được nhập; người khác không gửi trường này để không ghi đè.
    if (canEditEmail) payload.email = form.email.trim().toLowerCase();
    else delete payload.email;
    onSave(payload);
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
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-100 text-brand">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                {initialMember
                  ? tr('Cập nhật hồ sơ thành viên', 'Update member profile', '更新成员资料')
                  : tr('Thêm thành viên mới vào tổ chức', 'Add a new member to the organisation', '向组织添加新成员')}
              </h3>
              <p className="text-xs text-slate-500">
                {proposeMode
                  ? tr('Chế độ đề xuất', 'Proposal mode', '提案模式')
                  : tr('Chế độ Ban Điều Hành', 'Executive Board mode', '执行委员会模式')}
                {' • '}
                {tr('Nếu để trống ảnh, hệ thống tự dùng Logo IGNISIA', 'If you leave the photo empty, the IGNISIA logo is used', '如果不上传照片，将使用 IGNISIA 标志')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {proposeMode && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
              <Send className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                {tr(
                  'Bạn đang gửi đề xuất. Thay đổi này chỉ hiện lên website sau khi Ban điều hành duyệt, và bạn sẽ nhận kết quả trong chuông thông báo.',
                  'You are sending a proposal. This change only goes live after the Executive Board approves it, and you will get the result in the notification bell.',
                  '你正在提交提案。此修改经执行委员会批准后才会显示在网站上，结果会通过通知铃铛告知你。'
                )}
              </p>
            </div>
          )}

          {/* Nút gạt quyền riêng tư học sinh dưới 18 tuổi */}
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-orange-200/80 bg-orange-50/50 p-4">
            <div className="flex items-start gap-2.5">
              {form.isPublic ? (
                <Eye className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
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
              aria-label="Công khai"
              aria-checked={form.isPublic}
              onClick={() => setForm((prev) => ({ ...prev, isPublic: !prev.isPublic }))}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                form.isPublic ? 'bg-brand' : 'bg-slate-300'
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
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs outline-none focus:border-brand"
                />
                <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2 text-xs font-bold text-brand hover:bg-orange-100">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                  <span>{uploading ? tr('Đang tải ảnh...', 'Uploading...', '上传中…') : tr('Chọn ảnh', 'Choose photo', '选择照片')}</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} disabled={uploading} className="hidden" />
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
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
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
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Ban trực thuộc</label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-brand"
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
                {tr('Ban phụ (nếu có)', 'Second department (if any)', '兼任部门（如有）')}
              </label>
              <select
                value={form.secondaryDepartment}
                onChange={(e) => setForm({ ...form, secondaryDepartment: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-brand"
              >
                <option value="">{tr('Không có', 'None', '无')}</option>
                {DEPARTMENT_ORDER.filter((d) => d !== 'ALL' && d !== form.department).map((dept) => (
                  <option key={dept} value={dept}>
                    {DEPARTMENT_LABELS[dept] || dept}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] leading-snug text-slate-500">
                {tr(
                  'Thuộc Ban Điều hành hoặc Ban Dev (kể cả làm ban phụ) thì được sửa mọi nội dung web.',
                  'Being in the Executive Board or Dev team (even as a second department) allows editing all web content.',
                  '属于执行委员会或开发组（即使是兼任）即可编辑网站的全部内容。'
                )}
              </p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Chức vụ (tự phân màu thẻ)
              </label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-brand"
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
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Link Facebook</label>
              <input
                type="url"
                value={form.facebookUrl}
                onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
                placeholder="https://www.facebook.com/..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-brand"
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
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
            />
          </div>

          {canEditEmail && (
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Mail className="h-3.5 w-3.5 text-brand" />
                <span>{tr('Email đăng nhập của thành viên (riêng tư)', 'Member’s sign-in email (private)', '成员登录邮箱（不公开）')}</span>
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="ten@gmail.com"
                autoComplete="off"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                {tr(
                  'Email này nối thẻ nhân sự với tài khoản, để ảnh và trang cá nhân của họ hiện đúng ở trang Về chúng tôi. Chỉ Ban điều hành nhìn thấy.',
                  'This email links the member card to their account so their photo and profile show correctly on the About page. Only the Executive Board can see it.',
                  '该邮箱用于把成员资料与账号关联，使其头像和主页在“关于我们”页面正确显示。仅执行委员会可见。'
                )}
              </p>
            </div>
          )}

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Award className="h-3.5 w-3.5 text-brand" />
              <span>Thành tích / Dấu ấn nổi bật</span>
            </label>
            <textarea
              rows={2}
              value={form.achievements}
              onChange={(e) => setForm({ ...form, achievements: e.target.value })}
              placeholder="VD: Trưởng Web Developer, Giải thưởng học thuật, Đóng góp chiến dịch..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand"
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
              disabled={uploading}
              className="inline-flex items-center gap-2 rounded-full bg-orange-700 px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-200 hover:bg-orange-800 disabled:opacity-60"
            >
              {proposeMode ? <Send className="h-4 w-4" /> : <Save className="h-4 w-4" />}
              <span>{proposeMode ? tr('Gửi đề xuất', 'Send proposal', '提交提案') : tr('Lưu thông tin', 'Save', '保存')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}