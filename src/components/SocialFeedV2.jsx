import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  EyeOff,
  ExternalLink,
  Film,
  Flame,
  Image as ImageIcon,
  Loader2,
  Lock,
  MessageCircle,
  Newspaper,
  Pencil,
  Play,
  Plus,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import Avatar from './Avatar';
import FbComments from './FbComments';
import SocialProfiles, { ProfileAvatarLink } from './SocialProfiles';
import { postTimeMs, rowsSignature, sortTimelineDesc, withDerivedTime } from '../lib/socialTimeline';
import { dedupePosts } from '../lib/socialDedupe';
import { AUTO_REFRESH_MS, requestSocialSync } from '../lib/socialSyncClient';
import CommentThread, { CommentCountLabel } from './CommentThread';
import HeartButton from './HeartButton';
import ShareMenu from './ShareMenu';
import SocialComposer from './SocialComposer';
import PostEditorModal, { callExtract } from './SocialPostEditor';
import { FacebookIcon, TikTokIcon } from './SocialIcons';
import { CLUB_CONFIG } from '../data/clubConfig';
import { FACEBOOK_POSTS, FACEBOOK_VIDEOS, SOCIAL_PROFILES, TIKTOK_VIDEOS } from '../data/socialLinks';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { useEngagementUser, useHeart } from '../lib/engagement';
import { useEditAccess } from '../lib/editAccess';
import { confirmDialog } from '../lib/dialog';
import { isMissingSchemaError } from '../lib/profileApi';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { readPostKeyFromSearch } from '../lib/socialShare';
import { cleanComments, isVeryLongText, linkifySegments, videoEmbedUrl } from '../lib/socialImport';
import { cleanImageDescription } from '../lib/imageDescription';
import {
  NATIVE_PLATFORM,
  facebookVideoId,
  legacyKeyForUrl,
  normalizeSourceUrl,
  safeHttpUrl,
  safeImageUrl,
  socialPostKey,
  socialTabForPlatform,
} from '../lib/socialUtil';
import { timeAgo, useTr } from '../lib/tr';

/* ------------------------------------------------------------------ ảnh */
function Lightbox({ images, start, onClose, alt = '' }) {
  const [i, setI] = useState(start);
  const n = images.length;
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setI((v) => (v + 1) % n);
      if (e.key === 'ArrowLeft') setI((v) => (v - 1 + n) % n);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [n, onClose]);
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4"
      onClick={onClose}
      role="dialog"
      aria-label="Xem ảnh"
      aria-modal="true"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
        aria-label="Close"
      >
        <X className="h-5 w-5" />
      </button>
      {n > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setI((v) => (v - 1 + n) % n);
            }}
            className="absolute left-3 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
            aria-label="Previous"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setI((v) => (v + 1) % n);
            }}
            className="absolute right-3 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
            aria-label="Next"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </>
      )}
      <img
        src={optimizeCloudinaryUrl(images[i], 'f_auto,q_auto,w_1600')}
        alt={i === 0 ? alt : ''}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] max-w-full rounded-lg object-contain"
      />
      <span className="absolute bottom-4 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white">
        {i + 1} / {n}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ ảnh trong thẻ bài */
function PostImage({ src, width, className, onBroken, alt = '' }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="flex h-full min-h-[8rem] w-full flex-col items-center justify-center gap-1 bg-slate-100 p-3 text-center text-[11px] font-semibold text-slate-400">
        <ImageIcon className="h-5 w-5" aria-hidden="true" />
        <span>Ảnh không còn tải được</span>
      </span>
    );
  }
  return (
    <img
      src={optimizeCloudinaryUrl(src, `f_auto,q_auto,w_${width}`)}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => {
        setFailed(true);
        if (onBroken) onBroken(src);
      }}
      className={className}
    />
  );
}

