import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BellRing, Download, Pencil, RotateCcw, Send, Trash2 } from 'lucide-react';
import { TripleField } from '../content/TreeEditor';
import { Badge, Btn, Empty, Field, INPUT, Notice, errorText, useMyEmail } from './ui';
import { CONTENT_GROUPS, CONTENT_SECTIONS } from '../../data/contentRegistry';
import { contentStore, useContentVersion } from '../../lib/contentApp';
import { openContentEditor } from '../../lib/contentBus';
import { confirmDialog, noticeDialog } from '../../lib/dialog';
import { answerQuestion, ANSWER_MAX } from '../../lib/campaignQna';
import { cleanNoticeRow, formatAudit, listRows, removeRow, restoreTrash, sendPush, summarizeStats, tableName, trashDaysLeft, trashLabel } from '../../lib/manageCore';
import { supabase } from '../../lib/supabaseClient';
import { subscribersToCsv, summarizeSubscribers } from '../../lib/newsletter';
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
          <button key={id} type="button" onClick={() => setFilter(id)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${filter === id ? 'bg-brand text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand'}`}>{label}</button>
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
    const { error } = await supabase.from('client_errors').delete().in('id', ids);
    if (error) noticeDialog({ message: errorText('denied', tr), tone: 'warning' });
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
    const csv = subscribersToCsv(state.rows, { baseUrl: window.location.origin });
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
