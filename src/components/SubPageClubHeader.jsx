import React from 'react';
import { CLUB_CONFIG } from '../data/clubConfig';

export default function SubPageClubHeader({
  clubConfig = CLUB_CONFIG,
  sectionLabel,
  sectionSubtitle,
}) {
  const clubLine = clubConfig.generation
    ? `${clubConfig.name}, ${clubConfig.generation}`
    : clubConfig.name;

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-center sm:gap-5">
        <img
          src={clubConfig.logo}
          alt={`Logo ${clubConfig.name}`}
          width="56"
          height="56"
          decoding="async"
          className="h-14 w-14 shrink-0 rounded-full border border-line bg-white object-cover"
        />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-ink-soft">{clubLine}</p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-ink">
            {sectionLabel || clubConfig.fullName}
          </h1>
          <p className="mt-1 text-sm text-ink-soft">{sectionSubtitle || clubConfig.slogan}</p>
        </div>
      </div>
    </div>
  );
}
