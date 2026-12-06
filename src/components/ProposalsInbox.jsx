import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Inbox, Loader2, Trash2, X } from 'lucide-react';
import { TIER } from '../lib/permissions';
import { proposalKindLabel, withdrawProposal } from '../lib/proposals';
import { promptDialog, confirmDialog, noticeDialog } from '../lib/dialog';
import { safeImageUrl } from '../lib/socialUtil';
import { timeAgo, useTr } from '../lib/tr';
import { useEscapeKey } from '../lib/useEscapeKey';

function PayloadPreview({ p, tr }) {
  const pl = p.payload || {};
  const rows = [];
  if (p.kind === 'campaign' && pl.campaign) {
    const c = pl.campaign;
    rows.push([tr('Tiêu đề', 'Title', '标题'), c.title], [tr('Mục tiêu', 'Goal', '目标'), c.goal ? `${Number(c.goal).toLocaleString('vi-VN')}đ` : ''], [tr('Địa điểm', 'Location', '地点'), c.location], [tr('Ngày diễn ra', 'Event date', '活动日期'), c.eventDate], [tr('Hạn đóng góp', 'Deadline', '截止日期'), c.endDate]);
  } else if (p.kind === 'schedule' && pl.item) {
    const i = pl.item;
    rows.push([tr('Hoạt động', 'Activity', '活动'), i.title], [tr('Ngày', 'Date', '日期'), i.date], [tr('Giờ', 'Time', '时间'), [i.startTime, i.endTime].filter(Boolean).join(' – ')], [tr('Địa điểm', 'Location', '地点'), i.address || i.location], [tr('Ban', 'Department', '部门'), i.department]);
  } else if (p.kind === 'hub' && pl.location) {
    rows.push([tr('Tên điểm', 'Name', '名称'), pl.location.title], [tr('Địa chỉ', 'Address', '地址'), pl.location.address]);
  } else if (p.kind === 'member' && pl.member) {
    rows.push([tr('Họ tên', 'Name', '姓名'), pl.member.fullName], [tr('Ban', 'Department', '部门'), pl.member.department], [tr('Vai trò', 'Role', '职务'), pl.member.role]);
  } else if (p.kind === 'campaign_photo') {
    const url = safeImageUrl(pl.url);
    return (
      <div className="mt-2 flex items-start gap-3">
        {url && <img src={url} alt="" loading="lazy" className="h-20 w-28 rounded-xl border border-slate-200 object-cover" />}
        <p className="text-xs text-slate-600">{pl.caption || tr('(không có chú thích)', '(no caption)', '（无说明）')}</p>
      </div>
    );
  }
  const shown = rows.filter(([, v]) => v);
  if (!shown.length) return null;
  return (
    <dl className="mt-2 grid gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
      {shown.map(([k, v]) => (
        <div key={k} className="flex gap-1.5">
          <dt className="shrink-0 font-bold text-slate-500">{k}:</dt>
          <dd className="min-w-0 truncate text-slate-800">{String(v)}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Hộp thư đề xuất.
 *  - Ban điều hành + Dev: xem các đề xuất đang chờ, Duyệt (áp dụng ngay) hoặc Từ chối kèm lý do.
 *  - Trưởng/Phó ban, thành viên: xem trạng thái các đề xuất của chính mình, rút lại đề xuất đang chờ.
 */
export default function ProposalsInbox({ tier, items = [], onClose, onRefresh, onApprove, onReject, currentUserId }) {
  const tr = useTr();
  const isAdmin = tier === TIER.ADMIN;
  const [busyId, setBusyId] = useState('');
  const [filter, setFilter] = useState('pending');
  useEscapeKey(onClose, true);

  const mine = isAdmin ? items : items.filter((p) => p.author_id === currentUserId);
  const list = mine.filter((p) => (filter === 'all' ? true : p.status === filter));

  const approve = async (p) => {
    const ok = await confirmDialog({
      title: tr('Duyệt đề xuất', 'Approve proposal', '批准提案'),
      message: tr('Thay đổi sẽ được áp dụng lên website ngay.', 'The change will be applied to the website right away.', '更改将立即应用到网站。'),
      confirmLabel: tr('Duyệt và áp dụng', 'Approve and apply', '批准并应用'),
    });
    if (!ok) return;
    setBusyId(p.id);
    await onApprove(p, '');
    setBusyId('');
  };

  const reject = async (p) => {
    const note = await promptDialog({
      title: tr('Từ chối đề xuất', 'Reject proposal', '拒绝提案'),
      message: tr('Ghi ngắn gọn lý do để người gửi biết cách chỉnh lại.', 'Add a short reason so the sender knows what to adjust.', '请简要说明原因，方便提交者修改。'),
      placeholder: tr('Ví dụ: Ảnh bị mờ, vui lòng gửi lại ảnh gốc.', 'E.g. The photo is blurry, please send the original.', '例如：照片模糊，请重新提交原图。'),
      confirmLabel: tr('Từ chối', 'Reject', '拒绝'),
    });
    if (note === null) return;
    setBusyId(p.id);
    await onReject(p, note);
    setBusyId('');
  };

  const withdraw = async (p) => {
    const ok = await confirmDialog({
      title: tr('Rút lại đề xuất', 'Withdraw proposal', '撤回提案'),
      message: tr('Đề xuất này sẽ bị xóa khỏi danh sách chờ duyệt.', 'This proposal will be removed from the review queue.', '该提案将从待审核列表中移除。'),
      confirmLabel: tr('Rút lại', 'Withdraw', '撤回'),
      tone: 'danger',
    });
    if (!ok) return;
    setBusyId(p.id);
    try {
      await withdrawProposal(p.id);
      await onRefresh?.();
    } catch {
      await noticeDialog({ message: tr('Chưa rút lại được, bạn thử lại nhé.', 'Could not withdraw, please try again.', '暂时无法撤回，请重试。'), tone: 'error' });
    }
    setBusyId('');
  };

  const statusChip = {
    pending: ['bg-amber-50 text-amber-700', tr('Đang chờ', 'Pending', '待审核')],
    approved: ['bg-emerald-50 text-emerald-700', tr('Đã duyệt', 'Approved', '已批准')],
    rejected: ['bg-red-50 text-red-700', tr('Bị từ chối', 'Rejected', '已拒绝')],
  };
  const tabs = [
    ['pending', tr('Đang chờ', 'Pending', '待审核')],
    ['approved', tr('Đã duyệt', 'Approved', '已批准')],
    ['rejected', tr('Từ chối', 'Rejected', '已拒绝')],
    ['all', tr('Tất cả', 'All', '全部')],
  ];

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center sm:p-4" role="presentation">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={tr('Hộp thư đề xuất', 'Proposals inbox', '提案收件箱')} className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 text-[#FF6B2C]">
              <Inbox className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">{isAdmin ? tr('Đề xuất chờ duyệt', 'Proposals to review', '待审核提案') : tr('Đề xuất của bạn', 'Your proposals', '我的提案')}</h2>
              <p className="text-[11px] text-slate-500">
                {isAdmin
                  ? tr('Trưởng/Phó ban và thành viên gửi lên, bạn duyệt là áp dụng ngay.', 'Sent by department heads and members. Approving applies the change right away.', '由部门负责人和成员提交，批准后立即生效。')
                  : tr('Theo dõi các đề xuất bạn đã gửi cho Ban điều hành.', 'Track the proposals you sent to the Executive Board.', '查看你提交给执行委员会的提案。')}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={tr('Đóng', 'Close', '关闭')} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 px-5 py-2.5">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${filter === id ? 'bg-[#FF6B2C] text-white' : 'bg-slate-100 text-slate-600 hover:bg-orange-50 hover:text-[#FF6B2C]'}`}
            >
              {label} ({id === 'all' ? mine.length : mine.filter((p) => p.status === id).length})
            </button>
          ))}
        </div>
        <ul className="flex-1 space-y-3 overflow-y-auto p-5">
          {list.length === 0 && <li className="py-10 text-center text-sm text-slate-400">{tr('Chưa có đề xuất nào ở mục này.', 'No proposals in this tab yet.', '此栏目暂无提案。')}</li>}
          {list.map((p) => {
            const [chipClass, chipLabel] = statusChip[p.status] || statusChip.pending;
            const busy = busyId === p.id;
            return (
              <li key={p.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${chipClass}`}>{chipLabel}</span>
                  <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-extrabold text-[#E2501A]">{proposalKindLabel(p.kind, tr)}</span>
                  <span className="text-[11px] text-slate-400">{timeAgo(p.created_at, tr)}</span>
                </div>
                <p className="mt-2 text-sm font-bold text-slate-900">{p.summary || proposalKindLabel(p.kind, tr)}</p>
                {isAdmin && (
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {tr('Người gửi', 'From', '提交者')}: <b className="text-slate-700">{p.author_name || '—'}</b>
                    {p.author_dept ? ` • ${p.author_dept}` : ''}
                  </p>
                )}
                <PayloadPreview p={p} tr={tr} />
                {p.review_note && (
                  <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <b>{p.reviewer_name || tr('Ban điều hành', 'Executive Board', '执行委员会')}:</b> {p.review_note}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {isAdmin && p.status === 'pending' && (
                    <>
                      <button type="button" disabled={busy} onClick={() => approve(p)} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50">
                        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                        {tr('Duyệt', 'Approve', '批准')}
                      </button>
                      <button type="button" disabled={busy} onClick={() => reject(p)} className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-50">
                        <X className="h-3.5 w-3.5" />
                        {tr('Từ chối', 'Reject', '拒绝')}
                      </button>
                    </>
                  )}
                  {!isAdmin && p.status === 'pending' && (
                    <button type="button" disabled={busy} onClick={() => withdraw(p)} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:border-red-200 hover:text-red-600 disabled:opacity-50">
                      <Trash2 className="h-3.5 w-3.5" />
                      {tr('Rút lại', 'Withdraw', '撤回')}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>,
    document.body
  );
}
