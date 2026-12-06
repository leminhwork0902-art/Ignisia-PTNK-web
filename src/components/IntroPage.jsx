import React from 'react';
import { ArrowRight, BookOpen, Camera, Dumbbell, Flame, HandHeart, Mail, Music2, ShieldCheck, Tent, Users } from 'lucide-react';
import { FacebookIcon, InstagramIcon } from './SocialIcons';
import { INTRO, RECRUIT_FORM_URL, RECRUIT_JD_URL } from '../data/introContent';
import { CLUB_CONFIG } from '../data/clubConfig';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { safeHttpUrl } from '../lib/socialUtil';
import { getVnYear } from '../lib/time';
import { useTr } from '../lib/tr';

const PILLAR_ICONS = [HandHeart, ShieldCheck, Users];
const AREA_ICONS = [BookOpen, Dumbbell, Camera, Music2];
const SCHOOL_FOUNDED_YEAR = 1996;

/** Trang "Giới thiệu" của CLB. Nội dung nằm ở src/data/introContent.js. */
export default function IntroPage({ clubConfig = CLUB_CONFIG, onNavigatePage, onOpenDonate }) {
  const tr = useTr();
  const year = getVnYear();
  const vars = { year: String(year), years: String(year - SCHOOL_FOUNDED_YEAR), gen: String(clubConfig.generation || 'Gen 4.0') };
  // Chữ có thể chứa {year}, {years}, {gen}: điền ở đây để số năm không bao giờ lỗi thời.
  const fill = (text) => String(text || '').replace(/\{(year|years|gen)\}/g, (_, k) => vars[k]);
  const L = (o) => (o ? fill(tr(o.vi, o.en, o.zh)) : '');
  const fb = safeHttpUrl(clubConfig.socials?.facebook) || 'https://www.facebook.com/ignisiaptnk';
  const email = String(clubConfig.socials?.email || 'ignisia@ptnk.edu.vn').trim();
  const recruit = safeHttpUrl(RECRUIT_FORM_URL);
  const jd = safeHttpUrl(RECRUIT_JD_URL);
  const ig = safeHttpUrl(clubConfig.socials?.instagram) || 'https://www.instagram.com/ignisia.ptnk_';
  const tr1 = INTRO.transition;

  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
        {INTRO.heroImage && (
          <img
            src={optimizeCloudinaryUrl(INTRO.heroImage, 'f_auto,q_auto,w_1400')}
            alt=""
            decoding="async"
            className="h-40 w-full object-cover sm:h-56"
          />
        )}
        <div className="p-6 sm:p-9">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#FF6B2C]">
            <Flame className="h-3.5 w-3.5 fill-[#FF6B2C]" aria-hidden="true" />
            {L(INTRO.eyebrow)}
          </p>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{L(INTRO.title)}</h2>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">{L(INTRO.lead)}</p>
        </div>
      </section>

      {INTRO.school && (
        <section aria-labelledby="intro-school" data-testid="intro-school">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B2C]">{L(INTRO.school.eyebrow)}</p>
          <h2 id="intro-school" className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {L(INTRO.school.title)}
          </h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700 sm:text-base">
            {INTRO.school.paragraphs.map((p, i) => (
              <p key={i}>{L(p)}</p>
            ))}
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {INTRO.school.facts.map((f, i) => (
              <div key={i} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
                <dt className="text-2xl font-extrabold text-[#FF6B2C] sm:text-3xl">{fill(f.value)}</dt>
                <dd className="mt-1 text-[11px] font-semibold leading-snug text-slate-600 sm:text-xs">{L(f.label)}</dd>
              </div>
            ))}
          </dl>
          {INTRO.school.images?.some((x) => x.image) && (
            <div className="mt-4 grid grid-cols-2 gap-3">
              {INTRO.school.images
                .filter((x) => x.image)
                .map((x, i) => (
                  <img key={i} src={optimizeCloudinaryUrl(x.image, 'f_auto,q_auto,w_800')} alt={L(x.alt)} loading="lazy" decoding="async" className="aspect-[4/3] w-full rounded-2xl border border-slate-200/80 object-cover" />
                ))}
            </div>
          )}
          <p className="mt-3 text-[11px] italic text-slate-400">{L(INTRO.school.source)}</p>
        </section>
      )}

      {INTRO.clubs && (
        <section aria-labelledby="intro-clubs" data-testid="intro-clubs">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B2C]">{L(INTRO.clubs.eyebrow)}</p>
          <h2 id="intro-clubs" className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {L(INTRO.clubs.title)}
          </h2>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-700 sm:text-base">{L(INTRO.clubs.lead)}</p>
          {INTRO.clubs.image && (
            <img src={optimizeCloudinaryUrl(INTRO.clubs.image, 'f_auto,q_auto,w_1200')} alt="" loading="lazy" decoding="async" className="mt-4 max-h-72 w-full rounded-3xl border border-slate-200/80 object-cover" />
          )}
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {INTRO.clubs.areas.map((a, i) => {
              const Icon = AREA_ICONS[i % AREA_ICONS.length];
              return (
                <div key={i} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
                  <span className="inline-flex rounded-xl bg-orange-50 p-2 text-[#FF6B2C]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="mt-2 text-sm font-extrabold text-slate-900">{L(a.name)}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{L(a.body)}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Tent className="h-4 w-4 text-[#FF6B2C]" aria-hidden="true" />
                {L(INTRO.clubs.youthUnion.title)}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">{L(INTRO.clubs.youthUnion.body)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Flame className="h-4 w-4 text-[#FF6B2C]" aria-hidden="true" />
                {L(INTRO.clubs.clubDay.title)}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">{L(INTRO.clubs.clubDay.body)}</p>
            </div>
          </div>
          <p className="mt-3 text-xs italic text-slate-500">{L(INTRO.clubs.examples)}</p>
        </section>
      )}

      {INTRO.bridge && (
        <section className="rounded-3xl border border-orange-200 bg-orange-50/60 p-6 sm:p-8" data-testid="intro-bridge">
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-2xl">{L(INTRO.bridge.title)}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700 sm:text-base">{L(INTRO.bridge.body)}</p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button type="button" onClick={() => onNavigatePage && onNavigatePage('campaigns', 'list')} className="inline-flex items-center gap-1.5 rounded-full bg-[#FF6B2C] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#e85a1d]">
              {tr('Xem các chiến dịch', 'See the campaigns', '查看项目')}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => onNavigatePage && onNavigatePage('statement')} className="inline-flex items-center gap-1.5 rounded-full border border-orange-300 bg-white px-5 py-2.5 text-xs font-bold text-[#C2410C] hover:bg-orange-50">
              {tr('Xem sao kê công khai', 'See the public ledger', '查看公开账目')}
            </button>
            <button type="button" onClick={() => onNavigatePage && onNavigatePage('about')} className="inline-flex items-center gap-1.5 rounded-full border border-orange-300 bg-white px-5 py-2.5 text-xs font-bold text-[#C2410C] hover:bg-orange-50">
              {tr('Gặp các thành viên', 'Meet the members', '认识成员')}
            </button>
          </div>
        </section>
      )}

      {INTRO.who && (
        <section aria-labelledby="intro-who">
          <h2 id="intro-who" className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {L(INTRO.who.title)}
          </h2>
          <div className="mt-4 grid gap-5 md:grid-cols-5">
            {INTRO.who.image && (
              <figure className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs md:col-span-2">
                <img
                  src={optimizeCloudinaryUrl(INTRO.who.image, 'f_auto,q_auto,w_900')}
                  alt={L(INTRO.who.imageAlt)}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </figure>
            )}
            <div className={`space-y-4 text-sm leading-relaxed text-slate-700 sm:text-base ${INTRO.who.image ? 'md:col-span-3' : 'md:col-span-5'}`}>
              {INTRO.who.paragraphs.map((p, i) => (
                <p key={i}>{L(p)}</p>
              ))}
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="intro-transition">
        <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B2C]">{L(tr1.eyebrow)}</p>
        <h2 id="intro-transition" className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {L(tr1.title)}
        </h2>
        {tr1.image && (
          <figure className="mt-5 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
            <img
              src={optimizeCloudinaryUrl(tr1.image, 'f_auto,q_auto,w_1400')}
              alt={L(tr1.imageAlt)}
              loading="lazy"
              decoding="async"
              className="w-full object-cover"
            />
            {tr1.caption && (
              <figcaption className="border-t border-slate-100 px-5 py-3 text-xs font-medium italic text-slate-500">
                {L(tr1.caption)}
              </figcaption>
            )}
          </figure>
        )}
        {tr1.quote && (
          <blockquote className="mt-5 rounded-2xl border-l-4 border-[#FF6B2C] bg-orange-50/60 px-5 py-3 text-sm font-semibold italic text-slate-700 sm:text-base">
            {L(tr1.quote)}
          </blockquote>
        )}
        <div className="mt-5 space-y-4 text-sm leading-relaxed text-slate-700 sm:text-base">
          {tr1.paragraphs.map((p, i) => (
            <p key={i}>{L(p)}</p>
          ))}
        </div>

        {Array.isArray(INTRO.gallery) && INTRO.gallery.some((g) => g.image) && (
          <div className="mt-8">
            <h3 className="text-base font-extrabold text-slate-900 sm:text-lg">{L(INTRO.galleryTitle)}</h3>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {INTRO.gallery
                .filter((g) => g.image)
                .map((g, i) => (
                  <figure
                    key={i}
                    className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs ${i === 0 ? 'col-span-2 sm:col-span-3' : ''}`}
                  >
                    <img
                      src={optimizeCloudinaryUrl(g.image, i === 0 ? 'f_auto,q_auto,w_1400' : 'f_auto,q_auto,w_700')}
                      alt={L(g.caption)}
                      loading="lazy"
                      decoding="async"
                      className={`w-full object-cover ${i === 0 ? 'max-h-[26rem]' : 'aspect-[4/3]'}`}
                    />
                    {g.caption && (
                      <figcaption className="px-3 py-2 text-[11px] font-medium text-slate-500 sm:text-xs">{L(g.caption)}</figcaption>
                    )}
                  </figure>
                ))}
            </div>
          </div>
        )}
      </section>

      {INTRO.how && (
        <section aria-labelledby="intro-how">
          <h2 id="intro-how" className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {L(INTRO.how.title)}
          </h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700 sm:text-base">
            {INTRO.how.paragraphs.map((p, i) => (
              <p key={i}>{L(p)}</p>
            ))}
          </div>
          {INTRO.how.images?.some((x) => x.image) && (
            <div className="mt-5 grid grid-cols-2 gap-3">
              {INTRO.how.images
                .filter((x) => x.image)
                .map((x, i) => (
                  <img
                    key={i}
                    src={optimizeCloudinaryUrl(x.image, 'f_auto,q_auto,w_800')}
                    alt={L(x.alt)}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[4/3] w-full rounded-2xl border border-slate-200/80 object-cover"
                  />
                ))}
            </div>
          )}
        </section>
      )}

      {Array.isArray(INTRO.activities) && INTRO.activities.length > 0 && (
        <section aria-labelledby="intro-activities">
          <h2 id="intro-activities" className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {L(INTRO.activitiesTitle)}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {INTRO.activities.map((a, i) => (
              <article key={i} className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
                {a.image && (
                  <img
                    src={optimizeCloudinaryUrl(a.image, 'f_auto,q_auto,w_800')}
                    alt={L(a.title)}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[16/10] w-full object-cover"
                  />
                )}
                <div className="p-5">
                  {L(a.date) && <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF6B2C]">{L(a.date)}</p>}
                  <h3 className="mt-1 text-base font-extrabold text-slate-900">{L(a.title)}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">{L(a.body)}</p>
                </div>
              </article>
            ))}
          </div>
          {INTRO.activitiesNote && <p className="mt-4 text-xs italic text-slate-500 sm:text-sm">{L(INTRO.activitiesNote)}</p>}
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        {INTRO.pillars.map((p, i) => {
          const Icon = PILLAR_ICONS[i % PILLAR_ICONS.length];
          return (
            <div key={i} className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <span className="inline-flex rounded-2xl bg-orange-50 p-2.5 text-[#FF6B2C]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-base font-extrabold text-slate-900">{L(p.title)}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">{L(p.body)}</p>
            </div>
          );
        })}
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">{L(INTRO.departmentsTitle)}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {INTRO.departments.map((d) => (
            <div key={d.name} className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4">
              {d.image ? (
                <img src={optimizeCloudinaryUrl(d.image, 'f_auto,q_auto,w_160')} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
              ) : (
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-sm font-extrabold text-[#FF6B2C]">
                  {d.name.slice(0, 2).toUpperCase()}
                </span>
              )}
              <div>
                <h3 className="text-sm font-extrabold text-slate-900" translate="no">
                  {d.name}
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{L(d.body)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {INTRO.generations.length > 0 && (
        <section>
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">{L(INTRO.generationsTitle)}</h2>
          <ol className="mt-4 space-y-3 border-l-2 border-orange-200 pl-5">
            {INTRO.generations.map((g) => (
              <li key={g.name} className="relative">
                <span className="absolute -left-[1.72rem] top-1.5 h-3 w-3 rounded-full bg-[#FF6B2C]" aria-hidden="true" />
                <p className="text-sm font-extrabold text-slate-900">
                  <span translate="no">{g.name}</span>
                  {g.period && <span className="ml-2 text-xs font-semibold text-slate-500">{L(g.period)}</span>}
                </p>
                <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">{L(g.body)}</p>
                {g.image && (
                  <img src={optimizeCloudinaryUrl(g.image, 'f_auto,q_auto,w_700')} alt="" loading="lazy" className="mt-2 max-h-56 rounded-2xl object-cover" />
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="rounded-3xl bg-gradient-to-br from-[#FF9A5A] via-[#FF7B39] to-[#F2561D] p-6 text-white sm:p-9">
        <h2 className="text-xl font-extrabold sm:text-2xl">{L(INTRO.join.title)}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-orange-50">{L(INTRO.join.body)}</p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          {recruit && (
            <a
              href={recruit}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[#FF6B2C] shadow-sm hover:bg-orange-50"
            >
              {tr('Đăng ký tham gia', 'Apply to join', '报名加入')}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
          {jd && (
            <a
              href={jd}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-5 py-2.5 text-xs font-bold text-white hover:bg-white/25"
            >
              {tr('Mô tả công việc', 'Job descriptions', '工作说明')}
            </a>
          )}
          <a
            href={fb}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/70 px-5 py-2.5 text-xs font-bold text-white hover:bg-white/10"
          >
            <FacebookIcon className="h-3.5 w-3.5" />
            Fanpage
          </a>
          <a
            href={ig}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/70 px-5 py-2.5 text-xs font-bold text-white hover:bg-white/10"
          >
            <InstagramIcon className="h-3.5 w-3.5" />
            Instagram
          </a>
          {email && (
            <a
              href={`mailto:${email}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/70 px-5 py-2.5 text-xs font-bold text-white hover:bg-white/10"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span translate="no">{email}</span>
            </a>
          )}
          <button
            type="button"
            onClick={() => onOpenDonate && onOpenDonate(null)}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/85 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-900"
          >
            <HandHeart className="h-3.5 w-3.5" aria-hidden="true" />
            {tr('Ủng hộ quỹ chung', 'Donate to the fund', '支持公益基金')}
          </button>
        </div>
      </section>
    </div>
  );
}
