import React from 'react';
import { Users } from 'lucide-react';
import CommentThread from './CommentThread';
import HeartButton from './HeartButton';
import { useHeart } from '../lib/engagement';
import { useTr } from '../lib/tr';

/** Khối "quan tâm + bình luận" đặt cuối cột trái của cửa sổ chi tiết chiến dịch / workshop / ấn phẩm. */
export default function CampaignEngagement({ campaign }) {
  const tr = useTr();
  const { count: hearts } = useHeart('campaign', campaign.id);
  const supporters = Number(campaign.supporters) || 0;

  return (
    <section
      aria-label={tr('Quan tâm và bình luận', 'Interest and comments', '关注与评论')}
      className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-[#FF6B2C]" aria-hidden="true" />
            <b className="text-slate-900">{supporters}</b>
            {tr('lượt ủng hộ', supporters === 1 ? 'donation' : 'donations', '次捐赠')}
          </span>
          <span>
            <b className="text-slate-900">{hearts}</b> {tr('lượt quan tâm', 'people interested', '人关注')}
          </span>
        </p>
        <HeartButton type="campaign" id={campaign.id} variant="pill" className="min-w-[7rem] border border-slate-200 px-3" />
      </div>
      <CommentThread targetType="campaign" targetId={campaign.id} className="pt-4" />
    </section>
  );
}
