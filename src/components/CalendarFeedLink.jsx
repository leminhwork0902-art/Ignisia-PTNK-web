import React, { useState } from 'react';
import { CalendarCheck, Check, Copy } from 'lucide-react';
import { promptDialog } from '../lib/dialog';
import { useTr } from '../lib/tr';

/**
 * "Theo dõi lịch CLB": đăng ký một lần để lịch sinh hoạt và sự kiện tự cập nhật trong lịch điện thoại.
 * Địa chỉ lấy từ tên miền người xem đang mở. Nguồn: api/calendar.js (chỉ dữ liệu đã công khai).
 */
export default function CalendarFeedLink({ className = '' }) {
  const tr = useTr();
  const [copied, setCopied] = useState(false);
  const origin = typeof window !== 'undefined' && window.location ? window.location.origin : '';
  const https = `${origin}/api/calendar`;
  const webcal = https.replace(/^https?:/, 'webcal:');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(https);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Trình duyệt chặn clipboard: hiện hộp thoại của web để người dùng tự chép (không dùng window.prompt của trình duyệt).
      promptDialog({
        title: tr('Sao chép địa chỉ lịch này', 'Copy this calendar address', '复制此日历地址'),
        message: tr('Chọn toàn bộ địa chỉ bên dưới rồi sao chép.', 'Select the whole address below and copy it.', '请全选下方地址后复制。'),
        defaultValue: https,
        multiline: false,
        maxLength: 300,
        confirmLabel: tr('Xong', 'Done', '完成'),
      });
    }
  };

  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-xs text-slate-600 ${className}`} data-testid="calendar-feed">
      <CalendarCheck className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
      <p className="min-w-0 flex-1 basis-56">
        {tr(
          'Muốn lịch CLB tự cập nhật trong điện thoại? Đăng ký một lần, không cần thêm từng buổi.',
          'Want the club schedule to stay up to date on your phone? Subscribe once instead of adding each session.',
          '想让社团日程自动同步到手机？订阅一次即可，无需逐场添加。'
        )}
      </p>
      <a href={webcal} className="rounded-full bg-orange-700 px-3.5 py-1.5 font-extrabold text-white hover:bg-orange-800" data-testid="calendar-feed-subscribe">
        {tr('Đăng ký lịch', 'Subscribe', '订阅日历')}
      </a>
      <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-1.5 font-extrabold text-slate-700 hover:border-brand hover:text-brand" data-testid="calendar-feed-copy">
        {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
        {copied ? tr('Đã sao chép', 'Copied', '已复制') : tr('Sao chép liên kết', 'Copy link', '复制链接')}
      </button>
    </div>
  );
}
