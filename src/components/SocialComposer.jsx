import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ImagePlus, Loader2, RotateCcw, X } from 'lucide-react';
import Avatar from './Avatar';
import { optimizeCloudinaryUrl, uploadErrorMessage } from '../lib/cloudinary';
import { isMissingSchemaError } from '../lib/profileApi';
import { imageFromPasteEvent, POST_IMAGE_OPTS, uploadManyImages } from '../lib/socialUpload';
import { supabase } from '../lib/supabaseClient';
import { NATIVE_PLATFORM, newUuid, safeImageUrl, socialPostKey } from '../lib/socialUtil';
import { useTr } from '../lib/tr';

export const COMPOSER_MAX_TEXT = 5000;
export const COMPOSER_MAX_IMAGES = 10;
const DRAFT_KEY = 'ignisia:social-draft:v1';

/* Bản nháp lưu trên máy: tắt nhầm tab hoặc mất mạng giữa chừng vẫn còn bài đang viết. Lỗi bộ nhớ trình duyệt thì bỏ qua. */
function readDraft() {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    const text = typeof d?.text === 'string' ? d.text.slice(0, COMPOSER_MAX_TEXT) : '';
    const images = Array.isArray(d?.images) ? d.images.map(safeImageUrl).filter(Boolean).slice(0, COMPOSER_MAX_IMAGES) : [];
    return text.trim() || images.length ? { text, images } : null;
  } catch {
    return null;
  }
}
function writeDraft(text, images) {
  try {
    if (!text.trim() && images.length === 0) window.localStorage.removeItem(DRAFT_KEY);
    else window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ text, images, savedAt: Date.now() }));
  } catch {
    /* bộ nhớ đầy hoặc bị chặn: bỏ qua */
  }
}

function composerErrorText(err, tr) {
  const code = err?.code || '';
  if (code === '42501') {
    return tr(
      'Tài khoản của bạn chưa có quyền đăng bài ở mục này.',
      'Your account does not have permission to post here.',
      '您的账号没有在此处发布帖子的权限。'
    );
  }
  if (code === '23514') {
    return tr(
      'Chưa lưu được. Hãy chạy supabase/dot-5.sql trong Supabase, hoặc kiểm tra bài có nội dung hoặc ảnh.',
      'Could not save. Run supabase/dot-5.sql in Supabase, or check that the post has text or an image.',
      '保存失败。请在 Supabase 运行 supabase/dot-5.sql，或确认帖子有文字或图片。'
    );
  }
  if (isMissingSchemaError(err)) {
    return tr(
      'Chưa chạy supabase/social-v2.sql nên chưa lưu được bài.',
      'Run supabase/social-v2.sql first to save posts.',
      '请先运行 supabase/social-v2.sql 才能保存。'
    );
  }
  return tr('Chưa đăng được bài, bạn thử lại nhé. Nội dung của bạn vẫn còn nguyên.', 'Could not publish the post, please try again. Your text is still here.', '发布失败，请重试。你的内容仍然保留。');
}

/**
 * Khung viết bài kiểu Facebook: chữ + tối đa 10 ảnh (chọn tệp hoặc dán Ctrl+V).
 * Bài được lưu vào bảng social_posts với platform = 'native', hiện ở mục "Tin từ CLB".
 * Quyền đăng do chính sách RLS của Supabase kiểm soát (chỉ is_club_admin), nút ẩn trên giao diện chỉ để gọn.
 * Có bản nháp tự lưu, thanh tiến độ tải ảnh, Ctrl/Cmd+Enter để đăng, và báo trước khi đóng tab lúc đang viết dở.
 * onPosted({ key, pending }): trang cha tải lại danh sách rồi cuộn tới bài vừa đăng.
 */
