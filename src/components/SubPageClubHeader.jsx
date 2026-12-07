import React from 'react';
import { CheckCircle2, Flame, ShieldCheck } from 'lucide-react';
import { CLUB_CONFIG } from '../data/clubConfig';
import BrandWordmark from '../lib/brand';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';

export default function SubPageClubHeader({
  clubConfig = CLUB_CONFIG,
  sectionLabel,
  sectionSubtitle,
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
        {/* Thumbnail ảnh bìa CLB */}
        <div className="relative h-36 w-full overflow-hidden bg-gradient-to-r from-brand via-orange-500 to-glow-400 sm:h-48 md:h-56">
          <img
            src={clubConfig.banner}
            alt={`${clubConfig.name} Banner`}
            className="h-full w-full object-cover object-center"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/20 to-transparent" />
        </div>

        {/* Logo + Tên CLB + Thẻ con hiện tại (tách rời hoàn toàn bên dưới ảnh bìa) */}
        <div className="flex flex-col justify-between gap-4 px-5 py-5 sm:flex-row sm:items-center sm:px-8 sm:py-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <img
              src={optimizeCloudinaryUrl(clubConfig.logo, 'f_auto,q_auto,w_240')}
              alt={clubConfig.fullName}
              className="h-20 w-20 shrink-0 rounded-2xl border border-slate-200/80 bg-white object-cover shadow-sm ring-2 ring-orange-100/70 sm:h-24 sm:w-24 sm:rounded-3xl"
            />

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-brand">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <BrandWordmark size="sm" />
                </span>

                {clubConfig.generation && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800">
                    <Flame className="h-3 w-3 fill-amber-500 text-amber-600" />
                    <span>{clubConfig.generation}</span>
                  </span>
                )}

                {sectionLabel && (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                    {sectionLabel}
                  </span>
                )}
              </div>

              <h1 className="mt-1.5 flex flex-wrap items-center gap-1.5 text-lg font-extrabold text-slate-900 sm:text-xl">
                <span>{clubConfig.fullName}</span>
                <CheckCircle2 className="h-5 w-5 shrink-0 fill-brand text-white" />
              </h1>

              <p className="mt-0.5 text-xs text-slate-500">
                {sectionSubtitle || clubConfig.slogan}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}