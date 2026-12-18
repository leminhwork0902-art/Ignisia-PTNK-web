import React, { useId, useRef, useState } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { EMPTY_SPONSOR_FORM, SPONSOR_BUDGETS, SPONSOR_KINDS, submitSponsorInquiry, validateSponsorForm } from '../lib/sponsorInquiry';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { useTr } from '../lib/tr';

const FIELD = 'mt-1 w-full rounded-xl border bg-white px-3 py-2.5 text-sm font-normal text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2';
const okRing = 'border-slate-200 focus:border-brand focus:ring-orange-200';
const badRing = 'border-rose-400 focus:border-rose-500 focus:ring-rose-200';

/**
 * Biểu mẫu "Đồng hành cùng chúng mình". Web chỉ LƯU lời nhắn (hàm sponsor_inquiry_submit), Ban Điều hành xem ở /quan-ly, tab "Nhà tài trợ".
 * Chưa nối Supabase thì không hiện biểu mẫu (trang cha vẫn còn nút email và Fanpage).
 */
export default function SponsorInquiryForm() {
  const tr = useTr();
  const uid = useId();
  const rootRef = useRef(null);
  const [form, setForm] = useState(EMPTY_SPONSOR_FORM);
  const [errors, setErrors] = useState({});
  const [trap, setTrap] = useState('');
  const [state, setState] = useState({ status: 'idle', error: '' });
  if (!isSupabaseConfigured || !supabase) return null;

  const id = (k) => `${uid}-${k}`;
  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k] || (errors.contact && (k === 'email' || k === 'phone'))) setErrors((e) => ({ ...e, [k]: undefined, contact: k === 'email' || k === 'phone' ? undefined : e.contact }));
  };
  const toggleKind = (k) => setForm((f) => ({ ...f, kinds: f.kinds.includes(k) ? f.kinds.filter((x) => x !== k) : [...f.kinds, k] }));

  const errorMsg = {
    required: tr('Bạn chưa điền ô này.', 'Please fill in this field.', '请填写此项。'),
    contact: tr('Cho tụi mình ít nhất một cách liên lạc: email hoặc số điện thoại.', 'Please leave at least one way to reach you: email or phone.', '请至少留下一种联系方式：邮箱或电话。'),
    consent: tr('Bạn cần đồng ý để tụi mình lưu thông tin và liên hệ lại.', 'Please agree so we can store your details and get back to you.', '请同意我们保存您的信息并与您联系。'),
    email: tr('Email chưa đúng định dạng.', 'That email does not look right.', '邮箱格式不正确。'),
    phone: tr('Số điện thoại cần từ 8 đến 20 chữ số.', 'A phone number needs 8 to 20 digits.', '电话号码需为 8 到 20 位数字。'),
    deckUrl: tr('Liên kết cần bắt đầu bằng https://', 'The link must start with https://', '链接必须以 https:// 开头。'),
  };
  const fieldError = (k) => {
    const code = errors[k];
    if (!code) return '';
    if (code === 'required') return errorMsg.required;
    if (code === 'consent') return errorMsg.consent;
    return errorMsg[k] || errorMsg.required;
  };
  const serverMsg = {
    too_many: tr('Đang có nhiều lời nhắn gửi cùng lúc, bạn thử lại sau ít phút nhé.', 'We are getting many messages at once. Please try again in a few minutes.', '当前留言较多，请几分钟后再试。'),
    missing: tr('Biểu mẫu chưa được bật. Bạn nhắn Fanpage giúp tụi mình nhé.', 'The form is not switched on yet. Please message our Fanpage instead.', '表单尚未开启，请改为给粉丝专页留言。'),
    network: tr('Mất kết nối, bạn thử lại nhé.', 'Connection lost, please try again.', '网络中断，请重试。'),
    other: tr('Chưa gửi được, bạn thử lại hoặc nhắn Fanpage giúp tụi mình nhé.', 'Could not send it. Please try again or message our Fanpage.', '暂时无法发送，请重试或给粉丝专页留言。'),
  };

  const submit = async (e) => {
    e.preventDefault();
    if (state.status === 'busy') return;
    if (trap) {
      // Ô ẩn dành cho robot: người thật không bao giờ điền. Giả vờ thành công, không gọi mạng.
      setState({ status: 'done', error: '' });
      return;
    }
    const v = validateSponsorForm(form);
    if (!v.ok) {
      setErrors(v.errors);
      setState({ status: 'idle', error: '' });
      const order = ['org', 'contactName', 'email', 'phone', 'contact', 'deckUrl', 'consent'];
      const hit = order.find((k) => v.errors[k]);
      const first = hit === 'contact' ? 'email' : hit;
      const el = first && rootRef.current ? rootRef.current.querySelector(`[data-field="${first}"]`) : null;
      if (el) el.focus();
      return;
    }
    setErrors({});
    setState({ status: 'busy', error: '' });
    const r = await submitSponsorInquiry(supabase, form, tr.lang);
    if (r.ok) {
      setState({ status: 'done', error: '' });
      setForm(EMPTY_SPONSOR_FORM);
    } else if (r.fields) {
      setErrors(r.fields);
      setState({ status: 'idle', error: '' });
    } else {
      setState({ status: 'idle', error: r.error });
    }
  };

  if (state.status === 'done') {
    return (
      <div className="mt-5 rounded-2xl border border-emerald-200 bg-white p-5" role="status" data-testid="sponsor-form-done">
        <p className="flex items-center gap-2 text-sm font-extrabold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {tr('Tụi mình đã nhận lời nhắn của bạn.', 'We have received your message.', '我们已收到您的留言。')}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">
          {tr(
            'Ban Điều hành sẽ liên hệ qua email hoặc số điện thoại bạn để lại. Nếu việc gấp, bạn nhắn thêm Fanpage nhé.',
            'The Executive Board will get in touch through the email or phone number you left. If it is urgent, please also message our Fanpage.',
            '执行委员会会通过您留下的邮箱或电话联系您。如有急事，也请给粉丝专页留言。'
          )}
        </p>
        <button type="button" onClick={() => setState({ status: 'idle', error: '' })} className="mt-3 text-xs font-extrabold text-brand underline-offset-2 hover:underline">
          {tr('Gửi thêm một lời nhắn', 'Send another message', '再发一条留言')}
        </button>
      </div>
    );
  }

  const label = 'block text-xs font-bold text-slate-700';
  const err = (k) => (fieldError(k) ? <p id={id(`${k}-err`)} className="mt-1 text-[11px] font-semibold text-rose-600" role="alert">{fieldError(k)}</p> : null);
  const aria = (k) => ({ 'aria-invalid': errors[k] ? 'true' : undefined, 'aria-describedby': errors[k] ? id(`${k}-err`) : undefined, 'data-field': k });

  return (
    <form ref={rootRef} onSubmit={submit} noValidate className="mt-5 space-y-4" data-testid="sponsor-form">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={id('org')} className={label}>{tr('Đơn vị / tổ chức', 'Organisation', '单位 / 组织')} <span className="text-rose-600" aria-hidden="true">*</span></label>
          <input id={id('org')} {...aria('org')} value={form.org} maxLength={120} autoComplete="organization" onChange={(e) => set('org', e.target.value)} className={`${FIELD} ${errors.org ? badRing : okRing}`} />
          {err('org')}
        </div>
        <div>
          <label htmlFor={id('contactName')} className={label}>{tr('Người liên hệ', 'Contact person', '联系人')} <span className="text-rose-600" aria-hidden="true">*</span></label>
          <input id={id('contactName')} {...aria('contactName')} value={form.contactName} maxLength={80} autoComplete="name" onChange={(e) => set('contactName', e.target.value)} className={`${FIELD} ${errors.contactName ? badRing : okRing}`} />
          {err('contactName')}
        </div>
        <div>
          <label htmlFor={id('email')} className={label}>Email</label>
          <input id={id('email')} {...aria('email')} type="email" inputMode="email" autoComplete="email" value={form.email} maxLength={254} onChange={(e) => set('email', e.target.value)} className={`${FIELD} ${errors.email || errors.contact ? badRing : okRing}`} />
          {err('email')}
        </div>
        <div>
          <label htmlFor={id('phone')} className={label}>{tr('Số điện thoại', 'Phone', '电话')}</label>
          <input id={id('phone')} {...aria('phone')} type="tel" inputMode="tel" autoComplete="tel" value={form.phone} maxLength={24} onChange={(e) => set('phone', e.target.value)} className={`${FIELD} ${errors.phone || errors.contact ? badRing : okRing}`} />
          {err('phone')}
        </div>
        <p className={`-mt-2 text-[11px] sm:col-span-2 ${errors.contact ? 'font-semibold text-rose-600' : 'text-slate-500'}`} role={errors.contact ? 'alert' : undefined}>
          {errors.contact ? errorMsg.contact : tr('Điền ít nhất một trong hai: email hoặc số điện thoại.', 'Fill in at least one of the two: email or phone.', '邮箱和电话至少填一项。')}
        </p>
      </div>

      <fieldset>
        <legend className={label}>{tr('Bạn muốn đồng hành theo cách nào? (chọn nhiều được)', 'How would you like to help? (pick any)', '您希望以何种方式合作？（可多选）')}</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {SPONSOR_KINDS.map((k) => (
            <label key={k.id} className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-sm ${form.kinds.includes(k.id) ? 'border-brand bg-orange-50 text-slate-900' : 'border-slate-200 bg-white text-slate-700'}`}>
              <input type="checkbox" checked={form.kinds.includes(k.id)} onChange={() => toggleKind(k.id)} className="h-4 w-4 accent-orange-600" data-testid={`sponsor-kind-${k.id}`} />
              {tr(...k.label)}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={id('budget')} className={label}>{tr('Ngân sách dự kiến (không bắt buộc)', 'Estimated budget (optional)', '预计预算（选填）')}</label>
          <select id={id('budget')} value={form.budget} onChange={(e) => set('budget', e.target.value)} className={`${FIELD} ${okRing}`}>
            {SPONSOR_BUDGETS.map((b) => <option key={b.id} value={b.id}>{tr(...b.label)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={id('timeframe')} className={label}>{tr('Thời gian dự kiến', 'Preferred timing', '预计时间')}</label>
          <input id={id('timeframe')} value={form.timeframe} maxLength={120} placeholder={tr('Ví dụ: quý 1 năm 2027', 'e.g. Q1 2027', '例如：2027 年第一季度')} onChange={(e) => set('timeframe', e.target.value)} className={`${FIELD} ${okRing}`} />
        </div>
        <div>
          <label htmlFor={id('interest')} className={label}>{tr('Chiến dịch hoặc workshop bạn quan tâm', 'Campaign or workshop you are interested in', '您感兴趣的项目或工作坊')}</label>
          <input id={id('interest')} value={form.interest} maxLength={200} placeholder={tr('Ví dụ: Springlebell', 'e.g. Springlebell', '例如：Springlebell')} onChange={(e) => set('interest', e.target.value)} className={`${FIELD} ${okRing}`} />
        </div>
        <div>
          <label htmlFor={id('benefits')} className={label}>{tr('Quyền lợi bạn mong muốn', 'Benefits you would like', '希望获得的权益')}</label>
          <input id={id('benefits')} value={form.benefits} maxLength={500} placeholder={tr('Ví dụ: logo trên ấn phẩm, bài cảm ơn', 'e.g. logo on materials, a thank-you post', '例如：物料上的标志、致谢帖')} onChange={(e) => set('benefits', e.target.value)} className={`${FIELD} ${okRing}`} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={id('deckUrl')} className={label}>{tr('Liên kết hồ sơ giới thiệu (https, không bắt buộc)', 'Link to your profile or deck (https, optional)', '介绍资料链接（https，选填）')}</label>
          <input id={id('deckUrl')} {...aria('deckUrl')} type="url" inputMode="url" value={form.deckUrl} maxLength={300} placeholder="https://" onChange={(e) => set('deckUrl', e.target.value)} className={`${FIELD} ${errors.deckUrl ? badRing : okRing}`} />
          {err('deckUrl')}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={id('note')} className={label}>{tr('Lời nhắn thêm', 'Anything else', '补充说明')}</label>
          <textarea id={id('note')} value={form.note} maxLength={1500} rows={4} onChange={(e) => set('note', e.target.value)} className={`${FIELD} ${okRing}`} />
        </div>
      </div>

      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" data-testid="sponsor-trap" />

      <div>
        <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-slate-700">
          <input type="checkbox" {...aria('consent')} checked={form.consent} onChange={(e) => set('consent', e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-orange-600" />
          <span>
            {tr(
              'Mình đồng ý để câu lạc bộ lưu thông tin này và liên hệ lại về việc đồng hành. Chỉ Ban Điều hành xem được, và chỉ dùng cho việc này.',
              'I agree that the club may store these details and contact me about partnering. Only the Executive Board can see them, and only for this purpose.',
              '我同意社团保存这些信息并就合作事宜与我联系。仅执行委员会可查看，且只用于此目的。'
            )}
          </span>
        </label>
        {err('consent')}
      </div>

      {state.error ? <p className="text-xs font-semibold text-rose-600" role="alert" data-testid="sponsor-form-error">{serverMsg[state.error] || serverMsg.other}</p> : null}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={state.status === 'busy'} data-testid="sponsor-form-submit" className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-orange-700 px-6 py-2.5 text-xs font-extrabold text-white hover:bg-orange-800 disabled:opacity-60">
          {state.status === 'busy' ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Send className="h-3.5 w-3.5" aria-hidden="true" />}
          {state.status === 'busy' ? tr('Đang gửi', 'Sending', '发送中') : tr('Gửi lời nhắn', 'Send message', '发送留言')}
        </button>
        <p className="text-[11px] text-slate-500">{tr('Web chỉ lưu lời nhắn, không tự gửi thư cho bạn.', 'The site only stores your message and does not email you automatically.', '网站只保存留言，不会自动给您发邮件。')}</p>
      </div>
    </form>
  );
}
