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
import { useEscapeKey } from '../lib/useEscapeKey';

const PRESET_AMOUNTS = [50000, 100000, 200000, 500000];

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
  const [selectedAmount, setSelectedAmount] = useState(100000);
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
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-[#FF6B2C]">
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
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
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
                  <p className="font-mono text-sm font-extrabold text-[#FF6B2C]">
                    {clubConfig.fundAccount.accountNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(clubConfig.fundAccount.accountNumber, 'acc')}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:border-[#FF6B2C] hover:text-[#FF6B2C]"
                >
                  {copiedField === 'acc' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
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
                Mức đóng góp tham khảo
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PRESET_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setSelectedAmount(amt)}
                    className={`rounded-xl border py-2 text-xs font-extrabold transition ${
                      selectedAmount === amt
                        ? 'border-[#FF6B2C] bg-orange-50 text-[#FF6B2C]'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-orange-200'
                    }`}
                  >
                    {amt.toLocaleString('vi-VN')} đ
                  </button>
                ))}
              </div>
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
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#FF6B2C]"
              />
            </div>

            {/* Nội dung chuyển khoản */}
            <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700">
                  <Sparkles className="h-3.5 w-3.5 text-[#FF6B2C]" />
                  Nội dung chuyển khoản:
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(fullSyntax, 'syntax')}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#FF6B2C] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#e85a1d]"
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
                <button type="button" onClick={() => requestLogin('login')} className="font-extrabold text-[#F2561D] hover:underline">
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