import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Flame,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Pencil,
  Play,
  Plus,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import Avatar from './Avatar';
import { byPostedDesc } from '../lib/sortByTime';
import CommentThread, { CommentCountLabel } from './CommentThread';
import HeartButton from './HeartButton';
import { FacebookIcon, TikTokIcon } from './SocialIcons';
import { CLUB_CONFIG } from '../data/clubConfig';
import { FACEBOOK_POSTS, FACEBOOK_VIDEOS, TIKTOK_VIDEOS } from '../data/socialLinks';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { useHeart } from '../lib/engagement';
import { isMissingSchemaError } from '../lib/profileApi';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { imageFromPasteEvent, uploadManyImages } from '../lib/socialUpload';
import {
  detectPlatform,
  legacyKeyForUrl,
  normalizeSourceUrl,
  safeHttpUrl,
  safeImageUrl,
  socialPostKey,
} from '../lib/socialUtil';
import { timeAgo, useTr } from '../lib/tr';

/* ------------------------------------------------------------------ gọi API đọc bài */
async function callExtract(url) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  if (!token) throw new Error('not_signed_in');
  const res = await fetch('/api/extract-social', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ url }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.ok) throw new Error(json.error || `http_${res.status}`);
  return json;
}

function extractErrorText(err, tr) {
  const m = String(err?.message || err || '');
  if (m === 'admin_only' || m === 'http_403') {
    return tr('Chỉ quản trị viên mới dùng được tính năng này.', 'Only admins can use this.', '只有管理员可以使用此功能。');
  }
  if (m === 'unsupported_url') {
    return tr('Link này không phải Facebook hoặc TikTok.', 'This is not a Facebook or TikTok link.', '这不是 Facebook 或 TikTok 链接。');
  }
  if (m === 'not_signed_in') {
    return tr('Bạn cần đăng nhập lại.', 'Please sign in again.', '请重新登录。');
  }
  return tr('Chưa đọc được bài này tự động.', 'Could not read this post automatically.', '暂时无法自动读取此帖子。');
}

/* ------------------------------------------------------------------ ảnh */
function Lightbox({ images, start, onClose }) {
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
        alt=""
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] max-w-full rounded-lg object-contain"
      />
      <span className="absolute bottom-4 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white">
        {i + 1} / {n}
      </span>
    </div>
  );
}

