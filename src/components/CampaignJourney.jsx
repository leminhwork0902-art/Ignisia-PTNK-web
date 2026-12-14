import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, CalendarDays, Loader2, MapPin, Plus, Route, Sparkles } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { useCampaignRows } from '../lib/campaignRows';
import { useEditAccess } from '../lib/editAccess';
import { TIER } from '../lib/permissions';
import { addCampaignUpdate, sortUpdates } from '../lib/campaignQna';
import { safeImageUrl } from '../lib/socialUtil';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { useJourney } from '../lib/orgsApp';
import { pickText } from '../lib/contentCore';
import { CAMPAIGN_GENS, getGenMeta, inferCampaignGen } from '../lib/campaignFilter';
import { campaignAddresses, hasMapPlace, matchCanonicalPlace } from '../lib/mapPlaces';
import { formatVnd, useTr } from '../lib/tr';

const fmtNum = (n) => new Intl.NumberFormat('vi-VN').format(Math.round(n || 0));

function formatTimelineDate(iso, approx, tr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  const text = m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || '');
  return approx ? `${text} · ${tr('ước lượng', 'estimated', '估算')}` : text;
}

function resolveMilestonePlace(entry, matchedCampaign) {
  if (!entry) return null;
  const fromCampaign = matchedCampaign
    ? matchCanonicalPlace(
        `${matchedCampaign.title || ''} ${matchedCampaign.eventAddress || ''} ${matchedCampaign.recipientAddress || ''} ${matchedCampaign.location || ''}`,
        matchedCampaign.placeSlug || ''
      )
    : null;
  if (fromCampaign) return { placeSlug: fromCampaign.slug, label: fromCampaign.title };

  const text = `${pickText(entry.title, 'vi') || ''} ${pickText(entry.note, 'vi') || ''}`;
  const fromText = matchCanonicalPlace(text, entry.placeSlug || '');
  if (fromText) return { placeSlug: fromText.slug, label: fromText.title };

  if (matchedCampaign && hasMapPlace(matchedCampaign)) {
    const firstAddr = campaignAddresses(matchedCampaign)[0]?.address || '';
    return { campaignId: matchedCampaign.id, address: firstAddr, label: firstAddr };
  }
  return null;
}

function navigateToMapTarget(target, onOpenMap) {
  if (!target) return;
  if (onOpenMap) {
    onOpenMap(target);
    return;
  }
  if (typeof window === 'undefined') return;
  const qs = target.placeSlug ? `?place=${encodeURIComponent(target.placeSlug)}` : '';
  window.history.pushState(null, '', `/ban-do${qs}`);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

function AddUpdate({ campaignId, onDone, tr }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ vi: '', en: '', zh: '', body: '', date: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-3 inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-extrabold text-brand hover:bg-orange-100"
        data-testid="journey-add-open"
      >
        <Plus className="h-3 w-3" aria-hidden="true" />
        {tr('Thêm cập nhật', 'Add update', '添加动态')}
      </button>
    );
  }
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const save = async () => {
    setBusy(true);
    setErr('');
    const r = await addCampaignUpdate(supabase, {
      campaignId,
      title: { vi: f.vi, en: f.en, zh: f.zh },
      body: f.body ? { vi: f.body } : null,
      happenedOn: f.date,
    });
    setBusy(false);
    if (!r.ok) {
      setErr(
        r.error === 'empty_title'
          ? tr('Nhập tiêu đề tiếng Việt.', 'Enter a Vietnamese title.', '请输入越南语标题。')
          : r.error === 'missing'
            ? tr('Chưa bật nhật ký. Chạy supabase/dot-10b.sql.', 'Journal not enabled. Run supabase/dot-10b.sql.', '尚未启用动态，请运行 supabase/dot-10b.sql。')
            : tr('Chưa lưu được, thử lại nhé.', 'Could not save, try again.', '保存失败，请重试。')
      );
      return;
    }
    setF({ vi: '', en: '', zh: '', body: '', date: '' });
    setOpen(false);
    onDone();
  };
  const input = 'w-full rounded-xl border border-slate-200 bg-white p-2 text-sm outline-none focus:border-brand';
  return (
    <div className="mt-3 space-y-2 rounded-2xl bg-slate-50 p-3">
      <input
        className={input}
        placeholder={tr('Tiêu đề (tiếng Việt)', 'Title (Vietnamese)', '标题（越南语）')}
        value={f.vi}
        onChange={set('vi')}
        maxLength={200}
        data-testid="journey-title-vi"
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <input className={input} placeholder="Title (English, optional)" value={f.en} onChange={set('en')} maxLength={200} />
        <input className={input} placeholder="标题（中文，可选）" value={f.zh} onChange={set('zh')} maxLength={200} />
      </div>
      <textarea
        className={input}
        rows={3}
        placeholder={tr('Nội dung (tùy chọn)', 'Details (optional)', '详情（可选）')}
        value={f.body}
        onChange={set('body')}
        maxLength={2000}
      />
      <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
        {tr('Ngày', 'Date', '日期')}
        <input type="date" value={f.date} onChange={set('date')} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs" />
        <span className="text-slate-400">{tr('(để trống = hôm nay)', '(blank = today)', '（留空 = 今天）')}</span>
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={save}
          className="inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1.5 text-xs font-extrabold text-white disabled:opacity-60"
          data-testid="journey-save"
        >
          {busy ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : null}
          {tr('Đăng', 'Post', '发布')}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-full px-3 py-1.5 text-xs font-bold text-slate-500 hover:bg-white">
          {tr('Hủy', 'Cancel', '取消')}
        </button>
        {err ? (
          <span role="alert" className="text-xs font-semibold text-red-600">
            {err}
          </span>
        ) : null}
      </div>
      <p className="text-[11px] text-slate-400">
        {tr('Người đang theo dõi chiến dịch sẽ nhận thông báo cập nhật mới.', 'People following this campaign are notified of new updates.', '关注该项目的人会收到新动态通知。')}
      </p>
    </div>
  );
}

