export const INITIAL_INTERNAL_ANNOUNCEMENTS = [
  {
    id: 'ann-1',
    title: 'Chào mừng thành viên IGNISIA PTNK Gen 4.0 đến với Không gian Nội bộ!',
    content:
      'Mọi đầu việc của các ban (Executive, Web Developer, HR-ER, Content, Logs, Design, Photography, PR) được cập nhật tập trung tại đây. Thành viên chủ động cập nhật tiến độ công việc trước deadline nhé!',
    author: 'Ban Điều Hành & Web Dev',
    department: 'ALL',
    createdAt: '2026-12-01',
    pinned: true,
  },
];

export const INITIAL_INTERNAL_TASKS = [
  {
    id: 'task-1',
    title: 'Hoàn thiện nội dung & hình ảnh chiến dịch gây quỹ đầu tiên của Gen 4.0',
    description:
      'Ban Content biên tập câu chuyện chiến dịch, Ban Design chuẩn bị ảnh bìa tỷ lệ 16:9 và Ban Web Dev đăng tải lên cổng thông tin.',
    department: 'CONTENT',
    assigneeName: 'Ban Nội dung & Ban Thiết kế',
    assigneeEmail: '',
    priority: 'high', // 'urgent' | 'high' | 'normal'
    status: 'in_progress', // 'todo' | 'in_progress' | 'review' | 'done'
    dueDate: '2026-12-10',
    docUrl: '',
    createdBy: 'Ban Điều Hành',
    updatedAt: '2026-12-01',
  },
  {
    id: 'task-2',
    title: 'Kiểm tra đồng bộ sao kê VietQR & chứng từ Google Sheets',
    description:
      'Đảm bảo mọi giao dịch thử nghiệm hiển thị chính xác mã cú pháp và link hóa đơn trên mục Sao kê công khai.',
    department: 'WEB DEVELOPER',
    assigneeName: 'Lê Minh & Huỳnh Ngọc Uy',
    assigneeEmail: '',
    priority: 'normal',
    status: 'done',
    dueDate: '2026-12-05',
    docUrl: '',
    createdBy: 'Lê Minh',
    updatedAt: '2026-12-01',
  },
];