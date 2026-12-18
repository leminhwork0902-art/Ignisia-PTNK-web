import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Mail, MessageCircle, Send, Sparkles, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { RECRUIT_DEFAULT } from '../data/introContent';
import { useLanguage } from '../lib/i18n';
import { useTr } from '../lib/tr';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { useContentValue } from '../lib/contentApp';
import { createFaqEngine, faqText } from '../lib/faqEngine';
import { loadFaq } from '../lib/faqStore';
import { redactSensitive } from '../lib/chatText';
import { supabase } from '../lib/supabaseClient';
import { bumpStat } from '../lib/statsApp';
import { FALLBACK_REPLIES, FAQ_ENTRIES, matchFaq } from '../data/chatbotFaq';
import { buildQuickPrompts, looksUnanswered, quotaLine } from '../lib/botPrompts';
import { EMPTY_CLUB_QUESTION, submitClubQuestion, validateClubQuestion } from '../lib/clubQuestion';

const MAX_INPUT_LENGTH = 400;
const COOLDOWN_MS = 3000;
function formatMoney(num) {
  return `${Number(num || 0).toLocaleString('vi-VN')} VNĐ`;
}

// Chỉ gửi DỮ LIỆU lên máy chủ. Vai trò và quy tắc của Bé Lửa nằm cố định ở api/chat.js,
// nên trình duyệt không thể đổi chỉ dẫn của trợ lý.
function buildContext({
  campaigns = [],
  clubConfig = CLUB_CONFIG,
  stats = {},
  scheduleItems = [],
  orgMembers = [],
}) {
  const campaignBlock =
    campaigns && campaigns.length > 0
      ? campaigns
          .slice(0, 12)
          .map(
            (c) =>
              `  + ${c.title} (${c.location || 'TP.HCM'}): ${
                c.goal > 0 ? `mục tiêu ${formatMoney(c.goal)}, ` : ''
              }nội dung chuyển khoản: IGNISIA UNG HO ${c.code}`
          )
          .join('\n')
      : '  (Chưa có chiến dịch nào trên website. Có thể đóng góp vào quỹ chung với nội dung: IGNISIA UNG HO QUYCHUNG).';

  const scheduleBlock =
    scheduleItems && scheduleItems.length > 0
      ? scheduleItems
          .slice(0, 8)
          .map(
            (s) =>
              `  + [${s.date || 'Sắp tới'} ${s.startTime || ''}${
                s.endTime ? ` - ${s.endTime}` : ''
              }] ${s.title}. Địa điểm: ${s.location || 'PTNK'} (${s.department || 'Toàn CLB'})`
          )
          .join('\n')
      : '  (Chưa có lịch hoạt động mới trên website).';

  const leadershipBlock =
    orgMembers && orgMembers.length > 0
      ? orgMembers
          .filter((m) =>
            ['President', 'Vice President', 'Head', 'Vice Head'].some((r) =>
              String(m.role || '').includes(r)
            )
          )
          .slice(0, 18)
          .map(
            (m) =>
              `  + ${m.fullName || m.name}, ${m.role}${
                m.secondaryRole ? ` / ${m.secondaryRole}` : ''
              } (${m.department || 'Ban Điều Hành'})`
          )
          .join('\n')
      : '  (Danh sách nhân sự đang cập nhật).';

  return `
- Tên CLB: ${clubConfig.fullName} (${clubConfig.generation || 'Gen 4.0'})
- Giới thiệu: ${clubConfig.description}
- Tài khoản nhận quỹ: chủ tài khoản ${clubConfig.fundAccount.owner}, ${clubConfig.fundAccount.bank}, số tài khoản hoặc mã quỹ ${clubConfig.fundAccount.accountNumber}.
- Số liệu quỹ hiện tại (mục Sao kê):
  + Tổng thu: ${formatMoney(stats.totalIn)} (${stats.inCount || 0} giao dịch)
  + Tổng chi: ${formatMoney(stats.totalOut)} (${stats.outCount || 0} giao dịch)
  + Số dư: ${formatMoney(stats.balance)}
- Chiến dịch đang hiển thị trên web:
${campaignBlock}
- Lịch hoạt động:
${scheduleBlock}
- Ban Điều Hành và trưởng/phó các ban (${clubConfig.generation || 'Gen 4.0'}, ${orgMembers.length} thành viên):
${leadershipBlock}
- Kênh truyền thông: Facebook (${clubConfig.socials?.facebook}) và TikTok (${clubConfig.socials?.tiktok}).
`.trim();
}

