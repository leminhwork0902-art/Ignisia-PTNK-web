import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  HeartHandshake,
  Image as ImageIcon,
  Lock,
  Search,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { impactForDonation } from '../lib/campaignImpact';
import { requestLogin } from '../lib/engagement';
import { MAX_POINTS_PER_DONATION, VND_PER_POINT } from '../lib/points';
import { useMyProfile } from '../lib/profileApi';
import { downloadQrCard } from '../lib/qrCard';
import { downloadBlob, renderThankYou, shareOrDownloadBlob } from '../lib/thankYou';
import { getTodayVn } from '../lib/time';
import { useTr } from '../lib/tr';
import { formatVnd } from '../lib/format';
import { useEscapeKey } from '../lib/useEscapeKey';

const PRESET_AMOUNTS = [20000, 50000, 100000, 200000, 500000, 1000000];
const AMOUNT_KEY = 'ignisia_ptnk_donate_amount';
const MIN_AMOUNT = 1000;
const MAX_AMOUNT = 500000000;

/** Lấy lại mức ủng hộ lần trước (nếu hợp lệ) để người dùng khỏi chọn lại. */
function readSavedAmount() {
  try {
    const n = Number(localStorage.getItem(AMOUNT_KEY));
    if (Number.isFinite(n) && n >= MIN_AMOUNT && n <= MAX_AMOUNT) return Math.round(n);
  } catch {
    // trình duyệt chặn lưu trữ: dùng mức mặc định
  }
  return 100000;
}

// Nội dung chuyển khoản: ngân hàng và ví điện tử thường cắt hoặc từ chối dấu tiếng Việt và ký tự lạ.
// Bỏ dấu, chỉ giữ chữ cái và số, viết hoa, tối đa 30 ký tự.
function toTransferNote(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase()
    .slice(0, 30)
    .trim();
}

