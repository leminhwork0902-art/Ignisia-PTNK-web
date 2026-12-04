import React, { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';

export const POLICY_TABS = [
  { id: 'privacy', label: 'Chính sách quyền riêng tư' },
  { id: 'terms', label: 'Điều khoản sử dụng và minh bạch quỹ' },
  { id: 'deletion', label: 'Hướng dẫn ẩn danh và xóa dữ liệu' },
];

/**
 * Hộp thoại quy định dùng chung cho chân trang và thanh điều hướng bên.
 * Nội dung chỉ nằm ở đây để hai nơi không bao giờ lệch nhau.
 */
export default function PolicyDialog({
  activeTab,
  onTabChange,
  onClose,
  clubConfig = CLUB_CONFIG,
}) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      onClick={() => onClose()}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/60 p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="policy-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-line bg-white shadow-pop"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <div>
            <h3 id="policy-modal-title" className="text-base font-bold text-ink">
              Quy định, minh bạch và quyền dữ liệu cá nhân
            </h3>
            <p className="mt-0.5 text-xs text-ink-soft">{clubConfig.fullName}</p>
          </div>
          <button
            type="button"
            onClick={() => onClose()}
            className="rounded-md p-1.5 text-slate-400 transition-colors duration-150 hover:bg-slate-100 hover:text-ink"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex gap-5 overflow-x-auto border-b border-line px-6">
          {POLICY_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`shrink-0 border-b-2 py-3 text-xs font-semibold transition-colors duration-150 ${
                  active
                    ? 'border-ember text-ember'
                    : 'border-transparent text-ink-soft hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-ink-soft">
          {activeTab === 'privacy' && (
            <>
              <h4 className="text-sm font-bold text-ink">
                1. Mục đích thu thập và sử dụng thông tin
              </h4>
              <p>
                <strong>{clubConfig.name}</strong> chỉ thu thập thông tin cơ bản khi bạn
                tự đăng nhập bằng Google hoặc email (họ tên, địa chỉ email, ảnh đại diện công
                khai). Thông tin này dùng để xác thực thành viên câu lạc bộ và phân quyền trong
                không gian nội bộ.
              </p>
              <h4 className="text-sm font-bold text-ink">
                2. Dữ liệu sao kê giao dịch
              </h4>
              <p>
                Mục sao kê chỉ hiển thị tên người gửi và nội dung chuyển khoản do ngân hàng hoặc
                ví điện tử cung cấp, để mọi người đối chiếu được các khoản thu chi. Câu lạc bộ
                không thu thập số dư tài khoản cá nhân hay mật khẩu ngân hàng, và không bán dữ
                liệu cho bên thứ ba.
              </p>
              <h4 className="text-sm font-bold text-ink">3. Lưu trữ và bảo mật</h4>
              <p>
                Dữ liệu được lưu trên Supabase, truyền qua kết nối HTTPS và giới hạn quyền xem
                theo vai trò. Phiên đăng nhập trên trình duyệt được xóa khi bạn đăng xuất.
              </p>
            </>
          )}
          {activeTab === 'terms' && (
            <>
              <h4 className="text-sm font-bold text-ink">
                1. Nguyên tắc tiếp nhận và giải ngân quỹ
              </h4>
              <p>
                Các khoản đóng góp vào tài khoản chính thức{' '}
                <span className="font-mono font-semibold text-ink">
                  {clubConfig.fundAccount.accountNumber}
                </span>{' '}
                ({clubConfig.fundAccount.owner}) được ghi vào bảng sao kê công khai và dùng đúng
                mục đích của từng chiến dịch.
              </p>
              <h4 className="text-sm font-bold text-ink">
                2. Cú pháp chuyển khoản và xử lý chuyển nhầm
              </h4>
              <p>
                Khi chuyển khoản, bạn ghi mã chiến dịch vào nội dung, ví dụ{' '}
                <span className="font-mono font-semibold text-ember">
                  {clubConfig.fundAccount.defaultSyntax}
                </span>
                . Nếu không ghi mã, khoản đóng góp được tính vào Quỹ chung IGNISIA để hỗ trợ các
                dự án đang triển khai. Nếu chuyển nhầm, bạn nhắn Fanpage trong vòng 48 giờ kèm
                biên lai để câu lạc bộ đối soát và hoàn trả.
              </p>
              <h4 className="text-sm font-bold text-ink">3. Nghiệm thu và chứng từ</h4>
              <p>
                Khi một dự án kết thúc, Ban Điều Hành đăng hóa đơn giải ngân, ảnh trao tặng và
                thư cảm ơn ở trang chiến dịch tương ứng.
              </p>
            </>
          )}
          {activeTab === 'deletion' && (
            <>
              <h4 className="text-sm font-bold text-ink">
                1. Yêu cầu ẩn tên trên bảng sao kê
              </h4>
              <p>
                Nếu bạn muốn đóng góp ẩn danh hoặc ẩn họ tên trong lịch sử giao dịch công khai,
                hãy nhắn Fanpage chính thức của <strong>{clubConfig.name}</strong> kèm mã giao
                dịch và thời gian chuyển khoản. Ban Điều Hành sẽ đổi tên hiển thị thành{' '}
                <em>“Nhà hảo tâm ẩn danh”</em> trong vòng 24 giờ.
              </p>
              <h4 className="text-sm font-bold text-ink">
                2. Yêu cầu xóa tài khoản và dữ liệu cá nhân
              </h4>
              <p>
                Thành viên hoặc người dùng đã đăng ký bằng Google hoặc email có thể yêu cầu xóa
                hồ sơ đăng nhập bất cứ lúc nào, bằng cách nhắn Fanpage Facebook của câu lạc bộ.
                Dữ liệu định danh sẽ được gỡ trong vòng 48 giờ làm việc.
              </p>
              {clubConfig.socials?.facebook && (
                <div className="pt-2">
                  <a
                    href={clubConfig.socials.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md bg-ember px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-ember-hover"
                  >
                    <span>Nhắn Fanpage IGNISIA PTNK</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