function getFallbackReply(
  text,
  { campaigns = [], clubConfig = CLUB_CONFIG, stats = {} },
  lang = 'vi'
) {
  const copy = FALLBACK_REPLIES[lang] || FALLBACK_REPLIES.vi;
  const lower = text.toLowerCase();
  if (/quyên góp|ủng hộ|chuyển khoản|qr|donat|support|transfer|捐|赞助|转账/.test(lower)) {
    return copy.donate({
      owner: clubConfig.fundAccount.owner,
      account: clubConfig.fundAccount.accountNumber,
    });
  }
  if (/sao kê|minh bạch|số dư|quỹ|statement|balance|fund|ledger|余额|账|基金|收支/.test(lower)) {
    return copy.ledger({
      name: clubConfig.name,
      totalIn: formatMoney(stats.totalIn),
      totalOut: formatMoney(stats.totalOut),
      balance: formatMoney(stats.balance),
    });
  }
  if (/chiến dịch|hoạt động|campaign|activit|项目|活动/.test(lower)) {
    if (campaigns && campaigns.length > 0) {
      return copy.campaigns({
        count: campaigns.length,
        titles: campaigns.map((c) => c.title).join(', '),
      });
    }
    return copy.noCampaigns;
  }
  return copy.fallback({ name: clubConfig.name });
}

async function getAccessToken() {
  if (!supabase) return '';
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || '';
  } catch {
    return '';
  }
}

// Lời chào theo ngôn ngữ đang bật (lấy từ kho FAQ để luôn khớp).
function greetingOf(lang) {
  const g = FAQ_ENTRIES.find((e) => e.id === 'greeting');
  return g ? g.answer(lang) : '';
}

