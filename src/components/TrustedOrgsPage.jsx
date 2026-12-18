import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  ExternalLink,
  GraduationCap,
  Handshake,
  ImageDown,
  Info,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { OrgDetailModal, OrgLogo } from './TrustedOrgsStrip';
import {
  PARTNER_SPONSOR_ORGS,
  TRUSTED_ORGS_SOURCE,
  TRUSTED_ORG_GROUPS,
  VNU_SYSTEM_ORGS,
  VNU_SYSTEM_SOURCE,
} from '../data/trustedOrgsSeed';
import { orgsStore, useTrustedOrgs } from '../lib/orgsApp';
import { hideOrg, importOrgLogos } from '../lib/orgsAdmin';
import { safeHttps, seedRowsForDb } from '../lib/orgsCore';
import { rankItems } from '../lib/fuzzy';
import { rehostImages } from '../lib/socialUpload';
import { useEditAccess } from '../lib/editAccess';
import { TIER } from '../lib/permissions';
import { confirmDialog, noticeDialog } from '../lib/dialog';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { useTr } from '../lib/tr';

const pickTr = (tr, val) => {
  if (!val) return '';
  if (typeof val === 'string') return val;
  return tr(val.vi || '', val.en || '', val.zh || '');
};

const safeLogoInput = (u) => {
  const s = String(u || '').trim();
  if (!s) return null;
  if (s.startsWith('/images/') && s.length <= 600) return s;
  return safeHttps(s) || null;
};

