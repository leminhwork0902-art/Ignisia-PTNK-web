import React, { useMemo, useState } from 'react';
import { CheckCircle2, EyeOff, HelpCircle, Loader2, Send } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { useCampaignRows } from '../lib/campaignRows';
import { useEngagementUser, requestLogin } from '../lib/engagement';
import { useEditAccess } from '../lib/editAccess';
import { TIER } from '../lib/permissions';
import { ANSWER_MAX, QNA_MAX, QNA_MIN, answerQuestion, askQuestion, splitQna, validateQuestion } from '../lib/campaignQna';
import { timeAgo, useTr } from '../lib/tr';

function errText(key, tr) {
  switch (key) {
    case 'short':
      return tr(`Câu hỏi cần ít nhất ${QNA_MIN} ký tự.`, `Please write at least ${QNA_MIN} characters.`, `问题至少需要 ${QNA_MIN} 个字符。`);
    case 'long':
      return tr(`Tối đa ${QNA_MAX} ký tự.`, `Up to ${QNA_MAX} characters.`, `最多 ${QNA_MAX} 个字符。`);
    case 'login':
      return tr('Bạn cần đăng nhập để đặt câu hỏi.', 'Please sign in to ask a question.', '请先登录再提问。');
    case 'too_many':
      return tr('Hôm nay bạn đã hỏi đủ 5 câu, mai hỏi tiếp nhé.', 'You have asked 5 questions today. Try again tomorrow.', '今天已提问 5 次，请明天再试。');
    case 'missing':
      return tr('Mục hỏi đáp chưa được bật. Ban Dev cần chạy supabase/dot-10b.sql.', 'Q&A is not enabled yet. The web team needs to run supabase/dot-10b.sql.', '问答尚未启用，需要网站组运行 supabase/dot-10b.sql。');
    case 'forbidden':
      return tr('Bạn chưa có quyền làm việc này.', 'You do not have permission to do this.', '您没有权限执行此操作。');
    case 'empty_answer':
      return tr('Hãy nhập câu trả lời trước khi đăng.', 'Write an answer before publishing.', '请先填写回答再发布。');
    default:
      return tr('Chưa gửi được, bạn thử lại nhé.', 'Could not send, please try again.', '发送失败，请重试。');
  }
}

function AnswerBox({ item, tr, onDone }) {
  const [text, setText] = useState(item.answer || '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const run = async (status) => {
    setBusy(true);
    setErr('');
    const r = await answerQuestion(supabase, item.id, { answer: text, status });
    setBusy(false);
    if (!r.ok) setErr(errText(r.error, tr));
    else onDone();
  };
  return (
    <div className="mt-2 space-y-2 rounded-2xl bg-orange-50/60 p-3">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, ANSWER_MAX))}
        rows={3}
        className="w-full rounded-xl border border-orange-200 bg-white p-2.5 text-sm outline-none focus:border-brand"
        placeholder={tr('Câu trả lời của câu lạc bộ…', 'The club’s answer…', '社团的回答…')}
        data-testid="qna-answer-input"
      />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy} onClick={() => run('published')} className="inline-flex items-center gap-1 rounded-full bg-orange-700 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-orange-800 disabled:opacity-60" data-testid="qna-publish">
          {busy ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
          {tr('Đăng câu trả lời', 'Publish answer', '发布回答')}
        </button>
        <button type="button" disabled={busy} onClick={() => run('hidden')} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-60">
          <EyeOff className="h-3 w-3" aria-hidden="true" />
          {tr('Ẩn câu hỏi', 'Hide question', '隐藏问题')}
        </button>
        {err ? <span role="alert" className="text-xs font-semibold text-red-600">{err}</span> : null}
      </div>
    </div>
  );
}

