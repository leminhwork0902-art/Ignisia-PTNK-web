import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import Avatar from './Avatar';
import { commentAgo } from '../lib/commentTime';
import { useTr } from '../lib/tr';

const FIRST = 2; // số bình luận hiện sẵn dưới bài
const STEP = 10; // mỗi lần bấm "Xem thêm" mở thêm bấy nhiêu
const LONG = 280; // bình luận dài hơn thì thu gọn kèm nút "Xem thêm"

function CommentRow({ comment, tr }) {
  const [open, setOpen] = useState(false);
  const text = comment.text || '';
  const long = text.length > LONG;
  const shown = long && !open ? `${text.slice(0, LONG).trimEnd()}…` : text;
  const when = commentAgo(comment, tr);
  return (
    <li data-testid="fb-comment" className="flex items-start gap-2">
      <Avatar src={comment.avatar} name={comment.name} size={32} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <div className="inline-block max-w-full rounded-2xl bg-slate-100 px-3 py-2">
          <p className="break-words text-xs font-bold text-slate-900">{comment.name || tr('Người dùng Facebook', 'Facebook user', 'Facebook 用户')}</p>
          {shown && <p className="mt-0.5 whitespace-pre-line break-words text-xs leading-relaxed text-slate-800">{shown}</p>}
          {long && (
            <button type="button" onClick={() => setOpen((v) => !v)} className="mt-1 min-h-6 text-[11px] font-bold text-slate-600 hover:text-brand">
              {open ? tr('Thu gọn', 'See less', '收起') : tr('Xem thêm', 'See more', '展开')}
            </button>
          )}
        </div>
        {when && <p className="mt-0.5 pl-3 text-[10px] font-semibold text-slate-400">{when}</p>}
      </div>
    </li>
  );
}

/**
 * Bình luận Facebook đã được quản trị viên đăng kèm bài: ảnh đại diện + tên + nội dung + thời gian.
 * CỐ Ý không có link nào: tên và ảnh không bấm được, chữ bình luận không biến thành link, không dẫn sang trang Facebook của người bình luận.
 */
export default function FbComments({ comments }) {
  const tr = useTr();
  const list = Array.isArray(comments) ? comments : [];
  const [count, setCount] = useState(FIRST);
  if (!list.length) return null;
  const visible = list.slice(0, count);
  const rest = list.length - visible.length;
  return (
    <section data-testid="fb-comments" aria-label={tr('Bình luận từ Facebook', 'Comments from Facebook', '来自 Facebook 的评论')} className="border-t border-slate-100 px-4 py-3">
      <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
        {tr(`Bình luận từ Facebook (${list.length})`, `Comments from Facebook (${list.length})`, `来自 Facebook 的评论（${list.length}）`)}
      </p>
      <ul className="space-y-2.5">
        {visible.map((c, i) => (
          <CommentRow key={`${i}-${c.name}-${(c.text || '').slice(0, 16)}`} comment={c} tr={tr} />
        ))}
      </ul>
      {rest > 0 && (
        <button
          type="button"
          onClick={() => setCount((n) => n + STEP)}
          className="mt-2.5 inline-flex min-h-6 items-center gap-1 text-xs font-bold text-slate-600 hover:text-brand"
        >
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          {tr(`Xem thêm bình luận (còn ${rest})`, `View more comments (${rest} left)`, `查看更多评论（还剩 ${rest} 条）`)}
        </button>
      )}
      {rest <= 0 && list.length > FIRST && (
        <button
          type="button"
          onClick={() => setCount(FIRST)}
          className="mt-2.5 inline-flex min-h-6 items-center gap-1 text-xs font-bold text-slate-600 hover:text-brand"
        >
          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          {tr('Thu gọn bình luận', 'Collapse comments', '收起评论')}
        </button>
      )}
    </section>
  );
}