/**
 * Cây hành trình CLB 1 trục xuyên suốt từ Gen 1.0 (08/2023) đến Gen 4.0 (12/2026).
 * Phân màu từng Gen, gắn nhãn (ước lượng) với mốc chưa đủ ngày, liên kết 2 chiều sang Chiến dịch và Bản đồ.
 */
export function ClubJourneyTimeline({
  campaigns = [],
  onSelectCampaign,
  onOpenMap,
  highlightMilestoneId = '',
  className = '',
}) {
  const tr = useTr();
  const entries = useJourney();
  const [genFilter, setGenFilter] = useState('all');

  const campaignById = useMemo(() => {
    const map = new Map();
    (campaigns || []).forEach((c) => {
      if (c && c.id) map.set(String(c.id), c);
    });
    return map;
  }, [campaigns]);

  // Khi nhảy từ modal chiến dịch về đúng mốc trên Cây hành trình, đảm bảo mốc đang hiện và tự cuộn tới.
  useEffect(() => {
    if (!highlightMilestoneId) return;
    setGenFilter('all');
    const timer = setTimeout(() => {
      const el = document.getElementById(`milestone-${highlightMilestoneId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    return () => clearTimeout(timer);
  }, [highlightMilestoneId]);

  const sorted = useMemo(() => {
    const list = [...entries].sort((a, b) => b.happenedOn.localeCompare(a.happenedOn));
    if (genFilter === 'all') return list;
    return list.filter((e) => inferCampaignGen(e) === genFilter);
  }, [entries, genFilter]);

  const openLinkedCampaign = (entry) => {
    if (!entry.campaignId) return;
    const matched = campaignById.get(String(entry.campaignId));
    if (matched && onSelectCampaign) {
      onSelectCampaign(matched);
      return;
    }
    const targetUrl = `/chien-dich/${encodeURIComponent(entry.campaignId)}`;
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', targetUrl);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  if (!entries.length) return null;

  return (
    <section
      id="cay-hanh-trinh"
      aria-labelledby="club-journey-tree-title"
      className={`rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6 ${className}`}
      data-testid="club-journey-timeline"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-brand">
            <Route className="h-3.5 w-3.5" aria-hidden="true" />
            {tr('Cây hành trình 4 nhiệm kỳ', 'Four-generation timeline', '四届发展历程树')}
          </span>
          <h2 id="club-journey-tree-title" className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {tr('Từ Benignity PTNK (08/2023) đến Ignisia PTNK (12/2026)', 'From Benignity PTNK (Aug 2023) to Ignisia PTNK (Dec 2026)', '从 Benignity PTNK（2023.08）到 Ignisia PTNK（2026.12）')}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label={tr('Lọc theo nhiệm kỳ', 'Filter by generation', '按届别筛选')}>
          <button
            type="button"
            role="tab"
            aria-selected={genFilter === 'all'}
            onClick={() => setGenFilter('all')}
            className={`rounded-full px-3 py-1 text-xs font-bold transition ${
              genFilter === 'all' ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand hover:text-brand'
            }`}
          >
            {tr('Tất cả Gen', 'All Gens', '全部届别')} ({entries.length})
          </button>
          {CAMPAIGN_GENS.map((g) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={genFilter === g.id}
              onClick={() => setGenFilter(g.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
                genFilter === g.id ? `${g.badgeClass} ring-2 ${g.ringClass}` : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${g.dotClass}`} aria-hidden="true" />
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <ol className="mt-6 space-y-4 border-l-2 border-slate-200 pl-5">
        {sorted.map((it) => {
          const gen = getGenMeta(inferCampaignGen(it));
          const isHighlighted = Boolean(highlightMilestoneId && highlightMilestoneId === it.id);
          const matchedCamp = it.campaignId ? campaignById.get(String(it.campaignId)) : null;
          const hasLink = Boolean(it.campaignId);
          const mapTarget = resolveMilestonePlace(it, matchedCamp);
          return (
            <li
              key={it.id}
              id={`milestone-${it.id}`}
              className={`relative scroll-mt-28 rounded-2xl border p-4 transition ${
                isHighlighted
                  ? 'border-brand bg-orange-50/70 ring-2 ring-brand/30'
                  : 'border-slate-200/80 bg-slate-50/50 hover:border-orange-200 hover:bg-white'
              }`}
            >
              <span
                className={`absolute -left-[1.72rem] top-5 h-3.5 w-3.5 rounded-full border-2 border-white shadow-xs ${gen.dotClass}`}
                aria-hidden="true"
              />
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-extrabold ${gen.badgeClass}`}>
                  {gen.label}
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-slate-500">
                  <CalendarDays className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  {formatTimelineDate(it.happenedOn, it.approx, tr)}
                </span>
                {it.kind === 'milestone' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 font-bold text-violet-700">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {tr('Cột mốc lịch sử', 'Historic milestone', '历史里程碑')}
                  </span>
                ) : null}
              </div>

              <div className="mt-1.5 flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">{pickText(it.title, tr.lang)}</h3>
                  {it.note ? <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">{pickText(it.note, tr.lang)}</p> : null}
                  {it.amount > 0 || it.meals > 0 ? (
                    <p className="mt-1.5 text-xs font-bold text-brand">
                      {it.amount > 0 ? `${it.approx ? `${tr('khoảng', 'about', '约')} ` : ''}${formatVnd(it.amount, tr.lang)}` : ''}
                      {it.amount > 0 && it.meals > 0 ? ' · ' : ''}
                      {it.meals > 0 ? `${it.approx ? `${tr('khoảng', 'about', '约')} ` : ''}${fmtNum(it.meals)} ${tr('suất ăn', 'meals', '份餐')}` : ''}
                    </p>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  {mapTarget ? (
                    <button
                      type="button"
                      onClick={() => navigateToMapTarget(mapTarget, onOpenMap)}
                      title={mapTarget.label}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:border-brand hover:text-brand"
                    >
                      <MapPin className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                      {tr('Bản đồ', 'Map', '地图')}
                    </button>
                  ) : null}
                  {hasLink ? (
                    <button
                      type="button"
                      onClick={() => openLinkedCampaign(it)}
                      className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-extrabold text-brand transition hover:bg-orange-100"
                    >
                      {tr('Xem chi tiết', 'View details', '查看详情')}
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/**
 * Nhật ký hành trình của chiến dịch bên trong CampaignDetailModal:
 * - Hiển thị vị trí chiến dịch trên Cây hành trình 4 Gen + nút "← Xem vị trí trên Cây hành trình" + nút "Xem trên Bản đồ".
 * - Hiển thị các mốc cập nhật tiến độ theo thời gian (bảng campaign_updates).
 */
export default function CampaignJourney({ campaign, onJumpToTimeline, onOpenMap }) {
  const tr = useTr();
  const { tier } = useEditAccess();
  const isAdmin = tier === TIER.ADMIN;
  const journeyEntries = useJourney();

  const { rows, status, reload } = useCampaignRows('campaign_updates', campaign.id, {
    select: 'id, campaign_id, happened_on, title, body, image_url, visible, sort',
    order: 'happened_on',
  });
  const items = useMemo(() => sortUpdates(rows, { isAdmin, lang: tr.lang }), [rows, isAdmin, tr.lang]);

  const linkedMilestone = useMemo(
    () => journeyEntries.find((e) => e.campaignId && String(e.campaignId) === String(campaign.id)) || null,
    [journeyEntries, campaign.id]
  );

  const mapTarget = useMemo(() => {
    const matched = matchCanonicalPlace(
      `${campaign.title || ''} ${campaign.eventAddress || ''} ${campaign.recipientAddress || ''} ${campaign.location || ''}`,
      campaign.placeSlug || ''
    );
    if (matched) return { placeSlug: matched.slug, campaignId: campaign.id, label: matched.title };
    if (hasMapPlace(campaign)) {
      const firstAddr = campaignAddresses(campaign)[0]?.address || '';
      return { campaignId: campaign.id, address: firstAddr, label: firstAddr };
    }
    return null;
  }, [campaign]);

  const gen = getGenMeta(campaign);

  const jumpToClubTree = () => {
    if (onJumpToTimeline) {
      onJumpToTimeline(linkedMilestone?.id || '');
      return;
    }
    if (typeof window === 'undefined') return;
    const hash = linkedMilestone ? `#milestone-${linkedMilestone.id}` : '#cay-hanh-trinh';
    const el = document.querySelector(hash) || document.getElementById('cay-hanh-trinh') || document.getElementById('hanh-trinh');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    window.history.pushState(null, '', `/gioi-thieu${hash}`);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  const showJournal = isSupabaseConfigured && status !== 'offline' && (items.length > 0 || isAdmin);
  if (!showJournal && !linkedMilestone && !mapTarget) return null;

  return (
    <section
      aria-label={tr('Nhật ký hành trình', 'Campaign journal', '项目动态')}
      className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
      data-testid="campaign-journey"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <Route className="h-4 w-4 text-brand" aria-hidden="true" />
            {tr('Nhật ký hành trình', 'Campaign journal', '项目动态')}
          </h3>
          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${gen.badgeClass}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${gen.dotClass}`} aria-hidden="true" />
            {gen.label}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {mapTarget ? (
            <button
              type="button"
              onClick={() => navigateToMapTarget(mapTarget, onOpenMap)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-brand hover:text-brand"
              data-testid="jump-to-campaign-map"
            >
              <MapPin className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              {tr('Xem trên bản đồ', 'View on map', '在地图上查看')}
            </button>
          ) : null}
          <button
            type="button"
            onClick={jumpToClubTree}
            className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50/70 px-3 py-1.5 text-xs font-extrabold text-brand transition hover:bg-orange-100"
            data-testid="jump-to-club-journey"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {tr('Xem vị trí trên Cây hành trình', 'View on Club Timeline', '查看社团历程树位置')}
          </button>
        </div>
      </div>

      {linkedMilestone ? (
        <div className="mt-3 rounded-2xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-700">
          <p className="font-bold text-slate-900">
            {pickText(linkedMilestone.title, tr.lang)}
            <span className="ml-1.5 font-semibold text-slate-500">
              · {formatTimelineDate(linkedMilestone.happenedOn, linkedMilestone.approx, tr)}
            </span>
          </p>
          {linkedMilestone.note ? <p className="mt-0.5 text-slate-600">{pickText(linkedMilestone.note, tr.lang)}</p> : null}
        </div>
      ) : null}

      {showJournal ? (
        items.length === 0 ? (
          <p className="mt-3 rounded-2xl bg-slate-50 p-3 text-sm text-slate-500">
            {tr('Chưa có cập nhật nào.', 'No updates yet.', '暂无动态。')}
          </p>
        ) : (
          <ol className="mt-4 space-y-4 border-l-2 border-orange-100 pl-4">
            {items.map((it) => {
              const img = safeImageUrl(it.image);
              return (
                <li key={it.id} className="relative">
                  <span className="absolute -left-[1.4rem] top-1.5 h-2.5 w-2.5 rounded-full bg-brand ring-4 ring-orange-50" aria-hidden="true" />
                  <p className="text-[11px] font-bold uppercase tracking-wide text-brand">
                    {it.date}
                    {it.visible ? '' : ` · ${tr('đang ẩn', 'hidden', '已隐藏')}`}
                  </p>
                  <p className="text-sm font-extrabold text-slate-900">{it.title}</p>
                  {it.body ? <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{it.body}</p> : null}
                  {img ? (
                    <img
                      src={optimizeCloudinaryUrl(img, 'f_auto,q_auto,w_800')}
                      alt={it.title || ''}
                      loading="lazy"
                      decoding="async"
                      className="mt-2 max-h-56 rounded-2xl object-cover"
                    />
                  ) : null}
                </li>
              );
            })}
          </ol>
        )
      ) : null}

      {isAdmin && isSupabaseConfigured && status !== 'offline' ? (
        <AddUpdate campaignId={campaign.id} onDone={reload} tr={tr} />
      ) : null}
    </section>
  );
}