import React, { useEffect, useState } from 'react';
import CompanionCard from './CompanionCard';
import { listCompanions } from '../lib/companionApi';
import { supabase } from '../lib/supabaseClient';
import { useTr } from '../lib/tr';

/** Những người đang đồng hành gây quỹ cho một chiến dịch. Chưa có trang nào được duyệt thì không hiện. */
export default function CampaignCompanions({ campaign, onDonate }) {
  const tr = useTr();
  const [rows, setRows] = useState([]);
  useEffect(() => {
    let alive = true;
    listCompanions(supabase, { campaignId: String(campaign.id), limit: 4 }).then((r) => alive && setRows(r.rows));
    return () => {
      alive = false;
    };
  }, [campaign.id]);
  if (rows.length === 0) return null;
  return (
    <section aria-labelledby="campaign-companions" data-testid="campaign-companions">
      <h3 id="campaign-companions" className="text-sm font-extrabold text-slate-900">
        {tr('Những người đang đồng hành', 'People fundraising with us', '同行筹款的朋友')}
      </h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {rows.map((r) => (
          <CompanionCard key={r.code} item={r} campaignTitle={campaign.title} onDonate={onDonate} />
        ))}
      </div>
    </section>
  );
}
