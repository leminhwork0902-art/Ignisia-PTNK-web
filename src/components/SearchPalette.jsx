import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, CalendarDays, CornerDownLeft, FileSpreadsheet, Flame, HeartHandshake, HelpCircle, Lock, MessageSquare, Route, Search, UserRound, Users, X } from 'lucide-react';
import { searchIndex } from '../lib/siteSearch';
import { useTr } from '../lib/tr';
import { bumpStat } from '../lib/statsApp';

const ICONS = {
  page: BookOpen,
  campaign: HeartHandshake,
  schedule: CalendarDays,
  member: UserRound,
  legal: Lock,
  faq: HelpCircle,
  intro: Flame,
  post: MessageSquare,
  transaction: FileSpreadsheet,
  org: Users,
  journey: Route,
};

/** Hộp tìm kiếm toàn site. Mở bằng Ctrl+K (⌘K trên Mac), phím "/" hoặc nút kính lúp. */
export default function SearchPalette({ open, onClose, index, onSelect, onSearchStatement, initialQuery = '' }) {
  const tr = useTr();
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery(initialQuery || '');
      setCursor(0);
      const t = setTimeout(() => inputRef.current?.focus(), 20);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [open, initialQuery]);

  const results = useMemo(() => (open ? searchIndex(index || [], query) : []), [open, index, query]);
  // Tìm không ra gì: ghi lại cụm từ (đã lọc thông tin cá nhân, ẩn danh) để Ban Điều hành biết cần bổ sung nội dung gì.
  useEffect(() => {
    if (!open) return undefined;
    const q = query.trim();
    if (q.length < 3 || results.length > 0) return undefined;
    const t = setTimeout(() => bumpStat('search_miss', q), 1200);
    return () => clearTimeout(t);
  }, [open, query, results.length]);

  // Mục cuối: tìm cụm chữ này trong sao kê thu chi.
  const rows = useMemo(() => {
    const list = results.map((r) => ({ ...r, key: r.id }));
    if (query.trim()) {
      list.push({
        key: 'stmt',
        type: 'statement',
        title: tr(`Tìm “${query.trim()}” trong sao kê`, `Search “${query.trim()}” in the statement`, `在收支明细中搜索“${query.trim()}”`),
        subtitle: tr('Mở trang sao kê thu chi với từ khóa này', 'Open the income & expense statement with this keyword', '用该关键词打开收支明细'),
        action: { kind: 'statement', q: query.trim() },
      });
    }
    return list;
  }, [results, query, tr]);

  useEffect(() => {
    setCursor(0);
  }, [query]);

  useEffect(() => {
    const el = listRef.current?.querySelector('[data-active="true"]');
    el?.scrollIntoView?.({ block: 'nearest' });
  }, [cursor]);

  if (!open || typeof document === 'undefined') return null;

  const choose = (row) => {
    if (!row) return;
    if (row.action.kind === 'statement') onSearchStatement?.(row.action.q);
    else onSelect?.(row.action);
    onClose();
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor((c) => Math.min(rows.length - 1, c + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor((c) => Math.max(0, c - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(rows[cursor]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  const typeLabel = {
    page: tr('Trang', 'Page', '页面'),
    campaign: tr('Chiến dịch', 'Campaign', '项目'),
    schedule: tr('Lịch', 'Schedule', '日程'),
    member: tr('Nhân sự', 'Member', '成员'),
    legal: tr('Pháp lý', 'Legal', '法律'),
    statement: tr('Sao kê', 'Statement', '收支'),
    faq: tr('Hỏi đáp', 'FAQ', '问答'),
    intro: tr('Giới thiệu', 'About', '关于'),
    post: tr('Bảng tin', 'Feed', '动态'),
    transaction: tr('Giao dịch', 'Transaction', '交易'),
    org: tr('Tổ chức', 'Organisation', '组织'),
    journey: tr('Hành trình', 'Journey', '历程'),
  };

  return createPortal(
    <div className="fixed inset-0 z-[250] flex items-start justify-center px-4 pt-[10vh]" role="presentation">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={tr('Tìm kiếm trên website', 'Search the website', '搜索网站')}
        className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-3.5">
          <Search className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr('Tìm chiến dịch, hỏi đáp, lịch, nhân sự, trang…', 'Search campaigns, FAQ, schedule, people, pages…', '搜索项目、问答、日程、成员、页面…')}
            className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500"
            aria-label={tr('Từ khóa tìm kiếm', 'Search keyword', '搜索关键词')}
          />
          <button type="button" onClick={onClose} aria-label={tr('Đóng', 'Close', '关闭')} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-2" role="listbox">
          {!query.trim() ? (
            <p className="px-4 py-8 text-center text-xs text-slate-500">
              {tr('Gõ để tìm. Không cần gõ dấu tiếng Việt cũng được.', 'Start typing to search. Vietnamese accents are optional.', '开始输入即可搜索，越南语声调符号可省略。')}
            </p>
          ) : (
            rows.map((row, i) => {
              const Icon = row.type === 'statement' ? FileSpreadsheet : ICONS[row.type] || BookOpen;
              const active = i === cursor;
              return (
                <div key={row.key} className={`flex items-center gap-1 rounded-2xl pr-2 transition ${active ? 'bg-orange-50' : 'hover:bg-slate-50'}`}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    data-active={active}
                    onMouseEnter={() => setCursor(i)}
                    onClick={() => choose(row)}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-3 py-2.5 text-left"
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${active ? 'bg-orange-700 text-white' : 'bg-orange-100/80 text-brand'}`}>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-slate-900">{row.title}</span>
                      {row.subtitle && <span className="block truncate text-[11px] text-slate-500">{row.subtitle}</span>}
                    </span>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">{typeLabel[row.type]}</span>
                    {typeof row.percent === 'number' && (
                      <span
                        className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700"
                        title={tr('Độ tương đồng với từ khóa', 'Similarity to your keyword', '与关键词的相似度')}
                        data-testid="match-percent"
                      >
                        {row.percent}%
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => choose(row)}
                    className={`hidden shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-extrabold transition sm:inline-flex ${active ? 'bg-orange-700 text-white' : 'bg-white text-brand ring-1 ring-orange-200 hover:bg-orange-50'}`}
                    aria-label={`${tr('Đi tới', 'Go to', '前往')}: ${row.title}`}
                  >
                    {tr('Đi tới', 'Go to', '前往')}
                    <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              );
            })
          )}
          {query.trim() && results.length === 0 && (
            <p className="px-4 pb-3 pt-1 text-center text-xs text-slate-500">
              {tr('Chưa có kết quả nào giống từ 60% trở lên. Thử gõ ít từ hơn, hoặc hỏi Bé Lửa nhé.', 'Nothing is at least 60% similar. Try fewer words, or ask Bé Lửa.', '没有相似度达到 60% 的结果。试试更少的词，或问问 Bé Lửa。')}
            </p>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-2 text-[10px] font-semibold text-slate-500">
          <span>{tr('↑ ↓ chọn • Enter đi tới • Esc đóng • chỉ hiện kết quả từ 60%', '↑ ↓ move • Enter go • Esc close • results ≥ 60% similar', '↑ ↓ 选择 • Enter 前往 • Esc 关闭 • 仅显示相似度 ≥ 60%')}</span>
          <span>Ctrl K</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
