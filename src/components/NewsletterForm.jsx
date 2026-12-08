import React, { useState } from 'react';
import { Mail } from 'lucide-react';
import { subscribeNewsletter } from '../lib/newsletter';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { useTr } from '../lib/tr';

/** Biểu mẫu "Nhận bản tin" ở chân trang (nền tối). Chỉ thu email có đồng ý; không tự gửi thư. */
export default function NewsletterForm() {
  const tr = useTr();
  const [email, setEmail] = useState('');
  const [trap, setTrap] = useState('');
  const [state, setState] = useState({ status: 'idle', error: '' });
  if (!isSupabaseConfigured || !supabase) return null;

  const messages = {
    invalid_email: tr('Email chưa đúng định dạng.', 'That email does not look right.', '邮箱格式不正确。'),
    too_many: tr('Đang có quá nhiều lượt đăng ký, bạn thử lại sau ít phút nhé.', 'Too many sign-ups right now; please try again in a few minutes.', '当前订阅人数过多，请几分钟后再试。'),
    missing: tr('Tính năng đăng ký bản tin chưa được bật.', 'Newsletter sign-up is not enabled yet.', '订阅功能尚未开启。'),
    network: tr('Mất kết nối, bạn thử lại nhé.', 'Connection lost, please try again.', '网络中断，请重试。'),
    other: tr('Chưa đăng ký được, bạn thử lại nhé.', 'Could not sign you up, please try again.', '暂时无法订阅，请重试。'),
  };

  const submit = async (e) => {
    e.preventDefault();
    if (state.status === 'busy') return;
    if (trap) {
      // Ô ẩn dành cho robot: người thật không bao giờ điền. Giả vờ thành công, không gọi mạng.
      setState({ status: 'done', error: '' });
      return;
    }
    setState({ status: 'busy', error: '' });
    const r = await subscribeNewsletter(supabase, email, tr.lang);
    if (r.ok) {
      setState({ status: 'done', error: '' });
      setEmail('');
    } else {
      setState({ status: 'idle', error: r.error });
    }
  };

  return (
    <form onSubmit={submit} className="mt-5" data-testid="newsletter-form" noValidate>
      <label htmlFor="newsletter-email" className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-white">
        <Mail className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
        {tr('Nhận bản tin', 'Get the newsletter', '订阅简报')}
      </label>
      {state.status === 'done' ? (
        <p className="mt-2 text-xs font-semibold text-emerald-400" role="status" data-testid="newsletter-done">
          {tr('Cảm ơn bạn! Mình sẽ gửi tin hoạt động, chiến dịch mới và đợt tuyển thành viên. Mỗi thư đều có liên kết hủy.', 'Thank you! We will send news, new campaigns and recruitment rounds. Every email has an unsubscribe link.', '谢谢！我们会发送活动动态、新项目与招新信息，每封邮件都有退订链接。')}
        </p>
      ) : (
        <>
          <div className="mt-2 flex gap-2">
            <input
              id="newsletter-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(ev) => setEmail(ev.target.value)}
              placeholder={tr('Email của bạn', 'Your email', '您的邮箱')}
              maxLength={254}
              className="min-w-0 flex-1 rounded-full border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs text-white placeholder:text-slate-400 focus:border-brand focus:outline-none"
            />
            <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(ev) => setTrap(ev.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" name="website" />
            <button type="submit" disabled={state.status === 'busy'} className="shrink-0 rounded-full bg-brand px-4 py-2 text-xs font-extrabold text-white hover:bg-brand-sun-hover disabled:opacity-60">
              {tr('Đăng ký', 'Subscribe', '订阅')}
            </button>
          </div>
          {state.error ? (
            <p className="mt-1.5 text-[11px] font-semibold text-rose-300" role="alert">{messages[state.error] || messages.other}</p>
          ) : null}
          <p className="mt-1.5 text-[11px] leading-snug text-slate-400">
            {tr('Chỉ dùng email để gửi bản tin của câu lạc bộ, không chia sẻ cho ai. Hủy bất cứ lúc nào.', 'We only use your email for the club newsletter and never share it. Unsubscribe any time.', '邮箱仅用于发送社团简报，绝不外泄，可随时退订。')}
          </p>
        </>
      )}
    </form>
  );
}
