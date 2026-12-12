import React, { useMemo, useState } from 'react';
import { ExternalLink, Flame, HeartHandshake, Phone, ShieldCheck } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { buildLegalLinks, buildNavGroups } from '../lib/navConfig';
import { getVnYear } from '../lib/time';
import { useTr } from '../lib/tr';
import BrandWordmark from '../lib/brand';

import { safeUrl } from '../lib/safeUrl';
import { useEscapeKey } from '../lib/useEscapeKey';
import PolicyDialog from './PolicyDialog';
import NewsletterForm from './NewsletterForm';
import { FacebookIcon, FooterContactLinks, TikTokIcon } from './SocialIcons';

function normalizePhone(phone) {
  return String(phone || '').replace(/\D+/g, '');
}

function mergeExecutiveContacts(remoteList, fallbackList) {
  const defaults = Array.isArray(fallbackList) ? fallbackList : [];
  const remote = Array.isArray(remoteList) ? remoteList.filter((p) => p && (p.name || p.phone)) : [];
  if (remote.length === 0) return defaults;

  // Giữ cấu hình đã chỉnh từ DB, nhưng bổ sung lại liên hệ mặc định (ví dụ Chủ nhiệm) nếu bản DB cũ bị thiếu.
  const seenIds = new Set(remote.map((p) => p.id).filter(Boolean));
  const seenPhones = new Set(remote.map((p) => normalizePhone(p.phone)).filter(Boolean));
  const missingDefaults = defaults.filter((d) => {
    const p = normalizePhone(d.phone);
    return (!d.id || !seenIds.has(d.id)) && (!p || !seenPhones.has(p));
  });

  // Bổ sung roleI18n từ mặc định cho các mục khớp id/SĐT.
  const enrichedRemote = remote.map((item) => {
    if (item.roleI18n) return item;
    const match = defaults.find(
      (d) => (d.id && d.id === item.id) || (d.phone && normalizePhone(d.phone) === normalizePhone(item.phone))
    );
    return match ? { ...match, ...item, roleI18n: match.roleI18n } : item;
  });

  return [...missingDefaults, ...enrichedRemote];
}

function executiveRoleLabel(person, tr) {
  if (person?.roleI18n) {
    return tr(person.roleI18n.vi || '', person.roleI18n.en || person.roleI18n.vi || '', person.roleI18n.zh || person.roleI18n.vi || '');
  }
  const raw = String(person?.role || '');
  if (/vice\s*president|phó\s*chủ\s*nhiệm/i.test(raw)) return tr('Phó Chủ nhiệm', 'Vice President', '副社长');
  if (/president|chủ\s*nhiệm/i.test(raw)) return tr('Chủ nhiệm', 'President', '社长');
  return raw;
}