export default function IgnisiaChatbot({
  isOpen,
  onToggle,
  campaigns = [],
  clubConfig = CLUB_CONFIG,
  stats = {},
  scheduleItems = [],
  orgMembers = [],
}) {
  const { lang } = useLanguage();
  const tr = useTr();
  const recruit = useContentValue('recruit', RECRUIT_DEFAULT);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [quota, setQuota] = useState(null); // { used, limit, member } do máy chủ báo sau mỗi lượt hỏi AI
  const [messages, setMessages] = useState([{ role: 'model', kind: 'greeting' }]);
  // Biểu mẫu "Gửi câu hỏi cho CLB" đang mở ở tin nhắn thứ `idx` (chỉ một biểu mẫu mỗi lúc).
  const [ask, setAsk] = useState(null); // { idx, form, busy, error }

  const endRef = useRef(null);
  const askFormRef = useRef(null);
  const lastSentAtRef = useRef(0);
  const engineRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  // Mở biểu mẫu gửi câu hỏi thì cuộn xuống để thấy cả nút Gửi.
  useEffect(() => {
    if (ask && askFormRef.current) askFormRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [ask ? ask.idx : -1, ask && ask.form.contact.trim() ? 1 : 0, ask && ask.error ? 1 : 0]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onToggle(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onToggle]);

  // Mỗi lần mở khung chat: xem còn bao nhiêu lượt hỏi AI hôm nay (không trừ lượt). Lỗi thì giao diện nói mức mặc định.
  useEffect(() => {
    if (!isOpen) return undefined;
    let dead = false;
    (async () => {
      try {
        const token = await getAccessToken();
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({ action: 'quota' }),
        });
        const data = await res.json().catch(() => ({}));
        if (!dead && res.ok && data && data.quota && Number(data.quota.limit) > 0) setQuota(data.quota);
      } catch {
        // không có máy chủ (chạy thử cục bộ) hoặc mất mạng: bỏ qua
      }
    })();
    return () => {
      dead = true;
    };
  }, [isOpen]);

  // Mỗi lần mở khung chat: nạp (hoặc làm mới) bộ hỏi đáp mờ. Lỗi thì thôi, vẫn còn tầng từ khóa và AI.
  useEffect(() => {
    if (!isOpen) return undefined;
    let dead = false;
    loadFaq()
      .then(({ list }) => {
        if (!dead) engineRef.current = createFaqEngine(list);
      })
      .catch(() => {});
    return () => {
      dead = true;
    };
  }, [isOpen]);

  const textOf = (msg) => (msg.kind === 'greeting' ? greetingOf(lang) : msg.text || '');
  const clubEmails = useMemo(() => [clubConfig?.socials?.email].filter(Boolean), [clubConfig]);

  const addModel = (patch) => setMessages((prev) => [...prev, { role: 'model', ...patch }]);

  const suggestionsFrom = (decision) =>
    decision && decision.kind === 'candidates'
      ? decision.items.slice(0, 3).map((it) => ({ id: it.entry.id, label: faqText(it.entry, 'q', lang) }))
      : [];

  const sendMessage = async (customText) => {
    const text = (customText ?? input).trim().slice(0, MAX_INPUT_LENGTH);
    if (!text || loading) return;

    // 1. Chống bấm gửi liên tục (Cooldown 3 giây)
    const now = Date.now();
    if (now - lastSentAtRef.current < COOLDOWN_MS) {
      return;
    }
    lastSentAtRef.current = now;

    const nextMessages = [...messages, { role: 'user', text }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      // 2. Tầng 1 — câu hỏi thường gặp theo từ khóa (cách ủng hộ, sao kê, chiến dịch đang mở, tuyển thành viên...), dùng số liệu sống.
      //    Trả lời ngay trên trình duyệt, không gọi AI nên không tốn lượt trong ngày.
      const faq = matchFaq(text, lang, { clubConfig, stats, campaigns, recruit });
      if (faq) {
        await new Promise((r) => setTimeout(r, 300));
        bumpStat('chat_faq');
        addModel({ text: faq.text, source: 'faq', q: text });
        return;
      }

      // 3. Tầng 2 — hỏi đáp mờ trên ~250 câu (3 ngôn ngữ): khớp rất cao và rõ ràng thì trả lời thẳng, cũng không tốn lượt AI.
      const decision = engineRef.current ? engineRef.current.decide(text) : { kind: 'none' };
      if (decision.kind === 'direct') {
        await new Promise((r) => setTimeout(r, 300));
        bumpStat('chat_faq');
        addModel({ text: faqText(decision.entry, 'a', lang), source: 'faq', q: text });
        return;
      }
      const suggest = suggestionsFrom(decision);
      // Bộ hỏi đáp chưa trả lời được câu này: ghi lại (đã lọc thông tin cá nhân) để Ban Điều hành biết nên viết thêm gì.
      bumpStat('faq_miss', text);

      // 4. Tầng 3 — AI. Máy chủ tự kiểm tra đăng nhập và trừ hạn mức (khách 15, thành viên 40 lượt mỗi ngày).
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000);
      let res;
      try {
        const token = await getAccessToken();
        res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          signal: controller.signal,
          body: JSON.stringify({
            context: buildContext({
              campaigns,
              clubConfig,
              stats,
              scheduleItems,
              orgMembers,
            }),
            language: lang,
            messages: nextMessages
              .slice(-4)
              .map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: textOf(m) }))
              .filter((m) => m.content),
          }),
        });
      } finally {
        clearTimeout(timeoutId);
      }

      const data = await res.json().catch(() => ({}));

      if (res.ok && data?.ok && data?.reply) {
        if (data.quota) setQuota(data.quota);
        bumpStat('chat_ai');
        addModel({ text: data.reply, source: 'ai', q: text, askable: looksUnanswered(data.reply) });
        return;
      }

      if (res.status === 429 && data?.code === 'DAILY_LIMIT') {
        bumpStat('chat_limit');
        setQuota({ used: data.limit || 0, limit: data.limit || 0, member: Boolean(data.member) });
        const limit = data.limit || (data.member ? 40 : 15);
        addModel({
          text: data.member
            ? tr(
                `Bạn đã dùng hết ${limit} lượt hỏi Bé Lửa AI hôm nay. Mai bạn quay lại nhé! Các câu hỏi thường gặp thì mình vẫn trả lời bình thường.`,
                `You have used all ${limit} Bé Lửa AI questions for today. Come back tomorrow! I can still answer common questions as usual.`,
                `您今天的 ${limit} 次小火苗 AI 提问已用完，明天再来吧！常见问题我仍然可以正常回答。`
              )
            : tr(
                `Bạn đã dùng hết ${limit} lượt hỏi Bé Lửa AI hôm nay. Đăng nhập tài khoản thành viên để có 40 lượt mỗi ngày. Các câu hỏi thường gặp thì mình vẫn trả lời bình thường.`,
                `You have used all ${limit} Bé Lửa AI questions for today. Sign in as a member to get 40 a day. I can still answer common questions as usual.`,
                `您今天的 ${limit} 次小火苗 AI 提问已用完。登录成员账号每天可提问 40 次。常见问题我仍然可以正常回答。`
              ),
          suggest,
          q: text,
          askable: true,
        });
        return;
      }

      // 5. Fallback mượt khi AI bận hoặc chưa bật serverless local
      addModel({ text: getFallbackReply(text, { campaigns, clubConfig, stats }, lang), suggest, q: text, askable: true });
    } catch {
      addModel({ text: getFallbackReply(text, { campaigns, clubConfig, stats }, lang), q: text, askable: true });
    } finally {
      setLoading(false);
    }
  };

  // 👍 / 👎 ẩn danh: chỉ lưu câu hỏi + câu trả lời đã che email/số điện thoại/số tài khoản, Ban Điều hành và Ban Dev đọc để cải thiện.
  const rate = (idx, rating) => {
    const msg = messages[idx];
    if (!msg || msg.rating || !msg.q) return;
    setMessages((prev) => prev.map((m, i) => (i === idx ? { ...m, rating, askable: m.askable || rating === -1 } : m)));
    if (!supabase) return;
    supabase
      .from('chat_feedback')
      .insert({
        rating,
        question: redactSensitive(msg.q, clubEmails).slice(0, 300),
        answer: redactSensitive(msg.text || '', clubEmails).slice(0, 900),
        lang,
        tier: quota?.member ? 'member' : 'guest',
        source: msg.source === 'faq' ? 'faq' : 'ai',
      })
      .then(
        () => {},
        () => {}
      );
  };

  const quickPrompts = useMemo(() => buildQuickPrompts(lang, { campaigns, recruit }), [lang, campaigns, recruit]);

  const openAsk = (idx) => {
    const msg = messages[idx];
    if (!msg) return;
    setAsk({ idx, form: { ...EMPTY_CLUB_QUESTION, question: redactSensitive(msg.q || '', clubEmails).slice(0, 500) }, busy: false, error: '' });
  };
  const patchAsk = (patch) => setAsk((a) => (a ? { ...a, ...patch } : a));
  const patchAskForm = (patch) => setAsk((a) => (a ? { ...a, error: '', form: { ...a.form, ...patch } } : a));

  const submitAsk = async () => {
    if (!ask || ask.busy) return;
    const v = validateClubQuestion(ask.form);
    if (!v.ok) {
      patchAsk({ error: v.errors.question ? 'question' : v.errors.consent ? 'consent' : 'contact' });
      return;
    }
    patchAsk({ busy: true, error: '' });
    const r = await submitClubQuestion(supabase, ask.form, lang, clubEmails);
    if (r.ok) {
      const at = ask.idx;
      setMessages((prev) => prev.map((m, i) => (i === at ? { ...m, asked: true } : m)));
      setAsk(null);
      bumpStat('club_question');
    } else {
      patchAsk({ busy: false, error: r.error });
    }
  };

  const askErrorText = (key) => {
    if (key === 'question') return tr('Bạn viết giúp mình câu hỏi nhé.', 'Please write your question.', '请先写下你的问题。');
    if (key === 'consent') return tr('Bạn tích đồng ý để CLB lưu cách liên hệ, hoặc xóa ô liên hệ.', 'Tick the consent box, or clear the contact field.', '请勾选同意，或清空联系方式。');
    if (key === 'contact') return tr('Email hoặc số điện thoại chưa đúng. Bạn có thể bỏ trống ô này.', 'That email or phone number looks wrong. You can leave it empty.', '邮箱或电话格式不对，也可以留空。');
    if (key === 'too_many') return tr('Bạn gửi hơi nhiều rồi, thử lại sau ít phút nhé.', 'Too many questions sent. Please try again in a few minutes.', '发送太频繁，请几分钟后再试。');
    if (key === 'network') return tr('Chưa gửi được, bạn kiểm tra mạng rồi thử lại nhé.', 'Could not send. Check your connection and try again.', '发送失败，请检查网络后重试。');
    return tr('Chưa gửi được. Bạn nhắn Fanpage của CLB giúp mình nhé.', 'Could not send. Please message the club Fanpage instead.', '发送失败，请改为给社团粉丝专页留言。');
  };

  return (
    <div className="fixed bottom-24 right-4 z-40 md:bottom-5 md:right-5">
      {isOpen ? (
        <div className="flex h-[500px] w-[350px] max-w-[calc(100vw_-_2rem)] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-orange-700 px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <img
                src={optimizeCloudinaryUrl(clubConfig.logo, 'f_auto,q_auto,w_120')}
                alt="Bé Lửa IGNISIA"
                className="h-9 w-9 rounded-full border-2 border-white object-cover"
              />
              <div>
                <div className="flex items-center gap-1 text-sm font-extrabold">
                  Bé Lửa IGNISIA <Sparkles className="h-3.5 w-3.5" />
                </div>
                <div className="text-[11px] text-orange-100">
                  {tr('Trợ lý AI của IGNISIA', 'IGNISIA’s AI assistant', 'IGNISIA 的 AI 助手')}
                </div>
              </div>
            </div>
            <button
              onClick={() => onToggle(false)}
              className="rounded-full p-1.5 text-white/90 hover:bg-white/20"
              aria-label={tr('Đóng chat', 'Close chat', '关闭聊天')}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div
            role="log"
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4"
          >
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className="max-w-[82%]">
                  <div
                    className={`whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                      msg.role === 'user'
                        ? 'rounded-br-sm bg-orange-700 font-medium text-white'
                        : 'rounded-bl-sm border border-slate-200/80 bg-white text-slate-700'
                    }`}
                  >
                    {textOf(msg)}
                  </div>
                  {msg.role !== 'user' && msg.suggest && msg.suggest.length > 0 && (
                    <div className="mt-1.5 flex flex-col gap-1">
                      <div className="text-[10px] font-semibold text-slate-500">
                        {tr('Có phải bạn muốn hỏi:', 'Did you mean:', '您是想问：')}
                      </div>
                      {msg.suggest.map((sg) => (
                        <button
                          key={sg.id}
                          type="button"
                          onClick={() => sendMessage(sg.label)}
                          className="rounded-xl border border-orange-200 bg-orange-50 px-2.5 py-1 text-left text-[11px] font-semibold text-brand hover:bg-orange-100"
                        >
                          {sg.label}
                        </button>
                      ))}
                    </div>
                  )}
                  {msg.role !== 'user' && msg.askable && msg.q && !msg.asked && !(ask && ask.idx === idx) && (
                    <button
                      type="button"
                      onClick={() => openAsk(idx)}
                      className="mt-1.5 inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-brand hover:text-brand"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      {tr('Gửi câu hỏi cho CLB', 'Send this question to the club', '把问题发给社团')}
                    </button>
                  )}
                  {msg.asked && (
                    <p className="mt-1.5 text-[11px] text-emerald-700">
                      {tr('Đã gửi cho CLB. Ban Điều hành sẽ xem và bổ sung vào Hỏi đáp.', 'Sent to the club. The Executive Board will read it and add it to the FAQ.', '已发送给社团，执行委员会会查看并补充到常见问题。')}
                    </p>
                  )}
                  {ask && ask.idx === idx && (
                    <form
                      ref={askFormRef}
                      className="mt-1.5 space-y-1.5 rounded-xl border border-slate-200 bg-white p-2.5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        submitAsk();
                      }}
                    >
                      <label className="block text-[10px] font-semibold text-slate-500" htmlFor={`ask-q-${idx}`}>
                        {tr('Câu hỏi gửi cho CLB', 'Question for the club', '发给社团的问题')}
                      </label>
                      <textarea
                        id={`ask-q-${idx}`}
                        rows={2}
                        maxLength={500}
                        value={ask.form.question}
                        onChange={(e) => patchAskForm({ question: e.target.value })}
                        className="w-full resize-none rounded-lg border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-brand"
                      />
                      <label className="block text-[10px] font-semibold text-slate-500" htmlFor={`ask-c-${idx}`}>
                        {tr('Email hoặc số điện thoại để CLB trả lời (không bắt buộc)', 'Email or phone for a reply (optional)', '用于回复的邮箱或电话（选填）')}
                      </label>
                      <input
                        id={`ask-c-${idx}`}
                        type="text"
                        maxLength={120}
                        autoComplete="off"
                        value={ask.form.contact}
                        onChange={(e) => patchAskForm({ contact: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-brand"
                      />
                      {ask.form.contact.trim() && (
                        <label className="flex items-start gap-1.5 text-[10px] leading-snug text-slate-600">
                          <input
                            type="checkbox"
                            checked={ask.form.consent}
                            onChange={(e) => patchAskForm({ consent: e.target.checked })}
                            className="mt-0.5"
                          />
                          <span>
                            {tr(
                              'Mình đồng ý để CLB lưu cách liên hệ này, chỉ để trả lời câu hỏi.',
                              'I agree to the club storing this contact, only to reply to my question.',
                              '我同意社团保存该联系方式，仅用于回复我的问题。'
                            )}
                          </span>
                        </label>
                      )}
                      <input
                        type="text"
                        name="website"
                        tabIndex={-1}
                        autoComplete="off"
                        aria-hidden="true"
                        value={ask.form.website}
                        onChange={(e) => patchAskForm({ website: e.target.value })}
                        className="absolute -left-[9999px] h-0 w-0 opacity-0"
                      />
                      {ask.error && (
                        <p role="alert" className="text-[10px] font-semibold text-rose-600">
                          {askErrorText(ask.error)}
                        </p>
                      )}
                      <div className="flex gap-1.5">
                        <button
                          type="submit"
                          disabled={ask.busy}
                          className="rounded-lg bg-orange-700 px-3 py-1 text-[11px] font-bold text-white hover:bg-orange-800 disabled:opacity-60"
                        >
                          {ask.busy ? tr('Đang gửi...', 'Sending...', '发送中...') : tr('Gửi', 'Send', '发送')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setAsk(null)}
                          className="rounded-lg border border-slate-200 px-3 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          {tr('Hủy', 'Cancel', '取消')}
                        </button>
                      </div>
                    </form>
                  )}
                  {msg.role !== 'user' && msg.q && (
                    <div className="mt-1 flex items-center gap-1 pl-1 text-slate-400">
                      <button
                        type="button"
                        disabled={Boolean(msg.rating)}
                        onClick={() => rate(idx, 1)}
                        aria-label={tr('Trả lời hữu ích', 'Helpful answer', '回答有帮助')}
                        title={tr('Trả lời hữu ích', 'Helpful answer', '回答有帮助')}
                        className={`rounded-full p-1 hover:bg-slate-100 disabled:cursor-default ${msg.rating === 1 ? 'text-emerald-600' : ''}`}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(msg.rating)}
                        onClick={() => rate(idx, -1)}
                        aria-label={tr('Trả lời chưa tốt', 'Not helpful', '回答不够好')}
                        title={tr('Trả lời chưa tốt', 'Not helpful', '回答不够好')}
                        className={`rounded-full p-1 hover:bg-slate-100 disabled:cursor-default ${msg.rating === -1 ? 'text-rose-600' : ''}`}
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                      </button>
                      {msg.rating ? (
                        <span className="text-[10px]">{tr('Cảm ơn bạn!', 'Thanks!', '谢谢！')}</span>
                      ) : null}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-500">
                  {tr('Bé Lửa đang gõ...', 'Bé Lửa is typing...', '小火苗正在输入...')}
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {!ask && (
          <div
            className={`flex gap-1.5 border-t border-slate-100 bg-white px-3 py-2 ${
              messages.length > 2 ? 'overflow-x-auto' : 'flex-wrap'
            }`}
            aria-label={tr('Gợi ý nhanh', 'Quick questions', '快捷提问')}
            data-testid="chat-chips"
          >
            {quickPrompts.map((q) => (
              <button
                key={q.id}
                type="button"
                title={q.text}
                onClick={() => sendMessage(q.text)}
                className="shrink-0 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-brand hover:bg-orange-100"
              >
                {q.label}
              </button>
            ))}
          </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-slate-100 bg-white p-3"
          >
            <input
              type="text"
              maxLength={MAX_INPUT_LENGTH}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={tr('Hỏi Bé Lửa về IGNISIA PTNK...', 'Ask Bé Lửa about IGNISIA PTNK...', '向小火苗询问 IGNISIA PTNK...')}
              aria-label={tr('Câu hỏi cho Bé Lửa', 'Your question for Bé Lửa', '向小火苗提问')}
              className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs outline-none focus:border-brand focus:bg-white"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-700 text-white transition hover:bg-orange-800 disabled:opacity-50"
              aria-label={tr('Gửi tin nhắn', 'Send message', '发送消息')}
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
          <div className="border-t border-slate-100 bg-white px-3 pb-2 pt-1 text-center text-[10px] leading-snug text-slate-500" data-testid="chat-quota">
            <p>{quotaLine(quota, tr)}</p>
            <p className="text-slate-400">
              {tr(
                'Đừng gửi mật khẩu, mã OTP hay số tài khoản cho Bé Lửa nhé.',
                'Please do not send passwords, OTP codes or account numbers.',
                '请勿向小火苗发送密码、验证码或账号。'
              )}
            </p>
          </div>
        </div>
      ) : (
        <button
          onClick={() => onToggle(true)}
          className="group flex items-center gap-2 rounded-full bg-orange-700 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-300/60 transition hover:bg-orange-800 hover:scale-[1.02] motion-reduce:transform-none"
        >
          <Flame className="h-5 w-5 fill-amber-200 text-amber-200 transition group-hover:rotate-12" />
          <span>{tr('Hỏi Bé Lửa AI', 'Ask Bé Lửa AI', '问小火苗 AI')}</span>
          <MessageCircle className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
