// Hộp thư đề xuất thay đổi:
//  - Ban điều hành / Dev thấy tất cả đề xuất chờ duyệt, tab "Đề xuất của tôi" và duyệt / từ chối ngay tại đây.
//  - Trưởng/Phó ban và Thành viên CLB thấy danh sách "Đề xuất của tôi" kèm trạng thái, lý do duyệt và nút rút bản đang chờ.
import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, ChevronDown, ChevronUp, Clock, RefreshCw, Trash2, X, XCircle } from 'lucide-react';
import { TIER } from '../lib/permissions';
import {
  buildContentDiffRows,
  deleteProposal,
  extractSiteContentPayload,
  proposalErrorMessage,
  proposalKindLabel,
} from '../lib/proposals';
import { contentStore } from '../lib/contentApp';
import { getSection } from '../data/contentRegistry';
import { safeContentUrl } from '../lib/contentCore';
import { confirmDialog, noticeDialog } from '../lib/dialog';
import { useEscapeKey } from '../lib/useEscapeKey';
import { useTr } from '../lib/tr';
import { diffWords, sidePartsOf, windowParts } from '../lib/wordDiff';

const LONG_TEXT_LIMIT = 220;
const WORD_DIFF_MAX_CHARS = 6000;

/** Thêm phần so từng từ cho dòng "Chỉnh sửa" có chữ ở cả hai phía. */
function withWordDiff(row) {
  if (row.change !== 'changed' || row.isImage) return row;
  if (typeof row.before !== 'string' || typeof row.after !== 'string') return row;
  if (!row.before || !row.after || row.before.length > WORD_DIFF_MAX_CHARS || row.after.length > WORD_DIFF_MAX_CHARS) return row;
  const d = diffWords(row.before, row.after);
  return d.changed ? { ...row, segments: d.segments } : row;
}

function pickTripleLabel(val, tr) {
  if (!val) return '';
  if (typeof val === 'string') return val;
  return tr(val.vi || '', val.en || val.vi || '', val.zh || val.vi || '');
}

function DiffCell({ value, emptyLabel, isImage, tone, tr, parts = null, side = 'before' }) {
  const [expanded, setExpanded] = useState(false);
  if (!value) {
    return <span className="italic text-slate-400">{emptyLabel}</span>;
  }
  const safeImg = isImage ? safeContentUrl(value) : '';
  const isLong = value.length > LONG_TEXT_LIMIT;
  const shown = isLong && !expanded ? `${value.slice(0, LONG_TEXT_LIMIT)}…` : value;

  // Có so từng từ: hiện cả câu, từ bỏ gạch ngang nền đỏ, từ thêm gạch chân nền xanh (không chỉ dựa vào màu).
  let content = shown;
  if (parts) {
    const w = expanded ? { parts, cutStart: false, cutEnd: false } : windowParts(parts, LONG_TEXT_LIMIT);
    const Mark = side === 'before' ? 'del' : 'ins';
    const markClass = side === 'before'
      ? 'rounded-sm bg-rose-200/80 px-0.5 text-rose-950 line-through decoration-rose-600 decoration-2'
      : 'rounded-sm bg-emerald-200/80 px-0.5 text-emerald-950 underline decoration-emerald-700 decoration-2';
    content = (
      <>
        {w.cutStart ? '… ' : ''}
        {w.parts.map((p, i) => (p.mark ? <Mark key={i} className={markClass}>{p.text}</Mark> : <span key={i}>{p.text}</span>))}
        {w.cutEnd ? ' …' : ''}
      </>
    );
  }

  return (
    <div className="space-y-1.5">
      {safeImg && (
        <img
          src={safeImg}
          alt=""
          className="w-20 h-14 object-cover rounded border border-slate-200 bg-white"
        />
      )}
      <div className={`whitespace-pre-wrap break-words leading-relaxed ${tone}`}>
        {content}
      </div>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="text-[11px] font-medium text-sky-700 hover:underline"
        >
          {expanded
            ? tr('Thu gọn', 'Show less', '收起')
            : tr(`Xem đầy đủ (${value.length} ký tự)`, `Show all (${value.length} chars)`, `展开全部（${value.length} 字）`)}
        </button>
      )}
    </div>
  );
}

