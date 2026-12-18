import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BellRing, Download, Pencil, RotateCcw, Send, Trash2 } from 'lucide-react';
import { TripleField } from '../content/TreeEditor';
import { Badge, Btn, Empty, Field, INPUT, Notice, errorText, useMyEmail } from './ui';
import { CONTENT_GROUPS, CONTENT_SECTIONS } from '../../data/contentRegistry';
import { contentStore, useContentVersion } from '../../lib/contentApp';
import { openContentEditor } from '../../lib/contentBus';
import { confirmDialog, noticeDialog } from '../../lib/dialog';
import { answerQuestion, ANSWER_MAX } from '../../lib/campaignQna';
import { groupFeedback, noteDraftFromFeedback, questionsToCsvRows, QUESTION_STATUS_FLOW } from '../../lib/monitorCore';
import { cleanNoticeRow, formatAudit, listRows, removeRow, restoreTrash, saveRow, sendPush, summarizeStats, tableName, trashDaysLeft, trashLabel } from '../../lib/manageCore';
import { supabase } from '../../lib/supabaseClient';
import { buildCsv } from '../../lib/csv';
import { subscribersToCsv, summarizeSubscribers } from '../../lib/newsletter';
import { printOrigin } from '../../lib/printSheet';
import { safeUrl } from '../../lib/safeUrl';
import { SPONSOR_BUDGETS, SPONSOR_KINDS, inquiriesToCsvRows } from '../../lib/sponsorInquiry';
import { downloadBlob } from '../../lib/thankYou';
import { timeAgo, useTr } from '../../lib/tr';

const pickLabel = (l, tr) => tr(l.vi, l.en, l.zh);

