import React, { useEffect, useState } from 'react';
import { Check, Copy, Lock, X } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';

const PRESET_AMOUNTS = [50000, 100000, 200000, 500000];

export default function DonateModal({
  clubConfig = CLUB_CONFIG,
  isOpen,
  campaign,
  onClose,
}) {
  const [selectedAmount, setSelectedAmount] = useState(100000);
  const [donorName, setDonorName] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const [useGeneralFund, setUseGeneralFund] = useState(false);

  const isCampaignClosed = Boolean(campaign && (Number(campaign.daysLeft) || 0) <= 0);

  useEffect(() => {
    setUseGeneralFund(isCampaignClosed);
  }, [campaign?.id, isCampaignClosed, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeCampaign = useGeneralFund ? null : campaign;

  const baseSyntax = activeCampaign?.code
    ? `${clubConfig.fundAccount.defaultSyntax} ${activeCampaign.code}`
    : clubConfig.fundAccount.defaultSyntax;

  const fullSyntax = donorName.trim()
    ? `${baseSyntax} ${donorName.trim().toUpperCase()}`
    : baseSyntax;

  const handleCopy = async (text, field) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(''), 2000);
    } catch {
      // Trình duyệt chặn clipboard: người dùng vẫn có thể bôi đen và chép tay.
    }
  };

  return (
    <div
      onClick={onClose}
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="donate-title"
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-lg border border-line bg-white p-6 shadow-pop sm:p-8"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
          <div>
            <h3 id="donate-title" className="text-lg font-semibold tracking-tight text-ink">
              Quyên góp qua VietQR
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {activeCampaign
                ? `Chiến dịch: ${activeCampaign.title}`
                : `Quỹ thiện nguyện ${clubConfig.name}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-paper-deep hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {isCampaignClosed && (
          <div className="mt-4 flex items-start gap-2.5 border-l-2 border-ember bg-paper-deep p-3.5 text-xs text-ink-soft">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-ember" />
            <div>
              <p className="font-semibold text-ink">
                Hoạt động &ldquo;{campaign.title}&rdquo; đã diễn ra và đã đóng nhận quỹ riêng.
              </p>
              <p className="mt-0.5">
                Nội dung chuyển khoản bên dưới đã đổi sang <strong>quỹ chung {clubConfig.name}</strong>.
                Khoản đóng góp của bạn sẽ dùng cho các hoạt động tiếp theo.
              </p>
            </div>
          </div>
        )}

        <div className="mt-5 grid gap-6 sm:grid-cols-12">
          <div className="flex flex-col items-center sm:col-span-5">
            <img
              src={clubConfig.qrImage}
              alt="Mã QR chuyển khoản của quỹ"
              className="aspect-square w-44 rounded-md border border-line bg-white object-contain p-2"
            />
            <p className="mt-2.5 text-center text-xs text-ink-soft">
              Quét bằng app ngân hàng hoặc MoMo
            </p>
            <p className="mt-1 text-center text-[11px] text-slate-500">
              Sao kê cập nhật từ Google Sheets, định kỳ 15 phút một lần.
            </p>
          </div>

          <div className="space-y-4 sm:col-span-7">
            <dl className="divide-y divide-line rounded-md border border-line bg-paper text-xs">
              <div className="px-3.5 py-2.5">
                <dt className="text-slate-500">Ngân hàng hoặc ví nhận quỹ</dt>
                <dd className="mt-0.5 font-semibold text-ink">{clubConfig.fundAccount.bank}</dd>
              </div>
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                <div>
                  <dt className="text-slate-500">Số tài khoản</dt>
                  <dd className="font-mono text-sm font-semibold text-ember">
                    {clubConfig.fundAccount.accountNumber}
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(clubConfig.fundAccount.accountNumber, 'acc')}
                  className="inline-flex items-center gap-1 rounded-md border border-line bg-white px-2.5 py-1.5 text-[11px] font-semibold text-ink-soft transition-colors hover:border-ember hover:text-ember"
                >
                  {copiedField === 'acc' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-moss" />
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
              <div className="px-3.5 py-2.5">
                <dt className="text-slate-500">Chủ tài khoản</dt>
                <dd className="font-semibold text-ink">{clubConfig.fundAccount.owner}</dd>
              </div>
            </dl>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
                Mức đóng góp tham khảo
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PRESET_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setSelectedAmount(amt)}
                    aria-pressed={selectedAmount === amt}
                    className={`rounded-md border py-2 text-xs font-semibold transition-colors ${
                      selectedAmount === amt
                        ? 'border-ember bg-ember-50 text-ember'
                        : 'border-line bg-white text-ink-soft hover:border-ember-200'
                    }`}
                  >
                    {amt.toLocaleString('vi-VN')} đ
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="donor-name"
                className="mb-1 block text-xs font-semibold text-ink-soft"
              >
                Họ tên và lớp (không bắt buộc)
              </label>
              <input
                id="donor-name"
                type="text"
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="Viết không dấu, ví dụ: tên + lớp"
                className="w-full rounded-md border border-line bg-white px-3 py-2 text-xs outline-none focus:border-ember"
              />
            </div>

            <div className="border-l-2 border-ember bg-paper-deep p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-ink-soft">
                  Nội dung chuyển khoản
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(fullSyntax, 'syntax')}
                  className="inline-flex items-center gap-1 rounded-md bg-ember px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-ember-hover"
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
              <p className="mt-1.5 break-all font-mono text-xs font-semibold text-ink">{fullSyntax}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
