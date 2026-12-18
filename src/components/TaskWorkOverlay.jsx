import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  History,
  Loader2,
  LogOut,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import { classifyDocUrl, docKindLabel } from '../lib/docEmbed';
import { downloadCsv } from '../lib/csv';
import { auditCsvFilename, auditCsvHeaders, auditCsvRows } from '../lib/taskAuditCsv';
import { internalErrorMessage } from '../lib/internalApi';
import {
  fetchTaskAudit,
  formatDuration,
  getAccessToken,
  logTaskEvent,
  logTaskEventOnUnload,
  newSessionId,
} from '../lib/taskAuditApi';
import { useEngagementUser } from '../lib/engagement';
import { safeEmbedUrl, safeUrl } from '../lib/safeUrl';
import { formatVnHm, getTodayVn } from '../lib/time';
import { useTr } from '../lib/tr';

const EVENT_DOT = {
  open: 'bg-sky-500',
  exit_request: 'bg-amber-500',
  exit_cancel: 'bg-slate-400',
  exit_confirm: 'bg-emerald-600',
  session_end: 'bg-rose-500',
  submit: 'bg-brand',
  approved: 'bg-emerald-600',
  changes_requested: 'bg-sky-600',
  rejected: 'bg-rose-600',
  doc_change: 'bg-violet-500',
};

function stampOf(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const day = getTodayVn(d);
  return day === getTodayVn() ? formatVnHm(d) : `${day.slice(5)} ${formatVnHm(d)}`;
}

function eventLabel(ev, tr) {
  switch (ev) {
    case 'open':
      return tr('Mở khung làm việc', 'Opened the workspace', '打开工作区');
    case 'exit_request':
      return tr('Bấm thoát', 'Clicked exit', '点击退出');
    case 'exit_cancel':
      return tr('Ở lại làm tiếp', 'Stayed to keep working', '留下继续工作');
    case 'exit_confirm':
      return tr('Xác nhận thoát', 'Confirmed exit', '确认退出');
    case 'session_end':
      return tr('Đóng trang không bấm thoát', 'Closed the page without exiting', '未点击退出直接关闭页面');
    case 'submit':
      return tr('Nộp bài', 'Submitted work', '提交作业');
    case 'approved':
      return tr('Duyệt đạt', 'Approved', '审核通过');
    case 'changes_requested':
      return tr('Yêu cầu sửa lại', 'Requested changes', '要求修改');
    case 'rejected':
      return tr('Không đạt', 'Rejected', '未通过');
    case 'doc_change': {
      return tr('Đổi link tài liệu', 'Changed document links', '更改文档链接');
    }
    default:
      return ev;
  }
}

function AuditRow({ row, tr }) {
  const extras = [];
  if (row.event === 'exit_confirm' || row.event === 'session_end') {
    if (row.durationSeconds != null) {
      extras.push(`${tr('làm', 'worked', '工作')} ${formatDuration(row.durationSeconds)}`);
    }
  }
  if (row.event === 'exit_confirm' && row.finished != null) {
    extras.push(row.finished ? tr('đã xong', 'finished', '已完成') : tr('chưa xong', 'not finished', '未完成'));
  }
  if (row.event === 'doc_change') {
    const m = row.note.match(/^add=(\d+);remove=(\d+)$/);
    if (m) extras.push(`+${m[1]} / −${m[2]}`);
  }
  const noteText = row.event === 'doc_change' ? '' : row.note;
  return (
    <li className="flex min-w-0 items-baseline gap-1.5 py-0.5 text-[11px] leading-snug text-slate-700" data-testid="audit-row" data-event={row.event}>
      <span className={`mt-1 h-1.5 w-1.5 shrink-0 self-start rounded-full ${EVENT_DOT[row.event] || 'bg-slate-400'}`} aria-hidden="true" />
      <span className="shrink-0 tabular-nums font-semibold text-slate-600">{stampOf(row.createdAt)}</span>
      <span className="min-w-0 truncate">
        <strong className="font-bold text-slate-900">{row.userName || tr('Thành viên', 'Member', '成员')}</strong>
        {' · '}
        {eventLabel(row.event, tr)}
        {extras.length > 0 && <span className="text-slate-600"> ({extras.join(' · ')})</span>}
        {noteText && <span className="text-slate-600"> — “{noteText}”</span>}
      </span>
    </li>
  );
}

