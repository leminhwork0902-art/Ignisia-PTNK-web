import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  GraduationCap,
  Handshake,
  Info,
  MapPin,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  PARTNER_SPONSOR_ORGS,
  TRUSTED_ORGS_SOURCE,
  TRUSTED_ORG_GROUPS,
  VNU_SYSTEM_ORGS,
  VNU_SYSTEM_SOURCE,
} from '../data/trustedOrgsSeed';
import { useTrustedOrgs } from '../lib/orgsApp';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { useTr } from '../lib/tr';
import { logoToneOf } from '../data/logoTones';
import { campaignsOfOrg, findCampaignByName } from '../lib/crossLinks';
import { toCampaignSlug } from '../lib/site';

const pickTr = (tr, val) => {
  if (!val) return '';
  if (typeof val === 'string') return val;
  return tr(val.vi || '', val.en || '', val.zh || '');
};

function OrgLogo({ org, className = '' }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [org?.logo]);

  const code = (
    org?.code ||
    String(org?.name || '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
  )
    .toUpperCase()
    .slice(0, 7);

  const src = org?.logo ? optimizeCloudinaryUrl(org.logo, 'f_auto,q_auto,w_160') : '';
  const showImg = Boolean(src) && !failed;
  const dark = logoToneOf(org) === 'dark';
  const accent = org?.accent || 'from-orange-500 to-amber-600';
  const badgeSize = code.length >= 6 ? 'text-[9px]' : code.length >= 4 ? 'text-[10px]' : 'text-xs';

  if (showImg) {
    return (
      <span className={`relative inline-flex aspect-square h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border p-1 ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200/90 bg-white'} ${className}`}>
        <img
          src={src}
          alt={org?.name || ''}
          loading="lazy"
          decoding="async"
          width="48"
          height="48"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex aspect-square h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${accent} px-1 text-center font-black tracking-tight text-white shadow-xs ${badgeSize} ${className}`}
      aria-hidden="true"
    >
      {code || 'ORG'}
    </span>
  );
}

function OrgDetailModal({ org, onClose, campaigns = [] }) {
  const tr = useTr();

  useEffect(() => {
    if (!org) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [org, onClose]);

  if (!org) return null;

  const groupLabel =
    org.group === 'vnu'
      ? tr('Hệ thống ĐHQG-HCM', 'VNU-HCM System', '胡志明市国家大学体系')
      : org.group === 'partners'
        ? tr('Đối tác & Nhà tài trợ', 'Partner & Sponsor', '合作伙伴与赞助方')
        : tr('CLB trực thuộc Trường PTNK', 'PTNK Student Club', 'PTNK 学生社团');

  const fieldText = pickTr(tr, org.field);
  const campusText = pickTr(tr, org.campus);
  const fieldsText = pickTr(tr, org.fields);
  const relationText = pickTr(tr, org.relation) || org.desc || '';
  const noteText = pickTr(tr, org.note);
  const tierText = pickTr(tr, org.tierBadge);
  const campaignsList = Array.isArray(org.campaigns) ? org.campaigns.filter(Boolean) : [];
  // Chiến dịch có thật khớp với tổ chức (theo tên trong danh sách hoặc theo nhà tài trợ ghi trên chiến dịch): bấm để mở trang chiến dịch.
  const linked = campaignsOfOrg(org, campaigns);
  const linkedNames = new Set(linked.map((c) => c.title));
  const openCampaign = (e, c) => {
    e.preventDefault();
    const url = `/chien-dich/${toCampaignSlug(c)}`;
    onClose?.();
    window.history.pushState(null, '', url);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="org-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      data-testid="org-detail-modal"
    >
      <div className="relative max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label={tr('Đóng', 'Close', '关闭')}
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-start gap-3.5 pr-9">
          <OrgLogo org={org} className="!h-16 !w-16 !rounded-2xl" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-extrabold text-brand">
                {groupLabel}
              </span>
              {tierText ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-700">
                  {tierText}
                </span>
              ) : null}
            </div>
            <h3 id="org-detail-title" className="mt-1.5 text-base font-extrabold leading-snug text-slate-900 sm:text-lg">
              {org.name}
            </h3>
            {fieldText ? <p className="mt-0.5 text-xs font-semibold text-slate-500">{fieldText}</p> : null}
          </div>
        </div>

        <dl className="mt-5 space-y-3 text-xs leading-relaxed text-slate-700 sm:text-sm">
          {org.founded ? (
            <div className="flex items-start gap-2.5 rounded-2xl bg-slate-50 px-3.5 py-2.5">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  {tr('Năm thành lập', 'Founded', '成立年份')}
                </dt>
                <dd className="font-bold text-slate-900">{org.founded}</dd>
              </div>
            </div>
          ) : null}

          {campusText ? (
            <div className="flex items-start gap-2.5 rounded-2xl bg-slate-50 px-3.5 py-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  {tr('Địa chỉ & Cơ sở', 'Campuses & Address', '校区与地址')}
                </dt>
                <dd className="text-slate-800">{campusText}</dd>
              </div>
            </div>
          ) : null}

          {fieldsText ? (
            <div className="flex items-start gap-2.5 rounded-2xl bg-slate-50 px-3.5 py-2.5">
              <Award className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  {org.group === 'vnu'
                    ? tr('Lĩnh vực đào tạo & nghiên cứu', 'Academic & Research Fields', '教学与研究领域')
                    : tr('Lĩnh vực hoạt động', 'Field of Activity', '业务领域')}
                </dt>
                <dd className="text-slate-800">{fieldsText}</dd>
              </div>
            </div>
          ) : null}

          {relationText ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-orange-100 bg-orange-50/50 px-3.5 py-2.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-brand">
                  {org.group === 'ptnk_clubs'
                    ? tr('Giới thiệu CLB', 'About this club', '社团简介')
                    : tr('Mối liên kết với Ignisia PTNK', 'Connection with Ignisia PTNK', '与 Ignisia PTNK 的联系')}
                </dt>
                <dd className="text-slate-800">{relationText}</dd>
              </div>
            </div>
          ) : null}

          {campaignsList.length > 0 || linked.length > 0 ? (
            <div className="flex items-start gap-2.5 rounded-2xl bg-slate-50 px-3.5 py-2.5">
              <Handshake className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  {tr('Chiến dịch đồng hành', 'Collaborated campaigns', '合作公益项目')}
                </dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {linked.map((c) => (
                    <a
                      key={`link-${c.id}`}
                      href={`/chien-dich/${toCampaignSlug(c)}`}
                      onClick={(e) => openCampaign(e, c)}
                      className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-brand hover:bg-orange-100"
                      data-testid="org-campaign-link"
                    >
                      {c.title}
                    </a>
                  ))}
                  {campaignsList
                    .filter((c) => !linkedNames.has(c) && !findCampaignByName(c, linked))
                    .map((c) => (
                      <span
                        key={c}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700"
                      >
                        {c}
                      </span>
                    ))}
                </dd>
              </div>
            </div>
          ) : null}

          {noteText ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/60 px-3.5 py-2.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-amber-800">
                  {tr('Ghi chú hành chính', 'Administrative note', '行政备注')}
                </dt>
                <dd className="text-amber-950">{noteText}</dd>
              </div>
            </div>
          ) : null}
        </dl>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
          >
            {tr('Đóng', 'Close', '关闭')}
          </button>
          {org.href ? (
            <a
              href={org.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:opacity-95"
            >
              {org.group === 'ptnk_clubs'
                ? tr('Xem trên ClubList', 'View on ClubList', '在 ClubList 查看')
                : tr('Truy cập website chính thức', 'Visit official website', '访问官方网站')}
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function StripRow({ id, icon: Icon, badgeColor, title, subtitle, count, items, onSelect }) {
  const tr = useTr();
  const listRef = useRef(null);

  const scrollBy = (delta) => {
    if (!listRef.current) return;
    listRef.current.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-4 shadow-xs sm:p-5" data-testid={`trusted-strip-${id}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <span className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${badgeColor}`}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">{title}</h3>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{count}</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>

        <div className="hidden items-center gap-1.5 sm:flex">
          <button
            type="button"
            onClick={() => scrollBy(-320)}
            aria-label={tr('Cuộn trái', 'Scroll left', '向左滚动')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-brand hover:text-brand"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(320)}
            aria-label={tr('Cuộn phải', 'Scroll right', '向右滚动')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-brand hover:text-brand"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <ul
        ref={listRef}
        className="mt-3.5 flex gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]"
        aria-label={title}
      >
        {items.map((o) => {
          const fieldText = pickTr(tr, o.field);
          return (
            <li key={o.id} className="shrink-0">
              <button
                type="button"
                onClick={() => onSelect(o)}
                className="group flex h-full w-36 flex-col items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-3 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-brand hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-brand/40 sm:w-40"
                title={o.name}
              >
                <OrgLogo org={o} />
                <span className="line-clamp-2 text-[11px] font-extrabold leading-tight text-slate-800 group-hover:text-brand">
                  {o.shortName || o.name}
                </span>
                {fieldText ? (
                  <span className="line-clamp-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                    {fieldText}
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Khu vực "Tổ chức tin tưởng" trên trang chủ: 3 dải trượt ngang (Hệ thống ĐHQG-HCM, 20 CLB PTNK, Doanh nghiệp & Đối tác). */
export default function TrustedOrgsStrip({ onNavigatePage, campaigns = [] }) {
  const tr = useTr();
  const clubs = useTrustedOrgs();
  const [activeOrg, setActiveOrg] = useState(null);

  const clubItems = clubs.map((c) => ({ ...c, group: 'ptnk_clubs' }));
  const vnuGroup = TRUSTED_ORG_GROUPS[0];
  const clubsGroup = TRUSTED_ORG_GROUPS[1];
  const partnersGroup = TRUSTED_ORG_GROUPS[2];

  return (
    <section
      id="to-chuc-tin-tuong"
      data-section="trusted-orgs"
      className="mx-auto max-w-7xl scroll-mt-24 px-4 py-10 sm:px-6 lg:px-8"
      aria-labelledby="trusted-orgs-title"
      data-testid="trusted-orgs-strip"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-brand">
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            {tr('Mạng lưới kết nối & đồng hành', 'Connected Network & Partners', '联动网络与合作伙伴')}
          </span>
          <h2 id="trusted-orgs-title" className="mt-2 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {tr('Tổ chức tin tưởng', 'Trusted Organisations', '信任我们的组织')}
          </h2>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            {tr(
              'Hệ thống Đại học Quốc gia TP.HCM, mạng lưới CLB trực thuộc Trường PTNK và các doanh nghiệp đồng hành qua 4 nhiệm kỳ.',
              'The VNU-HCM university system, fellow PTNK student clubs, and partner businesses across four generations.',
              '胡志明市国家大学体系、PTNK 校内社团网络及四届以来同行的合作企业。'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigatePage?.('orgs')}
          className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-4 py-2 text-xs font-extrabold text-brand transition hover:bg-orange-100"
        >
          {tr('Xem tất cả', 'View all', '查看全部')}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-5 space-y-4">
        <StripRow
          id="vnu"
          icon={GraduationCap}
          badgeColor="bg-blue-50 text-blue-700"
          title={pickTr(tr, vnuGroup.title)}
          subtitle={pickTr(tr, vnuGroup.subtitle)}
          count={tr(`${VNU_SYSTEM_ORGS.length} đơn vị`, `${VNU_SYSTEM_ORGS.length} units`, `${VNU_SYSTEM_ORGS.length} 所单位`)}
          items={VNU_SYSTEM_ORGS}
          onSelect={setActiveOrg}
        />

        {clubItems.length > 0 ? (
          <StripRow
            id="ptnk-clubs"
            icon={Users}
            badgeColor="bg-orange-50 text-brand"
            title={pickTr(tr, clubsGroup.title)}
            subtitle={pickTr(tr, clubsGroup.subtitle)}
            count={tr(`${clubItems.length} CLB`, `${clubItems.length} clubs`, `${clubItems.length} 个社团`)}
            items={clubItems}
            onSelect={setActiveOrg}
          />
        ) : null}

        <StripRow
          id="partners"
          icon={Handshake}
          badgeColor="bg-emerald-50 text-emerald-700"
          title={pickTr(tr, partnersGroup.title)}
          subtitle={pickTr(tr, partnersGroup.subtitle)}
          count={tr(`${PARTNER_SPONSOR_ORGS.length} đối tác`, `${PARTNER_SPONSOR_ORGS.length} partners`, `${PARTNER_SPONSOR_ORGS.length} 家伙伴`)}
          items={PARTNER_SPONSOR_ORGS}
          onSelect={setActiveOrg}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <p>
          {tr('Bấm vào bất kỳ biểu tượng nào để xem thông tin chi tiết.', 'Click any emblem to view detailed information.', '点击任意徽标即可查看详细信息。')}
        </p>
        <p className="flex flex-wrap items-center gap-3">
          <span>
            {tr('Nguồn ĐHQG-HCM', 'VNU-HCM source', '国大信息来源')}:{' '}
            <a href={VNU_SYSTEM_SOURCE.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold underline-offset-2 hover:underline">
              vnuhcm.edu.vn
              <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
            </a>
          </span>
          <span>
            {tr('Nguồn CLB PTNK', 'PTNK clubs source', '社团名单来源')}:{' '}
            <a href={TRUSTED_ORGS_SOURCE.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold underline-offset-2 hover:underline">
              {TRUSTED_ORGS_SOURCE.name}
              <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
            </a>
          </span>
        </p>
      </div>

      <OrgDetailModal org={activeOrg} onClose={() => setActiveOrg(null)} campaigns={campaigns} />
    </section>
  );
}

export { OrgLogo, OrgDetailModal };