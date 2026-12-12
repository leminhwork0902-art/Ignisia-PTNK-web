import React from 'react';
import { ExternalLink, Mail } from 'lucide-react';
import { SITE_CONTACT_DEFAULT } from '../data/contentRegistry';
import { useContentValue } from '../lib/contentApp';
import { safeHttpUrl } from '../lib/socialUtil';

export function FacebookIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z" />
    </svg>
  );
}

export function InstagramIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" />
    </svg>
  );
}

export function TikTokIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.59 2.59 0 0 1-2.59-2.59 2.59 2.59 0 0 1 2.59-2.59c.27 0 .53.04.77.12V9.68a5.68 5.68 0 0 0-.77-.05A5.69 5.69 0 0 0 4.17 15.3a5.69 5.69 0 0 0 5.69 5.69 5.69 5.69 0 0 0 5.69-5.69V9.01a7.35 7.35 0 0 0 4.28 1.37V7.3a4.28 4.28 0 0 1-3.23-1.48z" />
    </svg>
  );
}

export function YouTubeIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.27 5 12 5 12 5s-6.27 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2C2 8.78 2 12 2 12s0 3.22.4 4.8a2.5 2.5 0 0 0 1.76 1.77C5.73 19 12 19 12 19s6.27 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77C22 15.22 22 12 22 12s0-3.22-.4-4.8zM10 15V9l5.2 3L10 15z" />
    </svg>
  );
}

export function MailIcon({ className = 'h-4 w-4' }) {
  return <Mail className={className} aria-hidden="true" />;
}

const DEFAULT_INSTAGRAM = 'https://www.instagram.com/ignisia.ptnk_';
const DEFAULT_INSTAGRAM_HANDMADE = 'https://www.instagram.com/ignisia.handmade_';
const DEFAULT_EMAIL = 'ignisia@ptnk.edu.vn';

const CHIP =
  'inline-flex items-center gap-1.5 rounded-full border border-slate-700 px-3.5 py-1.5 text-xs font-bold text-white transition hover:border-brand hover:text-brand';

/** Các nút liên hệ thêm ở chân trang: Instagram, Instagram handmade, Email (đồng bộ với site.contact ở /quan-ly). */
export function FooterContactLinks({ clubConfig }) {
  const siteContact = useContentValue('site.contact', SITE_CONTACT_DEFAULT);
  const socials = clubConfig?.socials || {};
  const ig = safeHttpUrl(socials.instagram) || DEFAULT_INSTAGRAM;
  const igHandmade = safeHttpUrl(socials.instagramHandmade) || DEFAULT_INSTAGRAM_HANDMADE;
  const email = String(siteContact?.email || socials.email || DEFAULT_EMAIL).trim();

  return (
    <>
      <a href={ig} target="_blank" rel="noopener noreferrer" className={CHIP}>
        <InstagramIcon className="h-3.5 w-3.5" />
        <span>Instagram</span>
        <ExternalLink className="h-3 w-3" aria-hidden="true" />
      </a>
      <a href={igHandmade} target="_blank" rel="noopener noreferrer" className={CHIP}>
        <InstagramIcon className="h-3.5 w-3.5" />
        <span>Instagram Handmade</span>
        <ExternalLink className="h-3 w-3" aria-hidden="true" />
      </a>
      {email && (
        <a href={`mailto:${email}`} className={CHIP}>
          <MailIcon className="h-3.5 w-3.5" />
          <span translate="no">{email}</span>
        </a>
      )}
    </>
  );
}