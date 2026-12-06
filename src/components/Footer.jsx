import React, { useState } from 'react';
import {
  ExternalLink,
  FileText,
  Flame,
  HeartHandshake,
  Lock,
  ShieldCheck,
  UserX,
  X,
} from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { getVnYear } from '../lib/time';

import { safeUrl } from '../lib/safeUrl';
import { useEscapeKey } from '../lib/useEscapeKey';
import PolicyDialog from './PolicyDialog';
import { FacebookIcon, FooterContactLinks, TikTokIcon } from './SocialIcons';
export default function Footer({ clubConfig = CLUB_CONFIG, onNavigatePage }) {
  const [policyModalTab, setPolicyModalTab] = useState(null);
  useEscapeKey(() => setPolicyModalTab(null), Boolean(policyModalTab));

  const handleNav = (e, page) => {
    e.preventDefault();
    if (onNavigatePage) onNavigatePage(page);
  };

  return (
    <>
      <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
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
                  className="h-11 w-11 rounded-2xl object-cover ring-2 ring-[#FF6B2C]"
                />
                <div>
                  <p className="text-lg font-extrabold text-white">
                    {clubConfig.name}{' '}
                    <span className="text-xs font-bold text-[#FF6B2C]">
                      {clubConfig.generation}
                    </span>
                  </p>
                  <p className="text-xs text-slate-400">{clubConfig.slogan}</p>
                </div>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-slate-400">
                {clubConfig.description}
              </p>
            </div>

            <div className="md:col-span-3">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
                Điều hướng nhanh
              </h2>
              <ul className="mt-3 space-y-2 text-xs">
                <li>
                  <a href="/" onClick={(e) => handleNav(e, 'home')} className="hover:text-[#FF6B2C]">
                    Tổng quan
                  </a>
                </li>
                <li>
                  <a
                    href="/chien-dich"
                    onClick={(e) => handleNav(e, 'campaigns')}
                    className="hover:text-[#FF6B2C]"
                  >
                    Chiến dịch &amp; Lịch hoạt động
                  </a>
                </li>
                <li>
                  <a
                    href="/ban-do-thien-nguyen"
                    onClick={(e) => handleNav(e, 'map')}
                    className="hover:text-[#FF6B2C]"
                  >
                    Bản đồ thiện nguyện
                  </a>
                </li>
                <li>
                  <a
                    href="/sao-ke"
                    onClick={(e) => handleNav(e, 'statement')}
                    className="hover:text-[#FF6B2C]"
                  >
                    Sao kê thu chi
                  </a>
                </li>
                <li>
                  <a
                    href="/mang-xa-hoi"
                    onClick={(e) => handleNav(e, 'social')}
                    className="hover:text-[#FF6B2C]"
                  >
                    Bảng tin MXH
                  </a>
                </li>
                <li>
                  <a
                    href="/ve-ignisia"
                    onClick={(e) => handleNav(e, 'about')}
                    className="hover:text-[#FF6B2C]"
                  >
                    Tổ chức &amp; Nhân sự
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
                Tài khoản tiếp nhận &amp; Kết nối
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
              <div className="mt-3 flex flex-wrap gap-2">
                {clubConfig.socials?.facebook && (
                  <a
                    href={safeUrl(clubConfig.socials.facebook)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 px-3.5 py-1.5 text-xs font-bold text-white hover:border-[#FF6B2C] hover:text-[#FF6B2C]"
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
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 px-3.5 py-1.5 text-xs font-bold text-white hover:border-[#FF6B2C] hover:text-[#FF6B2C]"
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

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-slate-800/80 pt-5 text-xs text-slate-400 sm:justify-start">
            <button
              type="button"
              onClick={() => setPolicyModalTab('privacy')}
              className="inline-flex items-center gap-1.5 transition hover:text-[#FF6B2C]"
            >
              <Lock className="h-3.5 w-3.5 text-[#FF6B2C]" />
              <span>Chính sách quyền riêng tư</span>
            </button>
            <span className="text-slate-700">•</span>
            <button
              type="button"
              onClick={() => setPolicyModalTab('terms')}
              className="inline-flex items-center gap-1.5 transition hover:text-[#FF6B2C]"
            >
              <FileText className="h-3.5 w-3.5 text-[#FF6B2C]" />
              <span>Điều khoản sử dụng &amp; Minh bạch quỹ</span>
            </button>
            <span className="text-slate-700">•</span>
            <button
              type="button"
              onClick={() => setPolicyModalTab('deletion')}
              className="inline-flex items-center gap-1.5 transition hover:text-[#FF6B2C]"
            >
              <UserX className="h-3.5 w-3.5 text-[#FF6B2C]" />
              <span>Hướng dẫn ẩn danh &amp; xóa dữ liệu</span>
            </button>
          </div>

          <div className="mt-5 flex flex-col items-center justify-between gap-2 border-t border-slate-800 pt-5 text-xs text-slate-500 sm:flex-row">
            <p className="flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-[#FF6B2C]" aria-hidden="true" />
              <span>
                © {getVnYear()} {clubConfig.fullName}
              </span>
            </p>
            <p className="flex items-center gap-1 text-slate-400">
              <HeartHandshake className="h-3.5 w-3.5 text-[#FF6B2C]" aria-hidden="true" />
              <span>Thiện nguyện và sao kê công khai</span>
            </p>
          </div>
        </div>
      </footer>

      {policyModalTab && (
        <PolicyDialog
          activeTab={policyModalTab}
          onTabChange={setPolicyModalTab}
          onClose={() => setPolicyModalTab(null)}
          clubConfig={clubConfig}
        />
      )}
    </>
  );
}