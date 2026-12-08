import React, { useMemo, useState } from 'react';
import { ExternalLink, ImageDown, Loader2, Search, Trash2 } from 'lucide-react';
import { OrgLogo } from './TrustedOrgsStrip';
import { TRUSTED_ORGS_SOURCE } from '../data/trustedOrgsSeed';
import { useTrustedOrgs, orgsStore } from '../lib/orgsApp';
import { hideOrg, importOrgLogos } from '../lib/orgsAdmin';
import { rankItems } from '../lib/fuzzy';
import { rehostImages } from '../lib/socialUpload';
import { useEditAccess } from '../lib/editAccess';
import { TIER } from '../lib/permissions';
import { confirmDialog, noticeDialog } from '../lib/dialog';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { useTr } from '../lib/tr';

/** Trang "Tổ chức tin tưởng": toàn bộ CLB cùng trường PTNK. Ban Điều hành gỡ từng CLB (ẩn, khôi phục được ở Quản lý nội dung). */
export default function TrustedOrgsPage() {
  const tr = useTr();
  const orgs = useTrustedOrgs();
  const { tier } = useEditAccess();
  const isAdmin = tier === TIER.ADMIN && isSupabaseConfigured && Boolean(supabase);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState('');

  const list = useMemo(() => {
    if (!q.trim()) return orgs;
    return rankItems(q, orgs, (o) => `${o.name} ${o.field} ${o.desc}`, { threshold: 0.5, limit: 100 }).map((r) => r.item);
  }, [orgs, q]);

  const remove = async (org) => {
    const ok = await confirmDialog({
      title: tr('Gỡ khỏi danh sách?', 'Remove from the list?', '从列表中移除？'),
      message: tr(
        `“${org.name}” sẽ không còn hiện trên web. Bạn có thể khôi phục lại trong Quản lý nội dung.`,
        `“${org.name}” will no longer appear on the site. You can restore it later in Content management.`,
        `“${org.name}”将不再显示在网站上，您可以稍后在内容管理中恢复。`
      ),
      confirmLabel: tr('Gỡ', 'Remove', '移除'),
      tone: 'danger',
    });
    if (!ok) return;
    setBusy(org.id);
    const r = await hideOrg(supabase, org);
    setBusy('');
    if (!r.ok) {
      noticeDialog({
        message: r.error === 'db'
          ? tr('Chưa gỡ được. Hãy chắc chắn đã chạy supabase/dot-10.sql và bạn đang đăng nhập bằng tài khoản Ban Điều hành / Ban Dev.', 'Could not remove. Make sure supabase/dot-10.sql has been run and you are signed in as Executive / Dev.', '无法移除。请确认已运行 supabase/dot-10.sql，并以执行委员会 / 技术组账号登录。')
          : tr('Chưa gỡ được.', 'Could not remove.', '无法移除。'),
        tone: 'warning',
      });
      return;
    }
    orgsStore.load();
  };

  const saveLogos = async () => {
    setBusy('logos');
    const r = await importOrgLogos(supabase, { rehost: (urls) => rehostImages(urls) });
    setBusy('');
    orgsStore.load();
    noticeDialog({
      tone: r.ok && !r.failed ? 'success' : 'warning',
      message: !r.ok
        ? tr('Chưa lưu được logo. Kiểm tra Cloudinary và supabase/dot-10.sql.', 'Could not save logos. Check Cloudinary and supabase/dot-10.sql.', '无法保存徽标，请检查 Cloudinary 与 supabase/dot-10.sql。')
        : tr(`Đã lưu ${r.saved} logo về Cloudinary${r.failed ? `, ${r.failed} logo lỗi (vẫn giữ link cũ)` : ''}.`, `Saved ${r.saved} logo(s) to Cloudinary${r.failed ? `, ${r.failed} failed (old link kept)` : ''}.`, `已将 ${r.saved} 个徽标保存到 Cloudinary${r.failed ? `，${r.failed} 个失败（保留原链接）` : ''}。`),
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" data-testid="orgs-page">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{tr('Tổ chức tin tưởng', 'Organisations that trust us', '信任我们的组织')}</h1>
      <p className="mt-1 text-sm text-slate-600">
        {tr('Các CLB cùng trường PTNK. Danh sách được lấy từ ', 'Fellow clubs at PTNK. The list comes from ', '同在 PTNK 的社团。名单来自 ')}
        <a href={TRUSTED_ORGS_SOURCE.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-brand underline-offset-2 hover:underline">
          {TRUSTED_ORGS_SOURCE.name}
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
        .
      </p>
      <p className="mt-1 text-xs text-slate-500">
        {tr('CLB nào không muốn xuất hiện ở đây, hãy nhắn cho câu lạc bộ qua fanpage để được gỡ ngay.', 'If your club prefers not to be listed, message us on our fanpage and we will remove it right away.', '如果贵社团不希望出现在此处，请通过粉丝页联系我们，我们会立即移除。')}
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <label className="relative min-w-[12rem] flex-1 sm:max-w-sm">
          <span className="sr-only">{tr('Tìm CLB', 'Search clubs', '搜索社团')}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tr('Tìm theo tên, lĩnh vực…', 'Search by name or field…', '按名称或领域搜索…')}
            className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand"
            data-testid="orgs-search"
          />
        </label>
        <span className="text-xs text-slate-500" role="status">{tr(`${list.length} CLB`, `${list.length} clubs`, `${list.length} 个社团`)}</span>
        {isAdmin ? (
          <button type="button" onClick={saveLogos} disabled={busy === 'logos'} className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-4 py-2 text-xs font-extrabold text-brand hover:bg-orange-100 disabled:opacity-60" data-testid="orgs-save-logos">
            {busy === 'logos' ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <ImageDown className="h-3.5 w-3.5" aria-hidden="true" />}
            {tr('Lưu logo về Cloudinary', 'Save logos to Cloudinary', '将徽标保存到 Cloudinary')}
          </button>
        ) : null}
      </div>

      {list.length === 0 ? (
        <p className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          {tr('Không có CLB nào khớp.', 'No clubs match.', '没有匹配的社团。')}
        </p>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="orgs-grid">
          {list.map((o) => (
            <li key={o.id} className="flex gap-3 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <OrgLogo org={o} className="!h-14 !w-14 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-1.5 text-sm font-extrabold text-slate-900">
                  <span className="truncate">{o.name}</span>
                  {o.recruiting ? <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{tr('Đang tuyển', 'Recruiting', '招募中')}</span> : null}
                </p>
                {o.field ? <p className="text-[11px] font-bold text-brand">{o.field}</p> : null}
                {o.desc ? <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-600">{o.desc}</p> : null}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {o.href ? (
                    <a href={o.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] font-bold text-brand hover:underline">
                      {tr('Xem trên ClubList', 'View on ClubList', '在 ClubList 查看')}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ) : null}
                  {isAdmin ? (
                    <button type="button" onClick={() => remove(o)} disabled={busy === o.id} className="ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50 disabled:opacity-60" data-testid="org-remove">
                      {busy === o.id ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : <Trash2 className="h-3 w-3" aria-hidden="true" />}
                      {tr('Gỡ', 'Remove', '移除')}
                    </button>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
