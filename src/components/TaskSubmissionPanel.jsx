import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, ExternalLink, Loader2, MessageSquareWarning, Send, XCircle } from 'lucide-react';
import { fetchPendingSubmissions, fetchSubmissions, internalErrorMessage, reviewTaskSubmission, submitTaskWork } from '../lib/internalApi';
import { useEngagementUser } from '../lib/engagement';
import { safeUrl } from '../lib/safeUrl';
import { formatVnHm, getTodayVn } from '../lib/time';
import { useTr } from '../lib/tr';

const stamp = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${getTodayVn(d)} ${formatVnHm(d)}`;
};

function StatusChip({ sub, tr }) {
  const map = {
    submitted: ['bg-amber-50 text-amber-800 border-amber-200', tr('Chờ duyệt', 'Waiting for review', '待审核')],
    changes_requested: ['bg-sky-50 text-sky-800 border-sky-200', tr('Cần sửa lại', 'Changes requested', '需修改')],
    approved: ['bg-emerald-50 text-emerald-800 border-emerald-200', tr('Đã duyệt', 'Approved', '已通过')],
    rejected: ['bg-rose-50 text-rose-800 border-rose-200', tr('Không đạt', 'Rejected', '未通过')],
  };
  const [cls, label] = map[sub.status] || map.submitted;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${cls}`}>
      {label}
      {sub.status === 'approved' && sub.pointsAwarded > 0 ? ` • +${sub.pointsAwarded} ${tr('điểm', 'pts', '分')}` : ''}
    </span>
  );
}