export default function SocialComposer({ clubConfig, onPosted, focusSignal = 0, pendingMode = false }) {
  const tr = useTr();
  const [text, setText] = useState('');
  const [images, setImages] = useState([]);
  const [busy, setBusy] = useState('');
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState('');
  const [draftNote, setDraftNote] = useState(false);
  const fileRef = useRef(null);
  const areaRef = useRef(null);
  const aliveRef = useRef(true);
  const restored = useRef(false);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  // Khôi phục bản nháp (một lần khi mở).
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const d = readDraft();
    if (d) {
      setText(d.text);
      setImages(d.images);
      setDraftNote(true);
    }
  }, []);

  // Tự lưu bản nháp sau khi ngừng gõ ~0,6 giây.
  useEffect(() => {
    if (!restored.current) return undefined;
    const t = setTimeout(() => writeDraft(text, images), 600);
    return () => clearTimeout(t);
  }, [text, images]);

  // Ô nhập tự giãn theo nội dung (tối đa ~480px, sau đó cuộn).
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 84), 480)}px`;
  }, [text]);

  useEffect(() => {
    if (!focusSignal) return;
    areaRef.current?.focus();
    areaRef.current?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }, [focusSignal]);

  const hasContent = text.trim().length > 0 || images.length > 0;
  useEffect(() => {
    if (!hasContent && !busy) return undefined;
    const warnLeave = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warnLeave);
    return () => window.removeEventListener('beforeunload', warnLeave);
  }, [hasContent, busy]);

  const addFiles = useCallback(
    async (files) => {
      if (!files.length) return;
      setError('');
      const room = COMPOSER_MAX_IMAGES - images.length;
      if (room <= 0) {
        setError(
          tr(
            `Mỗi bài tối đa ${COMPOSER_MAX_IMAGES} ảnh.`,
            `Up to ${COMPOSER_MAX_IMAGES} images per post.`,
            `每篇最多 ${COMPOSER_MAX_IMAGES} 张图片。`
          )
        );
        return;
      }
      const picked = files.slice(0, room);
      setBusy('upload');
      setProgress({ done: 0, total: picked.length });
      // Thu ảnh về tối đa 1920px: ảnh điện thoại nhẹ đi nhiều lần, đăng nhanh hơn và trang ít bị nặng.
      const { urls, failed, firstError } = await uploadManyImages(
        picked,
        (done, total) => aliveRef.current && setProgress({ done, total }),
        POST_IMAGE_OPTS
      );
      if (!aliveRef.current) return;
      setImages((prev) => [...prev, ...urls].slice(0, COMPOSER_MAX_IMAGES));
      if (failed) {
        setError(
          firstError
            ? uploadErrorMessage(firstError, tr)
            : tr(`${failed} ảnh chưa tải lên được.`, `${failed} image(s) could not be uploaded.`, `${failed} 张图片上传失败。`)
        );
      } else if (files.length > room) {
        setError(
          tr(
            `Chỉ thêm ${room} ảnh đầu tiên, mỗi bài tối đa ${COMPOSER_MAX_IMAGES} ảnh.`,
            `Only the first ${room} image(s) were added, up to ${COMPOSER_MAX_IMAGES} per post.`,
            `仅添加了前 ${room} 张图片，每篇最多 ${COMPOSER_MAX_IMAGES} 张。`
          )
        );
      }
      setProgress({ done: 0, total: 0 });
      setBusy('');
    },
    [images.length, tr]
  );

  const onPaste = (e) => {
    const f = imageFromPasteEvent(e);
    if (f) {
      e.preventDefault();
      addFiles([f]);
    }
  };

  const makeFirst = (idx) =>
    setImages((prev) => {
      if (idx <= 0 || idx >= prev.length) return prev;
      const next = prev.slice();
      const [moved] = next.splice(idx, 1);
      next.unshift(moved);
      return next;
    });

  const clearDraft = () => {
    setText('');
    setImages([]);
    setError('');
    setDraftNote(false);
    writeDraft('', []);
  };

  const submit = async (e) => {
    e?.preventDefault?.();
    if (busy) return;
    setError('');
    const content = text.trim();
    const imgs = images.map(safeImageUrl).filter(Boolean);
    if (!content && imgs.length === 0) {
      setError(
        tr(
          'Hãy viết nội dung hoặc thêm ít nhất một ảnh.',
          'Write something or add at least one image.',
          '请输入内容或至少添加一张图片。'
        )
      );
      return;
    }
    setBusy('post');
    const nowIso = new Date().toISOString();
    // Mã bài tạo sẵn trên trình duyệt: biết ngay khóa bài để cuộn tới bài vừa đăng mà không cần đọc lại từ máy chủ.
    const id = newUuid();
    const { error: dbError } = await supabase.from('social_posts').insert({
      id,
      platform: NATIVE_PLATFORM,
      source_url: null,
      title: null,
      content: content || null,
      images: imgs,
      thumbnail_url: imgs[0] || null,
      posted_at: nowIso,
      imported: true,
      updated_at: nowIso,
      // Thành viên / Trưởng ban: bài vào hàng chờ, Ban điều hành duyệt xong mới hiện công khai.
      ...(pendingMode ? { status: 'pending' } : {}),
    });
    if (!aliveRef.current) return;
    setBusy('');
    if (dbError) {
      setError(composerErrorText(dbError, tr));
      return;
    }
    setText('');
    setImages([]);
    setDraftNote(false);
    writeDraft('', []);
    if (onPosted) onPosted({ key: socialPostKey({ id }), platform: NATIVE_PLATFORM, pending: pendingMode });
  };

  const onKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (hasContent) submit();
    }
  };

  const canPost = !busy && hasContent;

  return (
    <form
      onSubmit={submit}
      onPaste={onPaste}
      className="mx-auto max-w-2xl rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex gap-3">
        <Avatar src={clubConfig.logo} name={clubConfig.name} size={40} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <label htmlFor="social-composer-text" className="sr-only">
            {tr('Nội dung bài viết', 'Post text', '帖子内容')}
          </label>
          <textarea
            id="social-composer-text"
            ref={areaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            rows={3}
            maxLength={COMPOSER_MAX_TEXT}
            placeholder={tr(
              `Chia sẻ điều gì đó với mọi người, dưới tên ${clubConfig.name}...`,
              `Share something with everyone, as ${clubConfig.name}...`,
              `以 ${clubConfig.name} 的名义与大家分享点什么...`
            )}
            className="w-full resize-none rounded-2xl bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-800 outline-none ring-1 ring-transparent transition placeholder:text-slate-500 focus:bg-white focus:ring-brand/60"
          />

          {draftNote && (
            <p className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-900">
              <span>{tr('Đã khôi phục bản nháp bạn viết dở lần trước.', 'Restored the draft you were writing last time.', '已恢复你上次未写完的草稿。')}</span>
              <button type="button" onClick={clearDraft} className="inline-flex items-center gap-1 font-bold underline">
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                {tr('Xóa nháp', 'Discard draft', '丢弃草稿')}
              </button>
            </p>
          )}

          {images.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {images.map((src, i) => (
                <div key={`${src}-${i}`} className="relative">
                  <img
                    src={optimizeCloudinaryUrl(src, 'f_auto,q_auto,w_160')}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-20 w-20 rounded-xl border border-slate-200 object-cover"
                  />
                  {i === 0 ? (
                    <span className="absolute bottom-1 left-1 rounded bg-slate-900/75 px-1 text-[9px] font-bold text-white">
                      {tr('Ảnh bìa', 'Cover', '封面')}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => makeFirst(i)}
                      className="absolute bottom-1 left-1 inline-flex items-center gap-0.5 rounded bg-slate-900/75 px-1 text-[9px] font-bold text-white hover:bg-slate-900"
                      title={tr('Đưa lên đầu làm ảnh bìa', 'Move to first as the cover', '移到最前作为封面')}
                      aria-label={tr('Đưa lên đầu làm ảnh bìa', 'Move to first as the cover', '移到最前作为封面')}
                    >
                      <ArrowLeft className="h-2.5 w-2.5" aria-hidden="true" />
                      {tr('Đầu', 'First', '首位')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute -right-1.5 -top-1.5 rounded-full bg-slate-900 p-1 text-white"
                    aria-label={tr('Bỏ ảnh này', 'Remove this image', '移除此图片')}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {busy === 'upload' && progress.total > 0 && (
            <div role="status" aria-live="polite" className="mt-3 rounded-xl bg-slate-50 p-3 text-xs font-semibold text-slate-700">
              <div className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>
                  {tr('Đang tải ảnh lên', 'Uploading images', '正在上传图片')} ({progress.done}/{progress.total})
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }} />
              </div>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={busy !== '' || images.length >= COMPOSER_MAX_IMAGES}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-brand hover:text-brand disabled:opacity-50"
              >
                {busy === 'upload' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
                <span>{tr('Thêm ảnh', 'Add photos', '添加图片')}</span>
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
              <span className="text-[11px] text-slate-500">
                {text.length}/{COMPOSER_MAX_TEXT} · {images.length}/{COMPOSER_MAX_IMAGES} {tr('ảnh', 'photos', '图')}
              </span>
            </div>
            <button
              type="submit"
              disabled={!canPost}
              className="inline-flex items-center gap-1.5 rounded-full bg-orange-700 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-orange-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy === 'post' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {busy === 'post'
                ? tr('Đang đăng...', 'Posting...', '发布中...')
                : pendingMode
                  ? tr('Gửi chờ duyệt', 'Send for approval', '提交审核')
                  : tr('Đăng bài', 'Post', '发布')}
            </button>
          </div>

          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            {tr(
              'Bài hiện công khai ở mục “Tin từ CLB”. Dán ảnh bằng Ctrl+V cũng được, Ctrl+Enter để đăng nhanh. Bản nháp tự lưu trên máy bạn.',
              'The post is public in the “Club news” section. You can also paste images with Ctrl+V, and press Ctrl+Enter to post quickly. Drafts are saved on your device.',
              '帖子将公开显示在“社团动态”栏目。也可用 Ctrl+V 粘贴图片，按 Ctrl+Enter 快速发布。草稿会自动保存在你的设备上。'
            )}
          </p>
          {error && (
            <p role="alert" className="mt-2 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">
              {error}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
