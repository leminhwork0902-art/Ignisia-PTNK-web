import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Edit3,
  ExternalLink,
  EyeOff,
  Flame,
  GraduationCap,
  Hash,
  HeartHandshake,
  Lock,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { DEPARTMENT_ORDER, getRoleVisual } from '../data/orgMembers';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';

import { foldText } from '../lib/searchText';
import { safeUrl } from '../lib/safeUrl';
import { goToProfile } from '../lib/profileApi';
import { useTr } from '../lib/tr';
import ClubImpact from './ClubImpact';
import { useEditAccess } from '../lib/editAccess';

export default function AboutOrgPage({
  clubConfig = CLUB_CONFIG,
  members = [],
  isClubMember = false,
  focusMemberId = null,
  onFocusDone,
  onBackHome,
  onOpenDonate,
  onOpenClubSettings,
  onAddMember,
  onEditMember,
  onDeleteMember,
  campaigns = [],
  stats,
  onSelectCampaign,
  onNavigatePage,
}) {
  const tr = useTr();
  const { mode } = useEditAccess();
  const memberMode = mode('member'); // thêm / sửa thẻ nhân sự
  const memberDeleteMode = mode('member_delete');
  const settingsMode = mode('settings');
  const showMemberTools = memberMode !== 'hidden';
  const showSettings = settingsMode !== 'hidden';
  const [flashId, setFlashId] = useState(null);
  const lockedTitle = tr('Chỉ Ban điều hành được sửa', 'Only the Executive Board can edit', '仅执行委员会可编辑');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [selectedRole, setSelectedRole] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);

  const departmentCounts = useMemo(() => {
    const counts = { ALL: members.length };
    members.forEach((m) => {
      counts[m.department] = (counts[m.department] || 0) + 1;
    });
    return counts;
  }, [members]);

  const filteredMembers = useMemo(() => {
    const q = foldText(deferredSearch);
    return members
      .filter((m) => {
        if (selectedDept !== 'ALL' && m.department !== selectedDept) return false;
        if (selectedRole !== 'ALL' && m.role !== selectedRole) return false;
        if (!q) return true;
        return (
          foldText(m.fullName).includes(q) ||
          (isClubMember && foldText(m.studentId).includes(q)) ||
          foldText(m.gradeSchool).includes(q) ||
          foldText(m.department).includes(q) ||
          foldText(m.secondaryRole).includes(q) ||
          foldText(m.achievements).includes(q)
        );
      })
      .sort((a, b) => getRoleVisual(a.role).rankOrder - getRoleVisual(b.role).rankOrder);
  }, [members, selectedDept, selectedRole, deferredSearch, isClubMember]);

  const fallbackLogoUrl = optimizeCloudinaryUrl(clubConfig.logo, 'f_auto,q_auto,w_240');

  // Từ tìm kiếm / liên kết: bỏ bộ lọc, cuộn tới thẻ thành viên rồi làm nổi bật vài giây.
  useEffect(() => {
    if (!focusMemberId) return undefined;
    setSelectedDept('ALL');
    setSelectedRole('ALL');
    setSearchQuery('');
    setFlashId(focusMemberId);
    const t1 = setTimeout(() => {
      document.getElementById(`member-${focusMemberId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
    const t2 = setTimeout(() => setFlashId(null), 3200);
    onFocusDone?.();
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusMemberId]);

  return (
    <div id="ve-ignisia" className="min-h-screen bg-slate-50/60 pb-20">
      {/* Thanh điều hướng phụ đầu trang tổ chức */}
      <div className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <button
            onClick={onBackHome}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-brand"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại Tổng quan</span>
          </button>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Tổng quan</span>
            <span>/</span>
            <span className="font-bold text-brand">
              Tổ chức &amp; Nhân sự {clubConfig.generation}
            </span>
          </div>
        </div>
      </div>

      {/* Hồ sơ Tổ chức IGNISIA PTNK */}
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
          {/* Ảnh bìa thumbnail chính thức của CLB */}
          <div className="relative h-48 w-full overflow-hidden bg-brand sm:h-64 md:h-72">
            <img
              src={optimizeCloudinaryUrl(clubConfig.banner, 'f_auto,q_auto,w_1200')}
              alt={`Ảnh bìa ${clubConfig.fullName}`}
              width="1200"
              height="288"
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover object-center"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/20 to-transparent" />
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
                  className="h-24 w-24 shrink-0 rounded-3xl border border-slate-200/80 bg-white object-cover shadow-md ring-2 ring-orange-100/80 sm:h-28 sm:w-28"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-[11px] font-bold text-brand">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Tổ chức thiện nguyện học sinh PTNK</span>
                    </span>
                    {clubConfig.generation && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-extrabold text-amber-800">
                        <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-600" />
                        <span>{clubConfig.generation}</span>
                      </span>
                    )}
                  </div>
                  <h1 className="mt-2 flex flex-wrap items-center gap-2 text-xl font-extrabold leading-snug text-slate-900 sm:text-2xl lg:text-3xl">
                    <span>{clubConfig.fullName}</span>
                    <CheckCircle2 className="h-6 w-6 shrink-0 fill-brand text-white" />
                  </h1>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2.5">
                {showSettings && (
                  <button
                    type="button"
                    onClick={onOpenClubSettings}
                    title={settingsMode === 'locked' ? lockedTitle : undefined}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-bold shadow-xs transition ${
                      settingsMode === 'locked'
                        ? 'border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-orange-200 hover:bg-orange-50 hover:text-brand'
                    }`}
                  >
                    {settingsMode === 'locked' ? <Lock className="h-4 w-4" /> : <Settings className="h-4 w-4 text-brand" />}
                    <span>{tr('Chỉnh sửa thông tin CLB', 'Edit club information', '编辑社团信息')}</span>
                  </button>
                )}
                {showMemberTools && (
                  <button
                    type="button"
                    onClick={onAddMember}
                    title={memberMode === 'locked' ? lockedTitle : undefined}
                    className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold shadow-sm transition ${
                      memberMode === 'locked'
                        ? 'border border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {memberMode === 'locked' ? <Lock className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    <span>
                      {memberMode === 'propose'
                        ? tr('Đề xuất thêm thành viên', 'Propose a new member', '提议添加成员')
                        : tr('Thêm thành viên', 'Add a member', '添加成员')}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenDonate(null)}
                  className="inline-flex items-center gap-2 rounded-full bg-orange-700 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-200 transition hover:bg-orange-800"
                >
                  <HeartHandshake className="h-4 w-4" />
                  <span>Đồng hành &amp; Ủng hộ quỹ</span>
                </button>
              </div>
            </div>

            {/* Mô tả tổng quan & 3 giá trị cốt lõi */}
            <div className="mt-6 space-y-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <p className="text-sm leading-relaxed text-slate-600">{clubConfig.description}</p>
                {showSettings && (
                  <button
                    type="button"
                    onClick={onOpenClubSettings}
                    title={settingsMode === 'locked' ? lockedTitle : undefined}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      settingsMode === 'locked'
                        ? 'border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
                        : 'border-orange-200 bg-orange-50/70 text-brand hover:bg-orange-100'
                    }`}
                  >
                    {settingsMode === 'locked' ? <Lock className="h-3.5 w-3.5" /> : <Edit3 className="h-3.5 w-3.5" />}
                    <span>{tr('Sửa mô tả & ảnh bìa', 'Edit description & cover', '编辑简介与封面')}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <Flame className="h-4 w-4 text-brand" />
                    <span>
                      {clubConfig.aboutPillars?.missionTitle || `Sứ mệnh ${clubConfig.generation}`}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {clubConfig.aboutPillars?.missionDesc ||
                      'Đưa học sinh Phổ thông Năng khiếu đến với các hoạt động thiện nguyện cụ thể, có người chịu trách nhiệm và có báo cáo sau mỗi chuyến đi.'}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <ShieldCheck className="h-4 w-4 text-brand" />
                    <span>{clubConfig.aboutPillars?.transparencyTitle || 'Sao kê công khai'}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {clubConfig.aboutPillars?.transparencyDesc ||
                      'Các khoản thu và chi được ghi vào Google Sheets của câu lạc bộ, rồi cập nhật lên website mỗi 15 phút.'}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <Users className="h-4 w-4 text-brand" />
                    <span>{clubConfig.aboutPillars?.structureTitle || 'Cơ cấu tổ chức'}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {clubConfig.aboutPillars?.structureDesc ||
                      `Nhân sự ${clubConfig.generation} chia thành 8 ban: Executive, Web Developer, HR-ER, Content, Logs, Design, Photography và PR.`}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ClubImpact campaigns={campaigns} stats={stats} onSelectCampaign={onSelectCampaign} onNavigatePage={onNavigatePage} />

      {/* Bộ lọc & Danh sách thành viên */}
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                Ban Điều Hành &amp; Thành viên {clubConfig.generation}
              </h2>
              <p className="text-xs text-slate-500">
                Hiển thị {filteredMembers.length} / {members.length} hồ sơ nhân sự
              </p>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label={tr('Tìm thành viên theo tên, lớp, ban hoặc thành tích', 'Search members by name, class, team or achievements', '按姓名、班级、部门或成就搜索成员')}
                  placeholder={
                    isClubMember
                      ? 'Tìm tên, MSHS, lớp, thành tích...'
                      : 'Tìm tên, lớp, ban, thành tích...'
                  }
                  className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pr-4 pl-9 text-xs outline-none focus:border-brand focus:bg-white sm:w-64"
                />
              </div>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-brand"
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
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-orange-700 text-white shadow-sm shadow-orange-200'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-brand'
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
          <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-12 text-center">
            <p className="text-sm font-bold text-slate-700">
              Không tìm thấy thành viên phù hợp với từ khóa "{searchQuery}".
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedDept('ALL');
                setSelectedRole('ALL');
              }}
              className="mt-3 rounded-full bg-orange-50 px-4 py-2 text-xs font-bold text-brand hover:bg-orange-100"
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
                  id={`member-${member.id}`}
                  className={`group relative flex flex-col overflow-hidden rounded-3xl border bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${visual.cardBorder} ${
                    flashId === member.id ? 'ring-4 ring-brand/50' : ''
                  }`}
                >
                  <div className={`h-2 w-full ${visual.topBar}`} />
                  <div className="flex flex-1 flex-col p-5">
                    {(showMemberTools || (isClubMember && member.isPublic === false)) && (
                      <div className="mb-3 flex items-center justify-between gap-1.5">
                        {member.isPublic === false ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                            <EyeOff className="h-3 w-3" />
                            <span>Đang ẩn với khách ngoài</span>
                          </span>
                        ) : (
                          <span />
                        )}
                        {showMemberTools && (
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => onEditMember(member)}
                              title={memberMode === 'locked' ? lockedTitle : undefined}
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                                memberMode === 'locked'
                                  ? 'border-slate-200 bg-slate-100 text-slate-500'
                                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-orange-200 hover:bg-orange-50 hover:text-brand'
                              }`}
                            >
                              {memberMode === 'locked' ? <Lock className="h-3 w-3" /> : <Edit3 className="h-3 w-3" />}
                              <span>{memberMode === 'propose' ? tr('Đề xuất sửa', 'Propose edit', '提议修改') : tr('Sửa', 'Edit', '编辑')}</span>
                            </button>
                            {memberDeleteMode !== 'hidden' && (
                              <button
                                type="button"
                                onClick={() => onDeleteMember(member.id)}
                                title={memberDeleteMode === 'locked' ? lockedTitle : undefined}
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                                  memberDeleteMode === 'locked'
                                    ? 'border-slate-200 bg-slate-100 text-slate-500'
                                    : 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                                }`}
                              >
                                {memberDeleteMode === 'locked' ? <Lock className="h-3 w-3" /> : <Trash2 className="h-3 w-3" />}
                                <span>{tr('Xóa', 'Delete', '删除')}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Khung ảnh + Tên + Chức vụ */}
                    <div className="flex items-start gap-3.5">
                      {(() => {
                        const img = (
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
                            className={`h-16 w-16 shrink-0 rounded-2xl bg-orange-50 object-cover ring-2 ${visual.avatarRing}`}
                          />
                        );
                        return member.username ? (
                          <button
                            type="button"
                            onClick={() => goToProfile(member.username)}
                            title={tr('Xem trang cá nhân', 'View profile', '查看个人主页')}
                            aria-label={tr('Xem trang cá nhân của', 'View the profile of', '查看个人主页：') + ' ' + member.fullName}
                            className="shrink-0 rounded-2xl outline-none transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand"
                          >
                            {img}
                          </button>
                        ) : (
                          img
                        );
                      })()}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${visual.badge}`}
                          >
                            {visual.label}
                          </span>
                          {member.secondaryRole && (
                            <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              + {member.secondaryRole}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1.5 truncate text-base font-extrabold text-slate-900">
                          {member.username ? (
                            <button
                              type="button"
                              onClick={() => goToProfile(member.username)}
                              className="max-w-full truncate text-left hover:text-brand hover:underline"
                            >
                              {member.fullName}
                            </button>
                          ) : (
                            member.fullName
                          )}
                        </h3>
                        <p className="text-[11px] font-bold text-brand">{member.department}</p>
                        {member.isMasked ? (
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {tr('Bạn này chưa công khai tên', 'This member keeps their name private', '该成员暂未公开姓名')}
                          </p>
                        ) : null}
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
                    <div className="mt-3 rounded-2xl border border-orange-100/80 bg-orange-50/50 p-3">
                      <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-800">
                        <Award className="h-3.5 w-3.5 text-brand" />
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
                          href={safeUrl(member.facebookUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-brand"
                        >
                          <span>Facebook</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-[11px] text-slate-500">
                          IGNISIA PTNK {clubConfig.generation}
                        </span>
                      )}
                      {member.tiktokUrl && (
                        <a
                          href={safeUrl(member.tiktokUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-brand"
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