/* ---------------------------------------------------------------- Nội dung các trang */
export function SectionsTab() {
  const tr = useTr();
  useContentVersion();
  const rows = contentStore.getRows();
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  return (
    <div className="space-y-5" data-testid="manage-sections">
      <p className="text-sm text-slate-600">
        {tr(
          'Mỗi phần dưới đây sửa được trực tiếp: chữ, ảnh, thêm bớt mục. Có bản nháp, lịch sử 20 phiên bản và nút hoàn tác. Chưa sửa thì web dùng nội dung gốc.',
          'Each section below is editable: text, images, add or remove items. There are drafts, a 20-version history and an undo button. Untouched sections use the built-in content.',
          '下面每个部分都可直接编辑：文字、图片、增删条目；支持草稿、20 个版本历史与撤销。未修改时使用内置内容。'
        )}
      </p>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Lọc theo tên phần…', 'Filter by section name…', '按栏目名称筛选…')} className={`${INPUT} max-w-sm`} />
      {CONTENT_GROUPS.map((g) => {
        const items = CONTENT_SECTIONS.filter((s) => s.group === g.id).filter((s) => !needle || pickLabel(s.label, tr).toLowerCase().includes(needle) || s.key.toLowerCase().includes(needle));
        if (!items.length) return null;
        return (
          <section key={g.id}>
            <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-brand">{pickLabel(g.label, tr)}</h3>
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
              {items.map((s) => {
                const custom = rows[s.key] !== undefined;
                return (
                  <li key={s.key} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-slate-900">
                        {pickLabel(s.label, tr)}
                        <Badge tone={custom ? 'orange' : 'slate'}>{custom ? tr('Đã sửa', 'Customised', '已修改') : tr('Bản gốc', 'Built-in', '内置')}</Badge>
                      </p>
                      <p className="text-[11px] text-slate-400">{s.key}</p>
                    </div>
                    <Btn icon={Pencil} onClick={() => openContentEditor(s.key)} testid={`manage-edit-${s.key}`}>{tr('Sửa', 'Edit', '编辑')}</Btn>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- Thông báo */
export function NoticesTab({ campaigns = [] }) {
  const tr = useTr();
  const [form, setForm] = useState({ title: { vi: '', en: '', zh: '' }, body: { vi: '', en: '', zh: '' }, link: '', kind: 'info', target_id: '', push: false });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ tone: '', text: '' });
  const [list, setList] = useState({ rows: [], status: 'loading' });

  const reload = useCallback(async () => {
    const r = await listRows(supabase, 'site_notices', { order: 'at', ascending: false, limit: 40 });
    setList({ rows: r.rows, status: r.ok ? 'ready' : 'error' });
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);

  const submit = async () => {
    setMsg({ tone: '', text: '' });
    const c = cleanNoticeRow({ ...form, target_type: form.target_id ? 'campaign' : null });
    if (!c.ok) return setMsg({ tone: 'error', text: errorText(c.error, tr) });
    setBusy(true);
    try {
      const { error } = await supabase.from('site_notices').insert(c.row);
      if (error) return setMsg({ tone: 'error', text: errorText(/row-level/i.test(error.message) ? 'denied' : 'other', tr) });
      let extra = '';
      if (form.push) {
        const { data } = await supabase.auth.getSession();
        const r = await sendPush({ token: data?.session?.access_token || '', title: c.row.title, body: c.row.body || { vi: '' }, url: c.row.link || '/' });
        extra = r.ok
          ? ` ${tr(`Đã đẩy tới ${r.sent} thiết bị${r.failed ? `, ${r.failed} thiết bị lỗi` : ''}.`, `Pushed to ${r.sent} device(s)${r.failed ? `, ${r.failed} failed` : ''}.`, `已推送到 ${r.sent} 台设备${r.failed ? `，${r.failed} 台失败` : ''}。`)}`
          : ` ${errorText(r.error, tr)}`;
      }
      setMsg({ tone: 'ok', text: tr('Đã đăng thông báo, hiện ở chuông trên web.', 'Notice posted; it shows in the site bell.', '通知已发布，会显示在网站铃铛中。') + extra });
      setForm((f) => ({ ...f, title: { vi: '', en: '', zh: '' }, body: { vi: '', en: '', zh: '' }, link: '', push: false }));
      reload();
    } finally {
      setBusy(false);
    }
  };

  const del = async (n) => {
    if (!(await confirmDialog({ message: tr('Xóa thông báo này khỏi chuông của mọi người?', 'Remove this notice from everyone’s bell?', '从所有人的铃铛中移除该通知？'), confirmLabel: tr('Xóa', 'Delete', '删除'), tone: 'danger' }))) return;
    const r = await removeRow(supabase, 'site_notices', n.id);
    if (!r.ok) noticeDialog({ message: errorText(r.error, tr), tone: 'warning' });
    else reload();
  };

  return (
    <div className="space-y-5" data-testid="manage-notices">
      <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
          <BellRing className="h-4 w-4 text-brand" aria-hidden="true" />
          {tr('Đăng thông báo mới', 'Post a new notice', '发布新通知')}
        </h3>
        <div>
          <p className="mb-1 text-xs font-bold text-slate-700">{tr('Tiêu đề', 'Title', '标题')}</p>
          <TripleField value={form.title} onChange={(v) => setForm((f) => ({ ...f, title: v }))} tr={tr} />
        </div>
        <div>
          <p className="mb-1 text-xs font-bold text-slate-700">{tr('Nội dung ngắn (tùy chọn)', 'Short text (optional)', '简短内容（可选）')}</p>
          <TripleField value={form.body} onChange={(v) => setForm((f) => ({ ...f, body: v }))} tr={tr} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={tr('Liên kết khi bấm (vd /chien-dich)', 'Link when clicked (e.g. /chien-dich)', '点击后跳转（如 /chien-dich）')} htmlFor="n-link">
            <input id="n-link" className={INPUT} value={form.link} onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))} />
          </Field>
          <Field label={tr('Gửi cho', 'Send to', '发送对象')} htmlFor="n-target" hint={tr('Chọn chiến dịch để chỉ báo cho người đang theo dõi chiến dịch đó.', 'Pick a campaign to notify only its followers.', '选择项目则只通知关注该项目的人。')}>
            <select id="n-target" className={INPUT} value={form.target_id} onChange={(e) => setForm((f) => ({ ...f, target_id: e.target.value }))}>
              <option value="">{tr('Tất cả mọi người', 'Everyone', '所有人')}</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>{tr('Người theo dõi: ', 'Followers of: ', '关注者：')}{c.title}</option>
              ))}
            </select>
          </Field>
        </div>
        <label className="flex items-start gap-2 text-sm font-semibold text-slate-700">
          <input type="checkbox" className="mt-1" checked={form.push} onChange={(e) => setForm((f) => ({ ...f, push: e.target.checked }))} />
          <span>
            {tr('Gửi cả thông báo đẩy tới các thiết bị đã bật thông báo', 'Also send a push notification to devices that enabled it', '同时向已开启通知的设备发送推送')}
            <span className="block text-[11px] font-normal text-slate-400">{tr('Cần đã cài khóa VAPID trên Vercel. Thông báo đẩy chỉ gửi khi bạn bấm Đăng ở đây, không tự động.', 'Requires VAPID keys on Vercel. Push is sent only when you click Post here, never automatically.', '需要在 Vercel 设置 VAPID 密钥。推送仅在您点击“发布”时发送，不会自动发送。')}</span>
          </span>
        </label>
        {msg.text ? <Notice tone={msg.tone === 'error' ? 'error' : 'info'}>{msg.text}</Notice> : null}
        <Btn tone="primary" icon={Send} onClick={submit} busy={busy} testid="notice-post">{tr('Đăng thông báo', 'Post notice', '发布通知')}</Btn>
      </div>

      <section>
        <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-brand">{tr('Thông báo gần đây', 'Recent notices', '最近的通知')}</h3>
        {list.rows.length === 0 ? (
          <Empty>{tr('Chưa có thông báo nào.', 'No notices yet.', '暂无通知。')}</Empty>
        ) : (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
            {list.rows.map((n) => (
              <li key={n.id} className="flex items-start gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900">{n.title?.[tr.lang] || n.title?.vi}</p>
                  <p className="text-[11px] text-slate-400">{timeAgo(n.at, tr)} · {n.kind}{n.target_type ? ` · ${n.target_type}:${n.target_id}` : ''}</p>
                </div>
                <Btn tone="danger" icon={Trash2} onClick={() => del(n)}>{tr('Xóa', 'Delete', '删除')}</Btn>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------- Hộp hỏi đáp */
function QnaRow({ item, campaignTitle, onDone, tr }) {
  const [text, setText] = useState(item.answer || '');
  const [busy, setBusy] = useState('');
  const run = async (status) => {
    setBusy(status);
    const r = await answerQuestion(supabase, item.id, { answer: text, status });
    setBusy('');
    if (!r.ok) noticeDialog({ message: r.error === 'empty_answer' ? tr('Hãy nhập câu trả lời trước khi đăng.', 'Write an answer before publishing.', '请先填写回答再发布。') : errorText(r.error === 'forbidden' ? 'denied' : r.error, tr), tone: 'warning' });
    else onDone();
  };
  return (
    <li className="space-y-2 px-4 py-3" data-testid="qna-row">
      <p className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-slate-900">
        {item.question}
        <Badge tone={item.status === 'published' ? 'green' : item.status === 'hidden' ? 'slate' : 'amber'}>{item.status === 'published' ? tr('Đã đăng', 'Published', '已发布') : item.status === 'hidden' ? tr('Đã ẩn', 'Hidden', '已隐藏') : tr('Chờ trả lời', 'Awaiting answer', '待回复')}</Badge>
      </p>
      <p className="text-[11px] text-slate-400">{item.asker_name} · {campaignTitle} · {timeAgo(item.created_at, tr)}</p>
      <textarea rows={2} value={text} onChange={(e) => setText(e.target.value.slice(0, ANSWER_MAX))} className={`${INPUT} resize-y`} placeholder={tr('Câu trả lời của câu lạc bộ…', 'The club’s answer…', '社团的回答…')} />
      <div className="flex flex-wrap gap-2">
        <Btn tone="primary" onClick={() => run('published')} busy={busy === 'published'}>{tr('Đăng câu trả lời', 'Publish answer', '发布回答')}</Btn>
        <Btn onClick={() => run('hidden')} busy={busy === 'hidden'}>{tr('Ẩn', 'Hide', '隐藏')}</Btn>
      </div>
    </li>
  );
}

export function QnaTab({ campaigns = [] }) {
  const tr = useTr();
  const [state, setState] = useState({ rows: [], status: 'loading', error: '' });
  const [filter, setFilter] = useState('pending');
  const reload = useCallback(async () => {
    const r = await listRows(supabase, 'campaign_qna', { order: 'created_at', ascending: false, limit: 300 });
    setState({ rows: r.rows, status: r.ok ? 'ready' : 'error', error: r.error || '' });
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  const titleOf = (id) => campaigns.find((c) => String(c.id) === String(id))?.title || id;
  const shown = state.rows.filter((r) => filter === 'all' || r.status === filter);
  const pending = state.rows.filter((r) => r.status === 'pending').length;
  return (
    <div className="space-y-4" data-testid="manage-qna">
      <div className="flex flex-wrap items-center gap-2">
        {[['pending', tr(`Chờ trả lời (${pending})`, `Awaiting (${pending})`, `待回复（${pending}）`)], ['published', tr('Đã đăng', 'Published', '已发布')], ['hidden', tr('Đã ẩn', 'Hidden', '已隐藏')], ['all', tr('Tất cả', 'All', '全部')]].map(([id, label]) => (
          <button key={id} type="button" onClick={() => setFilter(id)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${filter === id ? 'bg-orange-700 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand'}`}>{label}</button>
        ))}
      </div>
      {state.status === 'error' ? <Notice tone="warn">{errorText(state.error, tr)}</Notice> : null}
      {shown.length === 0 ? <Empty>{tr('Không có câu hỏi nào ở mục này.', 'No questions here.', '此处没有问题。')}</Empty> : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
          {shown.map((it) => <QnaRow key={`${it.id}-${it.status}-${it.answer || ''}`} item={it} campaignTitle={titleOf(it.campaign_id)} onDone={reload} tr={tr} />)}
        </ul>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Nhật ký thay đổi */
export function AuditTab() {
  const tr = useTr();
  const [state, setState] = useState({ rows: [], status: 'loading', error: '' });
  const [tbl, setTbl] = useState('');
  const [open, setOpen] = useState('');
  useEffect(() => {
    listRows(supabase, 'admin_audit', { order: 'at', ascending: false, limit: 300 }).then((r) => setState({ rows: r.rows, status: r.ok ? 'ready' : 'error', error: r.error || '' }));
  }, []);
  const tables = useMemo(() => [...new Set(state.rows.map((r) => r.tbl))].sort(), [state.rows]);
  const shown = state.rows.filter((r) => !tbl || r.tbl === tbl);
  return (
    <div className="space-y-4" data-testid="manage-audit">
      <p className="text-sm text-slate-600">{tr('Ai đã thêm, sửa hay xóa gì và lúc nào. Chỉ Ban Điều hành / Ban Dev xem được; nhật ký giữ khoảng 400 ngày.', 'Who added, edited or deleted what, and when. Only Executive / Dev can see this; kept for about 400 days.', '谁在何时添加、修改或删除了什么。仅执行委员会 / 技术组可见，保留约 400 天。')}</p>
      <select value={tbl} onChange={(e) => setTbl(e.target.value)} className={`${INPUT} max-w-xs`} aria-label={tr('Lọc theo loại', 'Filter by type', '按类型筛选')}>
        <option value="">{tr('Tất cả loại', 'All types', '所有类型')}</option>
        {tables.map((t) => <option key={t} value={t}>{tableName(t, tr.lang)}</option>)}
      </select>
      {state.status === 'error' ? <Notice tone="warn">{errorText(state.error, tr)}</Notice> : null}
      {shown.length === 0 && state.status === 'ready' ? <Empty>{tr('Chưa có thay đổi nào được ghi.', 'No changes recorded yet.', '暂无变更记录。')}</Empty> : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
          {shown.map((r) => {
            const f = formatAudit(r, tr.lang);
            return (
              <li key={r.id} className="px-4 py-2.5">
                <button type="button" onClick={() => setOpen(open === r.id ? '' : r.id)} className="flex w-full flex-wrap items-baseline gap-x-3 text-left">
                  <span className="text-xs font-bold text-slate-900">{f.what}</span>
                  <span className="text-[11px] text-slate-400">{f.when} · {f.who}</span>
                </button>
                {open === r.id ? (
                  <pre className="mt-2 max-h-64 overflow-auto rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600">{JSON.stringify({ truoc: r.old_row, sau: r.new_row }, null, 2)}</pre>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Thùng rác */
export function TrashTab() {
  const tr = useTr();
  const [state, setState] = useState({ rows: [], status: 'loading', error: '' });
  const [busy, setBusy] = useState('');
  const reload = useCallback(async () => {
    const r = await listRows(supabase, 'deleted_items', { order: 'deleted_at', ascending: false, limit: 200 });
    setState({ rows: r.rows, status: r.ok ? 'ready' : 'error', error: r.error || '' });
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  const restore = async (it) => {
    setBusy(it.id);
    const r = await restoreTrash(supabase, it.id);
    setBusy('');
    if (!r.ok) {
      noticeDialog({ message: r.message && /exist|already|duplicate/i.test(r.message) ? tr('Mục này đã được tạo lại nên không khôi phục đè lên được.', 'This item was recreated, so it cannot be restored over it.', '该项已被重新创建，无法覆盖恢复。') : errorText(r.error, tr), tone: 'warning' });
      return;
    }
    noticeDialog({ message: tr('Đã khôi phục. Tải lại trang tương ứng để thấy.', 'Restored. Reload the matching page to see it.', '已恢复，刷新对应页面即可看到。'), tone: 'success' });
    reload();
  };
  return (
    <div className="space-y-4" data-testid="manage-trash">
      <p className="text-sm text-slate-600">{tr('Chiến dịch, bài đăng, nhân sự, lịch và giao dịch bị xóa được giữ 30 ngày ở đây rồi tự dọn. Bấm “Khôi phục” để đưa lại.', 'Deleted campaigns, posts, members, schedule items and transactions are kept here for 30 days, then cleaned up automatically. Click “Restore” to bring one back.', '被删除的项目、帖子、成员、日程和交易会在此保留 30 天后自动清理。点击“恢复”即可找回。')}</p>
      {state.status === 'error' ? <Notice tone="warn">{errorText(state.error, tr)}</Notice> : null}
      {state.rows.length === 0 && state.status === 'ready' ? <Empty>{tr('Thùng rác đang trống.', 'The trash is empty.', '回收站为空。')}</Empty> : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
          {state.rows.map((it) => (
            <li key={it.id} className="flex flex-wrap items-center gap-3 px-4 py-3" data-testid="trash-row">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900">{trashLabel(it, tr.lang)}</p>
                <p className="text-[11px] text-slate-400">{tr('Xóa', 'Deleted', '删除于')} {timeAgo(it.deleted_at, tr)} · {tr(`còn ${trashDaysLeft(it)} ngày`, `${trashDaysLeft(it)} day(s) left`, `还剩 ${trashDaysLeft(it)} 天`)}</p>
              </div>
              <Btn icon={RotateCcw} onClick={() => restore(it)} busy={busy === it.id}>{tr('Khôi phục', 'Restore', '恢复')}</Btn>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Thống kê */
const STAT_NAMES = {
  visit: ['Lượt truy cập', 'Visits', '访问量'],
  search_miss: ['Từ khóa tìm không ra', 'Searches with no result', '无结果的搜索'],
  faq_miss: ['Câu hỏi chưa có trong bộ hỏi đáp (tìm ở trang Hỏi đáp hoặc hỏi Bé Lửa)', 'Questions missing from the FAQ (searched on the FAQ page or asked to Bé Lửa)', '问答库中缺少的问题（在问答页搜索或询问小火苗）'],
  chat_ai: ['Lượt Bé Lửa dùng AI', 'Bé Lửa AI answers', '小火苗 AI 回答次数'],
  chat_faq: ['Lượt Bé Lửa trả lời từ bộ hỏi đáp', 'Bé Lửa answers from the FAQ', '小火苗问答库回答次数'],
  chat_limit: ['Lượt chạm giới hạn trò chuyện', 'Times the chat limit was hit', '触达聊天上限次数'],
  push_on: ['Lượt bật thông báo đẩy', 'Push notifications enabled', '开启推送次数'],
};
export function StatsTab() {
  const tr = useTr();
  const [state, setState] = useState({ rows: [], status: 'loading', error: '' });
  useEffect(() => {
    listRows(supabase, 'site_stats', { order: 'day', ascending: false, limit: 4000 }).then((r) => setState({ rows: r.rows, status: r.ok ? 'ready' : 'error', error: r.error || '' }));
  }, []);
  const s = useMemo(() => summarizeStats(state.rows), [state.rows]);
  const maxDay = Math.max(1, ...s.visitsByDay.map((d) => d.n));
  return (
    <div className="space-y-5" data-testid="manage-stats">
      <p className="text-sm text-slate-600">{tr('Thống kê ẩn danh trong 30 ngày gần nhất: chỉ đếm số lượt, không lưu ai là ai. Các từ khóa “không ra kết quả” cho biết nên viết thêm câu hỏi nào.', 'Anonymous stats for the last 30 days: only counts, never who is who. “No result” terms show which FAQ entries to write next.', '最近 30 天的匿名统计：只计数，不记录身份。“无结果”关键词提示应补充哪些问答。')}</p>
      {state.status === 'error' ? <Notice tone="warn">{errorText(state.error, tr)}</Notice> : null}
      {state.status === 'ready' && state.rows.length === 0 ? <Empty>{tr('Chưa có số liệu.', 'No figures yet.', '暂无数据。')}</Empty> : null}
      {s.visitsByDay.length > 0 ? (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5">
          <p className="text-sm font-extrabold text-slate-900">{tr('Lượt truy cập theo ngày', 'Visits per day', '每日访问量')} · <span className="text-brand">{s.kinds.visit?.total || 0}</span></p>
          <div className="mt-3 flex h-28 items-end gap-1 overflow-x-auto" role="img" aria-label={tr('Biểu đồ cột lượt truy cập theo ngày', 'Bar chart of visits per day', '每日访问量柱状图')}>
            {s.visitsByDay.map((d) => (
              <div key={d.day} className="flex h-full w-4 shrink-0 flex-col justify-end" title={`${d.day}: ${d.n}`}>
                <div className="rounded-t bg-brand" style={{ height: `${Math.max(4, Math.round((d.n / maxDay) * 100))}%` }} />
              </div>
            ))}
          </div>
        </div>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        {Object.keys(s.kinds).filter((k) => k !== 'visit').map((k) => (
          <div key={k} className="rounded-3xl border border-slate-200/80 bg-white p-5">
            <p className="text-sm font-extrabold text-slate-900">{STAT_NAMES[k] ? tr(...STAT_NAMES[k]) : k} · <span className="text-brand">{s.kinds[k].total}</span></p>
            {s.kinds[k].top.length ? (
              <ol className="mt-2 space-y-1 text-xs text-slate-600">
                {s.kinds[k].top.map((t) => (
                  <li key={t.key} className="flex justify-between gap-3"><span className="truncate">{t.key}</span><b className="tabular-nums text-slate-900">{t.n}</b></li>
                ))}
              </ol>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Lỗi kỹ thuật (chỉ Ban Dev) */
export function ErrorsTab() {
  const tr = useTr();
  const [state, setState] = useState({ rows: [], status: 'loading', error: '' });
  const [open, setOpen] = useState('');
  const reload = useCallback(async () => {
    const r = await listRows(supabase, 'client_errors', { order: 'at', ascending: false, limit: 200 });
    setState({ rows: r.rows, status: r.ok ? 'ready' : 'error', error: r.error || '' });
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  const groups = useMemo(() => {
    const m = new Map();
    state.rows.forEach((r) => {
      const g = m.get(r.message) || { message: r.message, n: 0, last: r.at, rows: [] };
      g.n += 1;
      if (r.at > g.last) g.last = r.at;
      g.rows.push(r);
      m.set(r.message, g);
    });
    return [...m.values()].sort((a, b) => b.n - a.n || String(b.last).localeCompare(String(a.last)));
  }, [state.rows]);
  const clear = async () => {
    if (!(await confirmDialog({ message: tr('Xóa toàn bộ nhật ký lỗi đã hiển thị?', 'Delete all the error logs shown?', '删除当前显示的全部错误日志？'), confirmLabel: tr('Xóa', 'Delete', '删除'), tone: 'danger' }))) return;
    const ids = state.rows.map((r) => r.id);
    if (!ids.length) return;
    const { data, error } = await supabase.from('client_errors').delete().in('id', ids).select('id');
    // 0 dòng = RLS chặn (Supabase không báo lỗi), phải coi là chưa xóa.
    if (error || !Array.isArray(data) || data.length === 0) noticeDialog({ message: errorText('denied', tr), tone: 'warning' });
    else reload();
  };
  return (
    <div className="space-y-4" data-testid="manage-errors">
      <p className="text-sm text-slate-600">{tr('Lỗi JavaScript xảy ra trên trình duyệt của người dùng (đã lược bỏ thông tin cá nhân), gom theo nội dung. Chỉ Ban Dev xem được.', 'JavaScript errors from visitors’ browsers (personal data scrubbed), grouped by message. Only the Dev department can see this.', '访客浏览器中的 JavaScript 错误（已去除个人信息），按内容归并。仅技术组可见。')}</p>
      {state.status === 'error' ? <Notice tone="warn">{errorText(state.error, tr)}</Notice> : null}
      {groups.length === 0 && state.status === 'ready' ? <Empty>{tr('Chưa có lỗi nào được ghi. Tốt quá!', 'No errors recorded. Nice!', '暂无错误记录，很好！')}</Empty> : (
        <>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
            {groups.map((g) => (
              <li key={g.message} className="px-4 py-3">
                <button type="button" className="flex w-full flex-wrap items-baseline gap-x-3 text-left" onClick={() => setOpen(open === g.message ? '' : g.message)}>
                  <Badge tone="red">{g.n}×</Badge>
                  <span className="min-w-0 flex-1 break-words text-sm font-bold text-slate-900">{g.message}</span>
                  <span className="text-[11px] text-slate-400">{timeAgo(g.last, tr)}</span>
                </button>
                {open === g.message ? (
                  <div className="mt-2 space-y-2 text-[11px] text-slate-500">
                    {g.rows.slice(0, 3).map((r) => (
                      <div key={r.id} className="rounded-xl bg-slate-50 p-3">
                        <p>{r.url} · {r.release || '—'}</p>
                        <p className="break-all">{r.ua}</p>
                        <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap">{r.stack}</pre>
                      </div>
                    ))}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
          <Btn tone="danger" icon={Trash2} onClick={clear}>{tr('Xóa nhật ký lỗi', 'Clear error log', '清除错误日志')}</Btn>
        </>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Nhà tài trợ */
const INQUIRY_STATUS = [
  { id: 'new', label: ['Mới', 'New', '新'], tone: 'orange' },
  { id: 'contacted', label: ['Đã liên hệ', 'Contacted', '已联系'], tone: 'amber' },
  { id: 'done', label: ['Xong', 'Done', '已完成'], tone: 'green' },
  { id: 'spam', label: ['Rác', 'Spam', '垃圾'], tone: 'slate' },
];

export function SponsorInquiriesTab() {
  const tr = useTr();
  const [state, setState] = useState({ rows: [], status: 'loading', error: '' });
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('open');
  const reload = useCallback(async () => {
    const r = await listRows(supabase, 'sponsor_inquiries', { order: 'created_at', ascending: false, limit: 2000 });
    setState({ rows: r.rows, status: r.ok ? 'ready' : 'error', error: r.error || '' });
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);

  const counts = useMemo(() => {
    const c = { open: 0, new: 0, contacted: 0, done: 0, spam: 0, all: state.rows.length };
    state.rows.forEach((r) => {
      if (c[r.status] !== undefined) c[r.status] += 1;
      if (r.status === 'new' || r.status === 'contacted') c.open += 1;
    });
    return c;
  }, [state.rows]);
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return state.rows
      .filter((r) => (filter === 'all' ? true : filter === 'open' ? r.status === 'new' || r.status === 'contacted' : r.status === filter))
      .filter((r) => !n || [r.org, r.contact_name, r.email, r.phone].some((v) => String(v || '').toLowerCase().includes(n)))
      .slice(0, 300);
  }, [state.rows, q, filter]);

  const setStatus = async (r, status) => {
    const x = await saveRow(supabase, 'sponsor_inquiries', { id: r.id, status }, { isNew: false });
    if (!x.ok) noticeDialog({ message: errorText(x.error, tr), tone: 'warning' });
    else reload();
  };
  const del = async (r) => {
    if (!(await confirmDialog({ message: tr(`Xóa hẳn lời nhắn của "${r.org}"? Việc này không hoàn tác được.`, `Delete the message from "${r.org}" for good? This cannot be undone.`, `永久删除“${r.org}”的留言？此操作无法撤销。`) }))) return;
    const x = await removeRow(supabase, 'sponsor_inquiries', r.id);
    if (!x.ok) noticeDialog({ message: errorText(x.error, tr), tone: 'warning' });
    else reload();
  };
  const exportCsv = () => {
    const { headers, rows } = inquiriesToCsvRows(state.rows);
    downloadBlob(new Blob([buildCsv(headers, rows)], { type: 'text/csv;charset=utf-8' }), `nha-tai-tro-ignisia-${new Date().toISOString().slice(0, 10)}.csv`);
  };
  const kindName = (id) => tr(...(SPONSOR_KINDS.find((k) => k.id === id) || { label: [id, id, id] }).label);
  const budgetName = (id) => tr(...(SPONSOR_BUDGETS.find((b) => b.id === id) || { label: [id, id, id] }).label);
  const statusLabel = (id) => tr(...(INQUIRY_STATUS.find((s) => s.id === id) || { label: [id, id, id] }).label);
  const chips = [
    { id: 'open', label: tr('Cần xử lý', 'To handle', '待处理') },
    ...INQUIRY_STATUS.map((s) => ({ id: s.id, label: statusLabel(s.id) })),
    { id: 'all', label: tr('Tất cả', 'All', '全部') },
  ];

  return (
    <div className="space-y-4" data-testid="manage-sponsors">
      <Notice tone="info">
        {tr(
          'Web chỉ LƯU lời nhắn từ trang Nhà tài trợ, KHÔNG tự gửi thư. Hãy trả lời bằng email hoặc điện thoại người gửi để lại, rồi đổi trạng thái để cả Ban không trả lời trùng. Thông tin chỉ Ban Điều hành và Ban Dev xem được.',
          'The site only STORES messages from the Sponsors page and does NOT email anyone. Reply by the email or phone the sender left, then change the status so nobody answers twice. Only the Executive Board and Dev department can see this.',
          '网站只保存“赞助商”页面的留言，不会自动发信。请通过对方留下的邮箱或电话回复，然后更改状态，避免重复回复。仅执行委员会和技术组可查看。'
        )}
      </Notice>
      <div className="flex flex-wrap items-center gap-2">
        {chips.map((c) => (
          <button key={c.id} type="button" onClick={() => setFilter(c.id)} data-testid={`sponsor-filter-${c.id}`} aria-pressed={filter === c.id} className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold ${filter === c.id ? 'bg-orange-700 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand hover:text-brand'}`}>
            {c.label} <span className="tabular-nums opacity-80">{counts[c.id]}</span>
          </button>
        ))}
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Tìm đơn vị, tên, email…', 'Search organisation, name, email…', '搜索单位、姓名、邮箱…')} className={`${INPUT} max-w-xs`} />
        <div className="ml-auto">
          <Btn icon={Download} onClick={exportCsv} testid="sponsor-export">{tr('Xuất CSV', 'Export CSV', '导出 CSV')}</Btn>
        </div>
      </div>
      {state.status === 'error' ? <Notice tone="warn">{errorText(state.error, tr)}</Notice> : null}
      {shown.length === 0 && state.status === 'ready' ? <Empty>{tr('Chưa có lời nhắn nào ở mục này.', 'No messages in this view yet.', '此栏目暂无留言。')}</Empty> : (
        <ul className="space-y-3">
          {shown.map((r) => {
            const deckRaw = safeUrl(r.deck_url, '');
            const deck = /^https:\/\//i.test(deckRaw) ? deckRaw : '';
            return (
              <li key={r.id} className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5" data-testid="sponsor-row">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-extrabold text-slate-900">{r.org}</p>
                    <p className="text-xs text-slate-500">{r.contact_name} · {timeAgo(r.created_at, tr)} · {r.lang}</p>
                  </div>
                  <Badge tone={(INQUIRY_STATUS.find((s) => s.id === r.status) || {}).tone || 'slate'}>{statusLabel(r.status)}</Badge>
                </div>
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {r.email ? <a className="break-all font-bold text-brand hover:underline" href={`mailto:${r.email}`}>{r.email}</a> : null}
                  {r.phone ? <a className="font-bold text-brand hover:underline" href={`tel:${r.phone}`}>{r.phone}</a> : null}
                </p>
                <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-xs text-slate-600 sm:grid-cols-2">
                  {(r.kinds || []).length ? <div><dt className="inline font-bold text-slate-700">{tr('Hình thức: ', 'Kind: ', '形式：')}</dt><dd className="inline">{r.kinds.map(kindName).join(', ')}</dd></div> : null}
                  <div><dt className="inline font-bold text-slate-700">{tr('Ngân sách: ', 'Budget: ', '预算：')}</dt><dd className="inline">{budgetName(r.budget)}</dd></div>
                  {r.interest ? <div><dt className="inline font-bold text-slate-700">{tr('Quan tâm: ', 'Interested in: ', '感兴趣：')}</dt><dd className="inline">{r.interest}</dd></div> : null}
                  {r.timeframe ? <div><dt className="inline font-bold text-slate-700">{tr('Thời gian: ', 'Timing: ', '时间：')}</dt><dd className="inline">{r.timeframe}</dd></div> : null}
                  {r.benefits ? <div className="sm:col-span-2"><dt className="inline font-bold text-slate-700">{tr('Quyền lợi mong muốn: ', 'Benefits wanted: ', '期望权益：')}</dt><dd className="inline">{r.benefits}</dd></div> : null}
                  {deck ? <div className="sm:col-span-2"><dt className="inline font-bold text-slate-700">{tr('Hồ sơ: ', 'Profile: ', '资料：')}</dt><dd className="inline"><a className="break-all text-brand hover:underline" href={deck} target="_blank" rel="noopener noreferrer">{deck}</a></dd></div> : null}
                </dl>
                {r.note ? <p className="mt-3 whitespace-pre-wrap break-words rounded-2xl bg-slate-50 px-3 py-2 text-sm leading-relaxed text-slate-700">{r.note}</p> : null}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    {tr('Trạng thái', 'Status', '状态')}
                    <select value={r.status} onChange={(e) => setStatus(r, e.target.value)} data-testid="sponsor-status" className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold">
                      {INQUIRY_STATUS.map((s) => <option key={s.id} value={s.id}>{statusLabel(s.id)}</option>)}
                    </select>
                  </label>
                  <div className="ml-auto"><Btn tone="danger" icon={Trash2} onClick={() => del(r)}>{tr('Xóa', 'Delete', '删除')}</Btn></div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Bản tin */
export function NewsletterTab() {
  const tr = useTr();
  const [state, setState] = useState({ rows: [], status: 'loading', error: '' });
  const [q, setQ] = useState('');
  const reload = useCallback(async () => {
    const r = await listRows(supabase, 'newsletter_subscribers', { order: 'created_at', ascending: false, limit: 5000 });
    setState({ rows: r.rows, status: r.ok ? 'ready' : 'error', error: r.error || '' });
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  const sum = useMemo(() => summarizeSubscribers(state.rows), [state.rows]);
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return state.rows.filter((r) => !n || String(r.email).includes(n)).slice(0, 300);
  }, [state.rows, q]);

  const exportCsv = () => {
    const csv = subscribersToCsv(state.rows, { baseUrl: printOrigin(window.location.origin) });
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `ban-tin-ignisia-${new Date().toISOString().slice(0, 10)}.csv`);
  };
  const del = async (r) => {
    if (!(await confirmDialog({ message: tr(`Xóa hẳn ${r.email} khỏi danh sách bản tin? Việc này không hoàn tác được.`, `Delete ${r.email} from the newsletter list for good? This cannot be undone.`, `将 ${r.email} 从简报名单中永久删除？此操作无法撤销。`), confirmLabel: tr('Xóa', 'Delete', '删除'), tone: 'danger' }))) return;
    const x = await removeRow(supabase, 'newsletter_subscribers', r.id);
    if (!x.ok) noticeDialog({ message: errorText(x.error, tr), tone: 'warning' });
    else reload();
  };

  return (
    <div className="space-y-4" data-testid="manage-newsletter">
      <Notice tone="info">
        {tr(
          'Web chỉ THU email người đăng ký, KHÔNG tự gửi thư. Khi gửi bản tin, hãy xuất CSV, gửi bằng mục BCC (đừng để lộ danh sách) và gắn liên kết hủy riêng của từng người ở cột cuối.',
          'The site only COLLECTS subscribers’ emails; it does NOT send mail. To send a newsletter, export the CSV, use BCC (never expose the list) and add each person’s own unsubscribe link from the last column.',
          '网站只负责收集订阅邮箱，不会自动发信。发送简报时请导出 CSV、使用密送（切勿泄露名单），并附上最后一列中每人专属的退订链接。'
        )}
      </Notice>
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm font-bold text-slate-900" data-testid="newsletter-count">
          {tr(`${sum.active} đang đăng ký`, `${sum.active} subscribed`, `${sum.active} 位订阅中`)}
          <span className="ml-2 text-xs font-normal text-slate-500">
            {tr(`${sum.unsubscribed} đã hủy · vi ${sum.byLang.vi} · en ${sum.byLang.en} · zh ${sum.byLang.zh}`, `${sum.unsubscribed} unsubscribed · vi ${sum.byLang.vi} · en ${sum.byLang.en} · zh ${sum.byLang.zh}`, `${sum.unsubscribed} 位已退订 · vi ${sum.byLang.vi} · en ${sum.byLang.en} · zh ${sum.byLang.zh}`)}
          </span>
        </p>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Tìm email…', 'Search email…', '搜索邮箱…')} className={`${INPUT} max-w-xs`} />
        <div className="ml-auto">
          <Btn icon={Download} onClick={exportCsv} testid="newsletter-export">{tr('Xuất CSV (chỉ người đang đăng ký)', 'Export CSV (active only)', '导出 CSV（仅订阅中）')}</Btn>
        </div>
      </div>
      {state.status === 'error' ? <Notice tone="warn">{errorText(state.error, tr)}</Notice> : null}
      {shown.length === 0 && state.status === 'ready' ? <Empty>{tr('Chưa có ai đăng ký.', 'No subscribers yet.', '暂无订阅者。')}</Empty> : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
          {shown.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5" data-testid="newsletter-row">
              <div className="min-w-0 flex-1">
                <p className="break-all text-sm font-bold text-slate-900">{r.email}</p>
                <p className="text-[11px] text-slate-400">{timeAgo(r.created_at, tr)} · {r.lang}</p>
              </div>
              {r.unsubscribed_at ? <Badge tone="slate">{tr('Đã hủy', 'Unsubscribed', '已退订')}</Badge> : null}
              <Btn tone="danger" icon={Trash2} onClick={() => del(r)}>{tr('Xóa', 'Delete', '删除')}</Btn>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Giám sát (câu hỏi gửi CLB + phản hồi 👎 của Bé Lửa) */
const Q_STATUS_LABEL = {
  new: ['Mới', 'New', '新'],
  answered: ['Đã trả lời', 'Answered', '已回复'],
  added_to_faq: ['Đã thêm vào Hỏi đáp', 'Added to FAQ', '已加入问答'],
  spam: ['Rác', 'Spam', '垃圾'],
};

export function MonitorTab() {
  const tr = useTr();
  const [questions, setQuestions] = useState({ rows: [], status: 'loading', error: '' });
  const [feedback, setFeedback] = useState({ rows: [], status: 'loading', error: '' });
  const [filter, setFilter] = useState('new');
  const [busy, setBusy] = useState('');
  const [added, setAdded] = useState(() => new Set());

  const reload = useCallback(async () => {
    const [q, f] = await Promise.all([
      listRows(supabase, 'club_questions', { order: 'created_at', ascending: false, limit: 200 }),
      listRows(supabase, 'chat_feedback', { order: 'at', ascending: false, limit: 500 }),
    ]);
    setQuestions({ rows: q.rows, status: q.ok ? 'ready' : 'error', error: q.error || '' });
    setFeedback({ rows: f.rows, status: f.ok ? 'ready' : 'error', error: f.error || '' });
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);

  const shownQuestions = useMemo(() => questions.rows.filter((r) => filter === 'all' || r.status === filter), [questions.rows, filter]);
  const groups = useMemo(() => groupFeedback(feedback.rows).slice(0, 30), [feedback.rows]);
  const newCount = questions.rows.filter((r) => r.status === 'new').length;

  const setStatus = async (row, status) => {
    setBusy(`q:${row.id}`);
    const r = await saveRow(supabase, 'club_questions', { id: row.id, status }, { isNew: false });
    setBusy('');
    if (!r.ok) {
      noticeDialog({ message: errorText(r.error, tr), tone: 'warning' });
      return;
    }
    setQuestions((s) => ({ ...s, rows: s.rows.map((x) => (x.id === row.id ? { ...x, status } : x)) }));
  };

  const addNote = async (g) => {
    setBusy(`f:${g.key}`);
    const r = await saveRow(supabase, 'bot_notes', noteDraftFromFeedback(g), { isNew: true });
    setBusy('');
    if (!r.ok) {
      noticeDialog({ message: errorText(r.error, tr), tone: 'warning' });
      return;
    }
    setAdded((s) => new Set(s).add(g.key));
  };

  const exportCsv = () => {
    const { headers, rows } = questionsToCsvRows(shownQuestions);
    downloadBlob(new Blob([buildCsv(headers, rows)], { type: 'text/csv;charset=utf-8;' }), 'cau-hoi-gui-clb.csv');
  };

  const filters = ['new', 'answered', 'added_to_faq', 'spam', 'all'];
  return (
    <div className="space-y-8" data-testid="manage-monitor">
      <section className="space-y-3" aria-labelledby="mon-q">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="mon-q" className="text-base font-extrabold text-slate-900">
            {tr('Câu hỏi gửi cho CLB', 'Questions sent to the club', '发给社团的问题')}
            {newCount > 0 ? <span className="ml-2"><Badge tone="orange">{tr(`${newCount} mới`, `${newCount} new`, `${newCount} 条新`)}</Badge></span> : null}
          </h2>
          <Btn icon={Download} onClick={exportCsv} disabled={!shownQuestions.length} testid="mon-csv">{tr('Xuất CSV', 'Export CSV', '导出 CSV')}</Btn>
        </div>
        <p className="text-xs text-slate-500">
          {tr(
            'Khách bấm "Gửi câu hỏi cho CLB" ở khung chat khi Bé Lửa chưa trả lời được. Cách liên hệ (nếu có) chỉ hiện ở đây và không có trong tệp CSV. Câu hỏi tự xóa sau 180 ngày.',
            'Visitors press "Send a question to the club" in the chat when Bé Lửa cannot answer. Contact details (if given) show only here and are left out of the CSV. Questions are deleted after 180 days.',
            '当小火苗无法回答时，访客可在聊天窗口点击“向社团提问”。联系方式（如有）仅在此显示，不会出现在 CSV 中。问题 180 天后自动删除。'
          )}
        </p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={tr('Lọc theo trạng thái', 'Filter by status', '按状态筛选')}>
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-extrabold ${filter === f ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand'}`}
            >
              {f === 'all' ? tr('Tất cả', 'All', '全部') : tr(...Q_STATUS_LABEL[f])}
            </button>
          ))}
        </div>
        {questions.status === 'error' ? <Notice tone="warn">{errorText(questions.error, tr)}</Notice> : null}
        {questions.status === 'ready' && shownQuestions.length === 0 ? <Empty>{tr('Chưa có câu hỏi nào ở mục này.', 'No questions in this view.', '此分类下暂无问题。')}</Empty> : null}
        {shownQuestions.length > 0 ? (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white" data-testid="mon-questions">
            {shownQuestions.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-bold text-slate-900">{r.question}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {String(r.created_at || '').slice(0, 10)} · {String(r.lang || 'vi').toUpperCase()} · {timeAgo(r.created_at, tr)}
                    {r.contact ? <> · <span className="font-semibold text-slate-700">{r.contact}</span></> : null}
                  </p>
                </div>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                  <span className="sr-only">{tr('Trạng thái', 'Status', '状态')}</span>
                  <select
                    value={r.status}
                    disabled={busy === `q:${r.id}`}
                    onChange={(e) => setStatus(r, e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                    data-testid="mon-q-status"
                  >
                    {QUESTION_STATUS_FLOW.map((s) => (
                      <option key={s} value={s}>{tr(...Q_STATUS_LABEL[s])}</option>
                    ))}
                  </select>
                </label>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="space-y-3" aria-labelledby="mon-f">
        <h2 id="mon-f" className="text-base font-extrabold text-slate-900">{tr('Câu trả lời bị chê 👎', 'Answers marked 👎', '被点踩的回答')}</h2>
        <p className="text-xs text-slate-500">
          {tr(
            'Gom theo câu hỏi, nhiều lượt chê nhất lên đầu. Bấm "Tạo ghi chú nháp" để đưa câu hỏi sang tab Ghi chú cho Bé Lửa dưới dạng bản nháp (chưa hiện cho khách) rồi viết câu trả lời đúng.',
            'Grouped by question, most 👎 first. Press "Create draft note" to move the question to the Notes for Bé Lửa tab as a draft (not shown to visitors) and then write the right answer.',
            '按问题分组，点踩最多的排在前面。点击“创建笔记草稿”可把问题以草稿形式放入“小火苗笔记”（访客看不到），再写出正确答案。'
          )}
        </p>
        {feedback.status === 'error' ? <Notice tone="warn">{errorText(feedback.error, tr)}</Notice> : null}
        {feedback.status === 'ready' && groups.length === 0 ? <Empty>{tr('Chưa có câu trả lời nào bị chê. Tốt quá!', 'No answers have been marked down. Nice!', '暂无被点踩的回答。')}</Empty> : null}
        {groups.length > 0 ? (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white" data-testid="mon-feedback">
            {groups.map((g) => (
              <li key={g.key} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-bold text-slate-900">
                    <Badge tone="red">{g.down}× 👎</Badge> {g.up > 0 ? <Badge tone="green">{g.up}× 👍</Badge> : null} {g.question}
                  </p>
                  {g.answer ? <p className="mt-1 line-clamp-3 break-words text-[11px] text-slate-500">{g.answer}</p> : null}
                  <p className="mt-0.5 text-[11px] text-slate-400">{String(g.lang).toUpperCase()} · {g.source === 'faq' ? tr('Hỏi đáp', 'FAQ', '问答') : 'AI'} · {timeAgo(g.last, tr)}</p>
                </div>
                {added.has(g.key) ? (
                  <Badge tone="green">{tr('Đã tạo bản nháp', 'Draft created', '已创建草稿')}</Badge>
                ) : (
                  <Btn icon={Send} onClick={() => addNote(g)} busy={busy === `f:${g.key}`} testid="mon-add-note">{tr('Tạo ghi chú nháp', 'Create draft note', '创建笔记草稿')}</Btn>
                )}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <Notice>
        {tr(
          'Lỗi kỹ thuật trên trình duyệt (đã gom các lỗi giống nhau) nằm ở tab "Lỗi kỹ thuật", chỉ Ban Dev thấy.',
          'Browser errors (identical ones merged) are in the "Technical errors" tab, visible to the Dev department only.',
          '浏览器错误（相同错误已合并）在“技术错误”标签中，仅开发部可见。'
        )}
      </Notice>
    </div>
  );
}
