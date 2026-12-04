import React from 'react';
import { ExternalLink, Flame, Share2, Sparkles } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';

import { safeUrl } from '../lib/safeUrl';
export default function FacebookFeedSection() {
  const rawFbUrl = CLUB_CONFIG?.socials?.facebook || 'https://www.facebook.com/';
  const encodedFbUrl = encodeURIComponent(rawFbUrl);

  // Meta giới hạn chiều rộng tối đa của Page Plugin là 500px
  const iframeSrc = `https://www.facebook.com/plugins/page.php?href=${encodedFbUrl}&tabs=timeline&width=500&height=600&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=true`;

  return (
    <section id="fanpage" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-12">
        {/* Cột thông tin & nút truy cập nhanh */}
        <div className="space-y-5 lg:col-span-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1.5 text-xs font-bold text-[#FF6B2C]">
            <Flame className="h-3.5 w-3.5 fill-orange-500" />
            <span>Cập nhật trực tiếp từ Facebook</span>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Nhật ký hoạt động{' '}
            <span className="text-[#FF6B2C]">IGNISIA PTNK</span>
          </h2>

          <p className="text-sm leading-relaxed text-slate-600">
            Theo dõi những hình ảnh thực tế, thông báo tuyển thành viên và các
            đợt trao quà thiện nguyện mới nhất được cập nhật liên tục trên
            Fanpage chính thức của câu lạc bộ.
          </p>

          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
            <div className="mb-1 flex items-center gap-1.5 font-bold text-slate-800">
              <Sparkles className="h-4 w-4 text-[#FF6B2C]" />
              <span>Mẹo nhỏ khi xem bài viết</span>
            </div>
            Bạn có thể cuộn trực tiếp bên trong khung bên cạnh để đọc bài đăng,
            hoặc bấm nút bên dưới để mở trang Facebook đầy đủ nếu trình duyệt
            đang bật chặn quảng cáo.
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href={safeUrl(rawFbUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#FF6B2C] px-5 py-3 text-xs font-bold text-white shadow-md shadow-orange-200 transition hover:bg-[#e85a1d]"
            >
              <span>Mở Fanpage chính thức</span>
              <ExternalLink className="h-4 w-4" />
            </a>

            {CLUB_CONFIG?.socials?.tiktok && (
              <a
                href={safeUrl(CLUB_CONFIG.socials.tiktok)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 text-xs font-bold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF6B2C]"
              >
                <Share2 className="h-4 w-4" />
                <span>Kênh TikTok CLB</span>
              </a>
            )}
          </div>
        </div>

        {/* Cột khung nhúng bài viết Facebook */}
        <div className="flex justify-center lg:col-span-7">
          <div className="w-full max-w-[500px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-inner">
            <iframe
              title="Fanpage IGNISIA PTNK"
              src={iframeSrc}
              width="500"
              height="600"
              className="block w-full border-0"
              scrolling="no"
              frameBorder="0"
              allowFullScreen={true}
              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
            />
          </div>
        </div>
      </div>
    </section>
  );
}