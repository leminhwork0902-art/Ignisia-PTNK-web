import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';

const MAX_INPUT_LENGTH = 400;
const COOLDOWN_MS = 3000;
const DAILY_LIMIT = 25;
const USAGE_STORAGE_KEY = 'ignisia_chat_usage_v1';

function formatMoney(num) {
  return `${Number(num || 0).toLocaleString('vi-VN')} VNĐ`;
}

function getDailyUsageCount() {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const saved = JSON.parse(localStorage.getItem(USAGE_STORAGE_KEY) || '{}');
    return saved.date === today ? Number(saved.count) || 0 : 0;
  } catch {
    return 0;
  }
}

function incrementDailyUsageCount() {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const nextCount = getDailyUsageCount() + 1;
    localStorage.setItem(
      USAGE_STORAGE_KEY,
      JSON.stringify({ date: today, count: nextCount })
    );
  } catch {
    // ignore
  }
}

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
          .map(
            (c) =>
              `  + ${c.title} (${c.location || 'TP.HCM'}): mục tiêu ${formatMoney(
                c.goal
              )}, cú pháp CK: IGNISIA UNG HO ${c.code}`
          )
          .join('\n')
      : '  (Hiện Ban Điều Hành chưa đăng tải chiến dịch cụ thể nào lên website; người ủng hộ có thể đóng góp vào Quỹ chung IGNISIA với cú pháp: IGNISIA UNG HO QUYCHUNG).';

  const scheduleBlock =
    scheduleItems && scheduleItems.length > 0
      ? scheduleItems
          .slice(0, 8)
          .map(
            (s) =>
              `  + [${s.date || 'Sắp tới'} ${s.startTime || ''}${
                s.endTime ? ` - ${s.endTime}` : ''
              }] ${s.title} — Địa điểm: ${s.location || 'PTNK'} (${s.department || 'Toàn CLB'})`
          )
          .join('\n')
      : '  (Hiện chưa có lịch hoạt động mới cập nhật trên website).';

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
              `  + ${m.fullName || m.name} — ${m.role}${
                m.secondaryRole ? ` / ${m.secondaryRole}` : ''
              } (${m.department || 'Ban Điều Hành'})`
          )
          .join('\n')
      : '  (Danh sách nhân sự đang cập nhật).';

  return `
THÔNG TIN CỦA CLB IGNISIA PTNK:
- Tên CLB: ${clubConfig.fullName} (${clubConfig.generation || 'Gen 4.0'})
- Sứ mệnh: ${clubConfig.description}
- Tài khoản nhận quỹ chính thức: Chủ tài khoản ${clubConfig.fundAccount.owner}, ${clubConfig.fundAccount.bank}, Số tài khoản/Mã quỹ: ${clubConfig.fundAccount.accountNumber}.
- Tình hình quỹ minh bạch hiện tại (từ mục Sao kê công khai):
  + Tổng thu vào: ${formatMoney(stats.totalIn)} (${stats.inCount || 0} giao dịch)
  + Tổng chi ra: ${formatMoney(stats.totalOut)} (${stats.outCount || 0} giao dịch)
  + Số dư quỹ hiện tại: ${formatMoney(stats.balance)}
- Danh sách chiến dịch đang hiển thị trên web:
${campaignBlock}
- Thời khóa biểu & Hoạt động CLB:
${scheduleBlock}
- Ban Điều Hành & Trưởng/Phó các ban (${clubConfig.generation || 'Gen 4.0'}, ${orgMembers.length ? `tổng ${orgMembers.length} thành viên` : 'số lượng đang cập nhật'}):
${leadershipBlock}
- Kênh truyền thông: Facebook (${clubConfig.socials?.facebook}) và TikTok (${clubConfig.socials?.tiktok}).

`.trim();
}