function ReviewForm({ sub, task, tr, onDone, onCancel }) {
  const [decision, setDecision] = useState('approved');
  const [note, setNote] = useState('');
  const [points, setPoints] = useState(Number(task.points) || 0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const send = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr('');
    try {
      await reviewTaskSubmission(sub.id, decision, note, decision === 'approved' ? points : 0);
      onDone();
    } catch (error) {
      setErr(internalErrorMessage(error, tr));
    } finally {
      setBusy(false);
    }
  };

  const choices = [
    ['approved', tr('Duyệt đạt', 'Approve', '通过'), CheckCircle2, 'text-emerald-700'],
    ['changes_requested', tr('Yêu cầu sửa', 'Request changes', '要求修改'), MessageSquareWarning, 'text-sky-700'],
    ['rejected', tr('Không đạt', 'Reject', '不通过'), XCircle, 'text-rose-700'],
  ];

  return (
    <form onSubmit={send} className="mt-2 space-y-2 rounded-xl border border-slate-200 bg-white p-2.5" data-testid="review-form">
      <div className="flex flex-wrap gap-1.5">
        {choices.map(([id, label, Icon, color]) => (
          <button
            key={id}
            type="button"
            onClick={() => setDecision(id)}
            aria-pressed={decision === id}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${decision === id ? `border-slate-900 bg-slate-900 text-white` : `border-slate-200 bg-white ${color}`}`}
          >
            <Icon className="h-3 w-3" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
      <textarea
        rows={2}
        maxLength={1000}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={tr('Nhận xét cho người nộp (tùy chọn)', 'Feedback for the author (optional)', '给提交者的反馈（可选）')}
        className="w-full resize-none rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-[#FF6B2C]"
      />
      {decision === 'approved' && (
        <label className="flex items-center gap-2 text-[11px] font-bold text-slate-700">
          {tr('Điểm đóng góp tặng người nộp (0 đến 50)', 'Contribution points for the author (0 to 50)', '奖励提交者的贡献积分（0 到 50）')}
          <input
            type="number"
            min={0}
            max={50}
            value={points}
            onChange={(e) => setPoints(Math.max(0, Math.min(50, Number(e.target.value) || 0)))}
            className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-xs outline-none focus:border-[#FF6B2C]"
          />
        </label>
      )}
      {err && <p className="text-[11px] font-semibold text-red-600">{err}</p>}
      <div className="flex justify-end gap-1.5">
        <button type="button" onClick={onCancel} className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-600">
          {tr('Hủy', 'Cancel', '取消')}
        </button>
        <button type="submit" disabled={busy} className="inline-flex items-center gap-1 rounded-lg bg-[#FF6B2C] px-3 py-1 text-[11px] font-extrabold text-white hover:bg-[#e85a1d] disabled:opacity-60">
          {busy && <Loader2 className="h-3 w-3 animate-spin" />}
          {tr('Gửi kết quả', 'Send result', '提交结果')}
        </button>
      </div>
    </form>
  );
}

/**
 * Lịch sử các lần nộp của một đầu việc (chế độ bảng riêng). Mở ra mới tải để danh sách việc không bị chậm.
 * canSubmit: người được giao / cùng ban / quản lý. canReview: Trưởng-Phó ban đó hoặc Ban điều hành.
 */
export default function TaskSubmissionPanel({ task, canSubmit, canReview, onChanged, onOpenResource }) {
  const tr = useTr();
  const me = useEngagementUser();
  const [open, setOpen] = useState(false);
  const [subs, setSubs] = useState(null);
  const [error, setError] = useState('');
  const [reviewing, setReviewing] = useState('');
  const [form, setForm] = useState({ url: '', note: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      setSubs(await fetchSubmissions(task.id));
    } catch (e) {
      setSubs([]);
      setError(internalErrorMessage(e, tr));
    }
  }, [task.id, tr]);

  useEffect(() => {
    if (open && subs === null) load();
  }, [open, subs, load]);

  const submit = async (e) => {
    e.preventDefault();
    const url = form.url.trim();
    if (!url || busy) return;
    setBusy(true);
    setError('');
    try {
      await submitTaskWork(task.id, url, form.note.trim());
      setForm({ url: '', note: '' });
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      setError(internalErrorMessage(err, tr));
    } finally {
      setBusy(false);
    }
  };

  const latest = subs && subs[0];
  const canSendNew = canSubmit && task.status !== 'done' && !(latest && latest.status === 'submitted' && latest.userId === me?.id);

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/60 text-xs" data-testid="task-submissions">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left font-extrabold text-slate-800"
      >
        <span className="inline-flex items-center gap-1.5">
          <Send className="h-3.5 w-3.5 text-[#FF6B2C]" aria-hidden="true" />
          {tr('Bài nộp & duyệt', 'Submissions & review', '提交与审核')}
          {subs && subs.length > 0 ? ` (${subs.length})` : ''}
        </span>
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {open && (
        <div className="space-y-2 border-t border-slate-200 px-3 py-2.5">
          {subs === null && <Loader2 className="h-4 w-4 animate-spin text-slate-400" />}
          {subs && subs.length === 0 && !error && (
            <p className="text-[11px] text-slate-500">{tr('Chưa có bài nộp nào.', 'No submissions yet.', '暂无提交。')}</p>
          )}
          {subs &&
            subs.map((s) => {
              const isMine = me && s.userId === me.id;
              const blockedSelf = isMine && !me?.isAdmin;
              return (
                <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-2.5" data-testid="submission-item">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-bold text-slate-800">
                      {tr('Lần', 'Version', '第')} {s.version} • {s.authorName || tr('Thành viên', 'Member', '成员')}
                    </span>
                    <StatusChip sub={s} tr={tr} />
                  </div>
                  <p className="text-[10px] text-slate-400">{stamp(s.createdAt)}</p>
                  {s.note && <p className="mt-1 rounded-lg bg-slate-50 px-2 py-1 text-[11px] text-slate-700">“{s.note}”</p>}
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <a href={safeUrl(s.url)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-700 hover:border-[#FF6B2C] hover:text-[#FF6B2C]">
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      {tr('Mở link', 'Open link', '打开链接')}
                    </a>
                    {onOpenResource && (
                      <button type="button" onClick={() => onOpenResource(s.url)} className="rounded-lg bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-slate-800">
                        {tr('Xem tại chỗ', 'View here', '就地查看')}
                      </button>
                    )}
                    {canReview && s.status === 'submitted' && reviewing !== s.id && (
                      <button
                        type="button"
                        disabled={blockedSelf}
                        title={blockedSelf ? tr('Bạn không thể tự duyệt bài của mình.', 'You cannot review your own work.', '不能审核自己的提交。') : ''}
                        onClick={() => setReviewing(s.id)}
                        className="rounded-lg bg-[#FF6B2C] px-2.5 py-0.5 text-[11px] font-extrabold text-white hover:bg-[#e85a1d] disabled:cursor-not-allowed disabled:bg-slate-300"
                      >
                        {tr('Duyệt bài', 'Review', '审核')}
                      </button>
                    )}
                  </div>
                  {s.reviewNote && (
                    <p className="mt-1.5 rounded-lg bg-orange-50 px-2 py-1 text-[11px] text-slate-700">
                      <strong>{s.reviewerName || tr('Người duyệt', 'Reviewer', '审核人')}:</strong> {s.reviewNote}
                    </p>
                  )}
                  {reviewing === s.id && (
                    <ReviewForm
                      sub={s}
                      task={task}
                      tr={tr}
                      onCancel={() => setReviewing('')}
                      onDone={async () => {
                        setReviewing('');
                        await load();
                        if (onChanged) onChanged();
                      }}
                    />
                  )}
                </div>
              );
            })}

          {error && <p className="text-[11px] font-semibold text-red-600">{error}</p>}

          {canSendNew && (
            <form onSubmit={submit} className="space-y-1.5 rounded-xl border border-orange-200 bg-orange-50/60 p-2.5" data-testid="submit-form">
              <p className="font-extrabold text-[#C2410C]">
                {latest && latest.status === 'changes_requested'
                  ? tr('Nộp lại bản đã sửa', 'Submit the revised version', '提交修改后的版本')
                  : tr('Nộp link sản phẩm', 'Submit your work link', '提交作品链接')}
              </p>
              <input
                type="url"
                required
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                placeholder={tr('Dán link Drive / Docs / Canva / Figma...', 'Paste a Drive / Docs / Canva / Figma link...', '粘贴 Drive / Docs / Canva / Figma 链接...')}
                className="w-full rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#FF6B2C]"
              />
              <input
                type="text"
                maxLength={1000}
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                placeholder={tr('Ghi chú cho người duyệt (tùy chọn)', 'Note for the reviewer (optional)', '给审核人的备注（可选）')}
                className="w-full rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#FF6B2C]"
              />
              <div className="flex justify-end">
                <button type="submit" disabled={busy} className="inline-flex items-center gap-1 rounded-lg bg-[#FF6B2C] px-3 py-1 text-[11px] font-extrabold text-white hover:bg-[#e85a1d] disabled:opacity-60">
                  {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                  {tr('Gửi nộp bài', 'Submit', '提交')}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

/** Hàng chờ cho Trưởng/Phó ban và Ban điều hành: các bài nộp đang chờ duyệt. RLS tự lọc theo ban mình quản lý. */
export function PendingReviewQueue({ tasks, onFocusTask, reloadKey }) {
  const tr = useTr();
  const [rows, setRows] = useState(null);

  useEffect(() => {
    let alive = true;
    fetchPendingSubmissions()
      .then((r) => alive && setRows(r))
      .catch(() => alive && setRows([]));
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  if (!rows || rows.length === 0) return null;
  const byId = new Map((tasks || []).map((t) => [t.id, t]));
  return (
    <div className="mt-4 rounded-3xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5" data-testid="pending-queue">
      <h3 className="text-sm font-extrabold text-amber-900">
        {tr(`Có ${rows.length} bài nộp đang chờ duyệt`, `${rows.length} submission${rows.length === 1 ? '' : 's'} waiting for review`, `有 ${rows.length} 份提交等待审核`)}
      </h3>
      <ul className="mt-2 space-y-1.5">
        {rows.slice(0, 8).map((s) => {
          const t = byId.get(s.taskId);
          return (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs">
              <span className="min-w-0 truncate">
                <strong className="text-slate-900">{t ? t.title : s.taskId}</strong>
                <span className="text-slate-500"> • {s.authorName} • {tr('lần', 'v', '第')} {s.version}</span>
              </span>
              {t && (
                <button type="button" onClick={() => onFocusTask(t)} className="shrink-0 rounded-full bg-[#FF6B2C] px-3 py-1 text-[11px] font-extrabold text-white hover:bg-[#e85a1d]">
                  {tr('Đi tới việc này', 'Go to this task', '前往该任务')}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
