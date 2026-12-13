import React from 'react';
import { Users } from 'lucide-react';
import CampaignJourney from './CampaignJourney';
import CampaignQnA from './CampaignQnA';
import CommentThread from './CommentThread';
import HeartButton from './HeartButton';
import FollowButton from './FollowButton';
import { useHeart } from '../lib/engagement';
import { useTr } from '../lib/tr';

/** Cuối cột trái của cửa sổ chi tiết chiến dịch: nhật ký hành trình, quan tâm + bình luận, hỏi đáp. */
export default function CampaignEngagement({ campaign }) {
  const tr = useTr();
  const { count: hearts } = useHeart('campaign', campaign.id);
  const supporters = Number(campaign.supporters) || 0;

  return (
    <div className="space-y-5">
      <CampaignJourney campaign={campaign} />
      <section
        aria-label={tr('Quan tâm và bình luận', 'Interest and comments', '关注与评论')}
        className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            {supporters > 0 ? (
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                <b className="text-slate-900">{supporters}</b>
                {tr('lượt ủng hộ', supporters === 1 ? 'donation' : 'donations', '次捐赠')}
              </span>
            ) : null}
            <span>
              <b className="text-slate-900">{hearts}</b> {tr('lượt quan tâm', 'people interested', '人关注')}
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <FollowButton type="campaign" id={campaign.id} />
            <HeartButton type="campaign" id={campaign.id} variant="pill" className="min-w-[7rem] border border-slate-200 px-3" />
          </div>
        </div>
        <CommentThread targetType="campaign" targetId={campaign.id} className="pt-4" />
      </section>
      <CampaignQnA campaign={campaign} />
    </div>
  );
}
