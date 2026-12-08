import React, { useMemo, useState } from 'react';
import { Loader2, Plus, Route } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { useCampaignRows } from '../lib/campaignRows';
import { useEditAccess } from '../lib/editAccess';
import { TIER } from '../lib/permissions';
import { addCampaignUpdate, sortUpdates } from '../lib/campaignQna';
import { safeImageUrl } from '../lib/socialUtil';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { useTr } from '../lib/tr';

function AddUpdate({ campaignId, onDone, tr }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ vi: '', en: '', zh: '', body: '', date: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-3 inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-extrabold text-brand hover:bg-orange-100" data-testid="journey-add-open">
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
      <input className={input} placeholder={tr('Tiêu đề (tiếng Việt)', 'Title (Vietnamese)', '标题（越南语）')} value={f.vi} onChange={set('vi')} maxLength={200} data-testid="journey-title-vi" />
      <div className="grid gap-2 sm:grid-cols-2">
        <input className={input} placeholder="Title (English, optional)" value={f.en} onChange={set('en')} maxLength={200} />
        <input className={input} placeholder="标题（中文，可选）" value={f.zh} onChange={set('zh')} maxLength={200} />
      </div>
      <textarea className={input} rows={3} placeholder={tr('Nội dung (tùy chọn)', 'Details (optional)', '详情（可选）')} value={f.body} onChange={set('body')} maxLength={2000} />
      <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
        {tr('Ngày', 'Date', '日期')}
        <input type="date" value={f.date} onChange={set('date')} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs" />
        <span className="text-slate-400">{tr('(để trống = hôm nay)', '(blank = today)', '（留空 = 今天）')}</span>
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy} onClick={save} className="inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1.5 text-xs font-extrabold text-white disabled:opacity-60" data-testid="journey-save">
          {busy ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : null}
          {tr('Đăng', 'Post', '发布')}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-full px-3 py-1.5 text-xs font-bold text-slate-500 hover:bg-white">
          {tr('Hủy', 'Cancel', '取消')}
        </button>
        {err ? <span role="alert" className="text-xs font-semibold text-red-600">{err}</span> : null}
      </div>
      <p className="text-[11px] text-slate-400">
        {tr('Người đang theo dõi chiến dịch sẽ nhận thông báo cập nhật mới.', 'People following this campaign are notified of new updates.', '关注该项目的人会收到新动态通知。')}
      </p>
    </div>
  );
}

/** Nhật ký hành trình của chiến dịch: các mốc cập nhật theo thời gian (người theo dõi được báo khi có mục mới). */
export default function CampaignJourney({ campaign }) {
  const tr = useTr();
  const { tier } = useEditAccess();
  const isAdmin = tier === TIER.ADMIN;
  const { rows, status, reload } = useCampaignRows('campaign_updates', campaign.id, {
    select: 'id, campaign_id, happened_on, title, body, image_url, visible, sort',
    order: 'happened_on',
  });
  const items = useMemo(() => sortUpdates(rows, { isAdmin, lang: tr.lang }), [rows, isAdmin, tr.lang]);
  if (!isSupabaseConfigured || status === 'offline') return null;
  if (items.length === 0 && !isAdmin) return null;

  return (
    <section aria-label={tr('Nhật ký hành trình', 'Campaign journal', '项目动态')} className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6" data-testid="campaign-journey">
      <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
        <Route className="h-4 w-4 text-brand" aria-hidden="true" />
        {tr('Nhật ký hành trình', 'Campaign journal', '项目动态')}
      </h3>
      {items.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-slate-50 p-3 text-sm text-slate-500">{tr('Chưa có cập nhật nào.', 'No updates yet.', '暂无动态。')}</p>
      ) : (
        <ol className="mt-4 space-y-4 border-l-2 border-orange-100 pl-4">
          {items.map((it) => {
            const img = safeImageUrl(it.image);
            return (
              <li key={it.id} className="relative">
                <span className="absolute -left-[1.4rem] top-1.5 h-2.5 w-2.5 rounded-full bg-brand ring-4 ring-orange-50" aria-hidden="true" />
                <p className="text-[11px] font-bold uppercase tracking-wide text-brand">{it.date}{it.visible ? '' : ` · ${tr('đang ẩn', 'hidden', '已隐藏')}`}</p>
                <p className="text-sm font-extrabold text-slate-900">{it.title}</p>
                {it.body ? <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{it.body}</p> : null}
                {img ? <img src={optimizeCloudinaryUrl(img)} alt="" loading="lazy" className="mt-2 max-h-56 rounded-2xl object-cover" /> : null}
              </li>
            );
          })}
        </ol>
      )}
      {isAdmin ? <AddUpdate campaignId={campaign.id} onDone={reload} tr={tr} /> : null}
    </section>
  );
}
