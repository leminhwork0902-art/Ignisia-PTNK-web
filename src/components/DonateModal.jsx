import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  HeartHandshake,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { requestLogin } from '../lib/engagement';
import { MAX_POINTS_PER_DONATION, VND_PER_POINT } from '../lib/points';
import { useMyProfile } from '../lib/profileApi';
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
}) {
  useEscapeKey(onClose, isOpen);
  const tr = useTr();
  const { profile: myProfile } = useMyProfile(currentUser);
  const [selectedAmount, setSelectedAmount] = useState(readSavedAmount);
  const [customAmount, setCustomAmount] = useState('');
  const [donorName, setDonorName] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const [useGeneralFund, setUseGeneralFund] = useState(false);

  const isCampaignClosed = Boolean(campaign && (Number(campaign.daysLeft) || 0) <= 0);

  useEffect(() => {
    setUseGeneralFund(isCampaignClosed);
  }, [campaign?.id, isCampaignClosed, isOpen]);

  if (!isOpen) return null;

  const activeCampaign = useGeneralFund ? null : campaign;

  const baseSyntax = activeCampaign?.code
    ? `${clubConfig.fundAccount.defaultSyntax} ${activeCampaign.code}`
    : clubConfig.fundAccount.defaultSyntax;

  const safeDonorName = toTransferNote(donorName);
  // Đợt 3: mã ủng hộ cá nhân đặt TRƯỚC tên, để nếu ngân hàng cắt bớt nội dung thì mã vẫn còn nguyên.
  const donorCode = String(myProfile?.donor_code || '').trim();
  const fullSyntax = [baseSyntax, donorCode, safeDonorName].filter(Boolean).join(' ');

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
      setTimeout(() => setCopiedField(''), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Hộp thoại quyên góp"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-brand">
              <HeartHandshake className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Quyên góp minh bạch qua VietQR
              </h3>
              <p className="text-xs text-slate-500">
                {activeCampaign
                  ? `Chiến dịch: ${activeCampaign.title}`
                  : `Quỹ Thiện nguyện ${clubConfig.name}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {isCampaignClosed && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-extrabold">
                Hoạt động &ldquo;{campaign.title}&rdquo; đã diễn ra &amp; đóng nhận quỹ riêng.
              </p>
              <p className="mt-0.5 text-amber-800">
                Hệ thống đã tự động chuyển sang mã cú pháp <strong>Quỹ chung {clubConfig.name}</strong> để đảm bảo đóng góp của bạn được phân bổ cho các dự án kế tiếp.
              </p>
            </div>
          </div>
        )}

        <div className="mt-5 grid gap-6 sm:grid-cols-12">
          {/* QR Box */}
          <div className="flex flex-col items-center rounded-2xl border border-orange-100 bg-orange-50/50 p-4 sm:col-span-5">
            <img
              src={clubConfig.qrImage}
              alt="Mã QR Quyên góp"
              className="aspect-square w-44 rounded-2xl border border-slate-200 bg-white object-contain p-2 shadow-xs"
            />
            <p className="mt-2.5 text-center text-[11px] font-bold text-slate-700">
              Quét bằng App Ngân hàng hoặc MoMo
            </p>
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
              <ShieldCheck className="h-3 w-3" /> Sao kê cập nhật mỗi 15 phút
            </span>
          </div>

          {/* Account Info & Syntax */}
          <div className="space-y-3.5 sm:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
              <p className="text-slate-500">Ngân hàng / Ví nhận quỹ</p>
              <p className="mt-0.5 font-extrabold text-slate-900">{clubConfig.fundAccount.bank}</p>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="text-slate-500">Số tài khoản / Mã quỹ</p>
                  <p className="font-mono text-sm font-extrabold text-brand">
                    {clubConfig.fundAccount.accountNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(clubConfig.fundAccount.accountNumber, 'acc')}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:border-brand hover:text-brand"
                >
                  {copiedField === 'acc' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                      <span>Đã chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Sao chép</span>
                    </>
                  )}
                </button>
              </div>
              <div className="mt-2.5">
                <p className="text-slate-500">Chủ tài khoản</p>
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
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-700 hover:border-orange-200"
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
                <p className="mt-1 text-[11px] text-red-600">
                  {tr('Số tiền tối thiểu là 1.000 đ.', 'The minimum is 1,000 VND.', '最低金额为 1,000 越南盾。')}
                </p>
              ) : null}
            </div>

            {/* Tên hiển thị trên sao kê */}
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Tên / Lớp của bạn (tùy chọn)
              </label>
              <input
                type="text"
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="VD: NGUYEN VAN A 11 TOAN"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand"
              />
            </div>

            {/* Nội dung chuyển khoản */}
            <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700">
                  <Sparkles className="h-3.5 w-3.5 text-brand" />
                  Nội dung chuyển khoản:
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(fullSyntax, 'syntax')}
                  className="inline-flex items-center gap-1 rounded-lg bg-brand px-2.5 py-1 text-[11px] font-bold text-white hover:bg-brand-hover"
                >
                  {copiedField === 'syntax' ? (
                    <>
                      <Check className="h-3 w-3" />
                      <span>Đã chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Sao chép</span>
                    </>
                  )}
                </button>
              </div>
              <p className="mt-1.5 font-mono text-xs font-extrabold text-slate-900">{fullSyntax}</p>
            </div>

            {donorCode ? (
              <p className="rounded-2xl bg-emerald-50 p-3 text-[11px] leading-relaxed text-emerald-800">
                {tr(
                  `Đã tự điền mã ủng hộ của bạn (${donorCode}). Mỗi ${VND_PER_POINT.toLocaleString('vi-VN')}đ bạn chuyển được 1 điểm đóng góp trên bảng xếp hạng (tối đa ${MAX_POINTS_PER_DONATION} điểm mỗi khoản).`,
                  `Your donor code (${donorCode}) is filled in. Every ${VND_PER_POINT.toLocaleString('en-US')} VND you transfer earns 1 contribution point on the leaderboard (up to ${MAX_POINTS_PER_DONATION} points per donation).`,
                  `已自动填入您的捐赠码（${donorCode}）。每转账 ${VND_PER_POINT.toLocaleString('en-US')} 越南盾可在排行榜获得 1 个贡献积分（每笔最多 ${MAX_POINTS_PER_DONATION} 分）。`
                )}
              </p>
            ) : !currentUser ? (
              <p className="rounded-2xl bg-orange-50/70 p-3 text-[11px] leading-relaxed text-slate-700">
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
          </div>
        </div>
      </div>
    </div>
  );
}