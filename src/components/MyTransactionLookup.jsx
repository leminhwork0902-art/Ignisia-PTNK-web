import React, { useEffect, useMemo, useRef, useState } from 'react';
import { HeartHandshake, Image as ImageIcon, Loader2, Search } from 'lucide-react';
import { useTr } from '../lib/tr';
import { formatVnd } from '../lib/format';
import { txMatchesCampaign } from '../lib/engagement';
import { downloadBlob, renderThankYou, shareOrDownloadBlob } from '../lib/thankYou';
import { MIN_QUERY_LEN, MAX_RESULTS, cardFileName, displaySender, findMyTransactions } from '../lib/myTransactions';

/**
 * Ô tra cứu "Giao dịch của tôi" trong tab Sao kê của chiến dịch.
 * Chỉ lọc sao kê công khai đã tải trên trang; tên in trên thiệp do người dùng tự gõ.
 */
export default function MyTransactionLookup({ transactions = [], campaigns = [], campaign = null, initialQuery = '' }) {
  const tr = useTr();
  const [query, setQuery] = useState(() => String(initialQuery || ''));
  const [result, setResult] = useState(null);
  const [name, setName] = useState('');
  const [showAmount, setShowAmount] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [note, setNote] = useState('');

  const genericCodes = useMemo(() => {
    const list = Array.isArray(campaigns) && campaigns.length ? campaigns : campaign ? [campaign] : [];
    return list.map((c) => c && c.code).filter(Boolean);
  }, [campaigns, campaign]);

  const campaignTitleOf = (t) => {
    const pool = Array.isArray(campaigns) && campaigns.length ? campaigns : campaign ? [campaign] : [];
    const found = pool.find((c) => c && txMatchesCampaign(t, c));
    return (found && found.title) || (campaign && txMatchesCampaign(t, campaign) ? campaign.title : '') || tr('Quỹ chung IGNISIA', 'IGNISIA general fund', 'IGNISIA 公共基金');
  };

  // Mở từ hộp thoại ủng hộ với mã đã điền sẵn: tự tra một lần ngay khi sao kê đã tải xong.
  // Đồng thời cuộn mượt tới ô này (trừ khi người dùng bật giảm chuyển động) để họ thấy ngay kết quả.
  const autoRan = useRef(false);
  const sectionRef = useRef(null);
  useEffect(() => {
    if (autoRan.current || !initialQuery || !transactions.length) return;
    autoRan.current = true;
    setResult(findMyTransactions(transactions, String(initialQuery), { genericCodes }));
    // Không dọn timer khi deps đổi (sao kê có thể tải lại ngay sau đó); ref rỗng thì bỏ qua.
    setTimeout(() => {
      const el = sectionRef.current;
      if (!el || typeof el.scrollIntoView !== 'function') return;
      const reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }, 120);
  }, [initialQuery, transactions, genericCodes]);

  const onSubmit = (e) => {
    e.preventDefault();
    setNote('');
    setResult(findMyTransactions(transactions, query, { genericCodes }));
  };

  const makeCard = async (row, mode) => {
    setBusyId(String(row.id));
    setNote('');
    try {
      const blob = await renderThankYou({
        name: name.trim(),
        amount: Number(row.amount) || 0,
        count: 1,
        campaign: campaignTitleOf(row),
        date: String(row.date || '').slice(0, 10),
        lang: tr.lang,
        showAmount,
      });
      if (!blob) {
        setNote(tr('Trình duyệt này chưa vẽ được ảnh. Bạn thử trình duyệt khác nhé.', 'This browser cannot draw the image. Try another browser.', '此浏览器无法生成图片，请换一个浏览器试试。'));
        return;
      }
      const file = cardFileName(row.date);
      if (mode === 'share') {
        const res = await shareOrDownloadBlob(blob, file, {
          title: tr('Thiệp cảm ơn từ IGNISIA PTNK', 'A thank-you card from IGNISIA PTNK', '来自 IGNISIA PTNK 的感谢卡'),
          text: tr('Mình vừa ủng hộ một chiến dịch của IGNISIA PTNK.', 'I just supported an IGNISIA PTNK campaign.', '我刚刚支持了 IGNISIA PTNK 的一个项目。'),
        });
        if (res === 'downloaded') setNote(tr('Máy bạn chưa mở được menu chia sẻ ảnh, nên ảnh đã được tải về.', 'Your device cannot open the share sheet, so the image was downloaded.', '你的设备无法打开分享菜单，图片已下载。'));
      } else {
        downloadBlob(blob, file);
      }
    } finally {
      setBusyId('');
    }
  };

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof navigator.canShare === 'function';
  const status = result && result.status;

  const message = {
    short: tr(
      `Gõ ít nhất ${MIN_QUERY_LEN} ký tự: mã nội dung chuyển khoản hoặc số tham chiếu trong tin nhắn ngân hàng.`,
      `Type at least ${MIN_QUERY_LEN} characters: the transfer message code or the reference number from your bank.`,
      `请至少输入 ${MIN_QUERY_LEN} 个字符：转账备注代码或银行短信中的参考号。`
    ),
    generic: tr(
      'Đây là mã chung của chiến dịch nên chưa nhận ra được riêng bạn. Gõ thêm họ tên bạn ghi khi chuyển, hoặc số tham chiếu của ngân hàng.',
      'That is the shared campaign code, so it cannot point to you alone. Add the name you wrote in the transfer, or your bank reference number.',
      '这是项目通用代码，无法单独识别你。请再输入转账时写的姓名，或银行参考号。'
    ),
    none: tr(
      'Chưa thấy khoản nào khớp. Sao kê cập nhật mỗi 15 phút nhưng cần người phụ trách ghi vào Google Sheets nên có thể chậm một lúc. Bạn kiểm tra lại mã rồi thử lại. Hơn 1 ngày vẫn chưa thấy thì nhắn Fanpage kèm thời gian và số tiền.',
      'No matching gift yet. The statement updates every 15 minutes but depends on the treasurer recording it in Google Sheets, so there can be a delay. Check the code and try again. If it is still missing after a day, message the Fanpage with the time and amount.',
      '暂时没有匹配的记录。流水每 15 分钟更新一次，但需要负责人先录入 Google 表格，可能有延迟。请核对代码后重试；超过一天仍未显示，请给粉丝专页留言并附上时间和金额。'
    ),
    many: tr(
      `Có ${result ? result.total : 0} khoản khớp, nhiều hơn ${MAX_RESULTS}. Gõ dài hơn (thêm họ tên hoặc số tham chiếu) để thu hẹp.`,
      `${result ? result.total : 0} gifts match, more than ${MAX_RESULTS}. Type more (add your name or reference number) to narrow it down.`,
      `有 ${result ? result.total : 0} 条匹配记录，超过 ${MAX_RESULTS} 条。请输入更长的内容（加上姓名或参考号）以缩小范围。`
    ),
  };

  return (
    <section ref={sectionRef} className="scroll-mt-24 rounded-2xl border border-orange-200/80 bg-orange-50/50 p-4" data-testid="my-tx-lookup" aria-label={tr('Giao dịch của tôi', 'My gift', '我的捐赠')}>
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 rounded-xl bg-white p-2 text-brand ring-1 ring-orange-200">
          <HeartHandshake className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-sm font-extrabold text-slate-900">{tr('Giao dịch của tôi', 'My gift', '我的捐赠')}</h3>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
            {tr(
              'Gõ mã nội dung chuyển khoản hoặc số tham chiếu để tìm khoản bạn đã ủng hộ và tải thiệp cảm ơn. Không cần đăng nhập.',
              'Type your transfer message code or reference number to find your gift and download a thank-you card. No sign-in needed.',
              '输入转账备注代码或参考号，即可找到你的捐赠并下载感谢卡。无需登录。'
            )}
          </p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="my-tx-input">{tr('Mã nội dung hoặc số tham chiếu', 'Message code or reference number', '备注代码或参考号')}</label>
        <input
          id="my-tx-input"
          type="text"
          inputMode="text"
          autoComplete="off"
          value={query}
          maxLength={80}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tr('Ví dụ: FT26338… hoặc IGNISIA + họ tên', 'e.g. FT26338… or IGNISIA + your name', '例如：FT26338… 或 IGNISIA + 姓名')}
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-brand"
          data-testid="my-tx-input"
        />
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-orange-800" data-testid="my-tx-search">
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
          {tr('Tra cứu', 'Look up', '查询')}
        </button>
      </form>

      {status && status !== 'ok' && (
        <p className="mt-3 rounded-xl bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 ring-1 ring-slate-200" role="status" data-testid={`my-tx-${status}`}>
          {message[status]}
        </p>
      )}

      {status === 'ok' && (
        <div className="mt-3 space-y-3" data-testid="my-tx-results">
          <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
            <label className="block text-xs font-bold text-slate-700">
              {tr('Tên in trên thiệp (bạn tự gõ, có thể để trống)', 'Name on the card (you type it, optional)', '卡片上的姓名（自行输入，可留空）')}
              <input
                type="text"
                value={name}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-normal outline-none focus:border-brand"
                data-testid="my-tx-name"
              />
            </label>
            <label className="flex items-center gap-2 pb-2 text-xs font-semibold text-slate-700">
              <input type="checkbox" checked={showAmount} onChange={(e) => setShowAmount(e.target.checked)} className="h-3.5 w-3.5 accent-orange-600" />
              {tr('Hiện số tiền trên thiệp', 'Show the amount on the card', '在卡片上显示金额')}
            </label>
          </div>
          <ul className="divide-y divide-orange-100 overflow-hidden rounded-xl bg-white ring-1 ring-slate-200">
            {result.rows.map((row) => (
              <li key={String(row.id)} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3 text-xs" data-testid="my-tx-row">
                <div className="min-w-0">
                  <p className="font-bold text-slate-900">
                    {displaySender(row.sender)}
                    <span className="ml-2 font-extrabold text-emerald-700">+{formatVnd(row.amount, tr.lang)}</span>
                  </p>
                  <p className="truncate text-xs text-slate-500">{campaignTitleOf(row)}</p>
                  <p className="text-xs text-slate-500">{String(row.date || '').slice(0, 10)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => makeCard(row, 'download')}
                    disabled={busyId === String(row.id)}
                    className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-extrabold text-brand hover:bg-orange-100 disabled:opacity-60"
                    data-testid="my-tx-card"
                  >
                    {busyId === String(row.id) ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : <ImageIcon className="h-3 w-3" aria-hidden="true" />}
                    {tr('Tải thiệp', 'Download card', '下载卡片')}
                  </button>
                  {canShare && (
                    <button
                      type="button"
                      onClick={() => makeCard(row, 'share')}
                      disabled={busyId === String(row.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-white px-3 py-1.5 text-xs font-extrabold text-brand hover:bg-orange-50 disabled:opacity-60"
                    >
                      {tr('Chia sẻ', 'Share', '分享')}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {note && (
        <p className="mt-2 text-xs font-semibold text-amber-800" role="status">
          {note}
        </p>
      )}
    </section>
  );
}
