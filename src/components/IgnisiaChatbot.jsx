import React, { useEffect, useRef, useState } from 'react';
import { Flame, MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { useLanguage } from '../lib/i18n';
import { getTodayVn } from '../lib/time';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { FALLBACK_REPLIES, QUICK_PROMPTS, matchFaq } from '../data/chatbotFaq';

const MAX_INPUT_LENGTH = 400;
const COOLDOWN_MS = 3000;
const DAILY_LIMIT = 25;
const USAGE_STORAGE_KEY = 'ignisia_chat_usage_v1';

function formatMoney(num) {
  return `${Number(num || 0).toLocaleString('vi-VN')} VNĐ`;
}

function getDailyUsageCount() {
  try {
    const today = getTodayVn();
    const saved = JSON.parse(localStorage.getItem(USAGE_STORAGE_KEY) || '{}');
    return saved.date === today ? Number(saved.count) || 0 : 0;
  } catch {
    return 0;
  }
}

function incrementDailyUsageCount() {
  try {
    const today = getTodayVn();
    const nextCount = getDailyUsageCount() + 1;
    localStorage.setItem(
      USAGE_STORAGE_KEY,
      JSON.stringify({ date: today, count: nextCount })
    );
  } catch {
    // ignore
  }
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
              `  + ${c.title} (${c.location || 'TP.HCM'}): mục tiêu ${formatMoney(
                c.goal
              )}, nội dung chuyển khoản: IGNISIA UNG HO ${c.code}`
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
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'model',
      text: 'Chào bạn! Mình là Bé Lửa của IGNISIA PTNK 🔥 Bạn muốn hỏi về cách quyên góp qua VietQR, sao kê thu chi hay hoạt động của câu lạc bộ?',
    },
  ]);

  const endRef = useRef(null);
  const lastSentAtRef = useRef(0);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onToggle(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onToggle]);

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
      // 1b. Câu hỏi thường gặp (cách ủng hộ, sao kê, chiến dịch đang mở, liên hệ...): trả lời ngay trên trình duyệt,
      //     không gọi AI nên không tốn lượt Groq và không tính vào giới hạn trong ngày.
      const faq = matchFaq(text, lang, { clubConfig, stats, campaigns });
      if (faq) {
        await new Promise((r) => setTimeout(r, 300));
        setMessages((prev) => [...prev, { role: 'model', text: faq.text }]);
        return;
      }

      // 2. Giới hạn 25 câu AI/ngày/trình duyệt; vượt ngưỡng tự dùng trả lời cục bộ 0đ
      if (getDailyUsageCount() >= DAILY_LIMIT) {
        await new Promise((r) => setTimeout(r, 300));
        setMessages((prev) => [
          ...prev,
          { role: 'model', text: getFallbackReply(text, { campaigns, clubConfig, stats }, lang) },
        ]);
        return;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000);
      let res;
      try {
        res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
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
            messages: nextMessages.slice(-4).map((m) => ({
              role: m.role === 'user' ? 'user' : 'assistant',
              content: m.text,
            })),
          }),
        });
      } finally {
        clearTimeout(timeoutId);
      }

      const data = await res.json().catch(() => ({}));

      if (res.ok && data?.ok && data?.reply) {
        incrementDailyUsageCount();
        setMessages((prev) => [...prev, { role: 'model', text: data.reply }]);
        return;
      }

      // 3. Fallback mượt khi chạm rate limit hoặc chưa bật serverless local
      setMessages((prev) => [
        ...prev,
        { role: 'model', text: getFallbackReply(text, { campaigns, clubConfig, stats }, lang) },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'model', text: getFallbackReply(text, { campaigns, clubConfig, stats }, lang) },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = QUICK_PROMPTS[lang] || QUICK_PROMPTS.vi;

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {isOpen ? (
        <div className="flex h-[500px] w-[350px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-brand px-4 py-3.5 text-white">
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
                  Trợ lý AI của IGNISIA
                </div>
              </div>
            </div>
            <button
              onClick={() => onToggle(false)}
              className="rounded-full p-1.5 text-white/90 hover:bg-white/20"
              aria-label="Đóng chat"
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
                <div
                  className={`max-w-[82%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                    msg.role === 'user'
                      ? 'rounded-br-sm bg-brand font-medium text-white'
                      : 'rounded-bl-sm border border-slate-200/80 bg-white text-slate-700'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-500">
                  Bé Lửa đang gõ... 🔥
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-3 py-2">
            {quickPrompts.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="shrink-0 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-brand hover:bg-orange-100"
              >
                {q}
              </button>
            ))}
          </div>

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
              placeholder="Hỏi Bé Lửa về IGNISIA PTNK..."
              className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs outline-none focus:border-brand focus:bg-white"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white transition hover:bg-brand-hover disabled:opacity-50"
              aria-label="Gửi tin nhắn"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => onToggle(true)}
          className="group flex items-center gap-2 rounded-full bg-brand px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-300/60 transition hover:bg-brand-hover hover:scale-105"
        >
          <Flame className="h-5 w-5 fill-amber-200 text-amber-200 transition group-hover:rotate-12" />
          <span>Hỏi Bé Lửa AI</span>
          <MessageCircle className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}