/** Hỏi đáp công khai dưới chiến dịch. Người xem hỏi (cần đăng nhập, chờ Ban Điều hành duyệt); admin trả lời ngay tại đây. */
export default function CampaignQnA({ campaign }) {
  const tr = useTr();
  const user = useEngagementUser();
  const { tier } = useEditAccess();
  const isAdmin = tier === TIER.ADMIN;
  const { rows, status, reload } = useCampaignRows('campaign_qna', campaign.id, {
    select: 'id, campaign_id, asker, asker_name, question, answer, status, created_at, answered_at',
  });
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ kind: '', text: '' });
  const view = useMemo(() => splitQna(rows, { uid: user?.id || '', isAdmin }), [rows, user, isAdmin]);

  if (!isSupabaseConfigured || status === 'offline') return null;
  // Bảng chưa tạo: ẩn hẳn với khách; admin vẫn thấy lời nhắc chạy SQL.
  if (status === 'error' && rows.length === 0 && !isAdmin) return null;

  const submit = async (e) => {
    e.preventDefault();
    const v = validateQuestion(q);
    if (!v.ok) {
      setMsg({ kind: 'err', text: errText(v.reason, tr) });
      return;
    }
    if (!user) {
      requestLogin('login');
      return;
    }
    setBusy(true);
    const r = await askQuestion(supabase, { campaignId: campaign.id, question: v.text });
    setBusy(false);
    if (!r.ok) {
      setMsg({ kind: 'err', text: errText(r.error, tr) });
      return;
    }
    setQ('');
    setMsg({ kind: 'ok', text: tr('Đã gửi. Câu hỏi sẽ hiện sau khi câu lạc bộ trả lời.', 'Sent. It will appear once the club answers.', '已发送，社团回复后会显示。') });
    reload();
  };

  return (
    <section aria-label={tr('Hỏi đáp về chiến dịch', 'Campaign Q&A', '项目问答')} className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6" data-testid="campaign-qna">
      <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
        <HelpCircle className="h-4 w-4 text-brand" aria-hidden="true" />
        {tr('Hỏi đáp về chiến dịch', 'Questions about this campaign', '关于该项目的问答')}
      </h3>

      {view.published.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-slate-50 p-3 text-sm text-slate-500">{tr('Chưa có câu hỏi nào được trả lời.', 'No answered questions yet.', '暂无已回答的问题。')}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {view.published.map((it) => (
            <li key={it.id} className="rounded-2xl border border-slate-100 p-3.5">
              <p className="text-sm font-bold text-slate-900">{it.question}</p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {it.asker_name} · {timeAgo(it.created_at, tr)}
              </p>
              <p className="mt-2 whitespace-pre-line rounded-xl bg-orange-50/70 p-2.5 text-sm text-slate-700">
                <b className="text-brand">IGNISIA: </b>
                {it.answer}
              </p>
              {isAdmin ? <AnswerBox item={it} tr={tr} onDone={reload} /> : null}
            </li>
          ))}
        </ul>
      )}

      {view.mine.length > 0 ? (
        <div className="mt-3 space-y-1.5">
          {view.mine.map((it) => (
            <p key={it.id} className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
              <b>{tr('Câu hỏi của bạn', 'Your question', '您的提问')}:</b> {it.question} <i className="text-slate-400">({tr('chờ trả lời', 'awaiting answer', '待回复')})</i>
            </p>
          ))}
        </div>
      ) : null}

      {isAdmin && view.pending.length > 0 ? (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-3" data-testid="qna-pending">
          <p className="text-xs font-extrabold text-amber-800">{tr(`Chờ trả lời (${view.pending.length})`, `Awaiting answer (${view.pending.length})`, `待回复（${view.pending.length}）`)}</p>
          {view.pending.map((it) => (
            <div key={it.id} className="mt-2">
              <p className="text-sm font-semibold text-slate-800">{it.question}</p>
              <p className="text-[11px] text-slate-500">{it.asker_name}</p>
              <AnswerBox item={it} tr={tr} onDone={reload} />
            </div>
          ))}
        </div>
      ) : null}

      <form onSubmit={submit} className="mt-4 space-y-2">
        <label htmlFor={`qna-${campaign.id}`} className="text-xs font-bold text-slate-700">
          {tr('Bạn muốn hỏi điều gì?', 'What would you like to ask?', '您想问什么？')}
        </label>
        <textarea
          id={`qna-${campaign.id}`}
          value={q}
          onChange={(e) => {
            setQ(e.target.value.slice(0, QNA_MAX));
            if (msg.text) setMsg({ kind: '', text: '' });
          }}
          rows={2}
          className="w-full rounded-2xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-brand"
          placeholder={tr('Ví dụ: Khoản ủng hộ sẽ được dùng vào những việc gì?', 'e.g. What will the donations be used for?', '例如：善款会用在哪些方面？')}
          data-testid="qna-input"
        />
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy} className="inline-flex items-center gap-1.5 rounded-full bg-orange-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-orange-800 disabled:opacity-60" data-testid="qna-submit">
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Send className="h-3.5 w-3.5" aria-hidden="true" />}
            {user ? tr('Gửi câu hỏi', 'Ask', '提交问题') : tr('Đăng nhập để hỏi', 'Sign in to ask', '登录后提问')}
          </button>
          <span className="text-[11px] text-slate-400">{q.length}/{QNA_MAX}</span>
          {msg.text ? (
            <span role={msg.kind === 'err' ? 'alert' : 'status'} className={`text-xs font-semibold ${msg.kind === 'err' ? 'text-red-600' : 'text-emerald-600'}`}>
              {msg.text}
            </span>
          ) : null}
        </div>
      </form>
    </section>
  );
}
