import React from 'react';
import { Loader2 } from 'lucide-react';
import { useEngagementUser } from '../../lib/engagement';

export const INPUT = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand';

/** Câu báo lỗi dễ hiểu cho các mã lỗi của lib/manageCore (đủ 3 ngôn ngữ). */
export function errorText(key, tr) {
  switch (key) {
    case 'denied':
      return tr('Máy chủ từ chối: tài khoản này chưa đủ quyền (cần Ban Điều hành hoặc Ban Dev, và đã nhập mã 2 bước nếu có bật).', 'The server refused: this account lacks permission (Executive or Dev, and the 2-step code if enabled).', '服务器拒绝：该账号权限不足（需要执行委员会或技术组，且已输入两步验证码）。');
    case 'missing':
      return tr('Chưa có bảng dữ liệu hoặc chưa kết nối Supabase. Ban Dev cần chạy supabase/dot-10.sql (và dot-10b.sql).', 'The table or Supabase connection is missing. The web team needs to run supabase/dot-10.sql (and dot-10b.sql).', '缺少数据表或未连接 Supabase，需要技术组运行 supabase/dot-10.sql（以及 dot-10b.sql）。');
    case 'duplicate':
      return tr('Mã này đã tồn tại, hãy đổi mã khác.', 'This ID already exists, pick another.', '该编号已存在，请换一个。');
    case 'invalid':
      return tr('Dữ liệu chưa hợp lệ (quá dài hoặc sai định dạng).', 'The data is not valid (too long or wrong format).', '数据无效（过长或格式不对）。');
    case 'q_empty':
      return tr('Nhập câu hỏi bằng tiếng Việt.', 'Enter the question in Vietnamese.', '请输入越南语问题。');
    case 'a_empty':
      return tr('Nhập câu trả lời bằng tiếng Việt.', 'Enter the answer in Vietnamese.', '请输入越南语回答。');
    case 'title_empty':
      return tr('Nhập tiêu đề (tiếng Việt).', 'Enter a title (Vietnamese).', '请输入标题（越南语）。');
    case 'body_empty':
      return tr('Nhập nội dung.', 'Enter the content.', '请输入内容。');
    case 'name_empty':
      return tr('Nhập tên.', 'Enter a name.', '请输入名称。');
    case 'date_bad':
      return tr('Ngày không hợp lệ (dạng 2026-10-05).', 'Invalid date (use 2026-10-05).', '日期无效（格式 2026-10-05）。');
    case 'no_session':
      return tr('Phiên đăng nhập đã hết, hãy đăng nhập lại.', 'Your session expired, please sign in again.', '登录已过期，请重新登录。');
    case 'no_vapid':
      return tr('Chưa cài khóa VAPID trên Vercel nên chưa gửi được thông báo đẩy (thông báo trong web vẫn hoạt động).', 'VAPID keys are not set on Vercel, so push cannot be sent (in-site notices still work).', 'Vercel 上尚未设置 VAPID 密钥，无法发送推送（站内通知仍可用）。');
    default:
      return tr('Chưa thực hiện được, bạn thử lại sau nhé.', 'Could not do that, please try again.', '暂时无法完成，请稍后再试。');
  }
}

export function Btn({ onClick, children, tone = 'plain', disabled, busy, type = 'button', icon: Icon, testid }) {
  const cls =
    tone === 'primary'
      ? 'bg-orange-700 text-white hover:bg-orange-800'
      : tone === 'danger'
        ? 'border border-red-200 bg-white text-red-600 hover:bg-red-50'
        : 'border border-slate-200 bg-white text-slate-700 hover:border-brand hover:text-brand';
  return (
    <button type={type} onClick={onClick} disabled={disabled || busy} data-testid={testid} className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold disabled:opacity-60 ${cls}`}>
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : Icon ? <Icon className="h-3.5 w-3.5" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export function Field({ label, hint, children, htmlFor }) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="block text-xs font-bold text-slate-700">{label}</label>
      {children}
      {hint ? <p className="text-[11px] text-slate-400">{hint}</p> : null}
    </div>
  );
}

export function Badge({ children, tone = 'slate' }) {
  const c = { slate: 'bg-slate-100 text-slate-600', green: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', orange: 'bg-orange-50 text-brand', red: 'bg-red-50 text-red-600' }[tone] || 'bg-slate-100 text-slate-600';
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-extrabold ${c}`}>{children}</span>;
}

export function Empty({ children }) {
  return <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">{children}</p>;
}

export function Notice({ tone = 'info', children }) {
  const c = tone === 'warn' ? 'border-amber-200 bg-amber-50 text-amber-800' : tone === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-orange-200 bg-orange-50/70 text-slate-700';
  return <p role={tone === 'error' ? 'alert' : 'status'} className={`rounded-2xl border px-4 py-3 text-xs leading-relaxed ${c}`}>{children}</p>;
}

export function useMyEmail() {
  const u = useEngagementUser();
  return (u && u.email) || '';
}
