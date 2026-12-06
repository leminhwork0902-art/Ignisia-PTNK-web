import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import Avatar from './Avatar';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { isMissingSchemaError } from '../lib/profileApi';
import { imageFromPasteEvent, uploadManyImages } from '../lib/socialUpload';
import { supabase } from '../lib/supabaseClient';
import { NATIVE_PLATFORM, safeImageUrl } from '../lib/socialUtil';
import { useTr } from '../lib/tr';

export const COMPOSER_MAX_TEXT = 5000;
export const COMPOSER_MAX_IMAGES = 10;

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
  return tr('Chưa đăng được bài, bạn thử lại nhé.', 'Could not publish the post, please try again.', '发布失败，请重试。');
}

/**
 * Khung viết bài kiểu Facebook cho quản trị viên: chữ + tối đa 10 ảnh (chọn tệp hoặc dán Ctrl+V).
 * Bài được lưu vào bảng social_posts với platform = 'native', hiện ở mục "Tin từ CLB".
 * Quyền đăng do chính sách RLS của Supabase kiểm soát (chỉ is_club_admin), nút ẩn trên giao diện chỉ để gọn.
 */
export default function SocialComposer({ clubConfig, onPosted, focusSignal = 0, pendingMode = false }) {
  const tr = useTr();
  const [text, setText] = useState('');
  const [images, setImages] = useState([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const fileRef = useRef(null);
  const areaRef = useRef(null);

  useEffect(() => {
    if (!focusSignal) return;
    areaRef.current?.focus();
    areaRef.current?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }, [focusSignal]);

  const addFiles = useCallback(
    async (files) => {
      if (!files.length) return;
      setError('');
      setDone('');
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
      const { urls, failed } = await uploadManyImages(picked);
      setImages((prev) => [...prev, ...urls].slice(0, COMPOSER_MAX_IMAGES));
      if (failed) {
        setError(
          tr(
            `${failed} ảnh chưa tải lên được (kiểm tra cấu hình Cloudinary hoặc dung lượng).`,
            `${failed} image(s) could not be uploaded (check Cloudinary settings or file size).`,
            `${failed} 张图片上传失败（请检查 Cloudinary 设置或文件大小）。`
          )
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

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setDone('');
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
    const { error: dbError } = await supabase.from('social_posts').insert({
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
    setBusy('');
    if (dbError) {
      setError(composerErrorText(dbError, tr));
      return;
    }
    setText('');
    setImages([]);
    setDone(
      pendingMode
        ? tr('Đã gửi bài. Ban điều hành sẽ duyệt trước khi bài hiện công khai.', 'Post sent. The Executive Board will review it before it goes public.', '帖子已提交，经执行委员会审核后才会公开。')
        : tr('Đã đăng bài.', 'Post published.', '帖子已发布。')
    );
    if (onPosted) onPosted();
  };

  const canPost = !busy && (text.trim().length > 0 || images.length > 0);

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
            rows={3}
            maxLength={COMPOSER_MAX_TEXT}
            placeholder={tr(
              `Chia sẻ điều gì đó với mọi người, dưới tên ${clubConfig.name}...`,
              `Share something with everyone, as ${clubConfig.name}...`,
              `以 ${clubConfig.name} 的名义与大家分享点什么...`
            )}
            className="w-full resize-y rounded-2xl bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-800 outline-none ring-1 ring-transparent transition placeholder:text-slate-400 focus:bg-white focus:ring-[#FF6B2C]/60"
          />

          {images.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {images.map((src, i) => (
                <div key={`${src}-${i}`} className="relative">
                  <img
                    src={optimizeCloudinaryUrl(src, 'f_auto,q_auto,w_160')}
                    alt=""
                    className="h-20 w-20 rounded-xl border border-slate-200 object-cover"
                  />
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

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={busy !== '' || images.length >= COMPOSER_MAX_IMAGES}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-[#FF6B2C] hover:text-[#FF6B2C] disabled:opacity-50"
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
              <span className="text-[11px] text-slate-400">
                {text.length}/{COMPOSER_MAX_TEXT}
              </span>
            </div>
            <button
              type="submit"
              disabled={!canPost}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FF6B2C] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#e85a1d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy === 'post' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {pendingMode ? tr('Gửi chờ duyệt', 'Send for approval', '提交审核') : tr('Đăng bài', 'Post', '发布')}
            </button>
          </div>

          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
            {tr(
              'Bài hiện công khai ở mục “Tin từ CLB”. Dán ảnh bằng Ctrl+V cũng được.',
              'The post is public in the “Club news” section. You can also paste images with Ctrl+V.',
              '帖子将公开显示在“社团动态”栏目。也可用 Ctrl+V 粘贴图片。'
            )}
          </p>
          {done && <p className="mt-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">{done}</p>}
          {error && <p className="mt-2 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">{error}</p>}
        </div>
      </div>
    </form>
  );
}