function getFallbackReply(text, { campaigns = [], clubConfig = CLUB_CONFIG, stats = {} }) {
  const lower = text.toLowerCase();
  if (
    lower.includes('quyên góp') ||
    lower.includes('ủng hộ') ||
    lower.includes('chuyển khoản') ||
    lower.includes('qr')
  ) {
    return `Cảm ơn tấm lòng của bạn! Bạn có thể bấm nút "Ủng hộ ngay" trên web để quét mã VietQR Quỹ nhóm MoMo:\n• Chủ TK: ${clubConfig.fundAccount.owner}\n• Mã quỹ/STK: ${clubConfig.fundAccount.accountNumber}\n• Cú pháp: IGNISIA UNG HO QUYCHUNG`;
  }
  if (
    lower.includes('sao kê') ||
    lower.includes('minh bạch') ||
    lower.includes('số dư') ||
    lower.includes('quỹ')
  ) {
    return `Tình hình quỹ công khai tại mục "Sao kê công khai" của ${clubConfig.name} hiện ghi nhận:\n• Tổng thu: ${formatMoney(
      stats.totalIn
    )}\n• Tổng chi: ${formatMoney(stats.totalOut)}\n• Số dư hiện tại: ${formatMoney(
      stats.balance
    )}`;
  }
  if (lower.includes('chiến dịch') || lower.includes('hoạt động')) {
    if (campaigns && campaigns.length > 0) {
      return `Hiện trên web đang có ${campaigns.length} chiến dịch chính thức: ${campaigns
        .map((c) => c.title)
        .join(', ')}. Bạn bấm vào mục Chiến dịch để xem chi tiết nhé.`;
    }
    return 'Hiện Ban Điều Hành IGNISIA PTNK đang cập nhật danh sách chiến dịch mới lên website. Bạn có thể theo dõi Fanpage hoặc ủng hộ trước vào Quỹ chung IGNISIA qua VietQR.';
  }
  return `Cảm ơn bạn đã nhắn cho Bé Lửa. Để được phản hồi chi tiết nhất về hoạt động và chiến dịch của ${clubConfig.name}, bạn có thể xem mục Sao kê công khai, Chiến dịch ngay trên web hoặc nhắn trực tiếp Fanpage IGNISIA PTNK nhé!`;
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
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'model',
      text: 'Chào bạn! Mình là Bé Lửa, trợ lý của IGNISIA PTNK. Bạn cần hỏi về cách quyên góp qua VietQR, sao kê hay hoạt động của câu lạc bộ?',
    },
  ]);

  const endRef = useRef(null);
  const lastSentAtRef = useRef(0);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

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
      // 2. Giới hạn 25 câu AI/ngày/trình duyệt; vượt ngưỡng tự dùng trả lời cục bộ 0đ
      if (getDailyUsageCount() >= DAILY_LIMIT) {
        await new Promise((r) => setTimeout(r, 300));
        setMessages((prev) => [
          ...prev,
          { role: 'model', text: getFallbackReply(text, { campaigns, clubConfig, stats }) },
        ]);
        return;
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          context: buildContext({
            campaigns,
            clubConfig,
            stats,
            scheduleItems,
            orgMembers,
          }),
          messages: nextMessages.slice(-6).map((m) => ({
            role: m.role === 'user' ? 'user' : 'assistant',
            content: m.text,
          })),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data?.ok && data?.reply) {
        incrementDailyUsageCount();
        setMessages((prev) => [...prev, { role: 'model', text: data.reply }]);
        return;
      }

      // 3. Fallback mượt khi chạm rate limit hoặc chưa bật serverless local
      setMessages((prev) => [
        ...prev,
        { role: 'model', text: getFallbackReply(text, { campaigns, clubConfig, stats }) },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'model', text: getFallbackReply(text, { campaigns, clubConfig, stats }) },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = ['Cách quyên góp VietQR?', 'Số dư quỹ hiện tại?', 'Xem sao kê công khai ở đâu?'];

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {isOpen ? (
        <div className="flex h-[500px] w-[350px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-pop">
          <div className="flex items-center justify-between bg-ember px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <img
                src={clubConfig.logo}
                alt="Bé Lửa IGNISIA"
                className="h-9 w-9 rounded-full border-2 border-white object-cover"
              />
              <div>
                <div className="text-sm font-semibold">Bé Lửa IGNISIA</div>
                <div className="text-[11px] text-ember-100">
                  Trợ lý AI IGNISIA • Sẵn sàng hỗ trợ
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

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] whitespace-pre-line rounded-lg px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'rounded-br-sm bg-ember font-medium text-white'
                      : 'rounded-bl-sm border border-slate-200/80 bg-white text-slate-700'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-400">
                  Bé Lửa đang trả lời...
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
                className="shrink-0 rounded-md border border-ember-200 bg-ember-50 px-2.5 py-1 text-[11px] font-semibold text-ember hover:bg-ember-100"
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
              className="flex-1 rounded-md border border-slate-200 bg-slate-50 px-4 py-2 text-xs outline-none focus:border-ember focus:bg-white"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-ember text-white transition hover:bg-ember-hover disabled:opacity-50"
              aria-label="Gửi tin nhắn"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => onToggle(true)}
          className="flex items-center gap-2 rounded-md bg-ember px-4 py-3 text-sm font-semibold text-white shadow-pop transition-colors hover:bg-ember-hover"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Hỏi Bé Lửa AI</span>
        </button>
      )}
    </div>
  );
}