function OrgEditorModal({ initial, onClose, onSaved }) {
  const tr = useTr();
  const isEdit = Boolean(initial && initial.name);
  const [form, setForm] = useState({
    name: initial?.name || '',
    field: typeof initial?.field === 'string' ? initial.field : '',
    logo_url: initial?.logo || '',
    href: initial?.href || '',
    description: initial?.desc || '',
    recruiting: Boolean(initial?.recruiting),
    sort: Number(initial?.sort) || 50,
  });
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !saving) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, saving]);

  const submit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const name = form.name.trim().slice(0, 160);
    if (!name) {
      setErrorMsg(tr('Vui lòng nhập tên tổ chức / CLB.', 'Please enter the organisation or club name.', '请输入组织或社团名称。'));
      return;
    }
    const hrefClean = form.href.trim() ? safeHttps(form.href) : null;
    if (form.href.trim() && !hrefClean) {
      setErrorMsg(tr('Liên kết website phải bắt đầu bằng https://', 'Website URL must start with https://', '网站链接必须以 https:// 开头'));
      return;
    }
    const logoClean = form.logo_url.trim() ? safeLogoInput(form.logo_url) : null;
    if (form.logo_url.trim() && !logoClean) {
      setErrorMsg(
        tr(
          'Đường dẫn logo phải là link https:// hoặc đường dẫn cục bộ /images/...',
          'Logo URL must start with https:// or local /images/...',
          '徽标路径必须以 https:// 或本地 /images/... 开头'
        )
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name,
        field: form.field.trim().slice(0, 80),
        logo_url: logoClean,
        href: hrefClean,
        description: form.description.trim().slice(0, 500),
        recruiting: Boolean(form.recruiting),
        sort: Number.isFinite(Number(form.sort)) ? Number(form.sort) : 50,
      };

      const { data: existing, error: checkErr } = await supabase.from('trusted_orgs').select('id').limit(1);
      if (checkErr) throw checkErr;

      let seedJustInserted = false;
      if (!Array.isArray(existing) || existing.length === 0) {
        const seedRows = seedRowsForDb();
        const { error: seedErr } = await supabase.from('trusted_orgs').insert(seedRows);
        if (seedErr) throw seedErr;
        seedJustInserted = true;
      }

      if (isEdit && initial.fromDb && !seedJustInserted) {
        const { data, error } = await supabase.from('trusted_orgs').update(payload).eq('id', initial.id).select('id');
        if (error || !Array.isArray(data) || data.length === 0) {
          throw new Error('denied');
        }
      } else if (isEdit) {
        const { data, error } = await supabase.from('trusted_orgs').update(payload).eq('name', initial.name).select('id');
        if (error || !Array.isArray(data) || data.length === 0) {
          throw new Error('denied');
        }
      } else {
        const { data, error } = await supabase
          .from('trusted_orgs')
          .insert([{ ...payload, visible: true, permission_ok: true, source: 'Ignisia Admin' }])
          .select('id');
        if (error || !Array.isArray(data) || data.length === 0) {
          throw new Error('denied');
        }
      }

      await orgsStore.load();
      onSaved?.();
    } catch {
      setErrorMsg(
        tr(
          'Chưa lưu được lên máy chủ. Vui lòng kiểm tra kết nối mạng, quyền Ban Điều hành / Ban Dev và thử lại (nội dung bạn nhập vẫn được giữ nguyên).',
          'Could not save to the server. Please check your connection and Executive / Dev permissions, then try again (your input has been kept).',
          '未能保存到服务器。请检查网络连接以及执行委员会 / 技术组权限后重试（您填写的内容已保留）。'
        )
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="org-editor-title"
      data-testid="org-editor-modal"
    >
      <form
        onSubmit={submit}
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
      >
        <button
          type="button"
          onClick={() => !saving && onClose?.()}
          aria-label={tr('Đóng', 'Close', '关闭')}
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-500 hover:bg-slate-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <h2 id="org-editor-title" className="pr-8 text-lg font-extrabold text-slate-900">
          {isEdit
            ? tr('Chỉnh sửa tổ chức / CLB', 'Edit organisation / club', '编辑组织 / 社团')
            : tr('Thêm tổ chức / CLB mới', 'Add new organisation / club', '添加新组织 / 社团')}
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          {tr(
            'Lưu trực tiếp vào bảng trusted_orgs trên Supabase (dành cho Ban Điều hành & Ban Dev).',
            'Saves directly to trusted_orgs on Supabase (Executive & Dev only).',
            '直接保存至 Supabase 的 trusted_orgs 表（仅限执行委员会与技术组）。'
          )}
        </p>

        {errorMsg ? (
          <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700" role="alert">
            {errorMsg}
          </div>
        ) : null}

        <div className="mt-4 space-y-3 text-xs">
          <label className="block">
            <span className="font-bold text-slate-700">{tr('Tên tổ chức / CLB *', 'Organisation / Club name *', '组织 / 社团名称 *')}</span>
            <input
              type="text"
              required
              maxLength={160}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="font-bold text-slate-700">{tr('Lĩnh vực', 'Field', '领域')}</span>
              <input
                type="text"
                maxLength={80}
                value={form.field}
                onChange={(e) => setForm((f) => ({ ...f, field: e.target.value }))}
                placeholder={tr('VD: Cộng đồng, Tài trợ…', 'e.g. Community, Sponsor…', '例如：公益、赞助…')}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand"
              />
            </label>
            <label className="block">
              <span className="font-bold text-slate-700">{tr('Thứ tự hiển thị', 'Display order', '显示排序')}</span>
              <input
                type="number"
                value={form.sort}
                onChange={(e) => setForm((f) => ({ ...f, sort: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand"
              />
            </label>
          </div>

          <label className="block">
            <span className="font-bold text-slate-700">{tr('Đường dẫn logo (Cloudinary / https / /images/orgs/...)', 'Logo URL (Cloudinary / https / /images/orgs/...)', '徽标链接（Cloudinary / https / /images/orgs/...）')}</span>
            <input
              type="text"
              value={form.logo_url}
              onChange={(e) => setForm((f) => ({ ...f, logo_url: e.target.value }))}
              placeholder="https://res.cloudinary.com/... hoặc /images/orgs/ten.png"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand"
            />
          </label>

          <label className="block">
            <span className="font-bold text-slate-700">{tr('Website / Liên kết (https://)', 'Website / Link (https://)', '官网 / 链接（https://）')}</span>
            <input
              type="url"
              value={form.href}
              onChange={(e) => setForm((f) => ({ ...f, href: e.target.value }))}
              placeholder="https://..."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand"
            />
          </label>

          <label className="block">
            <span className="font-bold text-slate-700">{tr('Mô tả ngắn', 'Short description', '简短介绍')}</span>
            <textarea
              rows={3}
              maxLength={500}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand"
            />
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2 pt-1">
            <input
              type="checkbox"
              checked={form.recruiting}
              onChange={(e) => setForm((f) => ({ ...f, recruiting: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand"
            />
            <span className="font-semibold text-slate-700">{tr('Đang mở tuyển thành viên', 'Currently recruiting members', '正在招募成员')}</span>
          </label>
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {tr('Hủy', 'Cancel', '取消')}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full bg-orange-700 px-5 py-2 text-xs font-extrabold text-white shadow-xs hover:opacity-95 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
            {tr('Lưu thay đổi', 'Save changes', '保存更改')}
          </button>
        </div>
      </form>
    </div>
  );
}

/** Trang "Tổ chức tin tưởng": 3 nhóm rõ ràng (Hệ thống ĐHQG-HCM, 20 CLB PTNK, Doanh nghiệp & Đối tác), tìm kiếm tức thì, modal chi tiết và công cụ quản trị cho BOD/Dev. */
export default function TrustedOrgsPage({ campaigns = [] }) {
  const tr = useTr();
  const clubs = useTrustedOrgs();
  const { tier } = useEditAccess();
  const isAdmin = tier === TIER.ADMIN && isSupabaseConfigured && Boolean(supabase);

  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState('');
  const [activeOrg, setActiveOrg] = useState(null);
  const [editingOrg, setEditingOrg] = useState(undefined);

  const clubItems = useMemo(() => clubs.map((c) => ({ ...c, group: 'ptnk_clubs' })), [clubs]);

  const filterList = (items) => {
    if (!q.trim()) return items;
    return rankItems(
      q,
      items,
      (o) =>
        `${o.name} ${o.shortName || ''} ${o.code || ''} ${pickTr(tr, o.field)} ${pickTr(tr, o.tierBadge)} ${(o.campaigns || []).join(' ')} ${pickTr(tr, o.campus)} ${pickTr(tr, o.fields)} ${pickTr(tr, o.relation)} ${o.desc || ''}`,
      { threshold: 0.45, limit: 120 }
    ).map((r) => r.item);
  };

  const vnuList = useMemo(() => (tab === 'all' || tab === 'vnu' ? filterList(VNU_SYSTEM_ORGS) : []), [tab, q, tr]);
  const clubsList = useMemo(() => (tab === 'all' || tab === 'ptnk_clubs' ? filterList(clubItems) : []), [tab, q, clubItems, tr]);
  const partnersList = useMemo(() => (tab === 'all' || tab === 'partners' ? filterList(PARTNER_SPONSOR_ORGS) : []), [tab, q, tr]);

  const totalVisible = vnuList.length + clubsList.length + partnersList.length;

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
        message:
          r.error === 'db'
            ? tr(
                'Chưa gỡ được. Hãy chắc chắn đã chạy supabase/dot-10.sql và bạn đang đăng nhập bằng tài khoản Ban Điều hành / Ban Dev.',
                'Could not remove. Make sure supabase/dot-10.sql has been run and you are signed in as Executive / Dev.',
                '无法移除。请确认已运行 supabase/dot-10.sql，并以执行委员会 / 技术组账号登录。'
              )
            : r.error === 'denied'
              ? tr(
                  'Máy chủ không nhận thay đổi này (tài khoản chưa đủ quyền hoặc phiên đã hết hạn). Chưa có gì bị gỡ, bạn đăng nhập lại bằng tài khoản Ban Điều hành rồi thử lại.',
                  'The server did not accept this change (not enough permission or the session expired). Nothing was removed. Sign in again as Executive and retry.',
                  '服务器未接受此更改（权限不足或会话已过期）。没有任何内容被移除，请用执行委员会账号重新登录后重试。'
                )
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
        ? tr(
            'Chưa lưu được logo. Kiểm tra Cloudinary và supabase/dot-10.sql.',
            'Could not save logos. Check Cloudinary and supabase/dot-10.sql.',
            '无法保存徽标，请检查 Cloudinary 与 supabase/dot-10.sql。'
          )
        : tr(
            `Đã lưu ${r.saved} logo về Cloudinary${r.failed ? `, ${r.failed} logo lỗi (vẫn giữ link cũ)` : ''}.`,
            `Saved ${r.saved} logo(s) to Cloudinary${r.failed ? `, ${r.failed} failed (old link kept)` : ''}.`,
            `已将 ${r.saved} 个徽标保存到 Cloudinary${r.failed ? `，${r.failed} 个失败（保留原链接）` : ''}。`
          ),
    });
  };

  const tabs = [
    {
      id: 'all',
      label: tr('Tất cả', 'All', '全部'),
      count: VNU_SYSTEM_ORGS.length + clubItems.length + PARTNER_SPONSOR_ORGS.length,
    },
    {
      id: 'vnu',
      label: tr('Hệ thống ĐHQG-HCM', 'VNU-HCM System', '胡志明市国家大学体系'),
      count: VNU_SYSTEM_ORGS.length,
    },
    {
      id: 'ptnk_clubs',
      label: tr('CLB PTNK', 'PTNK Clubs', 'PTNK 社团'),
      count: clubItems.length,
    },
    {
      id: 'partners',
      label: tr('Doanh nghiệp & Đối tác', 'Partners & Sponsors', '企业与伙伴'),
      count: PARTNER_SPONSOR_ORGS.length,
    },
  ];

  const vnuGroup = TRUSTED_ORG_GROUPS[0];
  const clubsGroup = TRUSTED_ORG_GROUPS[1];
  const partnersGroup = TRUSTED_ORG_GROUPS[2];

  const renderCard = (o, { editable = false } = {}) => {
    const fieldText = pickTr(tr, o.field);
    const tierText = pickTr(tr, o.tierBadge);
    const campaignsList = Array.isArray(o.campaigns) ? o.campaigns.filter(Boolean) : [];
    const descText = pickTr(tr, o.relation) || pickTr(tr, o.fields) || o.desc || '';
    const noteText = pickTr(tr, o.note);

    return (
      <li
        key={o.id}
        className="flex min-w-0 gap-3.5 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-brand/60 hover:shadow-sm"
      >
        <button
          type="button"
          onClick={() => setActiveOrg(o)}
          className="shrink-0 self-start rounded-2xl focus:outline-none focus:ring-2 focus:ring-brand/40"
          aria-label={o.name}
        >
          <OrgLogo org={o} className="!h-14 !w-14" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveOrg(o)}
              className="min-h-6 min-w-0 max-w-full truncate text-left text-sm font-extrabold text-slate-900 hover:text-brand"
            >
              {o.name}
            </button>
            {o.founded ? (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{o.founded}</span>
            ) : null}
            {o.recruiting ? (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                {tr('Đang tuyển', 'Recruiting', '招募中')}
              </span>
            ) : null}
            {tierText ? (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                {tierText}
              </span>
            ) : null}
          </div>

          {fieldText ? <p className="mt-0.5 text-[11px] font-bold text-brand">{fieldText}</p> : null}
          {descText ? <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-600">{descText}</p> : null}
          {noteText ? (
            <p className="mt-1.5 line-clamp-2 rounded-xl bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900">
              {noteText}
            </p>
          ) : null}

          {campaignsList.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1">
              {campaignsList.slice(0, 2).map((c) => (
                <span
                  key={c}
                  className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                >
                  {c}
                </span>
              ))}
              {campaignsList.length > 2 ? (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                  +{campaignsList.length - 2}
                </span>
              ) : null}
            </div>
          ) : null}

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveOrg(o)}
              className="inline-flex min-h-6 items-center gap-1 text-[11px] font-bold text-slate-700 hover:text-brand"
            >
              <Info className="h-3 w-3" aria-hidden="true" />
              {tr('Xem chi tiết', 'View details', '查看详情')}
            </button>

            {o.href ? (
              <a
                href={o.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-6 items-center gap-1 text-[11px] font-bold text-brand hover:underline"
              >
                {o.group === 'ptnk_clubs'
                  ? tr('Trang ClubList', 'ClubList', '社团页')
                  : tr('Trang web', 'Website', '官网')}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            ) : null}

            {editable && isAdmin ? (
              <div className="ml-auto flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditingOrg(o)}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  data-testid="org-edit"
                >
                  <Pencil className="h-3 w-3" aria-hidden="true" />
                  {tr('Sửa', 'Edit', '编辑')}
                </button>
                <button
                  type="button"
                  onClick={() => remove(o)}
                  disabled={busy === o.id}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50 disabled:opacity-60"
                  data-testid="org-remove"
                >
                  {busy === o.id ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : <Trash2 className="h-3 w-3" aria-hidden="true" />}
                  {tr('Gỡ', 'Remove', '移除')}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </li>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" data-testid="orgs-page">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-brand">
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            {tr('Uy tín & Mạng lưới kết nối', 'Credibility & Network', '信誉与合作网络')}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {tr('Tổ chức tin tưởng', 'Trusted Organisations', '信任我们的组织')}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            {tr(
              'Tổng hợp Hệ thống Đại học Quốc gia TP.HCM, mạng lưới 20 CLB trực thuộc Trường Phổ thông Năng khiếu và các doanh nghiệp, tổ chức đã đồng hành tài trợ cùng Ignisia PTNK.',
              'Overview of the VNU-HCM university system, 20 fellow PTNK student clubs, and partner organisations collaborating with Ignisia PTNK.',
              '汇总胡志明市国家大学体系、PTNK 校内 20 个学生社团以及与 Ignisia PTNK 携手的合作企业与机构。'
            )}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {tr('Nguồn dữ liệu:', 'Sources:', '数据来源：')}{' '}
            <a href={VNU_SYSTEM_SOURCE.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-6 items-center gap-0.5 font-semibold text-brand underline-offset-2 hover:underline">
              vnuhcm.edu.vn
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            {' · '}
            <a href={TRUSTED_ORGS_SOURCE.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-6 items-center gap-0.5 font-semibold text-brand underline-offset-2 hover:underline">
              {TRUSTED_ORGS_SOURCE.name}
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            {' · '}
            {tr(
              'Đơn vị nào muốn cập nhật thông tin hoặc gỡ hiển thị, hãy nhắn cho CLB qua fanpage hoặc email ignisia@ptnk.edu.vn.',
              'If an organisation wishes to update details or be unlisted, message our fanpage or email ignisia@ptnk.edu.vn.',
              '如需更新信息或取消展示，请通过粉丝页或邮件 ignisia@ptnk.edu.vn 联系我们。'
            )}
          </p>
        </div>

        {isAdmin ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEditingOrg({})}
              className="inline-flex items-center gap-1.5 rounded-full bg-orange-700 px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:opacity-95"
              data-testid="orgs-add-btn"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {tr('Thêm tổ chức', 'Add organisation', '添加组织')}
            </button>
            <button
              type="button"
              onClick={saveLogos}
              disabled={busy === 'logos'}
              className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-4 py-2 text-xs font-extrabold text-brand hover:bg-orange-100 disabled:opacity-60"
              data-testid="orgs-save-logos"
            >
              {busy === 'logos' ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <ImageDown className="h-3.5 w-3.5" aria-hidden="true" />}
              {tr('Lưu logo về Cloudinary', 'Save logos to Cloudinary', '将徽标保存到 Cloudinary')}
            </button>
          </div>
        ) : null}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2" role="tablist" aria-label={tr('Lọc theo nhóm tổ chức', 'Filter by organisation group', '按组织类别筛选')}>
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold transition ${
                active
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-brand hover:text-brand'
              }`}
            >
              <span>{t.label}</span>
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="relative min-w-[14rem] flex-1 sm:max-w-md">
          <span className="sr-only">{tr('Tìm tổ chức hoặc CLB', 'Search organisations or clubs', '搜索组织或社团')}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tr('Tìm tên trường ĐHQG-HCM, CLB PTNK, đối tác…', 'Search VNU-HCM universities, PTNK clubs, partners…', '搜索国大院校、PTNK 社团或合作伙伴…')}
            className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand"
            data-testid="orgs-search"
          />
        </label>
        <span className="text-xs font-semibold text-slate-500" role="status">
          {tr(`${totalVisible} đơn vị`, `${totalVisible} organisations`, `${totalVisible} 个组织`)}
        </span>
      </div>

      {totalVisible === 0 ? (
        <p className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          {tr('Không có đơn vị hay CLB nào khớp từ khóa tìm kiếm.', 'No organisations or clubs match your search.', '没有匹配的组织或社团。')}
        </p>
      ) : (
        <div className="mt-8 space-y-10" data-testid="orgs-grid">
          {vnuList.length > 0 ? (
            <section aria-labelledby="section-vnu-title">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                  <GraduationCap className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="section-vnu-title" className="text-lg font-extrabold text-slate-900">
                    {pickTr(tr, vnuGroup.title)}
                  </h2>
                  <p className="text-xs text-slate-500">{pickTr(tr, vnuGroup.subtitle)}</p>
                </div>
              </div>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {vnuList.map((o) => renderCard(o))}
              </ul>
            </section>
          ) : null}

          {clubsList.length > 0 ? (
            <section aria-labelledby="section-clubs-title">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-orange-50 text-brand">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="section-clubs-title" className="text-lg font-extrabold text-slate-900">
                    {pickTr(tr, clubsGroup.title)}
                  </h2>
                  <p className="text-xs text-slate-500">{pickTr(tr, clubsGroup.subtitle)}</p>
                </div>
              </div>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {clubsList.map((o) => renderCard(o, { editable: true }))}
              </ul>
            </section>
          ) : null}

          {partnersList.length > 0 ? (
            <section aria-labelledby="section-partners-title">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <Handshake className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="section-partners-title" className="text-lg font-extrabold text-slate-900">
                    {pickTr(tr, partnersGroup.title)}
                  </h2>
                  <p className="text-xs text-slate-500">{pickTr(tr, partnersGroup.subtitle)}</p>
                </div>
              </div>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {partnersList.map((o) => renderCard(o))}
              </ul>
            </section>
          ) : null}
        </div>
      )}

      <OrgDetailModal org={activeOrg} onClose={() => setActiveOrg(null)} campaigns={campaigns} />

      {editingOrg !== undefined ? (
        <OrgEditorModal
          initial={editingOrg}
          onClose={() => setEditingOrg(undefined)}
          onSaved={() => {
            setEditingOrg(undefined);
            noticeDialog({
              tone: 'success',
              message: tr('Đã lưu thay đổi danh sách tổ chức.', 'Organisation list updated.', '组织列表已更新。'),
            });
          }}
        />
      ) : null}
    </div>
  );
}