import React, { useMemo, useState } from 'react';
import { ArrowRight, BadgeCheck, Check, Copy, FileText, HandHeart, Landmark, ListChecks, ShieldAlert } from 'lucide-react';
import DonorBoard from './DonorBoard';
import MonthlyReminderButton from './MonthlyReminderButton';
import { CLUB_CONFIG } from '../data/clubConfig';
import { donorStats } from '../lib/donorBoard';
import { summarize } from '../lib/statementTools';
import { formatVnd, useTr } from '../lib/tr';

function CopyRow({ label, value, tr }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch {
      setDone(false);
    }
  };
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3.5 py-2.5">
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
        <p className="break-all text-sm font-extrabold text-slate-900">{value}</p>
      </div>
      <button type="button" onClick={copy} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-brand ring-1 ring-orange-200 hover:bg-orange-50" aria-label={`${tr('Sao chép', 'Copy', '复制')} ${label}`}>
        {done ? <Check className="h-3 w-3" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
        {done ? tr('Đã chép', 'Copied', '已复制') : tr('Chép', 'Copy', '复制')}
      </button>
    </div>
  );
}

/** Trang "Tài khoản thiện nguyện": thông tin tài khoản quỹ công khai, tổng thu chi, cách tự kiểm chứng và bảng vinh danh. */
export default function CharityAccountPage({ clubConfig = CLUB_CONFIG, transactions = [], onOpenDonate, onNavigatePage }) {
  const tr = useTr();
  const acc = clubConfig.fundAccount || {};
  const sum = useMemo(() => summarize(transactions), [transactions]);
  const stats = useMemo(() => donorStats(transactions), [transactions]);

  const steps = [
    tr('Mở trang Sao kê và tìm một khoản bạn đã chuyển (theo tên, số tiền hoặc ngày).', 'Open the Statement page and find a gift you made (by name, amount or date).', '打开“账目公开”页面，按姓名、金额或日期找到您的捐款。'),
    tr('So số tiền và thời gian với lịch sử giao dịch trong app ngân hàng / MoMo của bạn.', 'Compare the amount and time with your own bank / MoMo history.', '把金额和时间与您银行 / MoMo 的交易记录对照。'),
    tr('Xem tiến độ từng chiến dịch và nhật ký hành trình để biết tiền đã dùng vào việc gì.', 'Check each campaign’s progress and journal to see what the money was used for.', '查看各项目的进度和动态，了解善款用途。'),
    tr('Còn thắc mắc? Đặt câu hỏi ngay dưới chiến dịch, câu lạc bộ sẽ trả lời công khai.', 'Still curious? Ask under the campaign and the club will answer publicly.', '还有疑问？在项目下方提问，社团会公开回复。'),
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8" data-testid="charity-page">
      <header>
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand">
          <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
          {tr('Minh bạch', 'Transparency', '透明公开')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{tr('Tài khoản thiện nguyện', 'Charity account', '公益账户')}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
          {tr(
            'Mọi khoản ủng hộ đều đi vào một tài khoản quỹ chung của câu lạc bộ và được công khai trên trang Sao kê. Bạn có thể tự kiểm tra bất cứ lúc nào.',
            'Every gift goes into the club’s single fund account and is published on the Statement page. You can verify it yourself at any time.',
            '所有捐款都进入社团统一的基金账户，并在“账目公开”页面公布，您可以随时自行核对。'
          )}
        </p>
      </header>

      <section className="grid gap-5 md:grid-cols-[1fr_auto]" aria-label={tr('Thông tin tài khoản', 'Account details', '账户信息')}>
        <div className="space-y-2.5 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <CopyRow label={tr('Chủ tài khoản', 'Account holder', '账户名')} value={acc.owner || '—'} tr={tr} />
          <CopyRow label={tr('Ngân hàng / ví', 'Bank / wallet', '银行 / 钱包')} value={acc.bank || '—'} tr={tr} />
          <CopyRow label={tr('Số tài khoản', 'Account number', '账号')} value={acc.accountNumber || '—'} tr={tr} />
          <CopyRow label={tr('Nội dung chuyển khoản', 'Transfer note', '转账备注')} value={acc.defaultSyntax || 'IGNISIA UNG HO'} tr={tr} />
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button type="button" onClick={() => onOpenDonate?.(null)} className="inline-flex items-center gap-1.5 rounded-full bg-orange-700 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-orange-800" data-testid="charity-donate">
              <HandHeart className="h-4 w-4" aria-hidden="true" />
              {tr('Ủng hộ ngay', 'Donate now', '立即捐款')}
            </button>
            <button type="button" onClick={() => onNavigatePage?.('statement')} className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-5 py-2.5 text-sm font-extrabold text-brand hover:bg-orange-100" data-testid="charity-statement">
              <FileText className="h-4 w-4" aria-hidden="true" />
              {tr('Xem sao kê & tải báo cáo PDF', 'View statement & download PDF report', '查看账目并下载 PDF 报告')}
            </button>
          </div>
          <p className="flex items-start gap-1.5 rounded-2xl bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900" data-testid="anti-scam-note">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
            {tr(
              'CLB chỉ nhận chuyển khoản vào tài khoản ghi ở trang này. Nếu ai nhắn bạn chuyển tiền vào số khác, đó không phải của CLB. Hãy báo lại cho tụi mình qua email hoặc fanpage.',
              'The club only accepts transfers to the account shown on this page. If anyone asks you to send money to a different number, it is not the club. Please tell us by email or on our Facebook page.',
              '社团只接受转入本页所列账户的捐款。如果有人让您转到其他账号，那不是社团的账号，请通过邮件或 Facebook 主页告诉我们。'
            )}
          </p>
        </div>
        {clubConfig.qrImage ? (
          <figure className="mx-auto w-52 shrink-0 rounded-3xl border border-slate-200/80 bg-white p-3 text-center shadow-sm">
            <img src={clubConfig.qrImage} alt={tr('Mã QR chuyển khoản', 'Transfer QR code', '转账二维码')} className="w-full rounded-2xl" loading="lazy" />
            <figcaption className="mt-2 text-[11px] text-slate-500">{tr('Quét bằng app ngân hàng hoặc ví', 'Scan with a bank or wallet app', '用银行或钱包 App 扫码')}</figcaption>
          </figure>
        ) : null}
      </section>

      <section aria-label={tr('Số liệu tổng', 'Totals', '总览')} className="grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="charity-totals">
        {[
          [tr('Tổng thu', 'Total in', '总收入'), formatVnd(sum.totalIn, tr.lang), 'text-emerald-700'],
          [tr('Tổng chi', 'Total out', '总支出'), formatVnd(sum.totalOut, tr.lang), 'text-slate-900'],
          [tr('Số dư ghi nhận', 'Recorded balance', '记录结余'), formatVnd(sum.balance, tr.lang), 'text-brand'],
          [tr('Người ủng hộ', 'Supporters', '捐赠者'), String(stats.donors), 'text-slate-900'],
        ].map(([label, value, color]) => (
          <div key={label} className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
            <p className={`mt-1 text-lg font-extrabold tabular-nums ${color}`}>{value}</p>
          </div>
        ))}
        <p className="col-span-2 text-[11px] text-slate-500 sm:col-span-4">
          {transactions.length
            ? tr(`Tính trên ${transactions.length} giao dịch đã tải${stats.last ? `, mới nhất ngày ${stats.last}` : ''}.`, `Based on ${transactions.length} loaded transactions${stats.last ? `, latest on ${stats.last}` : ''}.`, `基于已加载的 ${transactions.length} 笔交易${stats.last ? `，最近一笔在 ${stats.last}` : ''}。`)
            : tr('Chưa tải được giao dịch nào. Mở trang Sao kê để làm mới.', 'No transactions loaded yet. Open the Statement page to refresh.', '尚未加载交易，请打开“账目公开”页面刷新。')}
        </p>
      </section>

      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="verify-title">
        <h2 id="verify-title" className="flex items-center gap-2 text-base font-extrabold text-slate-900">
          <ListChecks className="h-4 w-4 text-brand" aria-hidden="true" />
          {tr('Cách tự kiểm chứng', 'How to verify it yourself', '如何自行核对')}
        </h2>
        <ol className="mt-3 space-y-2.5">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-3 text-sm text-slate-700">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-extrabold text-brand">{i + 1}</span>
              <span className="pt-0.5">{s}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 flex items-start gap-1.5 rounded-2xl bg-slate-50 p-3 text-xs text-slate-500">
          <BadgeCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
          {tr(
            'Số liệu được đồng bộ từ sao kê của quỹ nên có thể chậm vài phút so với app ngân hàng. Tên người ủng hộ được rút gọn để bảo vệ quyền riêng tư.',
            'Figures are synced from the fund’s statement, so they may lag a few minutes behind your bank app. Donor names are shortened to protect privacy.',
            '数据同步自基金账单，可能比银行 App 晚几分钟。捐赠者姓名已缩写以保护隐私。'
          )}
        </p>
      </section>

      <section className="rounded-3xl border border-orange-200 bg-orange-50/60 p-5 sm:p-6" aria-labelledby="remind-title">
        <h2 id="remind-title" className="text-base font-extrabold text-slate-900">{tr('Nhắc tôi ủng hộ hằng tháng', 'Remind me to give monthly', '每月提醒我捐赠')}</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          {tr('Một lời nhắc lặp lại trong lịch của bạn; số tiền và thời điểm do bạn quyết định, web không tự trừ tiền.', 'A repeating reminder in your calendar; you decide the amount and timing, the site never charges you.', '日历中的重复提醒；金额和时间由您决定，网站不会自动扣款。')}
        </p>
        <MonthlyReminderButton clubConfig={clubConfig} className="mt-3" />
      </section>

      <DonorBoard transactions={transactions} limit={10} />

      <p className="text-center">
        <button type="button" onClick={() => onNavigatePage?.('campaigns')} className="inline-flex items-center gap-1 text-sm font-bold text-brand hover:underline">
          {tr('Xem các chiến dịch đang gây quỹ', 'See campaigns raising funds', '查看正在筹款的项目')}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </p>
    </div>
  );
}