/* Cách xếp ảnh giống Facebook: 1 ảnh lớn, 2 ảnh vuông, 3 ảnh (1 dọc + 2 vuông), 4 ảnh (lưới 2x2), 5 ảnh trở lên (2 trên + 3 dưới, "+N" ở ô cuối). */
function ImageGrid({ images, onOpen, onBroken, alt = '' }) {
  const list = images.filter(Boolean);
  const n = list.length;
  if (n === 0) return null;
  const cell = (src, idx, cls, width, extra = 0) => (
    <button
      key={`${src}-${idx}`}
      type="button"
      aria-label={`Xem ảnh ${idx + 1}/${n}`}
      onClick={() => onOpen(idx)}
      className={`relative block overflow-hidden bg-slate-100 ${cls}`}
    >
      <PostImage src={src} width={width} onBroken={onBroken} alt={idx === 0 ? alt : ''} className="h-full w-full object-cover transition duration-300 hover:scale-[1.02]" />
      {extra > 0 && (
        <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-2xl font-extrabold text-white">+{extra}</span>
      )}
    </button>
  );
  if (n === 1) {
    return (
      <button type="button" aria-label="Xem ảnh" onClick={() => onOpen(0)} className="block w-full overflow-hidden bg-slate-100">
        <PostImage src={list[0]} width={1000} onBroken={onBroken} alt={alt} className="max-h-[32rem] w-full object-cover" />
      </button>
    );
  }
  if (n === 2) return <div className="grid grid-cols-2 gap-0.5">{list.map((s, i) => cell(s, i, 'aspect-square', 700))}</div>;
  if (n === 3) {
    return (
      <div className="grid grid-cols-2 grid-rows-2 gap-0.5">
        {cell(list[0], 0, 'row-span-2 h-full min-h-[16rem]', 700)}
        {cell(list[1], 1, 'aspect-square', 600)}
        {cell(list[2], 2, 'aspect-square', 600)}
      </div>
    );
  }
  if (n === 4) return <div className="grid grid-cols-2 gap-0.5">{list.map((s, i) => cell(s, i, 'aspect-square', 600))}</div>;
  const extra = n - 5;
  return (
    <div className="grid gap-0.5">
      <div className="grid grid-cols-2 gap-0.5">{list.slice(0, 2).map((s, i) => cell(s, i, 'aspect-[4/3]', 700))}</div>
      <div className="grid grid-cols-3 gap-0.5">
        {list.slice(2, 5).map((s, i) => cell(s, i + 2, 'aspect-square', 500, i === 2 ? extra : 0))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ chữ trong bài: link bấm được, hiện đủ */
function RichText({ text }) {
  const parts = useMemo(() => linkifySegments(text), [text]);
  return parts.map((s, i) => {
    if (s.type === 'link') {
      return (
        <a key={i} href={s.href} target="_blank" rel="noopener noreferrer nofollow ugc" className="break-all font-semibold text-blue-600 hover:underline">
          {s.value}
        </a>
      );
    }
    if (s.type === 'tag') {
      return (
        <span key={i} className="font-semibold text-brand">
          {s.value}
        </span>
      );
    }
    return <React.Fragment key={i}>{s.value}</React.Fragment>;
  });
}

/* ------------------------------------------------------------------ video phát ngay trong thẻ (tải khi bấm, để trang không nặng) */
function VideoBlock({ post, thumb, url, tr }) {
  const [playing, setPlaying] = useState(false);
  const [broken, setBroken] = useState(false);
  const embed = videoEmbedUrl(post.platform, post.url);
  const isTikTok = post.platform === 'tiktok';
  const frameCls = isTikTok ? 'mx-auto aspect-[9/16] w-full max-w-sm' : 'aspect-video w-full';
  if (playing && embed) {
    return (
      <div className={`relative overflow-hidden bg-black ${frameCls}`}>
        <iframe
          src={embed}
          title={tr('Video bài đăng', 'Post video', '帖子视频')}
          className="absolute inset-0 h-full w-full border-0"
          allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share; fullscreen"
          allowFullScreen
          loading="lazy"
          referrerPolicy="origin-when-cross-origin"
        />
      </div>
    );
  }
  const poster = thumb && !broken ? (
    <img
      src={optimizeCloudinaryUrl(thumb, 'f_auto,q_auto,w_800')}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
      className="h-full w-full object-cover opacity-90"
    />
  ) : (
    <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 text-xs font-bold text-white/70">
      {isTikTok ? 'TikTok' : 'Facebook video'}
    </span>
  );
  const playBadge = (
    <span className="absolute inset-0 flex items-center justify-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-brand shadow-lg">
        <Play className="ml-0.5 h-6 w-6 fill-brand" />
      </span>
    </span>
  );
  if (embed) {
    return (
      <button
        type="button"
        onClick={() => setPlaying(true)}
        aria-label={tr('Phát video', 'Play video', '播放视频')}
        className={`relative block overflow-hidden bg-black ${frameCls}`}
      >
        {poster}
        {playBadge}
      </button>
    );
  }
  return (
    <a href={url || '#'} target="_blank" rel="noopener noreferrer" aria-label={tr('Xem video', 'Watch video', '观看视频')} className={`relative block overflow-hidden bg-black ${frameCls}`}>
      {poster}
      {playBadge}
    </a>
  );
}

/* ------------------------------------------------------------------ thẻ bài đăng */
const PostCard = memo(function PostCard({ post, clubConfig, isAdmin, canDeleteOwn = false, onEdit, onDelete, onImport, importing, onApprove, onHide, highlight = false }) {
  const tr = useTr();
  const status = post.status || 'published';
  const [showComments, setShowComments] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const [brokenCount, setBrokenCount] = useState(0);
  const { count: hearts } = useHeart('social_post', post.key);
  const isNative = post.platform === NATIVE_PLATFORM;
  const profilePlatform = post.platform === 'tiktok' ? 'tiktok' : 'facebook';
  const isVideo = post.platform === 'facebook_video' || post.platform === 'tiktok';
  const text = post.content || '';
  // Chữ luôn hiện đủ; chỉ bài dài bất thường (hơn ~1500 ký tự) mới thu gọn kèm nút “Xem thêm”.
  const long = isVeryLongText(text);
  const images = useMemo(() => (post.images || []).map(safeImageUrl).filter(Boolean), [post.images]);
  const thumb = safeImageUrl(post.thumbnail) || images[0] || '';
  const url = safeHttpUrl(post.url);
  const when = post.postedAt || post.createdAt;
  const empty = !isNative && !text && images.length === 0 && !thumb;
  const onBroken = useCallback(() => setBrokenCount((c) => c + 1), []);

  return (
    <article
      id={`bai-${post.key}`}
      className={`flex flex-col overflow-hidden rounded-3xl border bg-white shadow-xs transition ${
        highlight ? 'border-brand ring-2 ring-brand/40' : 'border-slate-200/80'
      }`}
    >
      {status !== 'published' && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-[11px] font-bold ${
            status === 'pending' ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-slate-200 bg-slate-100 text-slate-600'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            {status === 'pending' ? <Clock className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
            {status === 'pending'
              ? tr('Đang chờ Ban điều hành duyệt, chỉ bạn và Ban điều hành thấy', 'Waiting for Executive Board approval, only you and the Board can see it', '等待执行委员会审核，仅你和执行委员会可见')
              : tr('Bài đang bị ẩn khỏi website', 'This post is hidden from the website', '此帖子已从网站隐藏')}
          </span>
          {isAdmin && post.dbId && (
            <span className="flex items-center gap-1.5">
              {status !== 'published' && (
                <button
                  type="button"
                  onClick={() => onApprove(post)}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3 py-1 text-white hover:bg-emerald-800"
                >
                  <Check className="h-3 w-3" aria-hidden="true" />
                  {tr('Duyệt', 'Approve', '通过')}
                </button>
              )}
              {status === 'pending' && (
                <button
                  type="button"
                  onClick={() => onHide(post)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1 text-slate-700 hover:bg-slate-50"
                >
                  <EyeOff className="h-3 w-3" aria-hidden="true" />
                  {tr('Từ chối', 'Decline', '拒绝')}
                </button>
              )}
            </span>
          )}
        </div>
      )}
      <div className="flex items-start justify-between gap-2 px-4 pb-2 pt-4">
        <div className="flex min-w-0 items-center gap-2.5">
          {isNative ? (
            <Avatar
              src={post.avatar || clubConfig.logo}
              name={post.author || clubConfig.name}
              size={38}
            />
          ) : (
            // Bài từ Facebook / TikTok: ảnh đại diện mùa đông của CLB, bấm vào mở trang chủ nền tảng đó.
            <ProfileAvatarLink platform={profilePlatform} size={38} />
          )}
          <div className="min-w-0">
            {isNative ? (
              <p className="truncate text-sm font-extrabold text-slate-900">{post.author || clubConfig.name}</p>
            ) : (
              <a
                href={SOCIAL_PROFILES[profilePlatform].url}
                target="_blank"
                rel="noopener noreferrer"
                className="block min-h-6 truncate text-sm font-extrabold leading-6 text-slate-900 hover:text-brand hover:underline"
              >
                {post.author || clubConfig.name}
              </a>
            )}
            <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
              {isNative ? (
                <Flame className="h-3 w-3 fill-brand text-brand" aria-hidden="true" />
              ) : post.platform === 'tiktok' ? (
                <TikTokIcon className="h-3 w-3" />
              ) : (
                <FacebookIcon className="h-3 w-3 text-blue-600" />
              )}
              {when ? <span>{timeAgo(when, tr)}</span> : <span>{tr('Bài đã đăng', 'Posted', '已发布')}</span>}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {url && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-600 hover:bg-blue-100"
            >
              <span>{tr('Xem gốc', 'View original', '查看原帖')}</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
          {!isAdmin && canDeleteOwn && post.dbId && status === 'pending' && (
            <button
              type="button"
              onClick={() => onDelete(post)}
              className="rounded-full bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
              title={tr('Rút bài đang chờ duyệt', 'Withdraw this pending post', '撤回待审核的帖子')}
              aria-label={tr('Rút bài đang chờ duyệt', 'Withdraw this pending post', '撤回待审核的帖子')}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          {isAdmin && post.dbId && (
            <>
              <button
                type="button"
                onClick={() => onEdit(post)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
                title={tr('Sửa bài', 'Edit', '编辑')}
                aria-label={tr('Sửa bài', 'Edit', '编辑')}
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(post)}
                className="rounded-full bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                title={tr('Xóa bài', 'Delete', '删除')}
                aria-label={tr('Xóa bài', 'Delete', '删除')}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          {isAdmin && !post.dbId && (
            <button
              type="button"
              onClick={() => onImport(post)}
              disabled={importing}
              className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1 text-[11px] font-bold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {importing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
              {tr('Nhập bài', 'Import', '导入')}
            </button>
          )}
        </div>
      </div>

      {(post.title || text) && (
        <div className="px-4 pb-3">
          {post.title && <h3 className="mb-1 text-sm font-extrabold text-slate-900">{post.title}</h3>}
          {text && (
            <div className={`relative ${!expanded && long ? 'max-h-[30rem] overflow-hidden' : ''}`}>
              <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-700">
                <RichText text={text} />
              </p>
              {!expanded && long && (
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent" />
              )}
            </div>
          )}
          {long && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              className="mt-1 min-h-6 text-xs font-bold text-slate-600 hover:text-brand"
            >
              {expanded ? tr('Thu gọn', 'See less', '收起') : tr('Xem thêm', 'See more', '展开')}
            </button>
          )}
        </div>
      )}

      {isVideo ? (
        <>
          <VideoBlock post={post} thumb={thumb} url={url} tr={tr} />
          {images.length > 1 && (
            <ImageGrid images={images} onOpen={(i) => setLightbox(i)} onBroken={onBroken} alt={post.imageDescription || ''} />
          )}
        </>
      ) : (
        <ImageGrid images={images.length ? images : thumb ? [thumb] : []} onOpen={(i) => setLightbox(i)} onBroken={onBroken} alt={post.imageDescription || ''} />
      )}

      {empty && !isVideo && (
        <div className="mx-4 mb-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
          <p>
            {tr(
              'Nội dung bài viết nằm trên mạng xã hội gốc. Bấm “Xem gốc” để mở.',
              'The full post lives on the original platform. Tap “View original” to open it.',
              '完整内容在原平台，点击“查看原帖”打开。'
            )}
          </p>
          {isAdmin && post.dbId && (
            <p className="mt-2 font-semibold text-slate-700">
              {tr('Bài này chưa có chữ và ảnh. ', 'This post has no text or images yet. ', '此帖子还没有文字和图片。')}
              <button type="button" onClick={() => onEdit(post)} className="font-bold text-brand underline">
                {tr('Sửa và dán nội dung', 'Edit and paste the content', '编辑并粘贴内容')}
              </button>
            </p>
          )}
        </div>
      )}

      {isAdmin && post.dbId && brokenCount > 0 && (
        <div className="mx-4 mb-3 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-[11px] font-semibold text-amber-900">
          <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <p>
            {tr(
              `${brokenCount} ảnh không còn tải được (link Facebook đã hết hạn). `,
              `${brokenCount} image(s) no longer load (the Facebook link expired). `,
              `${brokenCount} 张图片无法加载（Facebook 链接已过期）。`
            )}
            <button type="button" onClick={() => onEdit(post)} className="font-bold text-brand underline">
              {tr('Sửa và thêm lại ảnh', 'Edit and add the images again', '编辑并重新添加图片')}
            </button>
          </p>
        </div>
      )}

      <FbComments comments={post.fbComments} />

      <div className="mt-auto border-t border-slate-100 px-4 py-2.5">
        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span>
            {tr(`${hearts} lượt thả tim`, `${hearts} hearts`, `${hearts} 个赞`)}
          </span>
          <CommentCountLabel type="social_post" id={post.key} />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5 border-t border-slate-100 pt-2">
          <HeartButton type="social_post" id={post.key} variant="pill" />
          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            aria-expanded={showComments}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-bold transition ${
              showComments ? 'bg-orange-50 text-brand' : 'text-slate-600 hover:bg-slate-50 hover:text-brand'
            }`}
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{tr('Bình luận', 'Comment', '评论')}</span>
          </button>
          <ShareMenu post={post} clubName={clubConfig.name} />
        </div>
        {showComments && (
          <div className="mt-3 border-t border-slate-100 pt-3">
            <CommentThread targetType="social_post" targetId={post.key} compact />
          </div>
        )}
      </div>

      {lightbox !== null && (
        <Lightbox images={images.length ? images : [thumb]} start={lightbox} onClose={() => setLightbox(null)} alt={post.imageDescription || ''} />
      )}
    </article>
  );
});

/* ------------------------------------------------------------------ trang chính */
export default function SocialFeedV2({
  clubConfig = CLUB_CONFIG,
  activeTab = 'all',
  onChangeTab,
  isAdmin = false,
  socialEmbeds = [],
}) {
  const tr = useTr();
  const { mode, guard } = useEditAccess();
  const me = useEngagementUser();
  const postMode = mode('social_post'); // admin: đăng thẳng · thành viên / trưởng ban: gửi chờ duyệt
  const embedMode = mode('social_embed'); // thêm từ link: chỉ Ban điều hành, người khác thấy nút khóa
  const fbUrl = safeHttpUrl(clubConfig.socials?.facebook) || 'https://www.facebook.com/ignisiaptnk';
  const tiktokUrl = safeHttpUrl(clubConfig.socials?.tiktok) || 'https://www.tiktok.com/@ignisia.ptnk_';

  const [rows, setRows] = useState([]);
  const [dbReady, setDbReady] = useState(true);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [editor, setEditor] = useState({ open: false, post: null });
  const [visible, setVisible] = useState({ all: 8, fb_posts: 6, fb_videos: 4, tiktok: 6, club: 6 });
  const [updatedAt, setUpdatedAt] = useState(null);
  const [composeTick, setComposeTick] = useState(0);
  // ?bai=<khóa bài> trên thanh địa chỉ: mở đúng mục, cuộn tới bài và làm nổi bật vài giây (liên kết chia sẻ).
  const [focusKey, setFocusKey] = useState(() =>
    typeof window !== 'undefined' ? readPostKeyFromSearch(window.location.search) : ''
  );
  const [flashKey, setFlashKey] = useState('');
  const [importingKey, setImportingKey] = useState('');
  const [bulk, setBulk] = useState({ running: false, done: 0, total: 0 });
  const [notice, setNotice] = useState('');
  // Thông báo ngắn sau khi lưu / xóa / duyệt bài (hiện cho mọi người có quyền, không chỉ quản trị viên).
  const [banner, setBanner] = useState(null);
  const [showHidden, setShowHidden] = useState(false);
  const stopBulk = useRef(false);
  const loadSeq = useRef(0);
  const lastSig = useRef('');
  const lastLoadAt = useRef(0);

  // silent = lần làm mới tự động: không đổi giao diện nếu dữ liệu y hệt, và lỗi mạng không làm trống danh sách.
  const load = useCallback(async (opts = {}) => {
    const silent = Boolean(opts && opts.silent);
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }
    loadSeq.current += 1;
    const seq = loadSeq.current;
    const { data, error } = await supabase
      .from('social_posts')
      .select('*')
      .order('posted_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(400);
    if (seq !== loadSeq.current) return; // có lần tải mới hơn đang chạy, bỏ kết quả cũ
    lastLoadAt.current = Date.now();
    if (error) {
      if (silent) return;
      setDbReady(!isMissingSchemaError(error));
      setRows([]);
      lastSig.current = '';
    } else {
      setDbReady(true);
      setUpdatedAt(new Date());
      const sig = rowsSignature(data);
      if (!silent || sig !== lastSig.current) {
        lastSig.current = sig;
        setRows(data || []);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Tự cập nhật bài mới: cứ 5 phút (khi tab đang mở) và mỗi khi quay lại tab sau hơn 1 phút,
  // nhờ máy chủ kéo bài mới từ Facebook / TikTok về (nếu đã cấu hình, xem docs/HUONG_DAN_BANG_TIN.md) rồi đọc lại danh sách.
  useEffect(() => {
    if (!isSupabaseConfigured || typeof document === 'undefined') return undefined;
    let cancelled = false;
    const refresh = async () => {
      if (document.visibilityState === 'hidden') return;
      await requestSocialSync();
      if (!cancelled) await load({ silent: true });
    };
    const first = setTimeout(refresh, 1500); // lần đầu vào trang
    const timer = setInterval(refresh, AUTO_REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastLoadAt.current > 60000) refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  const dbPosts = useMemo(
    () =>
      rows.map((r) => withDerivedTime({
        key: socialPostKey(r),
        dbId: r.id,
        platform: r.platform,
        url: r.source_url || '',
        title: r.title || '',
        content: r.content || '',
        images: Array.isArray(r.images) ? r.images : [],
        thumbnail: r.thumbnail_url || '',
        author: r.author_name,
        avatar: r.author_avatar,
        authorId: r.author_id || null,
        status: r.status || 'published',
        postedAt: r.posted_at,
        createdAt: r.created_at,
        fbComments: cleanComments(r.fb_comments),
        imageDescription: cleanImageDescription(r.image_description),
      })),
    [rows]
  );

  const legacyPosts = useMemo(() => {
    const covered = new Set(dbPosts.map((p) => legacyKeyForUrl(p.url)).filter(Boolean));
    // Một video có thể có hai kiểu link (/videos/<mã> trong danh sách cũ, /reel/<mã> trong bài đã nhập): coi là một.
    dbPosts.forEach((p) => {
      const vid = facebookVideoId(p.url);
      if (vid) covered.add(`v:${vid}`);
    });
    const out = [];
    const push = (platform, url, title, idPrefix, idx) => {
      const key = legacyKeyForUrl(url);
      const vid = facebookVideoId(url);
      if (!key || covered.has(key) || (vid && covered.has(`v:${vid}`))) return;
      covered.add(key);
      if (vid) covered.add(`v:${vid}`);
      // Video TikTok cũ chỉ có link vẫn biết ngày đăng nhờ mã video (xem socialTimeline.js).
      out.push(withDerivedTime({ key, dbId: null, platform, url, title: title || '', content: '', images: [], thumbnail: '', legacyId: `${idPrefix}${idx}` }));
    };
    (socialEmbeds || []).forEach((it, i) => {
      const p = it.platform === 'facebook' ? 'facebook_post' : it.platform;
      if (['facebook_post', 'facebook_video', 'tiktok'].includes(p)) push(p, it.url, it.title, 'custom-', i);
    });
    FACEBOOK_POSTS.forEach((u, i) => push('facebook_post', u, '', 'fb-post-', i));
    FACEBOOK_VIDEOS.forEach((u, i) => push('facebook_video', u, '', 'fb-video-', i));
    TIKTOK_VIDEOS.forEach((u, i) => push('tiktok', u, '', 'tiktok-', i));
    return out;
  }, [dbPosts, socialEmbeds]);

  // Mới nhất lên trước (theo ngày đăng gốc, không có thì theo ngày tạo). Bài cũ không có ngày xếp sau cùng.
  // Bài chưa duyệt / đã ẩn chỉ hiện với Ban điều hành và chính tác giả (máy chủ cũng đã lọc, đây là lớp phòng thêm).
  // Ban điều hành mặc định KHÔNG thấy bài đã ẩn (ví dụ bản trùng) để danh sách và số đếm giống người xem; bấm nút để xem lại.
  const hiddenCount = useMemo(() => (isAdmin ? dbPosts.filter((p) => p.status === 'hidden').length : 0), [dbPosts, isAdmin]);
  const visibleDb = useMemo(() => {
    const shown = dbPosts.filter(
      (p) =>
        p.status === 'published' ||
        (isAdmin && (p.status !== 'hidden' || showHidden)) ||
        (!isAdmin && p.authorId && me?.id && p.authorId === me.id)
    );
    // Lớp phòng thêm: cùng một bài Facebook nhập hai lần (link thật và link giả #fb_) thì chỉ hiện một bản.
    // Chỉ so các bài đã đăng; bài chờ duyệt hoặc đã ẩn giữ nguyên để Ban điều hành còn thấy và xử lý.
    const { kept } = dedupePosts(shown.filter((p) => p.status === 'published'));
    const keptSet = new Set(kept);
    return shown.filter((p) => p.status !== 'published' || keptSet.has(p));
  }, [dbPosts, isAdmin, me?.id, showHidden]);
  // Dòng thời gian chung: mới nhất lên trước, bài chưa biết ngày (link Facebook cũ) xếp sau cùng theo thứ tự cũ.
  const all = useMemo(() => sortTimelineDesc([...visibleDb, ...legacyPosts]), [visibleDb, legacyPosts]);
  // Mục "Tất cả" chỉ xếp những bài BIẾT ngày đăng, để thứ tự thời gian luôn đúng. Link Facebook cũ chưa có ngày
  // (chưa nhập vào web) không đoán được ngày nên để ở mục riêng của chúng, và được nhắc ở cuối danh sách.
  const undatedCount = all.filter((p) => p.platform !== NATIVE_PLATFORM && !Number.isFinite(postTimeMs(p))).length;
  const byTab = {
    all: all.filter((p) => p.platform !== NATIVE_PLATFORM && Number.isFinite(postTimeMs(p))),
    fb_posts: all.filter((p) => p.platform === 'facebook_post'),
    fb_videos: all.filter((p) => p.platform === 'facebook_video'),
    tiktok: all.filter((p) => p.platform === 'tiktok'),
    club: all.filter((p) => p.platform === NATIVE_PLATFORM),
  };
  const list = byTab[activeTab] || byTab.all;

  // Liên kết chia sẻ: chuyển đúng mục, mở rộng danh sách tới bài đó, rồi cuộn tới và làm nổi bật.
  useEffect(() => {
    if (!focusKey || loading) return;
    const post = all.find((p) => p.key === focusKey);
    if (!post) {
      setFocusKey('');
      return;
    }
    // Đang ở mục "Tất cả" thì giữ nguyên mục đó cho bài Facebook / TikTok; bài của CLB vẫn chuyển sang mục riêng.
    const tab = activeTab === 'all' && post.platform !== NATIVE_PLATFORM ? 'all' : socialTabForPlatform(post.platform);
    if (tab !== activeTab) {
      if (onChangeTab) onChangeTab(tab);
      else setFocusKey('');
      return;
    }
    const idx = (byTab[tab] || []).findIndex((p) => p.key === focusKey);
    if (idx >= (visible[tab] || 6)) {
      setVisible((v) => ({ ...v, [tab]: idx + 1 }));
      return;
    }
    const el = document.getElementById(`bai-${focusKey}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setFlashKey(focusKey);
    }
    setFocusKey('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey, loading, all, activeTab, visible]);

  useEffect(() => {
    if (!banner || banner.tone === 'error') return undefined;
    const t = setTimeout(() => setBanner(null), 9000);
    return () => clearTimeout(t);
  }, [banner]);

  useEffect(() => {
    if (!flashKey) return undefined;
    const t = setTimeout(() => setFlashKey(''), 3000);
    return () => clearTimeout(t);
  }, [flashKey]);

  const insertFromLegacy = useCallback(
    async (item) => {
      let extracted = null;
      try {
        extracted = await callExtract(item.url);
      } catch {
        extracted = null;
      }
      const images = Array.isArray(extracted?.images) ? extracted.images : [];
      const row = {
        platform: extracted?.platform || item.platform,
        source_url: normalizeSourceUrl(item.url),
        title: item.title || extracted?.title || null,
        content: extracted?.content || null,
        images,
        thumbnail_url: images[0] || null,
        author_name: extracted?.author && item.platform === 'tiktok' ? extracted.author : 'Ignisia PTNK',
        posted_at: extracted?.postedAt ? new Date(extracted.postedAt).toISOString() : item.postedAt || null,
        imported: Boolean(extracted && !extracted.partial),
      };
      const { error } = await supabase.from('social_posts').insert(row);
      return !error || error.code === '23505';
    },
    []
  );

  const importOne = useCallback(
    async (item) => {
      setImportingKey(item.key);
      setNotice('');
      const ok = await insertFromLegacy(item);
      setImportingKey('');
      if (!ok) {
        setNotice(tr('Chưa nhập được bài này. Hãy kiểm tra đã chạy social-v2.sql chưa.', 'Could not import this post. Check that social-v2.sql has been run.', '无法导入此帖子，请确认已运行 social-v2.sql。'));
      }
      load();
    },
    [insertFromLegacy, load, tr]
  );

  const importAll = async () => {
    const todo = legacyPosts.slice();
    if (!todo.length) return;
    stopBulk.current = false;
    setBulk({ running: true, done: 0, total: todo.length });
    setNotice('');
    let failed = 0;
    for (let i = 0; i < todo.length; i += 1) {
      if (stopBulk.current) break;
      // eslint-disable-next-line no-await-in-loop
      const ok = await insertFromLegacy(todo[i]);
      if (!ok) failed += 1;
      setBulk({ running: true, done: i + 1, total: todo.length });
    }
    setBulk((b) => ({ ...b, running: false }));
    setNotice(
      failed
        ? tr(`Xong, ${failed} bài chưa nhập được.`, `Done, ${failed} post(s) could not be imported.`, `完成，有 ${failed} 篇未能导入。`)
        : tr('Đã nhập xong các bài cũ. Bài nào chưa lấy được nội dung, bạn mở Sửa để dán thêm.', 'All legacy posts imported. Open Edit on any post that has no text yet to paste it in.', '旧帖子已全部导入。尚无内容的帖子可点“编辑”补充。')
    );
    load();
  };

  const showBanner = useCallback((tone, text) => setBanner({ tone, text, at: Date.now() }), []);

  const remove = useCallback(
    async (post) => {
      const ok = await confirmDialog({
        title: tr('Xóa bài này?', 'Delete this post?', '删除这篇帖子？'),
        message: tr('Xóa bài này khỏi web? Bài gốc trên mạng xã hội không bị ảnh hưởng.', 'Remove this post from the site? The original post is not affected.', '从网站删除此帖子？原平台上的帖子不受影响。'),
        confirmLabel: tr('Xóa', 'Delete', '删除'),
        tone: 'danger',
      });
      if (!ok) return;
      const { data, error } = await supabase.from('social_posts').delete().eq('id', post.dbId).select('id');
      if (error || !data || data.length === 0) {
        showBanner('error', tr('Chưa xóa được bài (bài đã bị xóa trước đó hoặc tài khoản không có quyền). Đã tải lại danh sách.', 'Could not delete the post (it was already deleted or your account has no permission). The list was reloaded.', '无法删除帖子（已被删除或账号无权限）。列表已刷新。'));
      } else {
        showBanner('ok', tr('Đã xóa bài.', 'Post deleted.', '帖子已删除。'));
      }
      load();
    },
    [tr, load, showBanner]
  );

  const setStatus = useCallback(
    async (post, status) => {
      const { data, error } = await supabase
        .from('social_posts')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', post.dbId)
        .select('id');
      if (error || !data || data.length === 0) {
        showBanner('error', tr('Chưa đổi được trạng thái bài. Bạn thử lại nhé.', 'Could not change the post status. Please try again.', '暂时无法更改帖子状态，请重试。'));
      } else {
        showBanner('ok', status === 'published' ? tr('Đã duyệt, bài đã hiện trên web.', 'Approved, the post is now visible.', '已通过，帖子已在网站显示。') : tr('Đã ẩn bài khỏi web.', 'The post is now hidden.', '帖子已隐藏。'));
      }
      load();
    },
    [tr, load, showBanner]
  );
  const approve = useCallback((post) => setStatus(post, 'published'), [setStatus]);
  const decline = useCallback((post) => setStatus(post, 'hidden'), [setStatus]);
  const openEditor = useCallback((p) => setEditor({ open: true, post: p }), []);

  // Sau khi lưu / đăng bài: tải lại danh sách, rồi chuyển đúng mục, cuộn tới và làm nổi bật bài vừa lưu.
  const handleSaved = useCallback(
    async (r = {}) => {
      setEditor({ open: false, post: null });
      await load();
      if (r.key) setFocusKey(r.key);
      if (r.existing) {
        showBanner('ok', tr('Bài này đã có trên web, đã mở tới bài đó.', 'This post is already on the site, jumped to it.', '该帖子已在网站上，已跳转。'));
        return;
      }
      if (r.pending) {
        showBanner('ok', tr('Đã gửi bài. Ban điều hành sẽ duyệt trước khi bài hiện công khai. Lúc này chỉ bạn và Ban điều hành thấy bài.', 'Post sent. The Executive Board will review it before it goes public. For now only you and the Board can see it.', '帖子已提交，经执行委员会审核后才会公开。目前只有你和执行委员会可见。'));
        return;
      }
      if (r.empty) {
        showBanner('warn', tr('Đã lưu, nhưng bài chưa có chữ và ảnh nên chỉ hiện dạng liên kết. Bấm Sửa trên bài để dán thêm nội dung.', 'Saved, but the post has no text or images so it shows as a plain link. Click Edit on it to paste the content.', '已保存，但帖子没有文字和图片，仅显示为链接。点击帖子上的“编辑”补充内容。'));
        return;
      }
      if (r.temporaryImages) {
        showBanner('warn', tr(`Đã lưu. ${r.temporaryImages} ảnh vẫn là link Facebook nên có thể hết hạn sau vài ngày, hãy mở Sửa và tải ảnh lên lại.`, `Saved. ${r.temporaryImages} image(s) are still Facebook links and may expire in a few days; open Edit and upload them again.`, `已保存。${r.temporaryImages} 张图片仍是 Facebook 链接，几天后可能失效，请打开“编辑”重新上传。`));
        return;
      }
      showBanner(
        'ok',
        r.edited
          ? tr('Đã lưu thay đổi.', 'Changes saved.', '修改已保存。')
          : r.platform === NATIVE_PLATFORM
            ? tr('Đã đăng bài.', 'Post published.', '帖子已发布。')
            : tr('Đã lưu bài mới, bài hiện ở mục tương ứng bên dưới.', 'The new post was saved and is shown in its section below.', '新帖子已保存，显示在下方对应栏目。')
      );
    },
    [load, showBanner, tr]
  );

  const tabBtn = (id, icon, label, count) => (
    <button
      type="button"
      onClick={() => onChangeTab && onChangeTab(id)}
      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold transition ${
        activeTab === id
          ? 'bg-orange-700 text-white shadow-xs'
          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-orange-200 hover:text-brand'
      }`}
    >
      {icon}
      <span>
        {label} ({count})
      </span>
    </button>
  );

  const shown = list.slice(0, visible[activeTab] || 6);
  const step = activeTab === 'fb_videos' ? 4 : 6;
  const updatedLabel = updatedAt
    ? updatedAt.toLocaleTimeString(tr.lang === 'vi' ? 'vi-VN' : tr.lang === 'zh' ? 'zh-CN' : 'en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' })
    : '';

  return (
    <section id="mang-xa-hoi" className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <SocialProfiles counts={{ facebook: byTab.fb_posts.length + byTab.fb_videos.length, tiktok: byTab.tiktok.length }} />

      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:p-7">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-brand">
            <Flame className="h-3.5 w-3.5 fill-brand" />
            <span>{tr('Lưu trữ truyền thông chính thức', 'Official media archive', '官方媒体存档')}</span>
          </div>
          <h2 className="mt-2 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {tr('Bảng tin Mạng xã hội', 'Social feed', '社交动态')} {clubConfig.name}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {tr(
              `Tổng hợp ${byTab.fb_posts.length} bài viết & hình ảnh Facebook, ${byTab.fb_videos.length} video Facebook và ${byTab.tiktok.length} thước phim TikTok`,
              `${byTab.fb_posts.length} Facebook posts, ${byTab.fb_videos.length} Facebook videos and ${byTab.tiktok.length} TikTok clips`,
              `共 ${byTab.fb_posts.length} 篇 Facebook 帖子、${byTab.fb_videos.length} 个 Facebook 视频和 ${byTab.tiktok.length} 个 TikTok 短视频`
            )}
          </p>
          <p className="mt-1 text-[11px] text-slate-400" data-feed-status>
            {tr('Xếp theo thời gian, bài mới nhất ở trên cùng. Trang tự làm mới 5 phút một lần.', 'Sorted by time, newest first. The page refreshes itself every 5 minutes.', '按时间排序，最新的在最上面。页面每 5 分钟自动刷新。')}
            {updatedLabel ? ` ${tr('Cập nhật lúc', 'Updated at', '更新于')} ${updatedLabel}.` : ''}
          </p>
          {isAdmin && hiddenCount > 0 && (
            <button
              type="button"
              onClick={() => setShowHidden((v) => !v)}
              aria-pressed={showHidden}
              className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-bold text-slate-600 transition hover:bg-slate-100"
            >
              <EyeOff className="h-3 w-3" aria-hidden="true" />
              {showHidden
                ? tr(`Đang hiện ${hiddenCount} bài đã ẩn, bấm để ẩn lại`, `Showing ${hiddenCount} hidden posts, click to hide them again`, `正在显示 ${hiddenCount} 篇已隐藏帖子，点击重新隐藏`)
                : tr(`Có ${hiddenCount} bài đã ẩn (bản trùng, bài bị từ chối), bấm để xem`, `${hiddenCount} hidden posts (duplicates, declined posts), click to view`, `有 ${hiddenCount} 篇已隐藏帖子（重复帖、被拒帖），点击查看`)}
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {tabBtn('all', <Flame className="h-3.5 w-3.5" />, tr('Tất cả', 'All', '全部'), byTab.all.length)}
          {tabBtn('fb_posts', <ImageIcon className="h-3.5 w-3.5" />, tr('Bài viết & Ảnh FB', 'FB posts & photos', 'FB 帖子与图片'), byTab.fb_posts.length)}
          {tabBtn('fb_videos', <Film className="h-3.5 w-3.5" />, tr('Video FB', 'FB videos', 'FB 视频'), byTab.fb_videos.length)}
          {tabBtn('tiktok', <Video className="h-3.5 w-3.5" />, tr('Kênh TikTok', 'TikTok channel', 'TikTok 频道'), byTab.tiktok.length)}
          {(postMode !== 'hidden' || byTab.club.length > 0 || activeTab === 'club') &&
            tabBtn('club', <Newspaper className="h-3.5 w-3.5" />, tr('Tin từ CLB', 'Club news', '社团动态'), byTab.club.length)}
          {postMode !== 'hidden' && (
            <button
              type="button"
              onClick={() =>
                guard('social_post', () => {
                  if (onChangeTab) onChangeTab('club');
                  setComposeTick((t) => t + 1);
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-brand bg-white px-4 py-2.5 text-xs font-bold text-brand transition hover:bg-orange-50"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>
                {postMode === 'propose'
                  ? tr('Viết bài (chờ duyệt)', 'Write a post (needs approval)', '写帖子（需审核）')
                  : tr('Viết bài', 'Write a post', '写帖子')}
              </span>
            </button>
          )}
          {embedMode !== 'hidden' && (
            <button
              type="button"
              onClick={() => guard('social_embed', () => setEditor({ open: true, post: null }))}
              title={embedMode === 'locked' ? tr('Chỉ Ban điều hành được thêm bài từ link', 'Only the Executive Board can add posts from links', '仅执行委员会可从链接添加帖子') : undefined}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold transition ${
                embedMode === 'locked'
                  ? 'border border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
                  : 'bg-slate-900 text-white shadow-xs hover:bg-slate-800'
              }`}
            >
              {embedMode === 'locked' ? <Lock className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              <span>{tr('Thêm từ link', 'Add from link', '从链接添加')}</span>
            </button>
          )}
        </div>
      </div>

      {banner && (
        <div
          role={banner.tone === 'error' ? 'alert' : 'status'}
          className={`mt-4 flex items-start justify-between gap-3 rounded-2xl border p-3.5 text-xs font-semibold ${
            banner.tone === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : banner.tone === 'warn'
                ? 'border-amber-200 bg-amber-50 text-amber-900'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <span className="flex items-start gap-2">
            {banner.tone === 'ok' ? <CheckCircle2 className="mt-px h-4 w-4 shrink-0" aria-hidden="true" /> : <AlertTriangle className="mt-px h-4 w-4 shrink-0" aria-hidden="true" />}
            <span>{banner.text}</span>
          </span>
          <button type="button" onClick={() => setBanner(null)} aria-label={tr('Đóng thông báo', 'Dismiss', '关闭提示')} className="shrink-0 rounded-full p-0.5 hover:bg-black/5">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {isAdmin && (legacyPosts.length > 0 || !dbReady || notice || bulk.running) && (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          {!dbReady && (
            <p className="font-semibold">
              {tr(
                'Bảng bài đăng chưa có trong Supabase. Chạy supabase/social-v2.sql rồi tải lại trang.',
                'The posts table is missing in Supabase. Run supabase/social-v2.sql and reload.',
                'Supabase 中还没有帖子表。请运行 supabase/social-v2.sql 后刷新页面。'
              )}
            </p>
          )}
          {dbReady && legacyPosts.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-semibold">
                {tr(
                  `Còn ${legacyPosts.length} bài đang hiển thị dạng liên kết cũ. Nhập vào để có nội dung, ảnh, tim và bình luận đầy đủ.`,
                  `${legacyPosts.length} posts still show as old links. Import them to get full text, images, hearts and comments.`,
                  `还有 ${legacyPosts.length} 篇以旧链接显示。导入后即可显示完整文字、图片、点赞和评论。`
                )}
              </p>
              {bulk.running ? (
                <div className="flex items-center gap-2 font-bold">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    {bulk.done}/{bulk.total}
                  </span>
                  <button type="button" onClick={() => (stopBulk.current = true)} className="rounded-full border border-amber-400 px-3 py-1">
                    {tr('Dừng', 'Stop', '停止')}
                  </button>
                </div>
              ) : (
                <button type="button" onClick={importAll} className="rounded-full bg-amber-600 px-4 py-2 font-bold text-white hover:bg-amber-700">
                  {tr('Nhập tất cả bài cũ', 'Import all legacy posts', '导入全部旧帖子')}
                </button>
              )}
            </div>
          )}
          {notice && <p className="mt-2 font-semibold">{notice}</p>}
        </div>
      )}

      {activeTab === 'tiktok' && (
        <div className="mt-6 flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5">
          <span className="text-xs font-bold text-slate-700">
            {tr('Kênh chính thức:', 'Official channel:', '官方频道：')} <strong>@ignisia.ptnk_</strong>
          </span>
          <a href={tiktokUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-1.5 text-xs font-bold text-white hover:bg-slate-800">
            <TikTokIcon className="h-3.5 w-3.5" />
            <span>{tr('Mở kênh TikTok', 'Open TikTok channel', '打开 TikTok 频道')}</span>
          </a>
        </div>
      )}

      {(postMode === 'direct' || postMode === 'propose') && activeTab === 'club' && (
        <div className="mt-6">
          <SocialComposer clubConfig={clubConfig} onPosted={handleSaved} focusSignal={composeTick} pendingMode={postMode === 'propose'} />
        </div>
      )}

      {loading ? (
        <div className="mt-6 flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          {tr('Đang tải bài đăng...', 'Loading posts...', '正在加载帖子...')}
        </div>
      ) : (
        <div className={`mt-6 grid items-start gap-6 md:grid-cols-2 ${activeTab === 'tiktok' ? 'lg:grid-cols-3' : ''}`}>
          {shown.map((post) => (
            <PostCard
              key={post.key || post.dbId}
              post={post}
              clubConfig={clubConfig}
              isAdmin={isAdmin}
              canDeleteOwn={Boolean(post.authorId && me?.id && post.authorId === me.id)}
              onEdit={openEditor}
              onDelete={remove}
              onApprove={approve}
              onHide={decline}
              onImport={importOne}
              importing={importingKey === post.key}
              highlight={flashKey === post.key}
            />
          ))}
          {shown.length === 0 && (
            <p className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              {tr('Chưa có bài nào ở mục này.', 'No posts in this section yet.', '此栏目暂无内容。')}
            </p>
          )}
        </div>
      )}

      {activeTab === 'all' && undatedCount > 0 && !loading && (
        <p className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-center text-xs text-slate-500" data-undated-note>
          {tr(
            `Còn ${undatedCount} bài Facebook cũ chỉ có link, chưa biết ngày đăng nên chưa xếp vào dòng thời gian chung. Bạn xem chúng ở các mục "Bài viết & Ảnh FB" và "Video FB".`,
            `${undatedCount} older Facebook posts only have a link and no known date, so they are not in the shared timeline. See them under "FB posts & photos" and "FB videos".`,
            `还有 ${undatedCount} 篇较早的 Facebook 帖子只有链接、不知道发布日期，因此未列入统一时间线。请在“FB 帖子与图片”和“FB 视频”栏目查看。`
          )}
        </p>
      )}

      {list.length > shown.length && (
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setVisible((v) => ({ ...v, [activeTab]: (v[activeTab] || 6) + step }))}
            className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-6 py-3 text-xs font-extrabold text-brand shadow-xs transition hover:bg-orange-50"
          >
            <span>
              {tr(`Xem thêm (còn ${list.length - shown.length} bài)`, `Show more (${list.length - shown.length} left)`, `查看更多（还有 ${list.length - shown.length} 篇）`)}
            </span>
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      )}

      {activeTab === 'fb_posts' && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-extrabold text-slate-900">
            {tr('Theo dõi Fanpage', 'Follow our Fanpage', '关注粉丝页')} {clubConfig.name}
          </h3>
          <a href={fbUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700">
            <FacebookIcon className="h-3.5 w-3.5" />
            <span>{tr('Mở Fanpage Facebook', 'Open Facebook Fanpage', '打开 Facebook 粉丝页')}</span>
          </a>
        </div>
      )}

      {editor.open && (
        <PostEditorModal
          initial={editor.post}
          tr={tr}
          onClose={() => setEditor({ open: false, post: null })}
          onSaved={handleSaved}
        />
      )}
    </section>
  );
}
