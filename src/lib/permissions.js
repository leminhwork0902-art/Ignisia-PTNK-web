// Phân quyền giao diện của IGNISIA PTNK: MỘT chỗ duy nhất quyết định ai thấy / làm được gì.
// Quyền thật vẫn do cơ sở dữ liệu giữ (RLS trong supabase/*.sql). Giao diện chỉ ẩn / khóa nút cho khớp.
//
//   guest   Khách chưa đăng nhập
//   user    Có tài khoản nhưng chưa thuộc CLB (bình luận, thả tim, hồ sơ, điểm, đăng ký hỗ trợ)
//   member  Thành viên CLB (vào Nội bộ, nộp bài, đề xuất hoạt động / bài viết / ảnh hậu trường)
//   lead    Trưởng / Phó ban không thuộc Ban điều hành (sửa nội dung web bằng cách GỬI ĐỀ XUẤT)
//   admin   Ban điều hành + Dev: email nằm trong danh sách quản trị (sửa trực tiếp, duyệt đề xuất)
import { checkIsAdminEmail } from './supabaseClient';

export const TIER = {
  GUEST: 'guest',
  USER: 'user',
  MEMBER: 'member',
  LEAD: 'lead',
  ADMIN: 'admin',
};

/**
 * `scope` (tùy chọn) là kết quả hỏi máy chủ (xem lib/editScope.js): Ban Điều hành / Ban Dev, tính cả ban PHỤ.
 * Không có scope (chưa chạy dot-10.sql, lỗi mạng) thì cách tính cũ giữ nguyên.
 */
export function computeTier(currentUser, accessInfo, clubConfig, scope = null) {
  if (!currentUser?.email) return TIER.GUEST;
  if (checkIsAdminEmail(currentUser.email, clubConfig?.adminEmails)) return TIER.ADMIN;
  if (scope && (scope.orgEditor || scope.legacy)) return TIER.ADMIN;
  if (accessInfo?.isClubMember) return (accessInfo.isManager || scope?.lead) ? TIER.LEAD : TIER.MEMBER;
  if (scope?.lead) return TIER.LEAD;
  if (scope?.member) return TIER.MEMBER;
  return TIER.USER;
}

// Các loại thao tác chỉnh sửa trên website.
//  - PROPOSABLE: có thể gửi đề xuất cho Ban điều hành duyệt (Trưởng/Phó ban gửi được tất cả loại này).
//  - MEMBER_PROPOSE: thành viên thường cũng được gửi đề xuất (hoạt động mới, ảnh hậu trường, bài "Tin từ CLB").
export const EDIT_KINDS = {
  campaign: { proposable: true },
  campaign_delete: { proposable: true },
  schedule: { proposable: true, memberPropose: true },
  schedule_edit: { proposable: true }, // sửa hoạt động đã có: thành viên thường chỉ xem, Trưởng/Phó ban gửi đề xuất
  schedule_delete: { proposable: true },
  hub: { proposable: true },
  hub_delete: { proposable: true },
  member: { proposable: true },
  member_delete: { proposable: true },
  campaign_photo: { proposable: true, memberPropose: true },
  social_post: { proposable: true, memberPropose: true },
  site_content: { proposable: true },
  social_embed: { proposable: false },
  settings: { proposable: false },
  access: { proposable: false },
};

/**
 * @returns {'direct'|'propose'|'locked'|'hidden'}
 *  direct  sửa và lưu ngay
 *  propose mở trình soạn thảo, khi lưu thì gửi đề xuất chờ Ban điều hành duyệt
 *  locked  nút vẫn hiện (có ổ khóa) nhưng bấm vào chỉ hiện thông báo
 *  hidden  không hiện nút
 */
export function editModeFor(tier, kind) {
  const meta = EDIT_KINDS[kind] || { proposable: false };
  if (tier === TIER.ADMIN) return 'direct';
  if (tier === TIER.LEAD) return meta.proposable ? 'propose' : 'locked';
  if (tier === TIER.MEMBER) return meta.memberPropose ? 'propose' : 'locked';
  return 'hidden';
}

export function tierRank(tier) {
  return { guest: 0, user: 1, member: 2, lead: 3, admin: 4 }[tier] ?? 0;
}

export function tierLabel(tier, tr) {
  switch (tier) {
    case TIER.ADMIN:
      return tr('Ban điều hành / Dev', 'Executive Board / Dev', '执行委员会 / 开发组');
    case TIER.LEAD:
      return tr('Trưởng / Phó ban', 'Department head', '部门负责人');
    case TIER.MEMBER:
      return tr('Thành viên CLB', 'Club member', '社团成员');
    case TIER.USER:
      return tr('Thành viên tài khoản', 'Account holder', '注册用户');
    default:
      return tr('Khách', 'Guest', '访客');
  }
}

/** Thông báo hiện ra khi bấm vào nút đang bị khóa. */
export function lockedMessage(tier, kind, tr) {
  if (EDIT_KINDS[kind]?.proposable && tier === TIER.MEMBER) {
    return tr(
      'Mục này chỉ Ban điều hành và Ban Dev được sửa trực tiếp. Nếu bạn thấy cần chỉnh, hãy nhắn Trưởng ban của mình để gửi đề xuất.',
      'Only the Executive Board and the Dev team can edit this directly. If something needs changing, ask your department head to send a proposal.',
      '此内容只有执行委员会和开发组可以直接修改。如需调整，请联系你所在部门的负责人提交提案。'
    );
  }
  return tr(
    'Mục này chỉ Ban điều hành và Ban Dev được sửa. Bạn vẫn xem được đầy đủ thông tin.',
    'Only the Executive Board and the Dev team can edit this. You can still view everything.',
    '此内容仅执行委员会和开发组可以修改，你仍可查看全部信息。'
  );
}

/** Câu thông báo sau khi gửi đề xuất thành công. */
export function proposalSentMessage(tr) {
  return tr(
    'Đã gửi đề xuất. Ban điều hành sẽ xem và phản hồi, bạn sẽ thấy kết quả trong chuông thông báo.',
    'Proposal sent. The Executive Board will review it and you will see the result in the notification bell.',
    '提案已提交。执行委员会会审核，结果会显示在通知铃铛中。'
  );
}

/**
 * Trưởng/Phó ban thuộc EXECUTIVE hoặc WEB DEVELOPER nhưng CHƯA có trong danh sách quản trị
 * sẽ chỉ có quyền "đề xuất". Dùng để nhắc ở phần Cài đặt truy cập.
 */
export function needsAdminListWarning(accessInfo, tier) {
  if (tier === TIER.ADMIN) return false;
  const dept = String(accessInfo?.department || '').toUpperCase();
  return Boolean(accessInfo?.isManager && (dept === 'EXECUTIVE' || dept === 'WEB DEVELOPER'));
}