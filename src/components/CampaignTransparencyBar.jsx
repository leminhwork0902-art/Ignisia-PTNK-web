import React, { useMemo } from 'react';
import { Check, Circle } from 'lucide-react';
import { useTr } from '../lib/tr';
import { campaignTransparency, TRANSPARENCY_LABELS } from '../lib/campaignTransparency';
import { impactRaised } from '../lib/campaignImpact';
import { campaignFigures } from '../lib/campaignFacts';

/**
 * Thanh 4 mốc minh bạch của chiến dịch (kế hoạch, thu, chi, chứng từ) và, nếu Ban Điều hành có khai đơn vị tác động
 * và đã có số tiền gây quỹ có nguồn, một dòng quy đổi. Mốc nào chưa có dữ kiện thì để trống, không tô màu cho đẹp.
 */
export default function CampaignTransparencyBar({ campaign, transactions = [], className = '' }) {
  const tr = useTr();
  const info = useMemo(() => campaignTransparency(campaign, transactions), [campaign, transactions]);
  const raised = campaignFigures(campaign).raised;
  const impact = impactRaised(campaign, raised);
  const pick = (labels) => (tr.lang === 'en' ? labels.en : tr.lang === 'zh' ? labels.zh : labels.vi);

  return (
    <div className={className} data-testid="transparency-bar">
      <p className="text-xs font-bold text-slate-700">
        {tr('Mức công khai', 'Transparency', '公开程度')}{' '}
        <span className="font-extrabold text-brand">
          {info.done}/{info.total}
        </span>
      </p>
      <ol className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4" aria-label={tr('Bốn mốc minh bạch', 'Four transparency steps', '四个公开节点')}>
        {info.steps.map((s) => (
          <li
            key={s.id}
            data-step={s.id}
            data-done={s.done ? 'true' : 'false'}
            className={`flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-xs font-bold leading-snug ${
              s.done ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-slate-50 text-slate-500'
            }`}
          >
            {s.done ? (
              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
            ) : (
              <Circle className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            )}
            <span className="min-w-0 break-words">{pick(TRANSPARENCY_LABELS[s.id])}</span>
            <span className="sr-only">{s.done ? tr('(đã có)', '(done)', '（已完成）') : tr('(chưa có)', '(not yet)', '（暂无）')}</span>
          </li>
        ))}
      </ol>
      {impact ? (
        <p className="mt-2 text-xs leading-relaxed text-slate-600" data-testid="impact-raised">
          {tr(
            `Số tiền đã nhận tương đương khoảng ${impact.count} ${impact.label} (đơn giá do Ban Điều hành khai cho chiến dịch).`,
            `The amount received is about ${impact.count} × “${impact.label}” (unit price stated by the Executive Board).`,
            `已收金额约相当于 ${impact.count} 个“${impact.label}”（单价由执行委员会填写）。`
          )}
        </p>
      ) : null}
    </div>
  );
}
