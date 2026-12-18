import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, HelpCircle, Link2, Search, Sparkles } from 'lucide-react';
import { createFaqEngine, faqText, visibleFaq } from '../lib/faqEngine';
import { loadFaq } from '../lib/faqStore';
import { JUMP_EVENT, getPendingJump } from '../lib/jump';
import { goToPath } from '../lib/profileApi';
import { bumpStat } from '../lib/statsApp';
import { copyToClipboard } from '../lib/socialShare';
import { useTr } from '../lib/tr';

const pick = (o, lang) => (!o ? '' : typeof o === 'string' ? o : o[lang] || o.vi || o.en || o.zh || '');

/** Trang Hỏi đáp công khai: khoảng 250 câu hỏi về CLB, chiến dịch, ủng hộ, tài khoản, tuyển thành viên… Có tìm theo từ kèm %. */
export default function FaqPage({ isMember = false, onOpenChat }) {
  const tr = useTr();
  const lang = tr.lang || 'vi';
  const [data, setData] = useState({ list: [], categories: [], loading: true });
  const [cat, setCat] = useState('all');
  const [query, setQuery] = useState('');
  const [openIds, setOpenIds] = useState(() => new Set());
  const [copied, setCopied] = useState('');
  const listRef = useRef(null);

  useEffect(() => {
    let alive = true;
    loadFaq()
      .then((r) => alive && setData({ list: r.list, categories: r.categories, loading: false }))
      .catch(() => alive && setData((d) => ({ ...d, loading: false })));
    return () => {
      alive = false;
    };
  }, []);

  const visible = useMemo(() => visibleFaq(data.list, { member: isMember }), [data.list, isMember]);
  const engine = useMemo(() => createFaqEngine(visible), [visible]);

  const catLabel = useCallback(
    (id) => {
      const c = data.categories.find((x) => x.id === id);
      return c ? pick(c.label, lang) : id;
    },
    [data.categories, lang]
  );

  const counts = useMemo(() => {
    const m = new Map();
    visible.forEach((e) => m.set(e.cat, (m.get(e.cat) || 0) + 1));
    return m;
  }, [visible]);

  const q = query.trim();
  const results = useMemo(() => {
    if (q) return engine.search(q, { limit: 40, threshold: 0.6 }).map((h) => ({ entry: h.item, percent: h.percent }));
    return visible.filter((e) => cat === 'all' || e.cat === cat).map((entry) => ({ entry, percent: null }));
  }, [q, engine, visible, cat]);

  // Tìm không ra: ghi cụm từ (đã lọc thông tin cá nhân) để Ban Điều hành biết cần viết thêm câu nào.
  useEffect(() => {
    if (q.length < 3 || results.length > 0) return undefined;
    const t = setTimeout(() => bumpStat('faq_miss', q), 1200);
    return () => clearTimeout(t);
  }, [q, results.length]);

  const openOne = useCallback((id) => {
    setCat('all');
    setQuery('');
    setOpenIds((prev) => new Set(prev).add(id));
  }, []);

  // "Đi tới" từ ô tìm kiếm / Bé Lửa: mở sẵn câu hỏi được nhắc tới (đi tới trước khi trang dựng xong cũng được).
  useEffect(() => {
    const fromJump = (id) => {
      if (typeof id === 'string' && id.startsWith('faq-')) openOne(id.slice(4));
    };
    const pending = getPendingJump();
    if (pending) fromJump(pending.id);
    const onJump = (e) => fromJump(e.detail && e.detail.id);
    window.addEventListener(JUMP_EVENT, onJump);
    return () => window.removeEventListener(JUMP_EVENT, onJump);
  }, [openOne]);

  // Dữ liệu có cấu trúc cho công cụ tìm kiếm (chỉ các câu công khai, đúng ngôn ngữ đang xem).
  useEffect(() => {
    const pub = data.list.filter((e) => e.audience !== 'member').slice(0, 40);
    if (!pub.length) return undefined;
    const el = document.createElement('script');
    el.type = 'application/ld+json';
    el.setAttribute('data-faq-jsonld', '1');
    el.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: pub.map((e) => ({
        '@type': 'Question',
        name: faqText(e, 'q', lang),
        acceptedAnswer: { '@type': 'Answer', text: faqText(e, 'a', lang) },
      })),
    });
    document.head.appendChild(el);
    return () => el.remove();
  }, [data.list, lang]);

  const toggle = (id) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const copyLink = async (id) => {
    const url = `${window.location.origin}/hoi-dap#faq-${id}`;
    await copyToClipboard(url);
    setCopied(id);
    setTimeout(() => setCopied(''), 1800);
  };

  // Mở thẳng theo #faq-xxx trên đường dẫn.
  useEffect(() => {
    const h = decodeURIComponent((window.location.hash || '').replace(/^#/, ''));
    if (h.startsWith('faq-')) {
      openOne(h.slice(4));
      setTimeout(() => document.getElementById(h)?.scrollIntoView({ block: 'center' }), 200);
    }
  }, [openOne, data.list.length]);

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6 lg:px-8" data-testid="faq-page">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-7">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-brand">
            <HelpCircle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {tr('Hỏi đáp thường gặp', 'Frequently asked questions', '常见问题')}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              {tr(
                `${visible.length} câu hỏi về câu lạc bộ, chiến dịch, cách ủng hộ, tài khoản và tuyển thành viên. Gõ vài từ để tìm, kết quả hiện kèm % giống với câu bạn gõ.`,
                `${visible.length} questions about the club, campaigns, how to give, accounts and joining. Type a few words to search; results show how similar they are to what you typed.`,
                `${visible.length} 个关于社团、项目、捐赠方式、账号和招新的问题。输入几个词即可搜索，结果会显示与输入内容的相似度。`
              )}
            </p>
          </div>
        </div>

        <label className="relative mt-5 block">
          <span className="sr-only">{tr('Tìm trong hỏi đáp', 'Search the FAQ', '搜索问答')}</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr('Ví dụ: làm sao biết tiền được dùng đúng?', 'e.g. how do I know the money is used properly?', '例如：怎么知道善款用在哪里？')}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition focus:border-brand focus:bg-white"
            data-testid="faq-search"
          />
        </label>

        {!q && (
          <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label={tr('Nhóm câu hỏi', 'Question groups', '问题分组')}>
            <button
              type="button"
              role="tab"
              aria-selected={cat === 'all'}
              onClick={() => setCat('all')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${cat === 'all' ? 'bg-orange-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-orange-50 hover:text-brand'}`}
            >
              {tr('Tất cả', 'All', '全部')} <span className="opacity-70">{visible.length}</span>
            </button>
            {data.categories
              .filter((c) => counts.get(c.id))
              .map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={cat === c.id}
                  onClick={() => setCat(c.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${cat === c.id ? 'bg-orange-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-orange-50 hover:text-brand'}`}
                >
                  {pick(c.label, lang)} <span className="opacity-70">{counts.get(c.id)}</span>
                </button>
              ))}
          </div>
        )}
      </div>

      <div ref={listRef} className="mt-5 space-y-2.5" data-testid="faq-list">
        {data.loading && <p className="py-10 text-center text-sm text-slate-500">{tr('Đang tải…', 'Loading…', '加载中…')}</p>}
        {!data.loading && results.length === 0 && (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
            <p className="text-sm font-semibold text-slate-800">
              {q
                ? tr('Chưa có câu nào giống từ 60% trở lên.', 'No question is at least 60% similar.', '没有相似度达到 60% 的问题。')
                : tr('Chưa có câu hỏi nào trong nhóm này.', 'No questions in this group yet.', '该分组暂无问题。')}
            </p>
            {onOpenChat && (
              <button type="button" onClick={onOpenChat} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-orange-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-orange-800">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {tr('Hỏi Bé Lửa', 'Ask Bé Lửa', '问问小火苗')}
              </button>
            )}
          </div>
        )}
        {results.map(({ entry, percent }) => {
          const open = openIds.has(entry.id);
          return (
            <article key={entry.id} id={`faq-${entry.id}`} className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
              <h3>
                <button
                  type="button"
                  onClick={() => toggle(entry.id)}
                  aria-expanded={open}
                  aria-controls={`faq-body-${entry.id}`}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
                >
                  <span className="min-w-0 flex-1 text-sm font-bold text-slate-900">{faqText(entry, 'q', lang)}</span>
                  {percent != null && (
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700" data-testid="faq-percent">
                      {percent}%
                    </span>
                  )}
                  {(q || cat === 'all') && <span className="hidden shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500 sm:inline">{catLabel(entry.cat)}</span>}
                  {entry.audience === 'member' && <span className="shrink-0 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">{tr('Thành viên', 'Members', '成员')}</span>}
                  <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
              </h3>
              {open && (
                <div id={`faq-body-${entry.id}`} className="border-t border-slate-100 px-4 pb-4 pt-3">
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{faqText(entry, 'a', lang)}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {entry.link && String(entry.link).startsWith('/') && !String(entry.link).startsWith('//') && (
                      <button type="button" onClick={() => goToPath(entry.link)} className="rounded-full bg-orange-50 px-3 py-1.5 text-[11px] font-extrabold text-brand hover:bg-orange-100">
                        {tr('Xem thêm', 'Learn more', '了解更多')}
                      </button>
                    )}
                    <button type="button" onClick={() => copyLink(entry.id)} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-200">
                      <Link2 className="h-3 w-3" aria-hidden="true" />
                      {copied === entry.id ? tr('Đã chép liên kết', 'Link copied', '已复制链接') : tr('Chép liên kết', 'Copy link', '复制链接')}
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {onOpenChat && results.length > 0 && (
        <div className="mt-8 flex flex-col items-center gap-2 rounded-3xl border border-orange-200 bg-orange-50/60 p-5 text-center">
          <p className="text-sm font-bold text-slate-900">{tr('Chưa thấy câu bạn cần?', 'Cannot find your question?', '没找到你的问题？')}</p>
          <button type="button" onClick={onOpenChat} className="inline-flex items-center gap-1.5 rounded-full bg-orange-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-orange-800">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {tr('Hỏi Bé Lửa AI', 'Ask Bé Lửa AI', '问问小火苗 AI')}
          </button>
        </div>
      )}
    </div>
  );
}
