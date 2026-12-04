import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Edit3,
  ExternalLink,
  EyeOff,
  GraduationCap,
  Hash,
  HeartHandshake,
  Plus,
  Search,
  Settings,
  Trash2,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { DEPARTMENT_ORDER, getRoleVisual } from '../data/orgMembers';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';

export default function AboutOrgPage({
  clubConfig = CLUB_CONFIG,
  members = [],
  isAdmin,
  isClubMember = false,
  onBackHome,
  onOpenDonate,
  onOpenClubSettings,
  onAddMember,
  onEditMember,
  onDeleteMember,
}) {
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [selectedRole, setSelectedRole] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const departmentCounts = useMemo(() => {
    const counts = { ALL: members.length };
    members.forEach((m) => {
      counts[m.department] = (counts[m.department] || 0) + 1;
    });
    return counts;
  }, [members]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members
      .filter((m) => {
        if (selectedDept !== 'ALL' && m.department !== selectedDept) return false;
        if (selectedRole !== 'ALL' && m.role !== selectedRole) return false;
        if (!q) return true;
        return (
          (m.fullName || '').toLowerCase().includes(q) ||
          (isClubMember && (m.studentId || '').toLowerCase().includes(q)) ||
          (m.gradeSchool || '').toLowerCase().includes(q) ||
          (m.department || '').toLowerCase().includes(q) ||
          (m.secondaryRole || '').toLowerCase().includes(q) ||
          (m.achievements || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => getRoleVisual(a.role).rankOrder - getRoleVisual(b.role).rankOrder);
  }, [members, selectedDept, selectedRole, searchQuery, isClubMember]);

  const fallbackLogoUrl = optimizeCloudinaryUrl(clubConfig.logo, 'f_auto,q_auto,w_240');

  return (
    <div id="ve-ignisia" className="min-h-screen bg-slate-50/60 pb-20">
      {/* Thanh điều hướng phụ đầu trang tổ chức */}
      <div className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <button
            onClick={onBackHome}
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:border-ember-200 hover:bg-ember-50 hover:text-ember"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại tổng quan</span>
          </button>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Tổng quan</span>
            <span>/</span>
            <span className="font-bold text-ember">
              Tổ chức và nhân sự {clubConfig.generation}
            </span>
          </div>
        </div>
      </div>

      {/* Hồ sơ Tổ chức IGNISIA PTNK */}
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="overflow-hidden rounded-lg border border-slate-200/80 bg-white">
          {/* Ảnh bìa thumbnail chính thức của CLB */}
          <div className="relative h-48 w-full overflow-hidden bg-ember sm:h-64 md:h-72">
            <img
              src={optimizeCloudinaryUrl(clubConfig.banner, 'f_auto,q_auto,w_1200')}
              alt={`Ảnh bìa ${clubConfig.fullName}`}
              width="1200"
              height="288"
              fetchpriority="high"
              decoding="async"
              className="h-full w-full object-cover object-center"
            />
          </div>

          {/* Phần nội dung & Logo nằm tách rời hoàn toàn trên nền trắng bên dưới ảnh bìa */}
          <div className="px-6 pt-6 pb-8 sm:px-10 sm:pt-7">
            <div className="flex flex-col justify-between gap-5 border-b border-slate-100 pb-6 md:flex-row md:items-center">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <img
                  src={fallbackLogoUrl}
                  alt={clubConfig.fullName}
                  width="112"
                  height="112"
                  decoding="async"
                  className="h-24 w-24 shrink-0 rounded-lg border border-slate-200/80 bg-white object-cover ring-2 ring-ember-100/80 sm:h-28 sm:w-28"
                />
                <div>
                  <p className="text-xs font-semibold text-ink-soft">
                    Tổ chức thiện nguyện học sinh PTNK
                    {clubConfig.generation ? `, ${clubConfig.generation}` : ''}
                  </p>
                  <h1 className="mt-1 text-xl font-bold leading-snug tracking-tight text-ink sm:text-2xl lg:text-3xl">
                    {clubConfig.fullName}
                  </h1>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2.5">
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={onOpenClubSettings}
                      className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-ember-200 hover:bg-ember-50 hover:text-ember"
                    >
                      <Settings className="h-4 w-4 text-ember" />
                      <span>Chỉnh sửa thông tin CLB</span>
                    </button>
                    <button
                      type="button"
                      onClick={onAddMember}
                      className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Thêm thành viên</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onOpenDonate(null)}
                  className="inline-flex items-center gap-2 rounded-md bg-ember px-5 py-2.5 text-xs font-bold text-white transition hover:bg-ember-hover"
                >
                  <HeartHandshake className="h-4 w-4" />
                  <span>Ủng hộ quỹ</span>
                </button>
              </div>
            </div>

            {/* Mô tả tổng quan & 3 giá trị cốt lõi */}
            <div className="mt-6 space-y-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <p className="text-sm leading-relaxed text-slate-600">{clubConfig.description}</p>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={onOpenClubSettings}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-ember-200 bg-ember-50/70 px-3 py-1.5 text-xs font-bold text-ember transition hover:bg-ember-100"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Sửa mô tả và ảnh bìa</span>
                  </button>
                )}
              </div>

              <dl className="grid grid-cols-1 divide-y divide-line border-y border-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                <div className="py-4 sm:px-5 sm:first:pl-0">
                  <dt className="text-sm font-semibold text-ink">
                    {clubConfig.aboutPillars?.missionTitle || `Sứ mệnh ${clubConfig.generation}`}
                  </dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                    {clubConfig.aboutPillars?.missionDesc ||
                      'Đưa học sinh Phổ thông Năng khiếu đến với các hoạt động thiện nguyện cụ thể, có người chịu trách nhiệm và có báo cáo.'}
                  </dd>
                </div>
                <div className="py-4 sm:px-5">
                  <dt className="text-sm font-semibold text-ink">
                    {clubConfig.aboutPillars?.transparencyTitle || 'Sao kê công khai'}
                  </dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                    {clubConfig.aboutPillars?.transparencyDesc ||
                      'Các khoản thu và chi được ghi vào Google Sheets của câu lạc bộ và hiển thị lại trên trang này.'}
                  </dd>
                </div>
                <div className="py-4 sm:px-5 sm:last:pr-0">
                  <dt className="text-sm font-semibold text-ink">
                    {clubConfig.aboutPillars?.structureTitle || 'Cơ cấu tổ chức'}
                  </dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                    {clubConfig.aboutPillars?.structureDesc ||
                      `Nhân sự ${clubConfig.generation} chia thành 8 ban: Executive, Web Developer, HR-ER, Content, Logs, Design, Photography và PR.`}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* Bộ lọc & Danh sách thành viên */}
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="rounded-lg border border-slate-200/80 bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Ban Điều Hành và thành viên {clubConfig.generation}
              </h2>
              <p className="text-xs text-slate-500">
                Hiển thị {filteredMembers.length} / {members.length} hồ sơ nhân sự
              </p>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isClubMember
                      ? 'Tìm tên, MSHS, lớp, thành tích...'
                      : 'Tìm tên, lớp, ban, thành tích...'
                  }
                  className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pr-4 pl-9 text-xs outline-none focus:border-ember focus:bg-white sm:w-64"
                />
              </div>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="rounded-md border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-ember"
              >
                <option value="ALL">Tất cả chức vụ</option>
                <option value="President">President (Chủ nhiệm)</option>
                <option value="Vice President">Vice President (Phó CN)</option>
                <option value="Head">Head (Trưởng ban)</option>
                <option value="Vice Head">Vice Head (Phó ban)</option>
                <option value="Member">Member (Thành viên)</option>
              </select>
            </div>
          </div>

          {/* Tabs lọc theo từng Ban */}
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {DEPARTMENT_ORDER.map((dept) => {
              const active = selectedDept === dept;
              return (
                <button
                  key={dept}
                  onClick={() => setSelectedDept(dept)}
                  className={`shrink-0 rounded-md px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-ember text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-ember-200 hover:bg-ember-50 hover:text-ember'
                  }`}
                >
                  {dept === 'ALL' ? 'Tất cả' : dept} ({departmentCounts[dept] || 0})
                </button>
              );
            })}
          </div>
        </div>

        {/* Lưới thẻ thành viên */}
        {filteredMembers.length === 0 ? (
          <div className="mt-6 rounded-lg border border-slate-200 bg-white p-12 text-center">
            <p className="text-sm font-bold text-slate-700">
              Không tìm thấy thành viên phù hợp với từ khóa "{searchQuery}".
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedDept('ALL');
                setSelectedRole('ALL');
              }}
              className="mt-3 rounded-md bg-ember-50 px-4 py-2 text-xs font-bold text-ember hover:bg-ember-100"
            >
              Xóa bộ lọc
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMembers.map((member) => {
              const visual = getRoleVisual(member.role);
              const avatarSrc = member.avatarUrl
                ? optimizeCloudinaryUrl(
                    member.avatarUrl,
                    'f_auto,q_auto,w_300,h_300,c_fill,g_face'
                  )
                : fallbackLogoUrl;

              return (
                <div
                  key={member.id}
                  className={`group relative flex flex-col overflow-hidden rounded-lg border bg-white transition ${visual.cardBorder}`}
                >
                  <div className={`h-1 w-full ${visual.topBar}`} />
                  <div className="flex flex-1 flex-col p-5">
                    {(isAdmin || (isClubMember && member.isPublic === false)) && (
                      <div className="mb-3 flex items-center justify-between gap-1.5">
                        {member.isPublic === false ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                            <EyeOff className="h-3 w-3" />
                            <span>Đang ẩn với khách ngoài</span>
                          </span>
                        ) : (
                          <span />
                        )}
                        {isAdmin && (
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => onEditMember(member)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-ember-200 hover:bg-ember-50 hover:text-ember"
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>Sửa</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteMember(member.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-wine-200 bg-wine-50 px-2.5 py-1 text-[11px] font-bold text-wine-600 hover:bg-wine-100"
                            >
                              <Trash2 className="h-3 w-3" />
                              <span>Xóa</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Khung ảnh + Tên + Chức vụ */}
                    <div className="flex items-start gap-3.5">
                      <img
                        src={avatarSrc}
                        alt={member.fullName}
                        width="64"
                        height="64"
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = fallbackLogoUrl;
                        }}
                        className={`h-16 w-16 shrink-0 rounded-lg bg-ember-50 object-cover ring-2 ${visual.avatarRing}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1">
                          <span
                            className={`inline-block rounded-md border px-2.5 py-0.5 text-[10px] font-bold ${visual.badge}`}
                          >
                            {visual.label}
                          </span>
                          {member.secondaryRole && (
                            <span className="inline-block rounded-md border border-moss-200 bg-moss-50 px-2 py-0.5 text-[10px] font-bold text-moss-700">
                              + {member.secondaryRole}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1.5 truncate text-base font-bold text-slate-900">
                          {member.fullName}
                        </h3>
                        <p className="text-[11px] font-bold text-ember">{member.department}</p>
                      </div>
                    </div>

                    {/* Lớp & Mã số học sinh (MSHS chỉ hiện cho thành viên nội bộ) */}
                    <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-slate-600">
                      {member.gradeSchool && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold">
                          <GraduationCap className="h-3.5 w-3.5 text-slate-500" />
                          {member.gradeSchool}
                        </span>
                      )}
                      {isClubMember && member.studentId && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold">
                          <Hash className="h-3.5 w-3.5 text-slate-500" />
                          MSHS: {member.studentId}
                        </span>
                      )}
                    </div>

                    {/* Mô tả cá nhân */}
                    <p className="mt-3 text-xs leading-relaxed text-slate-600">
                      {member.bio ||
                        `Thành viên tích cực thuộc ban ${member.department} của Câu lạc bộ Thiện nguyện IGNISIA PTNK ${clubConfig.generation}.`}
                    </p>

                    {/* Khung thành tích */}
                    <div className="mt-3 rounded-lg border border-ember-100/80 bg-ember-50/50 p-3">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800">
                        <Award className="h-3.5 w-3.5 text-ember" />
                        <span>Thành tích &amp; Đóng góp</span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                        {member.achievements ||
                          `Đồng hành cùng các chiến dịch gây quỹ và hoạt động cộng đồng của IGNISIA PTNK ${clubConfig.generation}.`}
                      </p>
                    </div>

                    {/* Liên kết mạng xã hội */}
                    <div className="mt-auto flex items-center gap-2 pt-4">
                      {member.facebookUrl ? (
                        <a
                          href={member.facebookUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-ember-200 hover:bg-ember-50 hover:text-ember"
                        >
                          <span>Facebook</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          IGNISIA PTNK {clubConfig.generation}
                        </span>
                      )}
                      {member.tiktokUrl && (
                        <a
                          href={member.tiktokUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-ember-200 hover:bg-ember-50 hover:text-ember"
                        >
                          <span>TikTok</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}