export default function DonateModal({
  clubConfig = CLUB_CONFIG,
  isOpen,
  campaign,
  onClose,
  currentUser = null,
  companion = null, // trang đồng hành (code, name): mã nằm trong nội dung chuyển khoản để cộng đúng người kêu gọi
}) {
  useEscapeKey(onClose, isOpen);
  const tr = useTr();
  const { profile: myProfile } = useMyProfile(currentUser);
  const [selectedAmount, setSelectedAmount] = useState(readSavedAmount);
  const [customAmount, setCustomAmount] = useState('');
  const [donorName, setDonorName] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const [useGeneralFund, setUseGeneralFund] = useState(false);
  const [step, setStep] = useState('form');
  const [cardName, setCardName] = useState('');
  const [cardShowAmount, setCardShowAmount] = useState(false);
  const [busy, setBusy] = useState('');
  const [note, setNote] = useState('');
  const copyTimer = useRef(0);

  const isCampaignClosed = Boolean(campaign && (Number(campaign.daysLeft) || 0) <= 0);

  useEffect(() => {
    setUseGeneralFund(isCampaignClosed);
  }, [campaign?.id, isCampaignClosed, isOpen]);

  // Mở lại hộp thoại thì quay về bước nhập; dọn bộ hẹn giờ khi đóng để không cập nhật trạng thái sau khi đã gỡ.
  useEffect(() => {
    if (isOpen) {
      setStep('form');
      setNote('');
    }
    return () => clearTimeout(copyTimer.current);
  }, [isOpen]);

  if (!isOpen) return null;

  const activeCampaign = useGeneralFund ? null : campaign;

  const baseSyntax = activeCampaign?.code
    ? `${clubConfig.fundAccount.defaultSyntax} ${activeCampaign.code}`
    : clubConfig.fundAccount.defaultSyntax;

  const safeDonorName = toTransferNote(donorName);
  // Đợt 3: mã ủng hộ cá nhân đặt TRƯỚC tên, để nếu ngân hàng cắt bớt nội dung thì mã vẫn còn nguyên.
  const donorCode = String(myProfile?.donor_code || '').trim();
  const fullSyntax = [baseSyntax, companion?.code, donorCode, safeDonorName].filter(Boolean).join(' ');
  const impact = impactForDonation(activeCampaign, selectedAmount);
  const campaignLabel = activeCampaign
    ? activeCampaign.title
    : tr(`Quỹ chung ${clubConfig.name}`, `${clubConfig.name} general fund`, `${clubConfig.name} 公共基金`);

  const chooseAmount = (amt) => {
    setSelectedAmount(amt);
    setCustomAmount('');
    try {
      localStorage.setItem(AMOUNT_KEY, String(amt));
    } catch {
      // ignore
    }
  };

  const handleCustomAmount = (raw) => {
    const digits = String(raw).replace(/\D/g, '').slice(0, 9);
    setCustomAmount(digits);
    const n = Number(digits);
    if (n >= MIN_AMOUNT && n <= MAX_AMOUNT) {
      setSelectedAmount(n);
      try {
        localStorage.setItem(AMOUNT_KEY, String(n));
      } catch {
        // ignore
      }
    }
  };

  const customTooSmall = customAmount !== '' && Number(customAmount) < MIN_AMOUNT;

  const handleCopy = async (text, field) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopiedField(''), 2000);
    } catch {
      // trình duyệt chặn bảng nhớ tạm: người dùng vẫn bôi đen chép tay được
    }
  };

  // Vòng sáng quanh phần vừa chép (không chỉ đổi chữ trên nút), để người dùng thấy rõ ngay cả khi mắt đang ở chỗ khác.
  const ring = (field) => (copiedField === field ? 'ring-2 ring-brand/40' : '');

  const handleDownloadQr = async () => {
    setBusy('qr');
    setNote('');
    try {
      const result = await downloadQrCard({
        src: clubConfig.qrImage,
        clubName: clubConfig.name,
        title: tr(`Quỹ Thiện nguyện ${clubConfig.name}`, `${clubConfig.name} charity fund`, `${clubConfig.name} 慈善基金`),
        account: `${clubConfig.fundAccount.bank} · ${clubConfig.fundAccount.accountNumber}`,
        caption: tr(
          'Mở ứng dụng ngân hàng, chọn quét mã từ ảnh trong thư viện.',
          'Open your banking app and choose to scan a QR code from your photo library.',
          '打开银行应用，选择从相册扫描二维码。'
        ),
      });
      if (result === 'failed') {
        setNote(tr('Trình duyệt này chưa tải được ảnh. Bạn nhấn giữ vào mã QR để lưu nhé.', 'This browser could not download the image. Press and hold the QR code to save it.', '此浏览器无法下载图片，请长按二维码保存。'));
      }
    } finally {
      setBusy('');
    }
  };

  const openThanks = () => {
    setCardName((prev) => prev || donorName.trim());
    setNote('');
    setStep('thanks');
  };

  const makeCard = async (mode) => {
    setBusy('card');
    setNote('');
    try {
      const blob = await renderThankYou({
        name: cardName.trim(),
        amount: selectedAmount,
        count: 1,
        campaign: campaignLabel,
        date: getTodayVn(),
        lang: tr.lang,
        showAmount: cardShowAmount,
      });
      if (!blob) {
        setNote(tr('Trình duyệt này chưa vẽ được ảnh. Bạn thử trình duyệt khác nhé.', 'This browser cannot draw the image. Try another browser.', '此浏览器无法生成图片，请换一个浏览器试试。'));
        return;
      }
      const file = `thiep-cam-on-ignisia-${getTodayVn()}.png`;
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
      setBusy('');
    }
  };

  // Sang trang Sao kê, điền sẵn mã nội dung chuyển khoản để ô "Giao dịch của tôi" tự tra.
  const openStatement = () => {
    // Chỉ điền sẵn thứ nhận ra được riêng người này (mã ủng hộ hoặc tên đã gõ); mã chung của chiến dịch thì để ô trống.
    const code = donorCode || safeDonorName;
    const q = code ? `?ma=${encodeURIComponent(code)}` : '';
    window.history.pushState({}, '', `/sao-ke${q}`);
    window.dispatchEvent(new PopStateEvent('popstate'));
    onClose();
  };

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof navigator.canShare === 'function';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={tr('Hộp thoại quyên góp', 'Donation dialog', '捐赠对话框')}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-8"
      >
        {/* Thông báo cho trình đọc màn hình mỗi khi chép xong */}
        <p className="sr-only" role="status" aria-live="polite">
          {copiedField ? tr('Đã chép vào bộ nhớ tạm', 'Copied to clipboard', '已复制到剪贴板') : ''}
        </p>

        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-brand">
              <HeartHandshake className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                {tr('Quyên góp minh bạch qua VietQR', 'Transparent giving via VietQR', '通过 VietQR 透明捐赠')}
              </h3>
              <p className="text-xs text-slate-600">
                {activeCampaign
                  ? tr(`Chiến dịch: ${activeCampaign.title}`, `Campaign: ${activeCampaign.title}`, `项目：${activeCampaign.title}`)
                  : tr(`Quỹ Thiện nguyện ${clubConfig.name}`, `${clubConfig.name} charity fund`, `${clubConfig.name} 慈善基金`)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Đóng', 'Close', '关闭')}
            className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {isCampaignClosed && step === 'form' && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-extrabold">
                {tr(
                  `Hoạt động “${campaign.title}” đã diễn ra và đóng nhận quỹ riêng.`,
                  `“${campaign.title}” has taken place and no longer takes its own donations.`,
                  `活动“${campaign.title}”已经举办，不再单独接收捐款。`
                )}
              </p>
              <p className="mt-0.5 text-amber-800">
                {tr(
                  `Hệ thống đã tự chuyển sang mã của Quỹ chung ${clubConfig.name}, để khoản đóng góp của bạn được dùng cho các dự án kế tiếp.`,
                  `We switched to the ${clubConfig.name} general fund code, so your gift supports the next projects.`,
                  `已自动切换为 ${clubConfig.name} 公共基金的代码，您的捐款将用于后续项目。`
                )}
              </p>
            </div>
          </div>
        )}

        {step === 'thanks' ? (
          <div className="mt-5 space-y-4" data-testid="donate-thanks">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <p className="flex items-center gap-2 text-sm font-extrabold text-emerald-900">
                <Check className="h-4 w-4" />
                {tr('Cảm ơn bạn đã chung tay!', 'Thank you for giving!', '感谢您的善意！')}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-emerald-900/90">
                {tr(
                  'Khoản chuyển khoản thường hiện trên trang Sao kê sau tối đa 15 phút, có thể chậm hơn khi ngân hàng đối soát. Bạn có thể tra cứu bằng mã trong nội dung chuyển khoản.',
                  'A transfer usually appears on the Statement page within 15 minutes, sometimes later while the bank reconciles. You can look it up with the code in your transfer note.',
                  '转账通常会在 15 分钟内显示在收支明细页面，银行对账时可能更晚。您可以用转账备注中的代码查询。'
                )}
              </p>
            </div>

            <div>
              <label htmlFor="donate-card-name" className="mb-1 block text-xs font-bold text-slate-700">
                {tr('Tên in trên thiệp cảm ơn (tùy chọn)', 'Name on the thank-you card (optional)', '感谢卡上的名字（可选）')}
              </label>
              <input
                id="donate-card-name"
                type="text"
                value={cardName}
                maxLength={60}
                onChange={(e) => setCardName(e.target.value)}
                placeholder={tr('VD: Nguyễn Văn A', 'e.g. Alex Nguyen', '例如：阮文安')}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand"
              />
              <label className="mt-2 flex items-start gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={cardShowAmount}
                  onChange={(e) => setCardShowAmount(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 accent-orange-600"
                />
                <span>
                  {tr(
                    `In cả số tiền (${formatVnd(selectedAmount, tr.lang)}) lên thiệp. Mặc định không in vì thiệp hay được đăng công khai.`,
                    `Print the amount (${formatVnd(selectedAmount, tr.lang)}) on the card. Off by default because cards are often posted publicly.`,
                    `在卡片上印出金额（${formatVnd(selectedAmount, tr.lang)}）。默认不印，因为卡片常被公开分享。`
                  )}
                </span>
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => makeCard('download')}
                disabled={busy === 'card'}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-orange-800 disabled:opacity-60"
              >
                <ImageIcon className="h-4 w-4" />
                {tr('Tải thiệp cảm ơn', 'Download thank-you card', '下载感谢卡')}
              </button>
              {canShare ? (
                <button
                  type="button"
                  onClick={() => makeCard('share')}
                  disabled={busy === 'card'}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-brand hover:text-brand disabled:opacity-60"
                >
                  <Share2 className="h-4 w-4" />
                  {tr('Chia sẻ thiệp', 'Share card', '分享感谢卡')}
                </button>
              ) : null}
              <button
                type="button"
                onClick={openStatement}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-brand hover:text-brand"
              >
                <Search className="h-4 w-4" />
                {tr('Tra cứu trên Sao kê', 'Find it on the Statement', '在收支明细中查询')}
              </button>
            </div>
            {note ? (
              <p className="text-xs text-slate-600" role="status">
                {note}
              </p>
            ) : null}
            <button
              type="button"
              onClick={() => setStep('form')}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-brand"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {tr('Quay lại thông tin chuyển khoản', 'Back to transfer details', '返回转账信息')}
            </button>
          </div>
        ) : (
          <div className="mt-5 grid gap-6 sm:grid-cols-12">
            {/* QR Box */}
            <div className="flex flex-col items-center rounded-2xl border border-orange-100 bg-orange-50/50 p-4 sm:col-span-5">
              <img
                src={clubConfig.qrImage}
                alt={tr('Mã QR quyên góp', 'Donation QR code', '捐赠二维码')}
                className="aspect-square w-44 rounded-2xl border border-slate-200 bg-white object-contain p-2 shadow-xs"
              />
              <p className="mt-2.5 text-center text-xs font-bold text-slate-700">
                {tr('Quét bằng app ngân hàng hoặc MoMo', 'Scan with your banking app or MoMo', '用银行应用或 MoMo 扫码')}
              </p>
              <button
                type="button"
                onClick={handleDownloadQr}
                disabled={busy === 'qr'}
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:border-brand hover:text-brand disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" />
                {tr('Tải ảnh mã QR', 'Save QR image', '保存二维码图片')}
              </button>
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                <ShieldCheck className="h-3 w-3" /> {tr('Sao kê cập nhật mỗi 15 phút', 'Statement refreshes every 15 minutes', '收支明细每 15 分钟更新')}
              </span>
              {note ? (
                <p className="mt-2 text-center text-xs text-slate-600" role="status">
                  {note}
                </p>
              ) : null}
            </div>

            {/* Account Info & Syntax */}
            <div className="space-y-3.5 sm:col-span-7">
              <div className={`rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs transition ${ring('acc')}`}>
                <p className="text-slate-600">{tr('Ngân hàng / Ví nhận quỹ', 'Bank / wallet receiving the fund', '收款银行 / 钱包')}</p>
                <p className="mt-0.5 font-extrabold text-slate-900">{clubConfig.fundAccount.bank}</p>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-slate-600">{tr('Số tài khoản / Mã quỹ', 'Account number / fund code', '账号 / 基金代码')}</p>
                    <p className="font-mono text-sm font-extrabold text-brand">
                      {clubConfig.fundAccount.accountNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(clubConfig.fundAccount.accountNumber, 'acc')}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:border-brand hover:text-brand"
                  >
                    {copiedField === 'acc' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                        <span>{tr('Đã chép', 'Copied', '已复制')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>{tr('Sao chép', 'Copy', '复制')}</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="mt-2.5">
                  <p className="text-slate-600">{tr('Chủ tài khoản', 'Account holder', '账户名')}</p>
                  <p className="font-extrabold text-slate-900">{clubConfig.fundAccount.owner}</p>
                </div>
              </div>

              {/* Mức ủng hộ gợi ý */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  {tr('Mức đóng góp tham khảo', 'Suggested amount', '参考捐赠金额')}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {PRESET_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => chooseAmount(amt)}
                      aria-pressed={selectedAmount === amt && customAmount === ''}
                      className={`rounded-xl border py-2 text-xs font-extrabold transition ${
                        selectedAmount === amt && customAmount === ''
                          ? 'border-brand bg-orange-50 text-brand'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-orange-200'
                      }`}
                    >
                      {formatVnd(amt, tr.lang)}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={customAmount}
                    onChange={(e) => handleCustomAmount(e.target.value)}
                    placeholder={tr('Số khác, ví dụ 75000', 'Other amount, e.g. 75000', '其他金额，如 75000')}
                    aria-label={tr('Nhập số tiền khác', 'Enter another amount', '输入其他金额')}
                    aria-invalid={customTooSmall}
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopy(String(selectedAmount), 'amount')}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-orange-200 ${ring('amount')}`}
                  >
                    {copiedField === 'amount' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>
                      {copiedField === 'amount'
                        ? tr('Đã chép', 'Copied', '已复制')
                        : `${tr('Chép', 'Copy', '复制')} ${formatVnd(selectedAmount, tr.lang)}`}
                    </span>
                  </button>
                </div>
                {customTooSmall ? (
                  <p className="mt-1 text-xs text-red-700">
                    {tr('Số tiền tối thiểu là 1.000 đ.', 'The minimum is 1,000 VND.', '最低金额为 1,000 越南盾。')}
                  </p>
                ) : null}
                {impact ? (
                  <p className="mt-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs leading-relaxed text-emerald-900" data-testid="donate-impact">
                    {tr(
                      `${formatVnd(selectedAmount, tr.lang)} tương đương khoảng ${impact.count} ${impact.label}, theo đơn giá ${formatVnd(impact.cost, tr.lang)} mỗi đơn vị mà Ban Điều hành khai cho chiến dịch.`,
                      `${formatVnd(selectedAmount, tr.lang)} is about ${impact.count} × “${impact.label}”, at the ${formatVnd(impact.cost, tr.lang)} per unit the Executive Board stated for this campaign.`,
                      `${formatVnd(selectedAmount, tr.lang)} 约相当于 ${impact.count} 个“${impact.label}”，按执行委员会为该项目填写的单价 ${formatVnd(impact.cost, tr.lang)} 计算。`
                    )}
                  </p>
                ) : null}
              </div>

              {/* Tên hiển thị trên sao kê */}
              <div>
                <label htmlFor="donate-name" className="mb-1 block text-xs font-bold text-slate-700">
                  {tr('Tên / Lớp của bạn (tùy chọn)', 'Your name / class (optional)', '您的姓名 / 班级（可选）')}
                </label>
                <input
                  id="donate-name"
                  type="text"
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  placeholder={tr('VD: NGUYEN VAN A 11 TOAN', 'e.g. NGUYEN VAN A 11 TOAN', '例如：NGUYEN VAN A 11 TOAN')}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand"
                />
              </div>

              {/* Nội dung chuyển khoản */}
              <div className={`rounded-2xl border border-orange-200 bg-orange-50/70 p-3 transition ${ring('syntax')}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700">
                    <Copy className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    {tr('Nội dung chuyển khoản:', 'Transfer note:', '转账备注：')}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(fullSyntax, 'syntax')}
                    className="inline-flex items-center gap-1 rounded-lg bg-orange-700 px-2.5 py-1 text-xs font-bold text-white hover:bg-orange-800"
                  >
                    {copiedField === 'syntax' ? (
                      <>
                        <Check className="h-3 w-3" />
                        <span>{tr('Đã chép', 'Copied', '已复制')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>{tr('Sao chép', 'Copy', '复制')}</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-1.5 break-words font-mono text-xs font-extrabold text-slate-900">{fullSyntax}</p>
                {companion?.code && (
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700" data-testid="donate-companion">
                    {tr(
                      `Giữ nguyên mã ${companion.code} để khoản này được cộng vào trang đồng hành bạn vừa xem.`,
                      `Keep the code ${companion.code} so this donation counts towards the fundraising page you came from.`,
                      `请保留代码 ${companion.code}，以便此款项计入你刚才查看的同行页面。`
                    )}
                  </p>
                )}
              </div>

              {donorCode ? (
                <p className="rounded-2xl bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-900">
                  {tr(
                    `Đã tự điền mã ủng hộ của bạn (${donorCode}). Mỗi ${VND_PER_POINT.toLocaleString('vi-VN')}đ bạn chuyển được 1 điểm đóng góp trên bảng xếp hạng (tối đa ${MAX_POINTS_PER_DONATION} điểm mỗi khoản).`,
                    `Your donor code (${donorCode}) is filled in. Every ${VND_PER_POINT.toLocaleString('en-US')} VND you transfer earns 1 contribution point on the leaderboard (up to ${MAX_POINTS_PER_DONATION} points per donation).`,
                    `已自动填入您的捐赠码（${donorCode}）。每转账 ${VND_PER_POINT.toLocaleString('en-US')} 越南盾可在排行榜获得 1 个贡献积分（每笔最多 ${MAX_POINTS_PER_DONATION} 分）。`
                  )}
                </p>
              ) : !currentUser ? (
                <p className="rounded-2xl bg-orange-50/70 p-3 text-xs leading-relaxed text-slate-700">
                  {tr(
                    `Đăng nhập để mã ủng hộ của bạn tự điền vào nội dung chuyển khoản và nhận điểm đóng góp (1 điểm cho mỗi ${VND_PER_POINT.toLocaleString('vi-VN')}đ, tối đa ${MAX_POINTS_PER_DONATION} điểm mỗi khoản).`,
                    `Sign in to have your donor code filled into the transfer note and earn contribution points (1 point per ${VND_PER_POINT.toLocaleString('en-US')} VND, up to ${MAX_POINTS_PER_DONATION} points per donation).`,
                    `登录后，您的捐赠码会自动填入转账备注并获得贡献积分（每 ${VND_PER_POINT.toLocaleString('en-US')} 越南盾 1 分，每笔最多 ${MAX_POINTS_PER_DONATION} 分）。`
                  )}{' '}
                  <button type="button" onClick={() => requestLogin('login')} className="font-extrabold text-brand-deep hover:underline">
                    {tr('Đăng nhập', 'Sign in', '登录')}
                  </button>
                </p>
              ) : null}

              <button
                type="button"
                onClick={openThanks}
                data-testid="donate-done"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-800"
              >
                <Check className="h-4 w-4" />
                {tr('Mình đã chuyển khoản', 'I have made the transfer', '我已完成转账')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