export default function Footer({ clubConfig = CLUB_CONFIG, onNavigatePage, onOpenLegal, onOpenDonate }) {
  const tr = useTr();
  const [localLegalTab, setLocalLegalTab] = useState(null);
  const policyModalTab = onOpenLegal ? null : localLegalTab;
  const openLegal = onOpenLegal || setLocalLegalTab;
  useEscapeKey(() => setLocalLegalTab(null), Boolean(localLegalTab));

  const quickLinks = useMemo(
    () => buildNavGroups(tr, { isMember: false }).flatMap((g) => g.items).filter((it) => it.where.includes('footer')),
    [tr]
  );
  const legalLinks = useMemo(() => buildLegalLinks(tr), [tr]);

  const executiveContacts = useMemo(
    () => mergeExecutiveContacts(clubConfig?.executiveContacts, CLUB_CONFIG.executiveContacts),
    [clubConfig]
  );

  const handleNav = (e, item) => {
    e.preventDefault();
    if (item.action === 'donate') {
      onOpenDonate?.(null);
    } else if (onNavigatePage) {
      onNavigatePage(item.page, item.subTab);
    } else if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <>
      <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
        {/* pb-28 md:pb-24: chừa chỗ cho thanh điều hướng mobile và nút "Hỏi Bé Lửa AI" nổi ở góc phải dưới */}
        <div className="mx-auto max-w-7xl px-4 pb-28 pt-12 sm:px-6 md:pb-24 lg:px-8">
          <div className="grid gap-8 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex items-center gap-3">
                <img
                  src={optimizeCloudinaryUrl(clubConfig.logo, 'f_auto,q_auto,w_120')}
                  alt={`Logo ${clubConfig.name}`}
                  width="44"
                  height="44"
                  loading="lazy"
                  decoding="async"
                  className="h-11 w-11 rounded-2xl object-cover ring-2 ring-brand"
                />
                <div>
                  <p className="flex flex-wrap items-center gap-2">
                    <BrandWordmark size="md" onDark />
                    <span className="text-xs font-bold text-brand-on-dark">{clubConfig.generation}</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{clubConfig.slogan}</p>
                </div>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-slate-400">
                {clubConfig.description}
              </p>
              <NewsletterForm />
            </div>

            <div className="md:col-span-3">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
                {tr('Điều hướng nhanh', 'Quick links', '快速导航')}
              </h2>
              <ul className="mt-3 space-y-2 text-xs">
                <li>
                  <a href="/" onClick={(e) => handleNav(e, { page: 'home' })} className="hover:text-brand">
                    {tr('Tổng quan', 'Overview', '总览')}
                  </a>
                </li>
                {quickLinks.map((it) => (
                  <li key={it.id}>
                    <a href={it.href || '#'} onClick={(e) => handleNav(e, it)} className="hover:text-brand">
                      {it.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
                {tr('Tài khoản tiếp nhận & Kết nối', 'Donation account & contact', '接收账户与联系方式')}
              </h2>
              <div className="mt-3 rounded-2xl border border-slate-800 bg-slate-800/60 p-3.5 text-xs">
                <p className="flex items-center gap-1.5 font-bold text-emerald-400">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{clubConfig.fundAccount.bank}</span>
                </p>
                <p className="mt-1 font-mono font-bold text-white">
                  {clubConfig.fundAccount.accountNumber}
                </p>
                <p className="mt-0.5 text-slate-400">{clubConfig.fundAccount.owner}</p>
              </div>

              {executiveContacts.length > 0 && (
                <div className="mt-3 rounded-2xl border border-slate-800 bg-slate-800/40 p-3.5 text-xs">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300">
                    {tr('Liên hệ Ban Điều hành Gen 4.0', 'Gen 4.0 Executive contacts', 'Gen 4.0 执行委员会联系')}
                  </p>
                  <ul className="mt-2.5 space-y-2">
                    {executiveContacts.map((person) => {
                      const roleText = executiveRoleLabel(person, tr);
                      return (
                        <li key={person.id || person.phone} className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-200" translate="no">
                              {person.name}
                            </p>
                            {roleText && (
                              <p className="truncate text-[11px] text-slate-400">{roleText}</p>
                            )}
                          </div>
                          <a
                            href={`tel:${String(person.phone || '').replace(/\s+/g, '')}`}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-800/90 px-2 py-1 font-mono font-bold text-brand-on-dark transition hover:bg-slate-700 hover:text-white"
                            translate="no"
                          >
                            <Phone className="h-3 w-3" aria-hidden="true" />
                            <span>{person.phone}</span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                {clubConfig.socials?.facebook && (
                  <a
                    href={safeUrl(clubConfig.socials.facebook)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 px-3.5 py-1.5 text-xs font-bold text-white transition hover:border-brand hover:text-brand"
                  >
                    <FacebookIcon className="h-3.5 w-3.5" />
                    <span>Facebook</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
                {clubConfig.socials?.tiktok && (
                  <a
                    href={safeUrl(clubConfig.socials.tiktok)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 px-3.5 py-1.5 text-xs font-bold text-white transition hover:border-brand hover:text-brand"
                  >
                    <TikTokIcon className="h-3.5 w-3.5" />
                    <span>TikTok</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
                <FooterContactLinks clubConfig={clubConfig} />
              </div>
            </div>
          </div>

          <nav
            aria-label={tr('Pháp lý và quyền dữ liệu', 'Legal and data rights', '法律与数据权利')}
            className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-slate-800/80 pt-5 text-xs text-slate-400 sm:justify-start"
          >
            {legalLinks.map((l, i) => {
              const Icon = l.icon;
              return (
                <React.Fragment key={l.tab}>
                  {i > 0 && <span className="text-slate-700" aria-hidden="true">•</span>}
                  <button type="button" onClick={() => openLegal(l.tab)} className="inline-flex items-center gap-1.5 transition hover:text-brand">
                    <Icon className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    <span>{l.label}</span>
                  </button>
                </React.Fragment>
              );
            })}
          </nav>

          <div className="mt-5 flex flex-col items-center justify-between gap-2 border-t border-slate-800 pt-5 text-xs text-slate-400 sm:flex-row">
            <p className="flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-brand" aria-hidden="true" />
              <span>
                © {getVnYear()} {clubConfig.fullName}
              </span>
            </p>
            <p className="flex items-center gap-1 text-slate-400">
              <HeartHandshake className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              <span>{tr('Thiện nguyện và sao kê công khai', 'Charity with public statements', '公益与公开收支明细')}</span>
            </p>
          </div>
        </div>
      </footer>

      {policyModalTab && (
        <PolicyDialog
          activeTab={policyModalTab}
          onTabChange={setLocalLegalTab}
          onClose={() => setLocalLegalTab(null)}
          clubConfig={clubConfig}
        />
      )}
    </>
  );
}