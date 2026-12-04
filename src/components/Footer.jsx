import React, { useState } from 'react';
import {
  ExternalLink,
  FileText,
  Flame,
  HeartHandshake,
  Lock,
  ShieldCheck,
  UserX,
  X,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { getVnYear } from '../lib/time';

import { safeUrl } from '../lib/safeUrl';
import { useEscapeKey } from '../lib/useEscapeKey';
import { FacebookIcon, FooterContactLinks, TikTokIcon } from './SocialIcons';
export default function Footer({ clubConfig = CLUB_CONFIG, onNavigatePage }) {
  const [policyModalTab, setPolicyModalTab] = useState(null);
  useEscapeKey(() => setPolicyModalTab(null), Boolean(policyModalTab));

  const handleNav = (e, page) => {
    e.preventDefault();
    if (onNavigatePage) onNavigatePage(page);
  };

  return (
    <>
      <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex items-center gap-3">
                <img
                  src={optimizeCloudinaryUrl(clubConfig.logo, 'f_auto,q_auto,w_120')}
                  alt={`Logo ${clubConfig.name}`}
                  width="44"
                  height="44"
                  loading="lazy"
                  decoding="async"
                  className="h-11 w-11 rounded-2xl object-cover ring-2 ring-[#FF6B2C]"
                />
                <div>
                  <p className="text-lg font-extrabold text-white">
                    {clubConfig.name}{' '}
                    <span className="text-xs font-bold text-[#FF6B2C]">
                      {clubConfig.generation}
                    </span>
                  </p>
                  <p className="text-xs text-slate-400">{clubConfig.slogan}</p>
                </div>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-slate-400">
                {clubConfig.description}
              </p>
            </div>

            <div className="md:col-span-3">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
                Điều hướng nhanh
              </h2>
              <ul className="mt-3 space-y-2 text-xs">
                <li>
                  <a href="/" onClick={(e) => handleNav(e, 'home')} className="hover:text-[#FF6B2C]">
                    Tổng quan
                  </a>
                </li>
                <li>
                  <a
                    href="/chien-dich"
                    onClick={(e) => handleNav(e, 'campaigns')}
                    className="hover:text-[#FF6B2C]"
                  >
                    Chiến dịch &amp; Lịch hoạt động
                  </a>
                </li>
                <li>
                  <a
                    href="/ban-do-thien-nguyen"
                    onClick={(e) => handleNav(e, 'map')}
                    className="hover:text-[#FF6B2C]"
                  >
                    Bản đồ thiện nguyện
                  </a>
                </li>
                <li>
                  <a
                    href="/sao-ke"
                    onClick={(e) => handleNav(e, 'statement')}
                    className="hover:text-[#FF6B2C]"
                  >
                    Sao kê thu chi
                  </a>
                </li>
                <li>
                  <a
                    href="/mang-xa-hoi"
                    onClick={(e) => handleNav(e, 'social')}
                    className="hover:text-[#FF6B2C]"
                  >
                    Bảng tin MXH
                  </a>
                </li>
                <li>
                  <a
                    href="/ve-ignisia"
                    onClick={(e) => handleNav(e, 'about')}
                    className="hover:text-[#FF6B2C]"
                  >
                    Tổ chức &amp; Nhân sự
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
                Tài khoản tiếp nhận &amp; Kết nối
              </h2>
              <div className="mt-3 rounded-2xl border border-slate-800 bg-slate-800/60 p-3.5 text-xs">
                <p className="flex items-center gap-1.5 font-bold text-emerald-400">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{clubConfig.fundAccount.bank}</span>
                </p>
                <p className="mt-1 font-mono font-bold text-white">
                  {clubConfig.fundAccount.accountNumber}
                </p>
                <p className="mt-0.5 text-slate-400">{clubConfig.fundAccount.owner}</p>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {clubConfig.socials?.facebook && (
                  <a
                    href={safeUrl(clubConfig.socials.facebook)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 px-3.5 py-1.5 text-xs font-bold text-white hover:border-[#FF6B2C] hover:text-[#FF6B2C]"
                  >
                    <FacebookIcon className="h-3.5 w-3.5" />
                    <span>Facebook</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
                {clubConfig.socials?.tiktok && (
                  <a
                    href={safeUrl(clubConfig.socials.tiktok)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 px-3.5 py-1.5 text-xs font-bold text-white hover:border-[#FF6B2C] hover:text-[#FF6B2C]"
                  >
                    <TikTokIcon className="h-3.5 w-3.5" />
                    <span>TikTok</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
                <FooterContactLinks clubConfig={clubConfig} />
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-slate-800/80 pt-5 text-xs text-slate-400 sm:justify-start">
            <button
              type="button"
              onClick={() => setPolicyModalTab('privacy')}
              className="inline-flex items-center gap-1.5 transition hover:text-[#FF6B2C]"
            >
              <Lock className="h-3.5 w-3.5 text-[#FF6B2C]" />
              <span>Chính sách quyền riêng tư</span>
            </button>
            <span className="text-slate-700">•</span>
            <button
              type="button"
              onClick={() => setPolicyModalTab('terms')}
              className="inline-flex items-center gap-1.5 transition hover:text-[#FF6B2C]"
            >
              <FileText className="h-3.5 w-3.5 text-[#FF6B2C]" />
              <span>Điều khoản sử dụng &amp; Minh bạch quỹ</span>
            </button>
            <span className="text-slate-700">•</span>
            <button
              type="button"
              onClick={() => setPolicyModalTab('deletion')}
              className="inline-flex items-center gap-1.5 transition hover:text-[#FF6B2C]"
            >
              <UserX className="h-3.5 w-3.5 text-[#FF6B2C]" />
              <span>Hướng dẫn ẩn danh &amp; xóa dữ liệu</span>
            </button>
          </div>

          <div className="mt-5 flex flex-col items-center justify-between gap-2 border-t border-slate-800 pt-5 text-xs text-slate-500 sm:flex-row">
            <p className="flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-[#FF6B2C]" aria-hidden="true" />
              <span>
                © {getVnYear()} {clubConfig.fullName}
              </span>
            </p>
            <p className="flex items-center gap-1 text-slate-400">
              <HeartHandshake className="h-3.5 w-3.5 text-[#FF6B2C]" aria-hidden="true" />
              <span>Thiện nguyện và sao kê công khai</span>
            </p>
          </div>
        </div>
      </footer>

      {policyModalTab && (
        <div
          onClick={() => setPolicyModalTab(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Hộp thoại quy định và quyền dữ liệu"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Quy định, Minh bạch &amp; Quyền dữ liệu cá nhân
                </h3>
                <p className="text-xs text-slate-500">{clubConfig.fullName}</p>
              </div>
              <button
                type="button"
                onClick={() => setPolicyModalTab(null)}
                className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Đóng"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50 px-6 py-2.5">
              {[
                { id: 'privacy', label: 'Chính sách quyền riêng tư', icon: Lock },
                { id: 'terms', label: 'Điều khoản & Minh bạch quỹ', icon: FileText },
                { id: 'deletion', label: 'Ẩn danh & Xóa dữ liệu', icon: UserX },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = policyModalTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPolicyModalTab(tab.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'bg-[#FF6B2C] text-white shadow-2xs'
                        : 'bg-white text-slate-600 hover:bg-orange-50 hover:text-[#FF6B2C]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-xs leading-relaxed text-slate-600">
              {policyModalTab === 'privacy' && (
                <>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    1. Mục đích thu thập và sử dụng thông tin
                  </h4>
                  <p>
                    Cổng thông tin <strong>{clubConfig.name}</strong> chỉ thu thập thông tin cơ bản
                    khi bạn chủ động đăng nhập bằng Google/Email (họ tên, địa chỉ email, ảnh đại
                    diện công khai) để xác thực thành viên câu lạc bộ và phân quyền quản trị nội bộ.
                  </p>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    2. Dữ liệu sao kê giao dịch cộng đồng
                  </h4>
                  <p>
                    Trang sao kê chỉ lấy tên người gửi và nội dung chuyển khoản do ngân hàng hoặc ví điện tử cung cấp, để đối soát thu chi. Chúng tôi không thu thập số dư tài khoản cá nhân hay mật khẩu ngân hàng, và không bán dữ liệu cho bên thứ ba.
                  </p>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    3. Lưu trữ và bảo mật
                  </h4>
                  <p>
                    Dữ liệu được lưu trữ có phân quyền bảo mật trên hạ tầng Supabase và kết nối mã
                    hóa HTTPS. Phiên đăng nhập cá nhân tự động xóa khỏi bộ nhớ tạm khi bạn đăng xuất.
                  </p>
                </>
              )}
              {policyModalTab === 'terms' && (
                <>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    1. Nguyên tắc tiếp nhận và giải ngân quỹ
                  </h4>
                  <p>
                    Mọi khoản đóng góp qua tài khoản chính thức{' '}
                    <span className="font-mono font-bold text-slate-800">
                      {clubConfig.fundAccount.accountNumber}
                    </span>{' '}
                    ({clubConfig.fundAccount.owner}) được ghi nhận trên bảng sao kê công khai và sử
                    dụng đúng mục đích thiện nguyện của từng chiến dịch.
                  </p>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    2. Cú pháp chuyển khoản và xử lý chuyển nhầm
                  </h4>
                  <p>
                    Nhà hảo tâm vui lòng ghi đúng mã chiến dịch (VD:{' '}
                    <span className="font-mono font-semibold text-[#FF6B2C]">
                      {clubConfig.fundAccount.defaultSyntax}
                    </span>
                    ). Trường hợp chuyển khoản không ghi mã chiến dịch, khoản đóng góp sẽ được phân
                    bổ vào Quỹ chung IGNISIA để hỗ trợ các dự án cộng đồng đang triển khai. Nếu
                    chuyển nhầm số tiền, vui lòng liên hệ Fanpage trong vòng 48 giờ kèm biên lai giao
                    dịch để được đối soát hoàn trả.
                  </p>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    3. Nghiệm thu và chứng từ
                  </h4>
                  <p>
                    Sau khi kết thúc mỗi dự án, Ban Điều Hành công bố đầy đủ hóa đơn giải ngân,
                    hình ảnh trao tặng và thư cảm ơn tại thẻ chiến dịch tương ứng.
                  </p>
                </>
              )}
              {policyModalTab === 'deletion' && (
                <>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    1. Yêu cầu ẩn tên trên bảng sao kê
                  </h4>
                  <p>
                    Nếu bạn muốn đóng góp ẩn danh hoặc ẩn họ tên hiển thị trên lịch sử giao dịch
                    công khai, vui lòng nhắn tin trực tiếp tới Fanpage chính thức của{' '}
                    <strong>{clubConfig.name}</strong> kèm mã giao dịch và thời gian chuyển khoản.
                    Ban Điều Hành sẽ cập nhật sang trạng thái <em>&ldquo;Nhà hảo tâm ẩn danh&rdquo;</em>{' '}
                    trong vòng 24 giờ.
                  </p>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    2. Yêu cầu xóa tài khoản và dữ liệu cá nhân
                  </h4>
                  <p>
                    Thành viên hoặc người dùng đã đăng ký tài khoản bằng Google/Email có quyền yêu cầu
                    xóa vĩnh viễn hồ sơ đăng nhập khỏi hệ thống bất cứ lúc nào bằng cách gửi yêu cầu
                    qua Fanpage Facebook chính thức của CLB. Toàn bộ dữ liệu định danh sẽ được gỡ bỏ
                    trong vòng 48 giờ làm việc.
                  </p>
                  {clubConfig.socials?.facebook && (
                    <div className="pt-2">
                      <a
                        href={safeUrl(clubConfig.socials.facebook)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#FF6B2C] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#e85a1d]"
                      >
                        <span>Liên hệ Fanpage IGNISIA PTNK</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}