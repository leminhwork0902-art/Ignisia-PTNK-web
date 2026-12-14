// Hằng số dùng chung cho phần "Pháp lý & Quyền dữ liệu" (nội dung ở vi.js, en.js, zh.js trong cùng thư mục).

/** Đổi chuỗi này khi nội dung thay đổi đáng kể. Được ghi kèm tài khoản mới lúc đăng ký. */
export const LEGAL_VERSION = '2026-12c';

export const LEGAL_UPDATED = {
  vi: 'tháng 12/2026',
  en: 'December 2026',
  zh: '2026年12月',
};

/**
 * Cam kết xử lý yêu cầu của CLB, tính theo NGÀY LÀM VIỆC. Sửa số ở đây là đổi cả 3 ngôn ngữ.
 * Luật cho phép lâu hơn (xem phần "Quyền của bạn"), đây là mức CLB tự cam kết nhanh hơn.
 */
export const LEGAL_SLA = {
  replyDays: 2, // phản hồi yêu cầu (luật yêu cầu trong 02 ngày làm việc)
  anonymizeDays: 3, // ẩn tên người gửi trên sao kê
  deleteDays: 7, // xóa tài khoản và dữ liệu cá nhân
  wrongTransferDays: 7, // đối soát và hoàn trả khoản chuyển nhầm
};

export const LEGAL_TAB_IDS = ['summary', 'privacy', 'rights', 'minors', 'terms', 'faq'];