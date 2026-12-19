import React, { useCallback, useEffect, useState } from 'react';
import { Badge, Btn, Empty, Notice, errorText } from './ui';
import { setCompanionStatus } from '../../lib/companionApi';
import { noticeDialog } from '../../lib/dialog';
import { formatVnd } from '../../lib/format';
import { listRows } from '../../lib/manageCore';
import { supabase } from '../../lib/supabaseClient';
import { timeAgo, useTr } from '../../lib/tr';

/** Duyệt trang đồng hành gây quỹ trước khi hiện công khai. */
export default function CompanionsTab({ campaigns = [] }) {
  const tr = useTr();
  const [state, setState] = useState({ rows: [], status: 'loading', error: '' });
  const [busy, setBusy] = useState('');
  const reload = useCallback(async () => {
    const r = await listRows(supabase, 'companions', { order: 'updated_at', ascending: false, limit: 300 });
    setState({ rows: r.rows, status: r.ok ? 'ready' : 'error', error: r.error || '' });
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  const titleOf = (id) =>
    id ? campaigns.find((c) => String(c.id) === String(id))?.title || id : tr('Quỹ chung IGNISIA', 'IGNISIA General Fund', 'IGNISIA 公共基金');
  const run = async (row, status) => {
    setBusy(`${row.id}:${status}`);
    const r = await setCompanionStatus(supabase, row.id, status);
    setBusy('');
    if (r.ok) reload();
    else noticeDialog({ message: errorText(r.error, tr), tone: 'warning' });
  };
  const label = {
    pending: [tr('Chờ duyệt', 'Pending', '待审核'), 'amber'],
    published: [tr('Đang công khai', 'Public', '已公开'), 'green'],
    hidden: [tr('Đã ẩn', 'Hidden', '已隐藏'), 'slate'],
  };
  const rank = { pending: 0, published: 1, hidden: 2 };
  const rows = [...state.rows].sort((a, b) => (rank[a.status] ?? 3) - (rank[b.status] ?? 3));
  return (
    <div className="space-y-4" data-testid="manage-companions">
      <p className="text-sm text-slate-600">
        {tr(
          'Đọc kỹ tên và lời kêu gọi trước khi duyệt, vì nội dung này sẽ hiện trên web của câu lạc bộ. Người viết sửa lại thì trang quay về chờ duyệt.',
          'Read the name and message before approving, as they will appear on the club site. If the author edits the page, it returns to pending.',
          '审核前请仔细阅读姓名与号召内容，它们将显示在社团网站上。作者修改后页面会重新进入待审核状态。'
        )}
      </p>
      {state.status === 'error' ? (
        <Notice tone="warn">
          {state.error === 'missing'
            ? tr('Chưa có bảng trang đồng hành. Ban Dev cần chạy supabase/dot-15-dong-hanh.sql.', 'The fundraising pages table is missing. The web team needs to run supabase/dot-15-dong-hanh.sql.', '缺少同行页面数据表，需要技术组运行 supabase/dot-15-dong-hanh.sql。')
            : errorText(state.error, tr)}
        </Notice>
      ) : null}
      {state.status === 'ready' && rows.length === 0 ? (
        <Empty>{tr('Chưa có trang đồng hành nào.', 'No fundraising pages yet.', '暂无同行页面。')}</Empty>
      ) : null}
      {rows.length > 0 && (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
          {rows.map((r) => {
            const [text, tone] = label[r.status] || label.pending;
            return (
              <li key={r.id} className="space-y-2 px-4 py-3">
                <p className="flex flex-wrap items-center gap-1.5 break-words text-sm font-bold text-slate-900">
                  {r.owner_name} · {titleOf(r.campaign_id)} <Badge tone={tone}>{text}</Badge>
                </p>
                <p className="whitespace-pre-line break-words text-sm text-slate-700">{r.message}</p>
                <p className="text-xs text-slate-600">
                  {r.code} · {r.goal ? formatVnd(r.goal, tr.lang) : tr('không đặt mục tiêu', 'no goal', '未设目标')} · {timeAgo(r.updated_at, tr)}
                </p>
                <div className="flex flex-wrap gap-2">
                  {r.status !== 'published' && (
                    <Btn tone="primary" busy={busy === `${r.id}:published`} onClick={() => run(r, 'published')}>
                      {tr('Duyệt', 'Approve', '通过')}
                    </Btn>
                  )}
                  {r.status !== 'hidden' && (
                    <Btn busy={busy === `${r.id}:hidden`} onClick={() => run(r, 'hidden')}>
                      {tr('Ẩn', 'Hide', '隐藏')}
                    </Btn>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
