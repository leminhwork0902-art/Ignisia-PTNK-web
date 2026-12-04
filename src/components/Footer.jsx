import React, { useCallback, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import PolicyDialog, { POLICY_TABS } from './PolicyDialog';

const NAV_LINKS = [
  { href: '/', page: 'home', label: 'Tổng quan' },
  { href: '/chien-dich', page: 'campaigns', label: 'Chiến dịch và lịch hoạt động' },
  { href: '/ban-do-thien-nguyen', page: 'map', label: 'Bản đồ thiện nguyện' },
  { href: '/sao-ke', page: 'statement', label: 'Sao kê thu chi' },
  { href: '/mang-xa-hoi', page: 'social', label: 'Bảng tin' },
  { href: '/ve-ignisia', page: 'about', label: 'Tổ chức và nhân sự' },
];

export default function Footer({ clubConfig = CLUB_CONFIG, onNavigatePage }) {
  const [policyModalTab, setPolicyModalTab] = useState(null);

  const handleNav = (e, page) => {
    e.preventDefault();
    if (onNavigatePage) onNavigatePage(page);
  };

  const closePolicy = useCallback(() => setPolicyModalTab(null), []);

  return (
    <>
      <footer className="border-t border-line bg-paper-deep text-ink-soft">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex items-center gap-3">
                <img
                  src={optimizeCloudinaryUrl(clubConfig.logo, 'f_auto,q_auto,w_120')}
                  alt={`Logo ${clubConfig.name}`}
                  width="44"
                  height="44"
                  loading="lazy"
                  decoding="async"
                  className="h-11 w-11 rounded-full border border-line object-cover"
                />
                <div>
                  <p className="text-lg font-bold tracking-tight text-ink">
                    {clubConfig.name}
                    {clubConfig.generation ? (
                      <span className="ml-2 text-xs font-semibold text-ember">
                        {clubConfig.generation}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-xs text-ink-soft">{clubConfig.slogan}</p>
                </div>
              </div>
              <p className="mt-4 max-w-md text-sm leading-relaxed">{clubConfig.description}</p>
            </div>

            <nav className="md:col-span-3" aria-label="Điều hướng chân trang">
              <h2 className="eyebrow">Các mục</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {NAV_LINKS.map((link) => (
                  <li key={link.page}>
                    <a
                      href={link.href}
                      onClick={(e) => handleNav(e, link.page)}
                      className="transition-colors duration-150 hover:text-ember"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="md:col-span-4">
              <h2 className="eyebrow">Tài khoản nhận quỹ</h2>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-t border-line pt-3 text-sm">
                <dt>Chủ tài khoản</dt>
                <dd className="font-semibold text-ink">{clubConfig.fundAccount.owner}</dd>
                <dt>Ngân hàng hoặc ví</dt>
                <dd className="text-ink">{clubConfig.fundAccount.bank}</dd>
                <dt>Số tài khoản</dt>
                <dd className="font-mono font-semibold tabular-nums text-ink">
                  {clubConfig.fundAccount.accountNumber}
                </dd>
              </dl>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
                {clubConfig.socials?.facebook && (
                  <a
                    href={clubConfig.socials.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-ink underline decoration-slate-300 underline-offset-4 transition-colors duration-150 hover:text-ember hover:decoration-ember"
                  >
                    <span>Facebook</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
                {clubConfig.socials?.tiktok && (
                  <a
                    href={clubConfig.socials.tiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-ink underline decoration-slate-300 underline-offset-4 transition-colors duration-150 hover:text-ember hover:decoration-ember"
                  >
                    <span>TikTok</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-line pt-5 text-xs sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {new Date().getFullYear()} {clubConfig.fullName}
            </p>
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {POLICY_TABS.map((tab) => (
                <li key={tab.id}>
                  <button
                    type="button"
                    onClick={() => setPolicyModalTab(tab.id)}
                    className="underline decoration-slate-300 underline-offset-4 transition-colors duration-150 hover:text-ember hover:decoration-ember"
                  >
                    {tab.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </footer>

      {policyModalTab && (
        <PolicyDialog
          activeTab={policyModalTab}
          onTabChange={setPolicyModalTab}
          onClose={closePolicy}
          clubConfig={clubConfig}
        />
      )}
    </>
  );
}