function ImageGrid({ images, onOpen }) {
  const list = images.filter(Boolean);
  const n = list.length;
  if (n === 0) return null;
  const img = (src, idx, cls) => (
    <button
      key={`${src}-${idx}`}
      type="button"
      onClick={() => onOpen(idx)}
      className={`relative block overflow-hidden bg-slate-100 ${cls}`}
    >
      <img
        src={optimizeCloudinaryUrl(src, 'f_auto,q_auto,w_700')}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover transition duration-300 hover:scale-[1.02]"
      />
    </button>
  );
  if (n === 1) {
    return (
      <button type="button" onClick={() => onOpen(0)} className="block w-full overflow-hidden bg-slate-100">
        <img
          src={optimizeCloudinaryUrl(list[0], 'f_auto,q_auto,w_1000')}
          alt=""
          loading="lazy"
          decoding="async"
          className="max-h-[32rem] w-full object-cover"
        />
      </button>
    );
  }
  if (n === 2) {
    return <div className="grid grid-cols-2 gap-0.5">{list.map((s, i) => img(s, i, 'aspect-square'))}</div>;
  }
  if (n === 3) {
    return (
      <div className="grid grid-cols-2 grid-rows-2 gap-0.5">
        {img(list[0], 0, 'row-span-2 h-full min-h-[16rem]')}
        {img(list[1], 1, 'aspect-square')}
        {img(list[2], 2, 'aspect-square')}
      </div>
    );
  }
  const extra = n - 4;
  return (
    <div className="grid grid-cols-2 gap-0.5">
      {list.slice(0, 4).map((s, i) => (
        <button
          key={`${s}-${i}`}
          type="button"
          onClick={() => onOpen(i)}
          className="relative block aspect-square overflow-hidden bg-slate-100"
        >
          <img
            src={optimizeCloudinaryUrl(s, 'f_auto,q_auto,w_600')}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-300 hover:scale-[1.02]"
          />
          {i === 3 && extra > 0 && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-2xl font-extrabold text-white">
              +{extra}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ thẻ bài đăng */
function PostCard({ post, clubConfig, isAdmin, onEdit, onDelete, onImport, importing }) {
  const tr = useTr();
  const [showComments, setShowComments] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const { count: hearts } = useHeart('social_post', post.key);
  const isVideo = post.platform === 'facebook_video' || post.platform === 'tiktok';
  const text = post.content || '';
  const long = text.length > 280 || text.split('\n').length > 5;
  const images = (post.images || []).map(safeImageUrl).filter(Boolean);
  const thumb = safeImageUrl(post.thumbnail) || images[0] || '';
  const url = safeHttpUrl(post.url);
  const when = post.postedAt || post.createdAt;
  const empty = !text && images.length === 0 && !thumb;

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
      <div className="flex items-start justify-between gap-2 px-4 pb-2 pt-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar
            src={post.avatar || clubConfig.logo}
            name={post.author || clubConfig.name}
            size={38}
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-slate-900">{post.author || clubConfig.name}</p>
            <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
              {post.platform === 'tiktok' ? (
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
          {isAdmin && post.dbId && (
            <>
              <button
                type="button"
                onClick={() => onEdit(post)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
                title={tr('Sửa bài', 'Edit', '编辑')}
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(post)}
                className="rounded-full bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                title={tr('Xóa bài', 'Delete', '删除')}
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
            <p
              className={`whitespace-pre-line break-words text-sm leading-relaxed text-slate-700 ${
                !expanded && long ? 'line-clamp-5' : ''
              }`}
            >
              {text}
            </p>
          )}
          {long && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="mt-1 text-xs font-bold text-slate-500 hover:text-[#FF6B2C]"
            >
              {expanded ? tr('Thu gọn', 'See less', '收起') : tr('Xem thêm', 'See more', '展开')}
            </button>
          )}
        </div>
      )}

      {isVideo && thumb ? (
        <a
          href={url || '#'}
          target="_blank"
          rel="noopener noreferrer"
          className={`relative block overflow-hidden bg-black ${post.platform === 'tiktok' ? 'mx-auto aspect-[9/14] w-full max-w-sm' : 'aspect-video w-full'}`}
        >
          <img
            src={optimizeCloudinaryUrl(thumb, 'f_auto,q_auto,w_800')}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover opacity-90"
          />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-[#FF6B2C] shadow-lg">
              <Play className="ml-0.5 h-6 w-6 fill-[#FF6B2C]" />
            </span>
          </span>
        </a>
      ) : (
        <ImageGrid images={images.length ? images : thumb ? [thumb] : []} onOpen={(i) => setLightbox(i)} />
      )}

      {empty && (
        <div className="mx-4 mb-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
          <p>
            {tr(
              'Nội dung bài viết nằm trên mạng xã hội gốc. Bấm “Xem gốc” để mở.',
              'The full post lives on the original platform. Tap “View original” to open it.',
              '完整内容在原平台，点击“查看原帖”打开。'
            )}
          </p>
        </div>
      )}

      <div className="mt-auto border-t border-slate-100 px-4 py-2.5">
        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span>
            {tr(`${hearts} lượt thả tim`, `${hearts} hearts`, `${hearts} 个赞`)}
          </span>
          <CommentCountLabel type="social_post" id={post.key} />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-2">
          <HeartButton type="social_post" id={post.key} variant="pill" />
          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            aria-expanded={showComments}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-bold transition ${
              showComments ? 'bg-orange-50 text-[#FF6B2C]' : 'text-slate-600 hover:bg-slate-50 hover:text-[#FF6B2C]'
            }`}
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{tr('Bình luận', 'Comment', '评论')}</span>
          </button>
        </div>
        {showComments && (
          <div className="mt-3 border-t border-slate-100 pt-3">
            <CommentThread targetType="social_post" targetId={post.key} compact />
          </div>
        )}
      </div>

      {lightbox !== null && (
        <Lightbox images={images.length ? images : [thumb]} start={lightbox} onClose={() => setLightbox(null)} />
      )}
    </article>
  );
}

/* ------------------------------------------------------------------ cửa sổ thêm / sửa bài (quản trị viên) */
const BOOKMARKLET_CODE =
  "javascript:(function(){var t=function(s){var m=document.querySelector('meta[property=\"'+s+'\"]');return m?m.content:''};var im=[].slice.call(document.querySelectorAll('meta[property=\"og:image\"]')).map(function(m){return m.content});var d={url:location.href.split('?')[0],title:'',content:t('og:description'),images:im};try{navigator.clipboard.writeText(JSON.stringify(d));alert('Da sao chep. Quay lai trang Ignisia va dan vao o Dan du lieu.')}catch(e){prompt('Sao chep doan nay:',JSON.stringify(d))}})();";

function PostEditorModal({ initial, onClose, onSaved, tr }) {
  const [url, setUrl] = useState(initial?.url || '');
  const [platform, setPlatform] = useState(initial?.platform || 'facebook_post');
  const [title, setTitle] = useState(initial?.title || '');
  const [content, setContent] = useState(initial?.content || '');
  const [images, setImages] = useState(initial?.images || []);
  const [postedAt, setPostedAt] = useState(
    initial?.postedAt ? new Date(initial.postedAt).toISOString().slice(0, 16) : ''
  );
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [bookmarkText, setBookmarkText] = useState('');
  const [addUrl, setAddUrl] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const onUrlChange = (v) => {
    setUrl(v);
    const p = detectPlatform(v);
    if (p) setPlatform(p);
  };

  const addFiles = useCallback(
    async (files) => {
      if (!files.length) return;
      setBusy('upload');
      setError('');
      const { urls, failed } = await uploadManyImages(files);
      setImages((prev) => [...prev, ...urls]);
      if (failed) {
        setError(
          tr(
            `${failed} ảnh chưa tải lên được (kiểm tra cấu hình Cloudinary hoặc dung lượng).`,
            `${failed} image(s) could not be uploaded (check Cloudinary settings or file size).`,
            `${failed} 张图片上传失败（请检查 Cloudinary 设置或文件大小）。`
          )
        );
      }
      setBusy('');
    },
    [tr]
  );

  const onPaste = (e) => {
    const f = imageFromPasteEvent(e);
    if (f) {
      e.preventDefault();
      addFiles([f]);
    }
  };

  const autoFill = async () => {
    setError('');
    setMsg('');
    if (!safeHttpUrl(url)) {
      setError(tr('Dán link bài Facebook hoặc TikTok trước đã.', 'Paste a Facebook or TikTok link first.', '请先粘贴 Facebook 或 TikTok 链接。'));
      return;
    }
    setBusy('extract');
    try {
      const r = await callExtract(url);
      if (r.platform) setPlatform(r.platform);
      if (r.content && !content) setContent(r.content);
      if (r.title && !title) setTitle(r.title);
      if (r.postedAt && !postedAt) {
        const d = new Date(r.postedAt);
        if (!Number.isNaN(d.getTime())) setPostedAt(d.toISOString().slice(0, 16));
      }
      if (Array.isArray(r.images) && r.images.length) {
        setImages((prev) => [...new Set([...prev, ...r.images])]);
      }
      if (r.partial) {
        setError(
          tr(
            'Facebook không cho đọc tự động bài này. Bạn dán nội dung vào ô bên dưới và dán ảnh bằng Ctrl+V (hoặc dùng bookmarklet).',
            'Facebook blocked automatic reading of this post. Paste the text below and images with Ctrl+V (or use the bookmarklet).',
            'Facebook 阻止了自动读取。请在下方粘贴文字，并用 Ctrl+V 粘贴图片（或使用书签脚本）。'
          )
        );
      } else {
        setMsg(
          tr(
            r.reuploaded ? 'Đã lấy nội dung và lưu ảnh lên Cloudinary.' : 'Đã lấy nội dung (ảnh chưa lưu lên Cloudinary, hãy kiểm tra cấu hình).',
            r.reuploaded ? 'Content fetched and images saved to Cloudinary.' : 'Content fetched (images were not saved to Cloudinary, check settings).',
            r.reuploaded ? '已获取内容，图片已保存到 Cloudinary。' : '已获取内容（图片未保存到 Cloudinary，请检查设置）。'
          )
        );
      }
    } catch (e) {
      setError(extractErrorText(e, tr));
    } finally {
      setBusy('');
    }
  };

  const applyBookmarklet = () => {
    setError('');
    try {
      const d = JSON.parse(bookmarkText);
      if (d.url) onUrlChange(String(d.url));
      if (d.content) setContent(String(d.content));
      if (d.title) setTitle(String(d.title));
      if (Array.isArray(d.images)) {
        setImages((prev) => [...new Set([...prev, ...d.images.map(safeImageUrl).filter(Boolean)])]);
      }
      setBookmarkText('');
      setMsg(tr('Đã điền từ bookmarklet. Ảnh Facebook hết hạn sớm, nên tải lại ảnh bằng Ctrl+V nếu cần giữ lâu.', 'Filled from the bookmarklet. Facebook image links expire, re-add images with Ctrl+V to keep them.', '已从书签脚本填入。Facebook 图片链接会过期，如需长期保存请用 Ctrl+V 重新添加。'));
    } catch {
      setError(tr('Dữ liệu dán vào chưa đúng định dạng.', 'The pasted data is not in the right format.', '粘贴的数据格式不正确。'));
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setError('');
    const source = normalizeSourceUrl(url);
    if (!source) {
      setError(tr('Cần một link bài đăng hợp lệ.', 'A valid post link is required.', '需要有效的帖子链接。'));
      return;
    }
    setBusy('save');
    const row = {
      platform,
      source_url: source,
      title: title.trim() || null,
      content: content.trim() || null,
      images: images.filter(Boolean),
      thumbnail_url: images[0] || null,
      posted_at: postedAt ? new Date(postedAt).toISOString() : null,
      imported: Boolean(content.trim() || images.length),
      updated_at: new Date().toISOString(),
    };
    const q = initial?.dbId
      ? supabase.from('social_posts').update(row).eq('id', initial.dbId)
      : supabase.from('social_posts').insert(row);
    const { error: dbError } = await q;
    setBusy('');
    if (dbError) {
      setError(
        dbError.code === '23505'
          ? tr('Bài này đã có trên web rồi.', 'This post is already on the site.', '该帖子已在网站上。')
          : isMissingSchemaError(dbError)
            ? tr('Chưa chạy supabase/social-v2.sql nên chưa lưu được bài.', 'Run supabase/social-v2.sql first to save posts.', '请先运行 supabase/social-v2.sql 才能保存。')
            : tr('Chưa lưu được bài, bạn thử lại nhé.', 'Could not save the post, please try again.', '保存失败，请重试。')
      );
      return;
    }
    onSaved();
  };

  const field =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-[#FF6B2C]';

  return (
    <div
      onClick={onClose}
      onPaste={onPaste}
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-xs"
    >
      <form
        onSubmit={save}
        onClick={(e) => e.stopPropagation()}
        className="my-6 w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-extrabold text-slate-900">
            {initial?.dbId
              ? tr('Sửa bài đăng', 'Edit post', '编辑帖子')
              : tr('Thêm bài đăng mới', 'Add a new post', '添加新帖子')}
          </h3>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {tr('Link bài Facebook / video / TikTok *', 'Facebook / video / TikTok link *', 'Facebook / 视频 / TikTok 链接 *')}
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                required
                value={url}
                onChange={(e) => onUrlChange(e.target.value)}
                placeholder="https://www.facebook.com/ignisiaptnk/posts/..."
                className={field}
              />
              <button
                type="button"
                onClick={autoFill}
                disabled={busy === 'extract'}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {busy === 'extract' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {tr('Lấy tự động', 'Auto-fill', '自动获取')}
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">{tr('Loại', 'Type', '类型')}</label>
              <select value={platform} onChange={(e) => setPlatform(e.target.value)} className={field}>
                <option value="facebook_post">{tr('Bài viết & ảnh Facebook', 'Facebook post', 'Facebook 帖子')}</option>
                <option value="facebook_video">{tr('Video Facebook', 'Facebook video', 'Facebook 视频')}</option>
                <option value="tiktok">TikTok</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {tr('Ngày đăng (nếu biết)', 'Posted on (optional)', '发布时间（可选）')}
              </label>
              <input type="datetime-local" value={postedAt} onChange={(e) => setPostedAt(e.target.value)} className={field} />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">{tr('Tiêu đề (không bắt buộc)', 'Title (optional)', '标题（可选）')}</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} className={field} />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">{tr('Nội dung bài', 'Post text', '帖子内容')}</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={6}
              maxLength={5000}
              className={field}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {tr('Ảnh (dán bằng Ctrl+V hoặc chọn tệp)', 'Images (paste with Ctrl+V or choose files)', '图片（Ctrl+V 粘贴或选择文件）')}
            </label>
            <div className="flex flex-wrap gap-2">
              {images.map((src, i) => (
                <div key={`${src}-${i}`} className="relative">
                  <img src={optimizeCloudinaryUrl(src, 'f_auto,q_auto,w_160')} alt="" className="h-20 w-20 rounded-xl border border-slate-200 object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute -right-1.5 -top-1.5 rounded-full bg-slate-900 p-1 text-white"
                    aria-label="Remove"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={busy === 'upload'}
                className="flex h-20 w-20 items-center justify-center rounded-xl border border-dashed border-slate-300 text-slate-400 hover:border-[#FF6B2C] hover:text-[#FF6B2C]"
              >
                {busy === 'upload' ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  addFiles([...e.target.files]);
                  e.target.value = '';
                }}
              />
            </div>
            <div className="mt-2 flex gap-2">
              <input
                value={addUrl}
                onChange={(e) => setAddUrl(e.target.value)}
                placeholder={tr('Hoặc dán link ảnh (https://...)', 'Or paste an image link (https://...)', '或粘贴图片链接 (https://...)')}
                className={field}
              />
              <button
                type="button"
                onClick={() => {
                  const s = safeImageUrl(addUrl);
                  if (s) {
                    setImages((prev) => [...prev, s]);
                    setAddUrl('');
                  }
                }}
                className="shrink-0 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:border-[#FF6B2C] hover:text-[#FF6B2C]"
              >
                {tr('Thêm', 'Add', '添加')}
              </button>
            </div>
          </div>

          <details className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            <summary className="cursor-pointer font-bold text-slate-700">
              {tr('Facebook chặn đọc tự động? Dùng bookmarklet', 'Facebook blocks auto-reading? Use the bookmarklet', 'Facebook 阻止自动读取？使用书签脚本')}
            </summary>
            <ol className="mt-2 list-decimal space-y-1 pl-4">
              <li>{tr('Bấm “Sao chép mã”, tạo một dấu trang mới trên trình duyệt và dán mã vào phần địa chỉ (URL).', 'Click “Copy code”, create a new bookmark and paste the code as its URL.', '点击“复制代码”，新建一个书签并把代码粘贴为网址。')}</li>
              <li>{tr('Mở bài trên Facebook, bấm dấu trang đó, dữ liệu bài sẽ được sao chép.', 'Open the post on Facebook and click that bookmark; the post data is copied.', '在 Facebook 打开帖子并点击该书签，帖子数据会被复制。')}</li>
              <li>{tr('Quay lại đây, dán vào ô dưới rồi bấm “Điền dữ liệu”.', 'Come back here, paste into the box below and click “Fill in”.', '回到这里，粘贴到下方文本框并点击“填入”。')}</li>
            </ol>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(BOOKMARKLET_CODE).then(() => setMsg(tr('Đã sao chép mã bookmarklet.', 'Bookmarklet code copied.', '已复制书签代码。')))}
                className="rounded-full bg-slate-900 px-3 py-1.5 font-bold text-white"
              >
                {tr('Sao chép mã', 'Copy code', '复制代码')}
              </button>
            </div>
            <textarea
              value={bookmarkText}
              onChange={(e) => setBookmarkText(e.target.value)}
              rows={3}
              placeholder={tr('Dán dữ liệu từ bookmarklet vào đây', 'Paste the bookmarklet data here', '在此粘贴书签脚本数据')}
              className={`${field} mt-2`}
            />
            <button type="button" onClick={applyBookmarklet} disabled={!bookmarkText.trim()} className="mt-2 rounded-full border border-slate-300 px-3 py-1.5 font-bold disabled:opacity-50">
              {tr('Điền dữ liệu', 'Fill in', '填入')}
            </button>
          </details>

          {msg && <p className="rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">{msg}</p>}
          {error && <p className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">{error}</p>}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
            {tr('Hủy', 'Cancel', '取消')}
          </button>
          <button
            type="submit"
            disabled={busy === 'save'}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FF6B2C] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#e85a1d] disabled:opacity-60"
          >
            {busy === 'save' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {tr('Lưu bài', 'Save post', '保存帖子')}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ trang chính */
export default function SocialFeedV2({
  clubConfig = CLUB_CONFIG,
  activeTab = 'fb_posts',
  onChangeTab,
  isAdmin = false,
  socialEmbeds = [],
}) {
  const tr = useTr();
  const fbUrl = safeHttpUrl(clubConfig.socials?.facebook) || 'https://www.facebook.com/ignisiaptnk';
  const tiktokUrl = safeHttpUrl(clubConfig.socials?.tiktok) || 'https://www.tiktok.com/@ignisia.ptnk_';

  const [rows, setRows] = useState([]);
  const [dbReady, setDbReady] = useState(true);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [editor, setEditor] = useState({ open: false, post: null });
  const [visible, setVisible] = useState({ fb_posts: 6, fb_videos: 4, tiktok: 6 });
  const [importingKey, setImportingKey] = useState('');
  const [bulk, setBulk] = useState({ running: false, done: 0, total: 0 });
  const [notice, setNotice] = useState('');
  const stopBulk = useRef(false);

  const load = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from('social_posts')
      .select('*')
      .order('posted_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(400);
    if (error) {
      setDbReady(!isMissingSchemaError(error));
      setRows([]);
    } else {
      setDbReady(true);
      setRows(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const dbPosts = useMemo(
    () =>
      rows.map((r) => ({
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
        postedAt: r.posted_at,
        createdAt: r.created_at,
      })),
    [rows]
  );

  const legacyPosts = useMemo(() => {
    const covered = new Set(dbPosts.map((p) => legacyKeyForUrl(p.url)).filter(Boolean));
    const out = [];
    const push = (platform, url, title, idPrefix, idx) => {
      const key = legacyKeyForUrl(url);
      if (!key || covered.has(key)) return;
      covered.add(key);
      out.push({ key, dbId: null, platform, url, title: title || '', content: '', images: [], thumbnail: '', legacyId: `${idPrefix}${idx}` });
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
  const all = useMemo(() => [...[...dbPosts].sort(byPostedDesc), ...legacyPosts], [dbPosts, legacyPosts]);
  const byTab = {
    fb_posts: all.filter((p) => p.platform === 'facebook_post'),
    fb_videos: all.filter((p) => p.platform === 'facebook_video'),
    tiktok: all.filter((p) => p.platform === 'tiktok'),
  };
  const list = byTab[activeTab] || byTab.fb_posts;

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
        posted_at: extracted?.postedAt ? new Date(extracted.postedAt).toISOString() : null,
        imported: Boolean(extracted && !extracted.partial),
      };
      const { error } = await supabase.from('social_posts').insert(row);
      return !error || error.code === '23505';
    },
    []
  );

  const importOne = async (item) => {
    setImportingKey(item.key);
    setNotice('');
    const ok = await insertFromLegacy(item);
    setImportingKey('');
    if (!ok) {
      setNotice(tr('Chưa nhập được bài này. Hãy kiểm tra đã chạy social-v2.sql chưa.', 'Could not import this post. Check that social-v2.sql has been run.', '无法导入此帖子，请确认已运行 social-v2.sql。'));
    }
    load();
  };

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

  const remove = async (post) => {
    if (!window.confirm(tr('Xóa bài này khỏi web? (Bài gốc trên mạng xã hội không bị ảnh hưởng)', 'Remove this post from the site? (The original post is not affected)', '从网站删除此帖子？（原平台上的帖子不受影响）'))) return;
    await supabase.from('social_posts').delete().eq('id', post.dbId);
    load();
  };

  const tabBtn = (id, icon, label, count) => (
    <button
      type="button"
      onClick={() => onChangeTab && onChangeTab(id)}
      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold transition ${
        activeTab === id
          ? 'bg-[#FF6B2C] text-white shadow-xs'
          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-orange-200 hover:text-[#FF6B2C]'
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

  return (
    <section id="mang-xa-hoi" className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:p-7">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#FF6B2C]">
            <Flame className="h-3.5 w-3.5 fill-[#FF6B2C]" />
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
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {tabBtn('fb_posts', <ImageIcon className="h-3.5 w-3.5" />, tr('Bài viết & Ảnh FB', 'FB posts & photos', 'FB 帖子与图片'), byTab.fb_posts.length)}
          {tabBtn('fb_videos', <Film className="h-3.5 w-3.5" />, tr('Video FB', 'FB videos', 'FB 视频'), byTab.fb_videos.length)}
          {tabBtn('tiktok', <Video className="h-3.5 w-3.5" />, tr('Kênh TikTok', 'TikTok channel', 'TikTok 频道'), byTab.tiktok.length)}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setEditor({ open: true, post: null })}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{tr('Thêm bài mới', 'Add post', '添加帖子')}</span>
            </button>
          )}
        </div>
      </div>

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
              onEdit={(p) => setEditor({ open: true, post: p })}
              onDelete={remove}
              onImport={importOne}
              importing={importingKey === post.key}
            />
          ))}
          {shown.length === 0 && (
            <p className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              {tr('Chưa có bài nào ở mục này.', 'No posts in this section yet.', '此栏目暂无内容。')}
            </p>
          )}
        </div>
      )}

      {list.length > shown.length && (
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setVisible((v) => ({ ...v, [activeTab]: (v[activeTab] || 6) + step }))}
            className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-6 py-3 text-xs font-extrabold text-[#FF6B2C] shadow-xs transition hover:bg-orange-50"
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
          onSaved={() => {
            setEditor({ open: false, post: null });
            load();
          }}
        />
      )}
    </section>
  );
}
