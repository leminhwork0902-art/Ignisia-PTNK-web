import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { isMissingSchemaError } from '../lib/profileApi';
import { supabase } from '../lib/supabaseClient';
import { imageFromPasteEvent, uploadManyImages } from '../lib/socialUpload';
import {
  NATIVE_PLATFORM,
  detectPlatform,
  normalizeSourceUrl,
  safeHttpUrl,
  safeImageUrl,
} from '../lib/socialUtil';

/* ------------------------------------------------------------------ gọi API đọc bài */
export async function callExtract(url) {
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

/* ------------------------------------------------------------------ cửa sổ thêm / sửa bài (quản trị viên) */
const BOOKMARKLET_CODE =
  "javascript:(function(){var t=function(s){var m=document.querySelector('meta[property=\"'+s+'\"]');return m?m.content:''};var im=[].slice.call(document.querySelectorAll('meta[property=\"og:image\"]')).map(function(m){return m.content});var d={url:location.href.split('?')[0],title:'',content:t('og:description'),images:im};try{navigator.clipboard.writeText(JSON.stringify(d));alert('Da sao chep. Quay lai trang Ignisia va dan vao o Dan du lieu.')}catch(e){prompt('Sao chep doan nay:',JSON.stringify(d))}})();";

/** Đổi thời điểm ISO sang giá trị cho ô datetime-local (giờ trên máy người dùng, không phải giờ UTC). */
function toLocalInput(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export default function PostEditorModal({ initial, onClose, onSaved, tr }) {
  // Bài do quản trị viên viết thẳng trên web: không có link gốc, không lấy tự động.
  const isNative = initial?.platform === NATIVE_PLATFORM;
  const [url, setUrl] = useState(initial?.url || '');
  const [platform, setPlatform] = useState(initial?.platform || 'facebook_post');
  const [title, setTitle] = useState(initial?.title || '');
  const [content, setContent] = useState(initial?.content || '');
  const [images, setImages] = useState(initial?.images || []);
  const [postedAt, setPostedAt] = useState(initial?.postedAt ? toLocalInput(initial.postedAt) : '');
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
        setPostedAt(toLocalInput(r.postedAt));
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
    const source = isNative ? null : normalizeSourceUrl(url);
    if (!isNative && !source) {
      setError(tr('Cần một link bài đăng hợp lệ.', 'A valid post link is required.', '需要有效的帖子链接。'));
      return;
    }
    if (isNative && !content.trim() && images.filter(Boolean).length === 0) {
      setError(tr('Bài cần có nội dung hoặc ít nhất một ảnh.', 'The post needs text or at least one image.', '帖子需要有文字或至少一张图片。'));
      return;
    }
    setBusy('save');
    const row = {
      platform: isNative ? NATIVE_PLATFORM : platform,
      source_url: source,
      title: title.trim() || null,
      content: content.trim() || null,
      images: images.filter(Boolean),
      thumbnail_url: images[0] || null,
      posted_at: postedAt ? new Date(postedAt).toISOString() : null,
      imported: isNative ? true : Boolean(content.trim() || images.length),
      updated_at: new Date().toISOString(),
    };
    const q = initial?.dbId
      ? supabase.from('social_posts').update(row).eq('id', initial.dbId)
      : supabase.from('social_posts').insert(row);
    const { error: dbError } = await q;
    setBusy('');
    if (dbError) {
      let text;
      if (dbError.code === '23505') {
        text = tr('Bài này đã có trên web rồi.', 'This post is already on the site.', '该帖子已在网站上。');
      } else if (dbError.code === '23514') {
        text = tr('Bài chưa hợp lệ, hoặc chưa chạy supabase/dot-5.sql.', 'The post is not valid, or supabase/dot-5.sql has not been run.', '帖子无效，或尚未运行 supabase/dot-5.sql。');
      } else if (isMissingSchemaError(dbError)) {
        text = tr('Chưa chạy supabase/social-v2.sql nên chưa lưu được bài.', 'Run supabase/social-v2.sql first to save posts.', '请先运行 supabase/social-v2.sql 才能保存。');
      } else {
        text = tr('Chưa lưu được bài, bạn thử lại nhé.', 'Could not save the post, please try again.', '保存失败，请重试。');
      }
      setError(text);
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
          {!isNative && (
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
          )}

          <div className={`grid gap-3 ${isNative ? '' : 'sm:grid-cols-2'}`}>
            {!isNative && (
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">{tr('Loại', 'Type', '类型')}</label>
                <select value={platform} onChange={(e) => setPlatform(e.target.value)} className={field}>
                  <option value="facebook_post">{tr('Bài viết & ảnh Facebook', 'Facebook post', 'Facebook 帖子')}</option>
                  <option value="facebook_video">{tr('Video Facebook', 'Facebook video', 'Facebook 视频')}</option>
                  <option value="tiktok">TikTok</option>
                </select>
              </div>
            )}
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

          {!isNative && (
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
          )}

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