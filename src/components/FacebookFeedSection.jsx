import React from 'react';
import { ExternalLink } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';

export default function FacebookFeedSection() {
  const rawFbUrl = CLUB_CONFIG?.socials?.facebook || 'https://www.facebook.com/';
  const encodedFbUrl = encodeURIComponent(rawFbUrl);

  // Meta giới hạn chiều rộng tối đa của Page Plugin là 500px
  const iframeSrc = `https://www.facebook.com/plugins/page.php?href=${encodedFbUrl}&tabs=timeline&width=500&height=600&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=true`;

  return (
    <section id="fanpage" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 border-t border-line pt-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Nhật ký hoạt động trên Facebook
          </h2>

          <p className="mt-4 text-sm leading-relaxed text-ink-soft">
            Ảnh chụp tại các chuyến đi, thông báo tuyển thành viên và bài tổng kết
            sau mỗi đợt trao quà được đăng trên fanpage chính thức của câu lạc bộ.
          </p>

          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Khung bên cạnh cuộn được. Nếu trình duyệt đang chặn quảng cáo và khung
            không hiện, hãy mở fanpage ở tab mới.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a
              href={rawFbUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-ember px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-ember-hover"
            >
              <span>Mở fanpage</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            {CLUB_CONFIG?.socials?.tiktok && (
              <a
                href={CLUB_CONFIG.socials.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-ink-soft underline decoration-line underline-offset-4 transition-colors hover:text-ember hover:decoration-ember"
              >
                Kênh TikTok của CLB
              </a>
            )}
          </div>
        </div>

        <div className="flex justify-center lg:col-span-7 lg:justify-end">
          <div className="w-full max-w-[500px] overflow-hidden rounded-md border border-line bg-paper-deep">
            <iframe
              title="Fanpage IGNISIA PTNK"
              src={iframeSrc}
              width="500"
              height="600"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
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