function SiteContentDiff({ proposal, tr }) {
  const parsed = extractSiteContentPayload(proposal);
  const { key, before, value, hasSnapshot, sectionTitle: payloadTitle, label: payloadLabel } = parsed;
  const isPending = proposal.status === 'pending';
  const [open, setOpen] = useState(isPending);

  const { rows, truncated, drifted, sectionTitle } = useMemo(() => {
    const sec = key ? getSection(key) : null;
    const stored = key ? contentStore.get(key, undefined) : undefined;
    const liveValue = stored !== undefined ? stored : sec?.base;

    const compareBefore = isPending
      ? (liveValue !== undefined ? liveValue : before)
      : (hasSnapshot ? before : liveValue);

    let hasDrift = false;
    if (isPending && hasSnapshot && liveValue !== undefined) {
      try {
        hasDrift = JSON.stringify(before) !== JSON.stringify(liveValue);
      } catch {
        hasDrift = false;
      }
    }

    const diff = buildContentDiffRows(compareBefore, value, tr);
    const label =
      payloadTitle ||
      pickTripleLabel(payloadLabel, tr) ||
      pickTripleLabel(sec?.label, tr) ||
      key;
    return {
      rows: diff.rows.map(withWordDiff),
      truncated: diff.truncated,
      drifted: hasDrift,
      sectionTitle: label,
    };
  }, [key, isPending, before, value, hasSnapshot, payloadTitle, payloadLabel, tr]);

  const changeBadge = (change) => {
    if (change === 'added') {
      return (
        <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-semibold">
          {tr('Thêm mới', 'Added', '新增')}
        </span>
      );
    }
    if (change === 'removed') {
      return (
        <span className="inline-block px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-semibold">
          {tr('Xóa bỏ', 'Removed', '删除')}
        </span>
      );
    }
    return (
      <span className="inline-block px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold">
        {tr('Chỉnh sửa', 'Edited', '修改')}
      </span>
    );
  };

  return (
    <div className="pt-1 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
          {key && (
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[11px]">
              {key}
            </code>
          )}
          {sectionTitle && sectionTitle !== key && (
            <span className="text-slate-500">· {sectionTitle}</span>
          )}
          <span className="px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium">
            {tr(`${rows.length} thay đổi`, `${rows.length} change(s)`, `${rows.length} 处改动`)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors"
        >
          {open
            ? tr('Ẩn bảng Trước / Sau', 'Hide Before / After', '收起前后对比')
            : tr('Xem bảng Trước / Sau', 'Show Before / After', '查看前后对比')}
          {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {open && (
        <div className="space-y-2">
          {drifted && (
            <div className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                {tr(
                  'Mục này đã được chỉnh sửa kể từ lúc đề xuất được gửi. Bảng dưới đang so với bản hiện hành trên web để tránh ghi đè nhầm.',
                  'This section has changed since the proposal was sent. The table below compares against the current live version to avoid accidental overwrites.',
                  '该板块在提案提交后已被修改。下表已按当前线上版本对比，以避免误覆盖。'
                )}
              </span>
            </div>
          )}

          {rows.length === 0 ? (
            <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              {tr(
                'Nội dung đề xuất giống hệt bản đang đối chiếu (không có trường nào khác biệt).',
                'The proposed content matches the compared version (no field differences).',
                '提案内容与对比版本完全一致（无字段差异）。'
              )}
            </p>
          ) : (
            <>
            {rows.some((r) => r.segments) && (
              <p className="text-[11px] text-slate-600" data-testid="word-diff-legend">
                {tr('So từng từ: ', 'Word by word: ', '逐词对比：')}
                <del className="rounded-sm bg-rose-200/80 px-1 text-rose-950 line-through decoration-rose-600">{tr('đỏ gạch ngang là bỏ', 'red struck-through is removed', '红色删除线为删去')}</del>
                {' · '}
                <ins className="rounded-sm bg-emerald-200/80 px-1 text-emerald-950 underline decoration-emerald-700">{tr('xanh gạch chân là thêm', 'green underlined is added', '绿色下划线为新增')}</ins>
              </p>
            )}
            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
              <table className="w-full min-w-[520px] table-fixed border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 text-left border-b border-slate-200">
                    <th className="w-[26%] px-3 py-2 font-semibold">
                      {tr('Mục / Trường', 'Field', '字段')}
                    </th>
                    <th className="w-[37%] px-3 py-2 font-semibold">
                      {isPending
                        ? tr('Trước (đang hiển thị)', 'Before (live)', '修改前（当前线上）')
                        : tr('Trước', 'Before', '修改前')}
                    </th>
                    <th className="w-[37%] px-3 py-2 font-semibold">
                      {tr('Sau (đề xuất)', 'After (proposed)', '修改后（提案）')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rows.map((r) => (
                    <tr key={r.id} className="align-top">
                      <td className="px-3 py-2.5 bg-slate-50/60">
                        <div className="font-medium text-slate-800 break-words">{r.label}</div>
                        <div className="mt-1">{changeBadge(r.change)}</div>
                      </td>
                      <td className={`px-3 py-2.5 ${r.before ? 'bg-rose-50/40' : ''}`}>
                        <DiffCell
                          value={r.before}
                          emptyLabel={tr('— (trống)', '— (empty)', '—（空）')}
                          isImage={r.isImage}
                          tone={r.change === 'removed' ? 'text-rose-900 line-through decoration-rose-400' : 'text-rose-950'}
                          tr={tr}
                          parts={r.segments ? sidePartsOf(r.segments, 'before') : null}
                          side="before"
                        />
                      </td>
                      <td className={`px-3 py-2.5 ${r.after ? 'bg-emerald-50/50' : ''}`}>
                        <DiffCell
                          value={r.after}
                          emptyLabel={tr('— (đã xóa)', '— (removed)', '—（已删除）')}
                          isImage={r.isImage}
                          tone="text-emerald-950"
                          tr={tr}
                          parts={r.segments ? sidePartsOf(r.segments, 'after') : null}
                          side="after"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}

          {truncated && (
            <p className="text-[11px] text-slate-500">
              {tr(
                'Đang hiển thị 150 thay đổi đầu tiên để giữ bảng gọn nhẹ.',
                'Showing the first 150 changes to keep the table responsive.',
                '为保持界面流畅，仅显示前 150 处改动。'
              )}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function ProposalsInbox({
  tier,
  items = [],
  onClose,
  onRefresh,
  onApprove,
  onReject,
  onWithdraw,
  currentUserId,
}) {
  const tr = useTr();
  const isAdmin = tier === TIER.ADMIN;
  const [filter, setFilter] = useState(isAdmin ? 'pending' : 'all');
  const [busyId, setBusyId] = useState(null);
  const [notes, setNotes] = useState({});

  useEscapeKey(onClose);

  const authorOf = (p) => p?.author_id || p?.proposer_id || '';
  const isMine = (p) => Boolean(currentUserId) && String(authorOf(p)) === String(currentUserId);

  const scopedItems = useMemo(() => {
    if (isAdmin) return items;
    if (!currentUserId) return items; // RLS proposals_read đã lọc đúng author_id = auth.uid()
    return items.filter((p) => !authorOf(p) || String(authorOf(p)) === String(currentUserId));
  }, [items, isAdmin, currentUserId]);

  const visible = useMemo(() => {
    return scopedItems.filter((p) => {
      if (filter === 'pending') return p.status === 'pending';
      if (filter === 'done') return p.status !== 'pending';
      if (filter === 'mine') return isMine(p);
      return true;
    });
  }, [scopedItems, filter, currentUserId]);

  const pendingCount = scopedItems.filter((p) => p.status === 'pending').length;
  const doneCount = scopedItems.filter((p) => p.status !== 'pending').length;
  const mineCount = currentUserId ? scopedItems.filter((p) => isMine(p)).length : 0;

  const statusBadge = (st) => {
    if (st === 'approved') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
          <Check className="w-3 h-3" /> {tr('Đã duyệt', 'Approved', '已通过')}
        </span>
      );
    }
    if (st === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-800">
          <XCircle className="w-3 h-3" /> {tr('Từ chối', 'Rejected', '已拒绝')}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
        <Clock className="w-3 h-3" /> {tr('Chờ duyệt', 'Pending', '待审核')}
      </span>
    );
  };

  const runAction = async (p, fn) => {
    setBusyId(p.id);
    try {
      await fn(p, notes[p.id] || '');
    } finally {
      setBusyId(null);
    }
  };

  const handleWithdraw = async (p) => {
    const ok = await confirmDialog({
      title: tr('Rút đề xuất này?', 'Withdraw this proposal?', '撤回此提案？'),
      message: tr(
        'Đề xuất đang chờ duyệt sẽ bị hủy bỏ và không còn hiển thị với Ban điều hành.',
        'This pending proposal will be cancelled and removed from the review queue.',
        '该待审核提案将被取消并从审核队列中移除。'
      ),
      confirmLabel: tr('Rút đề xuất', 'Withdraw', '撤回'),
      tone: 'warning',
    });
    if (!ok) return;
    setBusyId(p.id);
    try {
      if (onWithdraw) {
        await onWithdraw(p);
      } else {
        await deleteProposal(p.id);
        if (onRefresh) await onRefresh();
      }
      noticeDialog({
        message: tr('Đã rút đề xuất.', 'Proposal withdrawn.', '已撤回提案。'),
        tone: 'success',
      });
    } catch (err) {
      noticeDialog({
        title: tr('Chưa rút được đề xuất', 'Could not withdraw', '未能撤回'),
        message: proposalErrorMessage(err, tr),
        tone: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isAdmin
                ? tr('Hộp thư duyệt đề xuất', 'Proposal review inbox', '提案审核箱')
                : tr('Đề xuất của tôi', 'My proposals', '我的提案')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isAdmin
                ? tr('Thay đổi từ Trưởng/Phó ban và Thành viên CLB cần Ban điều hành xác nhận trước khi áp dụng.', 'Changes proposed by department heads and members require Executive Board approval.', '部门负责人和成员提交的更改需经执行委员会批准后生效。')
                : tr('Theo dõi trạng thái, phản hồi của Ban điều hành hoặc rút các đề xuất đang chờ duyệt.', 'Track review status, notes from the Executive Board, or withdraw pending proposals.', '查看审核状态、执行委员会备注，或撤回待审核的提案。')}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                title={tr('Tải lại', 'Refresh', '刷新')}
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              aria-label={tr('Đóng', 'Close', '关闭')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-5 py-2.5 bg-slate-50 border-b border-slate-200 text-xs">
          <button
            type="button"
            onClick={() => setFilter('pending')}
            className={`px-3 py-1 rounded-full font-semibold ${filter === 'pending' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-200'}`}
          >
            {tr('Chờ duyệt', 'Pending', '待审核')} ({pendingCount})
          </button>
          {isAdmin ? (
            <>
              {currentUserId && (
                <button
                  type="button"
                  onClick={() => setFilter('mine')}
                  className={`px-3 py-1 rounded-full font-semibold ${filter === 'mine' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-200'}`}
                >
                  {tr('Đề xuất của tôi', 'My proposals', '我的提案')} ({mineCount})
                </button>
              )}
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-3 py-1 rounded-full font-semibold ${filter === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-200'}`}
              >
                {tr('Tất cả', 'All', '全部')} ({scopedItems.length})
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setFilter('done')}
                className={`px-3 py-1 rounded-full font-semibold ${filter === 'done' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-200'}`}
              >
                {tr('Đã xử lý', 'Reviewed', '已处理')} ({doneCount})
              </button>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-3 py-1 rounded-full font-semibold ${filter === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-200'}`}
              >
                {tr('Tất cả', 'All', '全部')} ({scopedItems.length})
              </button>
            </>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {visible.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm">
              {filter === 'pending'
                ? tr('Hiện không có đề xuất nào đang chờ duyệt.', 'No pending proposals right now.', '目前没有待审核的提案。')
                : tr('Chưa có đề xuất nào.', 'No proposals yet.', '暂无提案。')}
            </div>
          ) : (
            visible.map((p) => {
              const sender = p.author_name || p.proposer_name || p.proposer_email || tr('Thành viên CLB', 'Club member', '社团成员');
              const canWithdraw = p.status === 'pending' && (!isAdmin || isMine(p));

              return (
                <div key={p.id} className="rounded-xl border border-slate-200 p-4 bg-white space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                          {proposalKindLabel(p.kind, tr)}
                        </span>
                        {statusBadge(p.status)}
                        {p.author_dept && (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                            {p.author_dept}
                          </span>
                        )}
                      </div>
                      <p className="font-semibold text-slate-900 mt-1 break-words">{p.summary || p.target_id || '—'}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {tr('Người gửi:', 'By:', '提交人：')} {sender}
                        {p.created_at ? ` · ${new Date(p.created_at).toLocaleString('vi-VN')}` : ''}
                      </p>
                    </div>

                    {canWithdraw && (
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => handleWithdraw(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-600 hover:text-rose-700 hover:bg-rose-50 border border-slate-200 shrink-0 disabled:opacity-50"
                        title={tr('Rút đề xuất này', 'Withdraw this proposal', '撤回此提案')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {tr('Rút', 'Withdraw', '撤回')}
                      </button>
                    )}
                  </div>

                  {p.kind === 'campaign_photo' && p.payload?.url && (
                    <div className="flex items-center gap-3 pt-1">
                      <img
                        src={p.payload.url}
                        alt={p.payload.caption || ''}
                        className="w-20 h-16 object-cover rounded-lg border border-slate-200"
                      />
                      {p.payload.caption && <p className="text-xs text-slate-600">{p.payload.caption}</p>}
                    </div>
                  )}

                  {p.kind === 'site_content' && (
                    <SiteContentDiff proposal={p} tr={tr} />
                  )}

                  {(p.review_note || p.reviewer_name) && p.status !== 'pending' && (
                    <div className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-slate-200 space-y-0.5">
                      {p.reviewer_name && (
                        <p className="text-[11px] text-slate-500">
                          {tr('Người duyệt:', 'Reviewed by:', '审核人：')} <span className="font-semibold text-slate-700">{p.reviewer_name}</span>
                          {p.reviewed_at ? ` · ${new Date(p.reviewed_at).toLocaleString('vi-VN')}` : ''}
                        </p>
                      )}
                      {p.review_note && (
                        <p>
                          <span className="font-semibold">{tr('Phản hồi:', 'Note:', '审核备注：')}</span> {p.review_note}
                        </p>
                      )}
                    </div>
                  )}

                  {isAdmin && p.status === 'pending' && (
                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      <input
                        type="text"
                        value={notes[p.id] || ''}
                        onChange={(e) => setNotes((prev) => ({ ...prev, [p.id]: e.target.value }))}
                        placeholder={tr('Ghi chú cho người gửi (tùy chọn)…', 'Optional note for proposer…', '给提交人的备注（可选）…')}
                        className="w-full text-xs px-3 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:border-slate-400"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() => runAction(p, onApprove)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {tr('Duyệt & áp dụng', 'Approve & apply', '批准并应用')}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() => runAction(p, onReject)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          {tr('Từ chối', 'Reject', '拒绝')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}