/**
 * Khung "Làm task / Nộp task" kiểu Google Classroom: tài liệu nhúng chiếm 80% chiều cao màn hình,
 * nhật ký + nút điều khiển chiếm 15%, cả khối nằm giữa màn hình (95% x 95%).
 *
 * Props:
 *  task            đầu việc đang mở
 *  docs            [{ id, label, url, role }] (getTaskDocs)
 *  initialIndex    tài liệu mở đầu tiên
 *  startWithSubmit mở sẵn hộp nộp bài
 *  auditEnabled    true khi đang dùng bảng riêng (dot-6); false ở chế độ cũ
 *  canSubmit       được nộp bài hay không
 *  canMarkDone     quản lý được bấm "Duyệt hoàn thành"
 *  onMarkDone()    duyệt hoàn thành task
 *  onSubmit(url, note) => Promise   nộp bài (ném lỗi nếu thất bại)
 *  onClose()       đóng khung (chỉ gọi sau khi đã xác nhận thoát)
 */
export default function TaskWorkOverlay({
  task,
  docs,
  initialIndex = 0,
  startWithSubmit = false,
  auditEnabled = true,
  canSubmit = true,
  canMarkDone = false,
  onMarkDone,
  onSubmit,
  onClose,
}) {
  const tr = useTr();
  const me = useEngagementUser();
  const taskId = task?.id;

  const [active, setActive] = useState(() => Math.min(Math.max(0, initialIndex), Math.max(0, docs.length - 1)));
  const [frameKey, setFrameKey] = useState(0);
  const [frameLoading, setFrameLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [hintOn, setHintOn] = useState(true);

  const [elapsed, setElapsed] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [finished, setFinished] = useState(null);
  const [exitNote, setExitNote] = useState('');
  const [exiting, setExiting] = useState(false);

  const [submitOpen, setSubmitOpen] = useState(Boolean(startWithSubmit && canSubmit));
  const [submitUrl, setSubmitUrl] = useState('');
  const [submitNote, setSubmitNote] = useState('');
  const [submitBusy, setSubmitBusy] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedNow, setSubmittedNow] = useState(false);

  const [audit, setAudit] = useState({ state: 'loading', rows: [] });
  const [scope, setScope] = useState('all');
  const [exporting, setExporting] = useState('idle'); // idle | busy | error

  const sessionRef = useRef(newSessionId());
  const startedAtRef = useRef(Date.now());
  const openedRef = useRef(false);
  const endedRef = useRef(false);
  const aliveRef = useRef(true);
  const tokenRef = useRef('');
  const dialogRef = useRef(null);
  const stayBtnRef = useRef(null);
  const confirmRef = useRef(false);
  const docLabelRef = useRef('');

  const doc = docs[active] || docs[0] || null;
  const info = useMemo(() => classifyDocUrl(doc?.url), [doc?.url]);
  const docLabel = doc?.label || '';
  docLabelRef.current = docLabel;

  /* ---- nhật ký ---- */
  const reloadAudit = useCallback(async () => {
    if (!auditEnabled || !taskId) {
      setAudit({ state: 'unsupported', rows: [] });
      return;
    }
    try {
      const res = await fetchTaskAudit(taskId);
      if (!aliveRef.current) return;
      setAudit(res.supported ? { state: 'ok', rows: res.rows } : { state: 'unsupported', rows: [] });
    } catch {
      if (aliveRef.current) setAudit((prev) => ({ state: 'error', rows: prev.rows }));
    }
  }, [auditEnabled, taskId]);

  const record = useCallback(
    async (event, extra = {}) => {
      if (!auditEnabled || !taskId) return { ok: false };
      return logTaskEvent({ taskId, event, sessionId: sessionRef.current, doc: docLabel, ...extra });
    },
    [auditEnabled, taskId, docLabel]
  );

  // Mở khung: ghi một dòng "mở", chống ghi đôi khi React chạy hiệu ứng hai lần.
  useEffect(() => {
    aliveRef.current = true;
    startedAtRef.current = Date.now();
    let cancelled = false;
    (async () => {
      if (!openedRef.current) {
        openedRef.current = true;
        await record('open');
      }
      if (!cancelled) reloadAudit();
    })();
    const poll = setInterval(reloadAudit, 45000);
    return () => {
      cancelled = true;
      clearInterval(poll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mã đăng nhập dùng cho ghi nhật ký lúc đóng tab (làm mới mỗi 4 phút).
  useEffect(() => {
    if (!auditEnabled) return undefined;
    let stop = false;
    const refresh = async () => {
      const t = await getAccessToken();
      if (!stop) tokenRef.current = t;
    };
    refresh();
    const id = setInterval(refresh, 240000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [auditEnabled]);

  // Đóng tab / thoát trang mà chưa bấm thoát: ghi "đóng đột ngột". Rời khỏi màn hình (không xác nhận) cũng vậy.
  useEffect(() => {
    if (!auditEnabled) return undefined;
    const onHide = () => {
      if (endedRef.current) return;
      endedRef.current = true;
      logTaskEventOnUnload(
        { taskId, event: 'session_end', sessionId: sessionRef.current, doc: docLabelRef.current, seconds: (Date.now() - startedAtRef.current) / 1000 },
        tokenRef.current
      );
    };
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      aliveRef.current = false;
      // Hoãn một nhịp: nếu chỉ là React gắn lại (StrictMode) thì aliveRef sẽ được bật lại ở hiệu ứng "mở khung".
      setTimeout(() => {
        if (aliveRef.current || endedRef.current) return;
        endedRef.current = true;
        logTaskEvent({
          taskId,
          event: 'session_end',
          sessionId: sessionRef.current,
          doc: docLabelRef.current,
          seconds: (Date.now() - startedAtRef.current) / 1000,
        });
      }, 0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auditEnabled, taskId]);

  // Gợi ý nổi ở đáy tài liệu chỉ hiện vài giây rồi tự ẩn (để không che thanh tab của Google Sheets).
  useEffect(() => {
    setHintOn(true);
    const id = setTimeout(() => setHintOn(false), 9000);
    return () => clearTimeout(id);
  }, [active, frameKey]);

  /* ---- đồng hồ phiên ---- */
  useEffect(() => {
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  /* ---- khóa cuộn trang nền ---- */
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  /* ---- thoát ---- */
  const requestExit = useCallback(() => {
    if (confirmRef.current) return;
    confirmRef.current = true;
    setConfirmOpen(true);
    record('exit_request');
  }, [record]);

  const stay = useCallback(() => {
    confirmRef.current = false;
    setConfirmOpen(false);
    setFinished(null);
    setExitNote('');
    record('exit_cancel').then(reloadAudit);
  }, [record, reloadAudit]);

  const confirmExit = useCallback(async () => {
    if (exiting || finished === null) return;
    setExiting(true);
    endedRef.current = true;
    // Chờ tối đa ~2,5 giây để nhật ký kịp ghi; mạng chậm cũng không giữ người dùng lại.
    await Promise.race([
      record('exit_confirm', {
        seconds: (Date.now() - startedAtRef.current) / 1000,
        finished,
        note: exitNote.trim(),
      }),
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ]);
    onClose?.();
  }, [exiting, finished, record, exitNote, onClose]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (confirmOpen) stay();
      else if (submitOpen) setSubmitOpen(false);
      else requestExit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmOpen, submitOpen, stay, requestExit]);

  useEffect(() => {
    if (confirmOpen) stayBtnRef.current?.focus();
  }, [confirmOpen]);

  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  /* ---- nộp bài ---- */
  const openSubmit = useCallback(() => {
    setSubmitError('');
    setSubmitUrl((cur) => cur || doc?.url || '');
    setSubmitOpen(true);
  }, [doc]);

  useEffect(() => {
    if (startWithSubmit && canSubmit && !submitUrl && doc) setSubmitUrl(doc.url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendSubmit = async (e) => {
    e.preventDefault();
    if (submitBusy) return;
    const url = submitUrl.trim();
    if (!/^https?:\/\/\S+$/i.test(url)) {
      setSubmitError(tr('Liên kết nộp bài phải bắt đầu bằng http:// hoặc https://', 'The submission link must start with http:// or https://', '提交链接必须以 http:// 或 https:// 开头'));
      return;
    }
    setSubmitBusy(true);
    setSubmitError('');
    try {
      await onSubmit?.(url, submitNote.trim());
      setSubmittedNow(true);
      setSubmitOpen(false);
      setSubmitNote('');
      reloadAudit();
    } catch (err) {
      setSubmitError(internalErrorMessage(err, tr));
    } finally {
      setSubmitBusy(false);
    }
  };

  const copyLink = async () => {
    if (!doc?.url) return;
    try {
      await navigator.clipboard.writeText(doc.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* trình duyệt chặn clipboard: bỏ qua */
    }
  };

  const rows = useMemo(() => {
    if (scope === 'mine' && me?.id) return audit.rows.filter((r) => r.userId === me.id);
    return audit.rows;
  }, [audit.rows, scope, me?.id]);
  const hasOthers = useMemo(() => audit.rows.some((r) => r.userId && me?.id && r.userId !== me.id), [audit.rows, me?.id]);

  // Tải nhật ký ra CSV: lấy lại đủ (tối đa 1.000 sự kiện gần nhất) thay vì chỉ các dòng đang hiện. Chỉ ra được những gì
  // người này vốn được xem (quyền do cơ sở dữ liệu quyết định), theo đúng phạm vi "Cả task" / "Của tôi" đang chọn.
  const exportCsv = useCallback(async () => {
    if (exporting === 'busy' || !taskId) return;
    setExporting('busy');
    try {
      const res = await fetchTaskAudit(taskId, 1000);
      if (!res.supported) throw new Error('unsupported');
      const list = scope === 'mine' && me?.id ? res.rows.filter((r) => r.userId === me.id) : res.rows;
      downloadCsv(auditCsvFilename(task?.title), auditCsvHeaders(tr), auditCsvRows(list, tr, eventLabel));
      if (aliveRef.current) setExporting('idle');
    } catch {
      if (aliveRef.current) setExporting('error');
    }
  }, [exporting, taskId, scope, me?.id, task?.title, tr]);

  const needSubmitHint = finished === true && canSubmit && !submittedNow && task?.status !== 'review' && task?.status !== 'done';

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm"
      data-testid="task-work-overlay"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={tr('Khung làm việc', 'Task workspace', '任务工作区') + ': ' + (task?.title || '')}
        className="relative grid h-[95%] w-[95%] max-w-[1920px] overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-2xl outline-none"
        style={{ gridTemplateRows: 'minmax(0, 80fr) minmax(108px, 15fr)', gridTemplateColumns: 'minmax(0, 1fr)' }}
        data-testid="task-work-frame"
      >
        {/* ===== 80%: tài liệu ===== */}
        <section className="flex min-h-0 flex-col" aria-label={tr('Tài liệu làm việc', 'Working document', '工作文档')} data-testid="work-doc-area">
          <div className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-slate-200 bg-slate-50 px-2.5 py-1.5 sm:flex-nowrap sm:px-3">
            <div className="flex min-w-0 max-w-[58%] items-center gap-2 sm:max-w-[34%]">
              <span className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-brand sm:flex">
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900" title={task?.title}>{task?.title}</p>
                <p className="truncate text-[10px] font-semibold text-slate-600">
                  {task?.department ? `${tr('Ban', 'Dept.', '部门')} ${task.department}` : ''}
                </p>
              </div>
            </div>

            <div role="tablist" aria-label={tr('Các tài liệu của task', 'Task documents', '任务文档')} className="order-3 flex w-full min-w-0 items-center gap-1 overflow-x-auto sm:order-none sm:w-auto sm:flex-1">
              {docs.map((d, i) => {
                const k = classifyDocUrl(d.url).kind;
                return (
                  <button
                    key={d.id}
                    type="button"
                    role="tab"
                    aria-selected={i === active}
                    onClick={() => {
                      setActive(i);
                      setFrameLoading(true);
                    }}
                    className={`inline-flex max-w-[190px] shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                      i === active ? 'bg-orange-700 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-orange-50 hover:text-brand'
                    }`}
                    data-testid="work-tab"
                  >
                    <span className="truncate">{d.label}</span>
                    <span className={`hidden shrink-0 text-[10px] font-semibold md:inline ${i === active ? 'text-white' : 'text-slate-600'}`}>
                      {docKindLabel(k, tr)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:ml-0">
              {canMarkDone && task?.status !== 'done' && (
                <button
                  type="button"
                  onClick={onMarkDone}
                  className="hidden items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-emerald-800 lg:inline-flex"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {tr('Duyệt hoàn thành', 'Mark done', '标记完成')}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setFrameLoading(true);
                  setFrameKey((n) => n + 1);
                }}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-brand hover:text-brand"
                title={tr('Tải lại tài liệu', 'Reload document', '重新加载文档')}
                aria-label={tr('Tải lại tài liệu', 'Reload document', '重新加载文档')}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-bold text-slate-700 hover:border-brand hover:text-brand"
                title={tr('Sao chép liên kết tài liệu', 'Copy document link', '复制文档链接')}
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                <span className="hidden xl:inline">{copied ? tr('Đã chép', 'Copied', '已复制') : tr('Chép link', 'Copy link', '复制链接')}</span>
              </button>
              {doc && (
                <a
                  href={safeUrl(doc.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-bold text-slate-700 hover:border-brand hover:text-brand"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{tr('Mở tab mới', 'Open in new tab', '新标签页打开')}</span>
                </a>
              )}
            </div>
          </div>

          <div className="relative min-h-0 flex-1 bg-slate-100">
            {doc && info.canEmbed ? (
              <>
                <iframe
                  key={`${doc.url}-${frameKey}`}
                  src={safeEmbedUrl(info.embedUrl)}
                  title={doc.label}
                  className="h-full w-full border-0 bg-white"
                  allow="clipboard-read; clipboard-write; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads allow-storage-access-by-user-activation"
                  onLoad={() => setFrameLoading(false)}
                  data-testid="work-iframe"
                />
                {frameLoading && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-100/80 text-xs font-bold text-slate-600" aria-live="polite">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand" aria-hidden="true" />
                    {tr('Đang mở tài liệu...', 'Opening the document...', '正在打开文档...')}
                  </div>
                )}
                <p className={`pointer-events-none absolute bottom-1.5 left-1/2 hidden max-w-[92%] -translate-x-1/2 truncate rounded-full bg-slate-900/85 px-3 py-1 text-[10px] font-semibold text-white transition-opacity duration-500 md:block ${hintOn && !frameLoading ? 'opacity-100' : 'opacity-0'}`} data-testid="work-hint">
                  {info.viewOnly
                    ? tr('Loại này chỉ xem được trong khung. Muốn chỉnh sửa, bấm "Mở tab mới".', 'This type is view-only here. To edit, press "Open in new tab".', '此类型在此仅可查看。需要编辑请点“新标签页打开”。')
                    : tr('Không thấy tài liệu hoặc đòi đăng nhập? Hãy đăng nhập Google ở tab khác rồi bấm tải lại, hoặc bấm "Mở tab mới".', 'Cannot see the document or asked to sign in? Sign in to Google in another tab and reload, or press "Open in new tab".', '看不到文档或要求登录？请在其他标签页登录 Google 后重新加载，或点“新标签页打开”。')}
                </p>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center" data-testid="work-noembed">
                <p className="max-w-md text-sm font-bold text-slate-800">
                  {doc
                    ? tr('Liên kết này không nhúng được vào khung làm việc.', 'This link cannot be embedded in the workspace.', '此链接无法嵌入工作区。')
                    : tr('Task này chưa có tài liệu để làm việc.', 'This task has no working document yet.', '此任务还没有工作文档。')}
                </p>
                <p className="max-w-md text-xs text-slate-600">
                  {doc
                    ? tr('Bấm "Mở tab mới" để làm việc. Thời gian bạn ở khung này vẫn được ghi vào nhật ký.', 'Press "Open in new tab" to work. Your time in this window is still recorded in the log.', '请点“新标签页打开”进行工作。你在此窗口的时间仍会记入日志。')
                    : tr('Trưởng ban / Ban điều hành thêm link Google Docs, Sheets, Slides, Forms, Canva hoặc Figma trong phần sửa task.', 'A department head or the Executive Board can add a Google Docs, Sheets, Slides, Forms, Canva or Figma link when editing the task.', '部门负责人或执行委员会可在编辑任务时添加 Google 文档、表格、幻灯片、表单、Canva 或 Figma 链接。')}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* ===== 15%: nhật ký + điều khiển ===== */}
        <section className="relative grid min-h-0 gap-2 border-t border-slate-300 bg-white px-3 py-2"
          style={{ gridTemplateColumns: 'minmax(0, 1fr) auto' }} data-testid="work-audit-area" aria-label={tr('Nhật ký làm việc', 'Work log', '工作日志')}>
          <div className="flex min-h-0 flex-col">
            <div className="flex shrink-0 items-center gap-2">
              <History className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              <h2 className="whitespace-nowrap text-[11px] font-extrabold text-slate-900">{tr('Nhật ký làm việc', 'Work log', '工作日志')}</h2>
              {audit.state === 'ok' && hasOthers && (
                <div className="ml-1 inline-flex shrink-0 overflow-hidden whitespace-nowrap rounded-md border border-slate-200 text-[10px] font-bold" role="group" aria-label={tr('Phạm vi nhật ký', 'Log scope', '日志范围')}>
                  {[
                    ['all', tr('Cả task', 'Whole task', '整个任务')],
                    ['mine', tr('Của tôi', 'Mine', '我的')],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={scope === id}
                      onClick={() => setScope(id)}
                      className={`px-2 py-0.5 ${scope === id ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 hover:bg-slate-100'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              {audit.state === 'loading' && <Loader2 className="h-3 w-3 animate-spin text-slate-500" aria-hidden="true" />}
              {audit.state === 'ok' && rows.length > 0 && (
                <button
                  type="button"
                  data-testid="audit-export"
                  onClick={exportCsv}
                  disabled={exporting === 'busy'}
                  title={tr('Tải nhật ký (tối đa 1.000 sự kiện gần nhất) dạng CSV', 'Download the log (up to the latest 1,000 events) as CSV', '下载日志（最多最近 1,000 条事件）为 CSV')}
                  className="ml-auto inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                >
                  {exporting === 'busy' ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : <Download className="h-3 w-3" aria-hidden="true" />}
                  <span className="sr-only sm:not-sr-only">{tr('Tải CSV', 'Download CSV', '下载 CSV')}</span>
                </button>
              )}
              {exporting === 'error' && (
                <span role="alert" className="shrink-0 text-[10px] font-semibold text-rose-700">
                  {tr('Chưa tải được, thử lại.', 'Could not download, try again.', '暂时无法下载，请重试。')}
                </span>
              )}
            </div>
            <div className="mt-0.5 min-h-0 flex-1 overflow-y-auto pr-1" data-testid="audit-list" tabIndex={0} aria-label={tr('Danh sách sự kiện', 'Event list', '事件列表')}>
              {audit.state === 'unsupported' && (
                <p className="text-[11px] text-slate-600" data-testid="audit-unsupported">
                  {auditEnabled
                    ? tr('Nhật ký chưa được bật cho website này (cần chạy supabase/dot-7.sql).', 'The log is not enabled on this site yet (supabase/dot-7.sql must be run).', '本网站尚未启用日志（需运行 supabase/dot-7.sql）。')
                    : tr('Chế độ lưu cũ chưa hỗ trợ nhật ký (cần chạy supabase/dot-6.sql và dot-7.sql).', 'The legacy storage mode has no log (supabase/dot-6.sql and dot-7.sql are required).', '旧存储模式不支持日志（需运行 supabase/dot-6.sql 和 dot-7.sql）。')}
                </p>
              )}
              {audit.state === 'error' && (
                <p className="text-[11px] text-rose-700">{tr('Chưa tải được nhật ký, sẽ thử lại.', 'Could not load the log, retrying.', '暂时无法加载日志，稍后重试。')}</p>
              )}
              {audit.state === 'ok' && rows.length === 0 && (
                <p className="text-[11px] text-slate-600">{tr('Chưa có sự kiện nào.', 'No events yet.', '暂无事件。')}</p>
              )}
              {rows.length > 0 && (
                <ul className="divide-y divide-slate-100">
                  {rows.map((r) => (
                    <AuditRow key={r.id} row={r} tr={tr} />
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="flex min-w-[132px] flex-col items-stretch justify-between gap-1.5 sm:min-w-[190px]">
            <p className="text-right text-[11px] font-semibold text-slate-700" aria-live="off">
              {tr('Phiên này', 'This session', '本次')}: <span className="tabular-nums font-extrabold text-slate-900" data-testid="work-timer">{formatDuration(elapsed)}</span>
            </p>
            <div className="flex items-center justify-end gap-1.5">
              {canSubmit && (
                <button
                  type="button"
                  onClick={openSubmit}
                  className="inline-flex items-center gap-1 rounded-lg border border-orange-300 bg-orange-50 px-2.5 py-1.5 text-[11px] font-extrabold text-brand hover:bg-orange-100"
                  data-testid="work-submit-open"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  {tr('Nộp bài', 'Submit', '提交')}
                </button>
              )}
              <button
                type="button"
                onClick={requestExit}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-slate-800"
                data-testid="work-exit"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                {tr('Thoát', 'Exit', '退出')}
              </button>
            </div>
          </div>

          {submittedNow && (
            <p className="pointer-events-none absolute bottom-full left-3 mb-1 rounded-full bg-emerald-700 px-3 py-1 text-[11px] font-bold text-white shadow" role="status" data-testid="work-submitted-toast">
              <CheckCircle2 className="mr-1 inline h-3 w-3" aria-hidden="true" />
              {tr('Đã nộp bài, chờ Trưởng ban duyệt.', 'Submitted. Waiting for review.', '已提交，等待审核。')}
            </p>
          )}

          {submitOpen && (
            <form
              onSubmit={sendSubmit}
              className="absolute bottom-full right-3 z-10 mb-2 space-y-2 rounded-2xl border border-orange-200 bg-white p-3 text-xs shadow-xl"
              style={{ width: 'min(440px, 92%)' }}
              data-testid="work-submit-form"
            >
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-brand">{tr('Nộp bài hoàn thiện', 'Submit your finished work', '提交完成的作业')}</span>
                <button type="button" onClick={() => setSubmitOpen(false)} className="rounded p-0.5 text-slate-600 hover:text-slate-900" aria-label={tr('Đóng', 'Close', '关闭')}>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <label className="block">
                <span className="mb-0.5 block text-[11px] font-bold text-slate-700">{tr('Liên kết sản phẩm', 'Link to your work', '作品链接')}</span>
                <input
                  type="url"
                  required
                  value={submitUrl}
                  onChange={(e) => setSubmitUrl(e.target.value)}
                  placeholder="https://docs.google.com/..."
                  className="w-full rounded-xl border border-orange-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand"
                />
              </label>
              <label className="block">
                <span className="mb-0.5 block text-[11px] font-bold text-slate-700">{tr('Ghi chú cho Trưởng ban (tùy chọn)', 'Note for the head (optional)', '给负责人的备注（可选）')}</span>
                <input
                  type="text"
                  maxLength={300}
                  value={submitNote}
                  onChange={(e) => setSubmitNote(e.target.value)}
                  className="w-full rounded-xl border border-orange-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand"
                />
              </label>
              {submitError && <p className="text-[11px] font-semibold text-rose-700" role="alert">{submitError}</p>}
              <div className="flex justify-end gap-1.5">
                <button type="button" onClick={() => setSubmitOpen(false)} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700">
                  {tr('Hủy', 'Cancel', '取消')}
                </button>
                <button type="submit" disabled={submitBusy} className="inline-flex items-center gap-1 rounded-lg bg-orange-700 px-3 py-1 text-[11px] font-extrabold text-white hover:bg-orange-800 disabled:opacity-60" data-testid="work-submit-send">
                  {submitBusy ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : <Send className="h-3 w-3" aria-hidden="true" />}
                  {tr('Gửi nộp bài', 'Send', '提交')}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* ===== Hộp xác nhận thoát ===== */}
        {confirmOpen && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-900/55 p-4" data-testid="exit-confirm-layer">
            <div role="alertdialog" aria-modal="true" aria-labelledby="exit-confirm-title" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl" data-testid="exit-confirm">
              <h2 id="exit-confirm-title" className="text-base font-extrabold text-slate-900">
                {tr('Thoát khỏi khung làm việc?', 'Leave the workspace?', '要退出工作区吗？')}
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                {tr(`Bạn đã làm ${formatDuration(elapsed)} trong phiên này. Tài liệu Google tự lưu, nhưng thời gian và lựa chọn dưới đây sẽ được ghi vào nhật ký.`, `You worked ${formatDuration(elapsed)} this session. Google files save automatically, but your time and choice below are written to the log.`, `本次已工作 ${formatDuration(elapsed)}。Google 文件会自动保存，下面的选择和时间会记入日志。`)}
              </p>
              <fieldset className="mt-3">
                <legend className="text-xs font-extrabold text-slate-900">{tr('Bạn đã hoàn thành phần việc của mình chưa?', 'Have you finished your part?', '你的部分完成了吗？')}</legend>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {[
                    [true, tr('Đã xong', 'Finished', '已完成')],
                    [false, tr('Chưa xong', 'Not yet', '未完成')],
                  ].map(([val, label]) => (
                    <button
                      key={String(val)}
                      type="button"
                      aria-pressed={finished === val}
                      onClick={() => setFinished(val)}
                      className={`rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                        finished === val ? 'border-brand bg-orange-700 text-white' : 'border-slate-300 bg-white text-slate-800 hover:border-brand hover:bg-orange-50'
                      }`}
                      data-testid={val ? 'exit-finished-yes' : 'exit-finished-no'}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="mt-3 block">
                <span className="mb-0.5 block text-[11px] font-bold text-slate-700">{tr('Ghi chú một dòng (tùy chọn)', 'One-line note (optional)', '一句话备注（可选）')}</span>
                <input
                  type="text"
                  maxLength={200}
                  value={exitNote}
                  onChange={(e) => setExitNote(e.target.value)}
                  placeholder={tr('Ví dụ: còn phần số liệu, mai làm tiếp', 'e.g. the figures are left, continuing tomorrow', '例如：数据部分还没做完，明天继续')}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand"
                  data-testid="exit-note"
                />
              </label>
              {needSubmitHint && (
                <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-900" role="status" data-testid="exit-submit-hint">
                  {tr('Bạn chọn "Đã xong" nhưng chưa bấm Nộp bài. Nộp trước để Trưởng ban thấy nhé.', 'You chose "Finished" but have not submitted yet. Submit first so the head can see it.', '你选择了“已完成”，但还没有提交。请先提交，负责人才能看到。')}{' '}
                  <button
                    type="button"
                    className="font-extrabold text-brand underline"
                    onClick={() => {
                      stay();
                      openSubmit();
                    }}
                  >
                    {tr('Nộp bài ngay', 'Submit now', '立即提交')}
                  </button>
                </p>
              )}
              <div className="mt-4 flex justify-end gap-2">
                <button
                  ref={stayBtnRef}
                  type="button"
                  onClick={stay}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-extrabold text-slate-800 hover:bg-slate-50"
                  data-testid="exit-stay"
                >
                  {tr('Ở lại', 'Stay', '留下')}
                </button>
                <button
                  type="button"
                  onClick={confirmExit}
                  disabled={finished === null || exiting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-orange-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-orange-800 disabled:cursor-not-allowed disabled:opacity-50"
                  data-testid="exit-confirm-btn"
                >
                  {exiting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  {tr('Xác nhận thoát', 'Confirm exit', '确认退出')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
