import React from 'react';
import { Compass, Home, Search } from 'lucide-react';
import { useTr } from '../lib/tr';

/** Trang 404: đường dẫn không tồn tại. Gợi ý quay về những nơi người ta hay tìm. */
export default function NotFoundPage({ onNavigatePage, onOpenSearch }) {
  const tr = useTr();
  const links = [
    { page: 'campaigns', label: tr('Chiến dịch gây quỹ', 'Fundraising campaigns', '募捐公益项目') },
    { page: 'map', label: tr('Bản đồ thiện nguyện', 'Charity map', '公益地图') },
    { page: 'statement', label: tr('Sao kê thu chi', 'Income & expense statement', '收支明细') },
    { page: 'intro', label: tr('Giới thiệu câu lạc bộ', 'About the club', '社团简介') },
  ];
  return (
    <section className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-orange-50 text-[#FF6B2C]">
        <Compass className="h-8 w-8" aria-hidden="true" />
      </span>
      <p className="mt-5 text-xs font-extrabold uppercase tracking-widest text-[#FF6B2C]">404</p>
      <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
        {tr('Trang này không có ở đây', 'This page is not here', '这个页面不存在')}
      </h1>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-600">
        {tr(
          'Đường dẫn có thể bị gõ sai hoặc nội dung đã được chuyển đi nơi khác. Bạn thử một trong các lối dưới đây nhé.',
          'The link may be mistyped, or the content may have moved. Try one of the routes below.',
          '链接可能输入有误，或内容已被移走。请试试下面的入口。'
        )}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={() => onNavigatePage('home')}
          className="inline-flex items-center gap-2 rounded-full bg-[#FF6B2C] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#e85a1d]"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          {tr('Về trang chủ', 'Back to home', '返回首页')}
        </button>
        <button
          type="button"
          onClick={onOpenSearch}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 transition hover:border-[#FF6B2C] hover:text-[#FF6B2C]"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          {tr('Tìm trên website', 'Search the site', '搜索网站')}
        </button>
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
        {links.map((l) => (
          <button
            key={l.page}
            type="button"
            onClick={() => onNavigatePage(l.page)}
            className="rounded-full border border-orange-200 bg-orange-50/60 px-4 py-2 text-xs font-bold text-[#E2501A] transition hover:bg-orange-100"
          >
            {l.label}
          </button>
        ))}
      </div>
    </section>
  );
}
