import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Loader2, Plus, Trash2, X } from 'lucide-react';
import { isCloudinaryConfigured, optimizeCloudinaryUrl, uploadErrorMessage } from '../lib/cloudinary';
import { downloadCsv } from '../lib/csv';
import { commentAgo } from '../lib/commentTime';
import { confirmDialog } from '../lib/dialog';
import { isMissingSchemaError } from '../lib/profileApi';
import { supabase } from '../lib/supabaseClient';
import { diagnoseDeniedWrite } from '../lib/writeDenied';
import { MAX_IMAGE_DESCRIPTION, cleanImageDescription } from '../lib/imageDescription';
import Avatar from './Avatar';
import { imageFromPasteEvent, POST_IMAGE_OPTS, rehostImages, uploadManyImages } from '../lib/socialUpload';
import {
  BOOKMARKLET_CODE,
  MAX_IMPORT_IMAGES,
  MAX_IMPORT_TEXT,
  MAX_IMPORT_TITLE,
  cleanComments,
  commentsCsvRows,
  commentsForStorage,
  describeImport,
  extractImageUrls,
  isTemporaryImageUrl,
  parseImportPayload,
} from '../lib/socialImport';
import {
  NATIVE_PLATFORM,
  detectPlatform,
  newUuid,
  normalizeSourceUrl,
  safeHttpUrl,
  socialPostKey,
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

/** Đổi thời điểm ISO sang giá trị cho ô datetime-local (giờ trên máy người dùng, không phải giờ UTC). */
function toLocalInput(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Câu báo khi lệnh sửa trả về 0 dòng, theo nguyên nhân do diagnoseDeniedWrite đoán được. */
export function deniedWriteText(why, tr) {
  const kind = why && why.kind;
  const email = why && why.email ? why.email : '';
  if (kind === 'no_session') {
    return tr(
      'Phiên đăng nhập đã hết hạn. Hãy mở web ở thẻ mới, đăng nhập lại rồi quay lại bấm Lưu bài (đừng tải lại thẻ này để khỏi mất nội dung đang sửa).',
      'Your sign-in has expired. Open the site in a new tab, sign in again, then come back and press Save (do not reload this tab, or you will lose what you typed).',
      '登录已过期。请在新标签页打开网站并重新登录，然后回到这里点击保存（不要刷新此页，以免丢失已输入的内容）。'
    );
  }
  if (kind === 'needs_aal2') {
    return tr(
      'Phiên đăng nhập này chưa nhập mã xác thực 2 bước (TOTP) nên máy chủ chưa cho sửa. Hãy mở web ở thẻ mới, đăng xuất, đăng nhập lại và nhập mã, rồi quay lại bấm Lưu bài.',
      'This session has not entered the two-step (TOTP) code, so the server will not allow edits. Open the site in a new tab, sign out, sign in again and enter the code, then come back and press Save.',
      '此登录会话尚未输入两步验证（TOTP）代码，服务器暂不允许编辑。请在新标签页退出并重新登录、输入验证码，然后回到这里点击保存。'
    );
  }
  if (kind === 'row_missing') {
    return tr(
      'Bài này không còn trên máy chủ (có thể đã bị xóa ở nơi khác). Hãy tải lại trang để xem danh sách mới nhất.',
      'This post is no longer on the server (it may have been deleted elsewhere). Reload the page to see the latest list.',
      '此帖子已不在服务器上（可能已在别处被删除）。请刷新页面查看最新列表。'
    );
  }
  if (kind === 'not_admin') {
    return tr(
      `Máy chủ không cho tài khoản ${email || 'này'} sửa bài này: tài khoản chưa có trong danh sách Quản trị viên trên máy chủ (hoặc máy chủ đang yêu cầu xác thực 2 bước TOTP). Hãy đăng nhập đúng tài khoản Quản trị viên.`,
      `The server does not let ${email || 'this account'} edit this post: the account is not on the server's administrator list (or the server requires two-step TOTP sign-in). Sign in with an administrator account.`,
      `服务器不允许${email ? ` ${email} ` : '此账号'}编辑此帖子：该账号不在服务器的管理员名单中（或服务器要求两步 TOTP 验证）。请使用管理员账号登录。`
    );
  }
  return tr(
    'Không sửa được bài này: bài đã bị xóa hoặc tài khoản không có quyền. Hãy tải lại trang rồi thử lại.',
    'Could not edit this post: it was deleted or your account has no permission. Reload the page and try again.',
    '无法编辑此帖子：已被删除或账号无权限。请刷新页面后重试。'
  );
}

function saveErrorText(dbError, tr) {
  const dbMsg = String(dbError?.message || '');
  if (/social_posts_fb_comments_check/.test(dbMsg)) {
    return tr(
      'Bình luận quá nhiều hoặc quá nặng (tối đa 500 bình luận). Hãy xóa bớt bình luận rồi lưu lại.',
      'Too many or too large comments (at most 500). Remove some comments and save again.',
      '评论过多或过大（最多 500 条）。请删除一些评论后再保存。'
    );
  }
  if (/image_description/.test(dbMsg)) {
    return tr(
      'Chưa chạy supabase/dot-9.sql trên Supabase nên chưa lưu được mô tả ảnh. Chạy file đó (Supabase > SQL Editor > Run) rồi bấm Lưu bài lại. Hoặc xóa chữ ở ô “Mô tả ảnh” để lưu bài không kèm mô tả.',
      'supabase/dot-9.sql has not been run, so image descriptions cannot be saved. Run it (Supabase > SQL Editor > Run) and press Save again. Or clear the “Image description” box to save the post without one.',
      '尚未在 Supabase 运行 supabase/dot-9.sql，无法保存图片说明。请运行该文件（Supabase > SQL Editor > Run）后再点击保存，或清空“图片说明”框以不带说明保存。'
    );
  }
  if (/fb_comments/.test(dbMsg)) {
    return tr(
      'Chưa chạy supabase/dot-8.sql trên Supabase nên chưa lưu được bình luận Facebook. Chạy file đó (Supabase > SQL Editor > Run) rồi bấm Lưu bài lại. Hoặc bấm “Xóa tất cả” ở khung bình luận để lưu bài không kèm bình luận.',
      'supabase/dot-8.sql has not been run, so Facebook comments cannot be saved. Run it (Supabase > SQL Editor > Run) and press Save again. Or press “Remove all” in the comments box to save the post without comments.',
      '尚未在 Supabase 运行 supabase/dot-8.sql，无法保存 Facebook 评论。请运行该文件（Supabase > SQL Editor > Run）后再点击保存，或在评论框点击“全部移除”以不带评论保存。'
    );
  }
  if (dbError?.code === '23514') {
    return tr('Bài chưa hợp lệ (quá dài hoặc quá nhiều ảnh), hoặc chưa chạy supabase/dot-5.sql.', 'The post is not valid (too long or too many images), or supabase/dot-5.sql has not been run.', '帖子无效（过长或图片过多），或尚未运行 supabase/dot-5.sql。');
  }
  if (isMissingSchemaError(dbError)) {
    return tr('Chưa chạy supabase/social-v2.sql nên chưa lưu được bài.', 'Run supabase/social-v2.sql first to save posts.', '请先运行 supabase/social-v2.sql 才能保存。');
  }
  if (dbError?.code === '42501' || /row-level security|permission denied/i.test(String(dbError?.message || ''))) {
    return tr('Tài khoản của bạn chưa có quyền lưu bài này (cần là quản trị viên). Hãy đăng nhập lại.', 'Your account is not allowed to save this post (admin only). Please sign in again.', '你的账号无权保存此帖子（需要管理员）。请重新登录。');
  }
  return tr('Chưa lưu được bài, bạn thử lại nhé.', 'Could not save the post, please try again.', '保存失败，请重试。');
}

/* ------------------------------------------------------------------ cửa sổ thêm / sửa bài (quản trị viên) */
export default function PostEditorModal({ initial, onClose, onSaved, tr }) {
  // Bài do quản trị viên viết thẳng trên web: không có link gốc, không lấy tự động.
  const isNative = initial?.platform === NATIVE_PLATFORM;
  const startUrl = initial?.url || '';
  const startPlatform = initial?.platform || 'facebook_post';
  const startTitle = initial?.title || '';
  const startContent = initial?.content || '';
  const startImages = useMemo(() => (Array.isArray(initial?.images) ? initial.images.filter(Boolean) : []), [initial]);
  const startPostedAt = initial?.postedAt ? toLocalInput(initial.postedAt) : '';
  const startFbComments = useMemo(() => (isNative ? [] : cleanComments(initial?.fbComments)), [initial, isNative]);
  const startImageDescription = cleanImageDescription(initial?.imageDescription);

  const [url, setUrl] = useState(startUrl);
  const [platform, setPlatform] = useState(startPlatform);
  const [title, setTitle] = useState(startTitle);
  const [content, setContent] = useState(startContent);
  const [images, setImages] = useState(startImages);
  const [imageDescription, setImageDescription] = useState(startImageDescription);
  const [postedAt, setPostedAt] = useState(startPostedAt);
  const [busy, setBusy] = useState('');
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [msg, setMsg] = useState('');
  const [fbComments, setFbComments] = useState(startFbComments); // bình luận Facebook sẽ hiện công khai dưới bài (tên, ảnh đại diện, nội dung; không có link sang trang cá nhân)
  const [warn, setWarn] = useState('');
  const [error, setError] = useState('');
  const [duplicateKey, setDuplicateKey] = useState('');
  const [bookmarkText, setBookmarkText] = useState('');
  const [linkText, setLinkText] = useState('');
  const [showCode, setShowCode] = useState(false);
  const fileRef = useRef(null);
  const aliveRef = useRef(true);
  const fillSnap = useRef(null); // chữ và số ảnh ngay sau lần "Điền dữ liệu" gần nhất, để xóa thông báo cũ khi người dùng tự sửa

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  // Thông báo "Đã điền N ký tự chữ và M ảnh" chỉ đúng ngay lúc điền; người dùng tự dán thêm chữ hoặc ảnh thì bỏ thông báo cũ cho khỏi gây hiểu nhầm.
  useEffect(() => {
    const s = fillSnap.current;
    if (s && (content !== s.content || images.length !== s.images)) {
      fillSnap.current = null;
      setMsg('');
    }
  }, [content, images]);

  const dirty =
    url !== startUrl ||
    title !== startTitle ||
    content !== startContent ||
    postedAt !== startPostedAt ||
    cleanImageDescription(imageDescription) !== startImageDescription ||
    images.length !== startImages.length ||
    images.some((x, i) => x !== startImages[i]) ||
    fbComments.length !== startFbComments.length ||
    fbComments.some((c, i) => c !== startFbComments[i]);

  const working = busy !== '';

  // Đóng cửa sổ: nếu đã gõ / dán dở thì hỏi lại, tránh bấm nhầm ra ngoài là mất hết.
  const requestClose = useCallback(async () => {
    if (working) return;
    if (dirty) {
      const ok = await confirmDialog({
        title: tr('Đóng mà chưa lưu?', 'Close without saving?', '不保存就关闭？'),
        message: tr('Nội dung bạn vừa nhập sẽ mất.', 'What you just entered will be lost.', '刚输入的内容将丢失。'),
        confirmLabel: tr('Đóng', 'Close', '关闭'),
        cancelLabel: tr('Quay lại', 'Go back', '返回'),
        tone: 'danger',
      });
      if (!ok) return;
    }
    onClose();
  }, [working, dirty, onClose, tr]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && requestClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [requestClose]);

  useEffect(() => {
    if (!dirty) return undefined;
    const warnLeave = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warnLeave);
    return () => window.removeEventListener('beforeunload', warnLeave);
  }, [dirty]);

  const onUrlChange = (v) => {
    setUrl(v);
    setDuplicateKey('');
    const p = detectPlatform(v);
    if (p) setPlatform(p);
  };

  /** Lưu lại các ảnh có link tạm (Facebook / TikTok) lên Cloudinary để không bị hết hạn. Trả về danh sách mới + số ảnh chưa lưu được. */
  const rehost = useCallback(
    async (list) => {
      const todo = list.filter(isTemporaryImageUrl);
      if (!todo.length) return { urls: list, failed: 0, total: 0, firstError: null };
      if (!isCloudinaryConfigured) {
        return { urls: list, failed: todo.length, total: todo.length, firstError: { code: 'not_configured' } };
      }
      setBusy('rehost');
      setProgress({ done: 0, total: todo.length });
      const r = await rehostImages(list, {
        onProgress: (done, total) => aliveRef.current && setProgress({ done, total }),
      });
      if (aliveRef.current) setProgress({ done: 0, total: 0 });
      return r;
    },
    []
  );

  const tellRehostResult = useCallback(
    (r) => {
      if (!r.total) return;
      if (r.failed) {
        setWarn(
          tr(
            `${r.failed}/${r.total} ảnh Facebook chưa lưu lại được nên có thể hết hạn sau vài ngày. Bạn tải ảnh về máy rồi chọn tệp (hoặc Ctrl+V) để giữ lâu.`,
            `${r.failed}/${r.total} Facebook image(s) could not be saved, so they may stop loading in a few days. Download them and add the files (or Ctrl+V) to keep them.`,
            `${r.failed}/${r.total} 张 Facebook 图片未能保存，几天后可能失效。请下载图片后添加文件（或 Ctrl+V）长期保存。`
          )
        );
      }
    },
    [tr]
  );

  /**
   * Lưu ảnh đại diện (link tạm của Facebook) của người bình luận lên Cloudinary. Mỗi ảnh chỉ tải một lần dù người đó bình luận nhiều lần.
   * Ảnh nào lỗi thì giữ link cũ (hết hạn thì web tự hiện chữ cái đầu của tên). Trả về { list, failed, total, firstError }.
   */
  const rehostAvatars = useCallback(async (list) => {
    const keyOf = (u) => {
      try {
        const x = new URL(u);
        return `${x.host}${x.pathname}`;
      } catch {
        return u;
      }
    };
    const todo = [];
    const index = new Map();
    list.forEach((c) => {
      if (c.avatar && isTemporaryImageUrl(c.avatar) && !index.has(keyOf(c.avatar))) {
        index.set(keyOf(c.avatar), todo.length);
        todo.push(c.avatar);
      }
    });
    if (!todo.length) return { list, failed: 0, total: 0, firstError: null };
    if (!isCloudinaryConfigured) return { list, failed: todo.length, total: todo.length, firstError: { code: 'not_configured' } };
    setBusy('avatars');
    setProgress({ done: 0, total: todo.length });
    const r = await rehostImages(todo, {
      concurrency: 4,
      onProgress: (done, total) => aliveRef.current && setProgress({ done, total }),
    });
    if (aliveRef.current) setProgress({ done: 0, total: 0 });
    const next = list.map((c) => {
      if (!c.avatar || !isTemporaryImageUrl(c.avatar)) return c;
      const fresh = r.urls[index.get(keyOf(c.avatar))];
      return fresh && !isTemporaryImageUrl(fresh) ? { ...c, avatar: fresh } : c;
    });
    return { list: next, failed: r.failed, total: todo.length, firstError: r.firstError };
  }, []);

  const addFiles = useCallback(
    async (files) => {
      if (!files.length) return;
      const room = MAX_IMPORT_IMAGES - images.length;
      if (room <= 0) {
        setError(tr(`Tối đa ${MAX_IMPORT_IMAGES} ảnh cho một bài.`, `At most ${MAX_IMPORT_IMAGES} images per post.`, `每篇帖子最多 ${MAX_IMPORT_IMAGES} 张图片。`));
        return;
      }
      setBusy('upload');
      setError('');
      setProgress({ done: 0, total: Math.min(files.length, room) });
      const { urls, failed, firstError } = await uploadManyImages(
        files.slice(0, room),
        (done, total) => aliveRef.current && setProgress({ done, total }),
        POST_IMAGE_OPTS
      );
      if (!aliveRef.current) return;
      setImages((prev) => [...prev, ...urls].slice(0, MAX_IMPORT_IMAGES));
      if (failed) {
        setError(
          firstError
            ? uploadErrorMessage(firstError, tr)
            : tr(`${failed} ảnh chưa tải lên được.`, `${failed} image(s) could not be uploaded.`, `${failed} 张图片上传失败。`)
        );
      }
      if (files.length > room) {
        setWarn(tr(`Chỉ nhận thêm ${room} ảnh (tối đa ${MAX_IMPORT_IMAGES}).`, `Only ${room} more image(s) were accepted (max ${MAX_IMPORT_IMAGES}).`, `只接收了 ${room} 张（最多 ${MAX_IMPORT_IMAGES} 张）。`));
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

  /** Thêm ảnh theo link, rồi tự lưu lên Cloudinary nếu là link Facebook / TikTok. */
  const addImageLinks = async (list) => {
    if (!list.length) return;
    setError('');
    setWarn('');
    const merged = [...new Set([...images, ...list])].slice(0, MAX_IMPORT_IMAGES);
    setImages(merged);
    const r = await rehost(merged);
    if (!aliveRef.current) return;
    setImages(r.urls);
    tellRehostResult(r);
    setBusy('');
  };

  const autoFill = async () => {
    setError('');
    setMsg('');
    setWarn('');
    if (!safeHttpUrl(url)) {
      setError(tr('Dán link bài Facebook hoặc TikTok trước đã.', 'Paste a Facebook or TikTok link first.', '请先粘贴 Facebook 或 TikTok 链接。'));
      return;
    }
    setBusy('extract');
    try {
      const r = await callExtract(url);
      if (r.platform) setPlatform(r.platform);
      if (r.content && !content) setContent(String(r.content).slice(0, MAX_IMPORT_TEXT));
      if (r.title && !title) setTitle(String(r.title).slice(0, MAX_IMPORT_TITLE));
      if (r.postedAt && !postedAt) setPostedAt(toLocalInput(r.postedAt));
      if (Array.isArray(r.images) && r.images.length) {
        setImages((prev) => [...new Set([...prev, ...r.images])].slice(0, MAX_IMPORT_IMAGES));
      }
      if (r.partial) {
        setWarn(
          tr(
            'Facebook không cho máy chủ đọc bài này (chỉ lấy được một phần). Hãy dùng bookmarklet ở bên dưới: mở bài trên Facebook, bấm dấu trang, rồi dán vào đây để lấy đủ chữ và ảnh.',
            'Facebook did not let the server read this post (only part was found). Use the bookmarklet below: open the post on Facebook, click the bookmark and paste here to get the full text and images.',
            'Facebook 不允许服务器读取此帖子（仅获取到一部分）。请使用下方书签脚本：在 Facebook 打开帖子，点击书签，然后粘贴到这里即可获得完整文字和图片。'
          )
        );
      } else {
        setMsg(
          tr(
            r.reuploaded ? 'Đã lấy nội dung và lưu ảnh lên Cloudinary.' : 'Đã lấy nội dung (ảnh chưa lưu lên Cloudinary).',
            r.reuploaded ? 'Content fetched and images saved to Cloudinary.' : 'Content fetched (images not yet saved to Cloudinary).',
            r.reuploaded ? '已获取内容，图片已保存到 Cloudinary。' : '已获取内容（图片尚未保存到 Cloudinary）。'
          )
        );
      }
    } catch (e) {
      setError(extractErrorText(e, tr));
    } finally {
      setBusy('');
    }
  };

  /** Điền dữ liệu từ bookmarklet (hoặc từ chữ người dùng tự sao chép), rồi tự lưu ảnh lên Cloudinary. */
  const applyBookmarklet = async (rawText) => {
    setError('');
    setMsg('');
    setWarn('');
    const p = parseImportPayload(rawText ?? bookmarkText);
    if (!p.ok) {
      setError(
        p.error === 'bad_json'
          ? tr('Dữ liệu dán vào bị thiếu hoặc bị cắt giữa chừng. Hãy bấm lại dấu trang trên Facebook rồi dán lại toàn bộ.', 'The pasted data is incomplete. Click the bookmark on Facebook again and paste the whole thing.', '粘贴的数据不完整。请在 Facebook 上重新点击书签并粘贴全部内容。')
          : tr('Chưa có dữ liệu để điền.', 'There is nothing to fill in yet.', '还没有可填入的数据。')
      );
      return;
    }
    if (p.url) {
      const plat = detectPlatform(p.url);
      if (plat) {
        setUrl(p.url);
        setPlatform(plat);
        setDuplicateKey('');
      } else {
        setWarn(tr('Link trong dữ liệu không phải Facebook hoặc TikTok nên không được dùng.', 'The link in the data is not Facebook or TikTok, so it was ignored.', '数据中的链接不是 Facebook 或 TikTok，已忽略。'));
      }
    }
    // Có bình luận mới: thay bản cũ. Nhưng nếu lần này lấy được ÍT hơn bản đang có (VD chưa đăng nhập Facebook chỉ thấy 20 / 35) thì giữ bản đầy đủ hơn.
    const incoming = p.comments || [];
    let replaced = false;
    let keptOlder = 0;
    if (incoming.length && !isNative) {
      if (fbComments.length > incoming.length) keptOlder = incoming.length;
      else {
        replaced = true;
        setFbComments(incoming);
      }
    }
    if (p.title && !title) setTitle(p.title);
    if (p.content) setContent(p.content);
    if (p.postedAt && !postedAt) setPostedAt(toLocalInput(p.postedAt));
    setBookmarkText('');
    const merged = [...new Set([...images, ...p.images])].slice(0, MAX_IMPORT_IMAGES);
    setImages(merged);
    const info = describeImport(p);
    if (info.key === 'none') {
      setWarn(tr('Dữ liệu không có chữ hay ảnh nào. Mở bài ở trang riêng rồi bấm lại dấu trang.', 'The data has no text or images. Open the post on its own page and click the bookmark again.', '数据中没有文字或图片。请在帖子单独页面打开后重新点击书签。'));
      return;
    }
    const nc = replaced ? incoming.length : 0;
    setMsg(
      tr(
        `Đã điền ${info.chars} ký tự chữ và ${info.images} ảnh${nc ? `, kèm ${nc} bình luận sẽ hiện dưới bài` : ''}.${info.key === 'no_text' ? ' Chưa thấy chữ, bạn tự dán thêm vào ô Nội dung.' : ''}${info.key === 'no_images' ? ' Chưa thấy ảnh, bạn thêm bằng Ctrl+V hoặc chọn tệp.' : ''}`,
        `Filled ${info.chars} characters and ${info.images} image(s)${nc ? `, plus ${nc} comment(s) to show under the post` : ''}.${info.key === 'no_text' ? ' No text found; paste it into the Post text box.' : ''}${info.key === 'no_images' ? ' No images found; add them with Ctrl+V or choose files.' : ''}`,
        `已填入 ${info.chars} 个字符和 ${info.images} 张图片${nc ? `，另有 ${nc} 条评论将显示在帖子下方` : ''}。${info.key === 'no_text' ? '未找到文字，请粘贴到“帖子内容”框。' : ''}${info.key === 'no_images' ? '未找到图片，请用 Ctrl+V 或选择文件添加。' : ''}`
      )
    );
    const r = await rehost(merged);
    if (!aliveRef.current) return;
    setImages(r.urls);
    tellRehostResult(r);
    const extra = [];
    if (keptOlder) {
      extra.push(
        tr(
          `Lần này chỉ lấy được ${keptOlder} bình luận, ít hơn ${fbComments.length} bình luận đang có nên mình giữ nguyên bản đầy đủ hơn. Muốn thay hẳn, bấm “Xóa tất cả” ở khung bình luận rồi lấy lại.`,
          `This time only ${keptOlder} comment(s) were found, fewer than the ${fbComments.length} already here, so the fuller set was kept. To replace it, press “Remove all” in the comments box and import again.`,
          `这次只获取到 ${keptOlder} 条评论，少于现有的 ${fbComments.length} 条，因此保留了较完整的一份。若要替换，请先在评论框点击“全部移除”再重新导入。`
        )
      );
    }
    if (replaced) {
      const a = await rehostAvatars(incoming);
      if (!aliveRef.current) return;
      setFbComments(a.list);
      if (a.failed) {
        extra.push(
          tr(
            `${a.failed}/${a.total} ảnh đại diện chưa lưu lại được (hết hạn thì web hiện chữ cái đầu của tên). Bấm Lưu bài để thử lại.`,
            `${a.failed}/${a.total} avatar(s) could not be saved (when they expire the site shows the first letter of the name). Press Save post to try again.`,
            `${a.failed}/${a.total} 个头像未能保存（失效后网站会显示姓名首字母）。点击保存帖子可再试一次。`
          )
        );
      }
    }
    if (extra.length) setWarn((w) => [w, ...extra].filter(Boolean).join(' '));
    fillSnap.current = { content: p.content || content, images: r.urls.length };
    setBusy('');
  };

  /** Tải bình luận đã lấy về thành file CSV (mở được bằng Excel / Google Sheets). */
  const downloadComments = () => {
    downloadCsv(
      'binh-luan-facebook.csv',
      [tr('STT', 'No.', '序号'), tr('Người bình luận', 'Commenter', '评论者'), tr('Thời gian', 'Time', '时间'), tr('Nội dung', 'Comment', '内容')],
      commentsCsvRows(fbComments)
    );
  };

  const removeComment = (index) => setFbComments((prev) => prev.filter((_, i) => i !== index));

  const removeAllComments = async () => {
    const ok = await confirmDialog({
      title: tr('Xóa tất cả bình luận?', 'Remove all comments?', '移除所有评论？'),
      message: tr(
        `${fbComments.length} bình luận sẽ không còn hiện dưới bài sau khi bạn bấm Lưu bài.`,
        `${fbComments.length} comment(s) will no longer show under the post once you press Save post.`,
        `点击保存帖子后，${fbComments.length} 条评论将不再显示在帖子下方。`
      ),
      confirmLabel: tr('Xóa tất cả', 'Remove all', '全部移除'),
      cancelLabel: tr('Giữ lại', 'Keep', '保留'),
      tone: 'danger',
    });
    if (ok) setFbComments([]);
  };

  const copyBookmarklet = async () => {
    try {
      await navigator.clipboard.writeText(BOOKMARKLET_CODE);
      setMsg(tr('Đã sao chép mã bookmarklet.', 'Bookmarklet code copied.', '已复制书签代码。'));
    } catch {
      setShowCode(true);
      setWarn(tr('Trình duyệt không cho sao chép tự động. Bấm vào ô mã bên dưới, Ctrl+A rồi Ctrl+C.', 'The browser blocked copying. Click the code box below, press Ctrl+A then Ctrl+C.', '浏览器阻止了自动复制。请点击下方代码框，按 Ctrl+A 再 Ctrl+C。'));
    }
  };

  const save = async (e) => {
    e.preventDefault();
    if (working) return;
    setError('');
    setDuplicateKey('');
    const source = isNative ? null : normalizeSourceUrl(url);
    if (!isNative && !source) {
      setError(tr('Cần một link bài đăng hợp lệ.', 'A valid post link is required.', '需要有效的帖子链接。'));
      return;
    }
    if (isNative && !content.trim() && images.filter(Boolean).length === 0) {
      setError(tr('Bài cần có nội dung hoặc ít nhất một ảnh.', 'The post needs text or at least one image.', '帖子需要有文字或至少一张图片。'));
      return;
    }

    // Ảnh Facebook còn chưa được lưu lại thì lưu nốt trước khi ghi vào cơ sở dữ liệu.
    let finalImages = images.filter(Boolean);
    let stillTemporary = finalImages.filter(isTemporaryImageUrl).length;
    if (stillTemporary && isCloudinaryConfigured) {
      const r = await rehost(finalImages);
      if (!aliveRef.current) return;
      finalImages = r.urls;
      setImages(r.urls);
      stillTemporary = finalImages.filter(isTemporaryImageUrl).length;
    }

    // Ảnh đại diện còn là link tạm của Facebook thì lưu nốt lên Cloudinary (lỗi thì giữ link cũ, web tự hiện chữ cái đầu nếu hết hạn).
    let finalComments = isNative ? [] : fbComments;
    if (finalComments.some((c) => c.avatar && isTemporaryImageUrl(c.avatar)) && isCloudinaryConfigured) {
      const a = await rehostAvatars(finalComments);
      if (!aliveRef.current) return;
      finalComments = a.list;
      setFbComments(a.list);
    }

    setBusy('save');
    const now = new Date().toISOString();
    const hasBody = Boolean(content.trim() || finalImages.length);
    const row = {
      platform: isNative ? NATIVE_PLATFORM : platform,
      source_url: source,
      title: title.trim() || null,
      content: content.trim() || null,
      images: finalImages,
      thumbnail_url: finalImages[0] || null,
      posted_at: postedAt && !Number.isNaN(new Date(postedAt).getTime()) ? new Date(postedAt).toISOString() : null,
      imported: isNative ? true : hasBody,
      updated_at: now,
    };
    // Chỉ ghi cột fb_comments khi có bình luận (hoặc bài đang có bình luận mà bị xóa hết), để bài không có bình luận vẫn lưu được kể cả khi chưa chạy dot-8.sql.
    const storedComments = commentsForStorage(finalComments);
    if (storedComments.length || startFbComments.length) row.fb_comments = storedComments;
    // Tương tự: chỉ ghi image_description khi có mô tả (hoặc bài đang có mô tả mà bị xóa), để bài không có mô tả vẫn lưu được kể cả khi chưa chạy dot-9.sql.
    const savedImageDescription = finalImages.length ? cleanImageDescription(imageDescription) : '';
    if (savedImageDescription || startImageDescription) row.image_description = savedImageDescription || null;

    let dbError = null;
    let savedId = initial?.dbId || '';
    if (initial?.dbId) {
      // .select('id') để biết chắc có dòng nào được sửa (bị chặn quyền hoặc bài đã bị xóa thì trả về rỗng, không báo lỗi).
      const res = await supabase.from('social_posts').update(row).eq('id', initial.dbId).select('id');
      dbError = res.error;
      if (!dbError && (!res.data || res.data.length === 0)) {
        // 0 dòng: đoán nguyên nhân (hết phiên, chưa nhập mã TOTP, bài đã xóa, hay không phải Quản trị viên) để báo đúng việc cần làm.
        const why = await diagnoseDeniedWrite(supabase, { table: 'social_posts', id: initial.dbId });
        if (aliveRef.current) {
          setBusy('');
          setError(deniedWriteText(why, tr));
        }
        return;
      }
    } else {
      savedId = newUuid();
      const res = await supabase.from('social_posts').insert({ id: savedId, ...row });
      dbError = res.error;
    }
    if (!aliveRef.current) return;
    setBusy('');

    if (dbError) {
      if (dbError.code === '23505') {
        setDuplicateKey(socialPostKey({ source_url: source }));
        setError(tr('Link này đã có trên web rồi (không thể thêm hai lần).', 'This link is already on the site (it cannot be added twice).', '该链接已在网站上（不能重复添加）。'));
        return;
      }
      setError(saveErrorText(dbError, tr));
      return;
    }

    onSaved({
      key: socialPostKey({ source_url: source, id: savedId }),
      platform: row.platform,
      empty: !isNative && !hasBody,
      temporaryImages: stillTemporary,
      edited: Boolean(initial?.dbId),
    });
  };

  const field =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-brand';

  const progressLabel =
    busy === 'rehost'
      ? tr('Đang lưu ảnh Facebook lên Cloudinary', 'Saving Facebook images to Cloudinary', '正在把 Facebook 图片保存到 Cloudinary')
      : busy === 'avatars'
        ? tr('Đang lưu ảnh đại diện người bình luận', 'Saving commenters’ avatars', '正在保存评论者头像')
        : busy === 'upload'
          ? tr('Đang tải ảnh lên', 'Uploading images', '正在上传图片')
          : '';

  return (
    <div
      onClick={requestClose}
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
          <button aria-label={tr('Đóng', 'Close', '关闭')} type="button" onClick={requestClose} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100">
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
                  disabled={working}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {busy === 'extract' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {tr('Lấy tự động', 'Auto-fill', '自动获取')}
                </button>
              </div>
            </div>
          )}

          {!isNative && (
            <details className="rounded-2xl border border-orange-200 bg-orange-50/60 p-3 text-xs text-slate-700" open={!initial?.dbId}>
              <summary className="cursor-pointer font-bold text-slate-800">
                {tr('Lấy đủ chữ và ảnh từ Facebook (khuyên dùng): bookmarklet', 'Get the full text and photos from Facebook (recommended): bookmarklet', '获取 Facebook 完整文字和图片（推荐）：书签脚本')}
              </summary>
              <p className="mt-2 leading-relaxed text-slate-600">
                {tr(
                  'Facebook không cho máy chủ đọc bài nên “Lấy tự động” thường chỉ được một phần. Bookmarklet chạy ngay trên trình duyệt của bạn (đã đăng nhập Facebook) nên lấy được đủ chữ và tất cả ảnh. Chỉ cần cài một lần.',
                  'Facebook blocks servers from reading posts, so “Auto-fill” often gets only part of it. The bookmarklet runs in your own browser (signed in to Facebook), so it gets all the text and every photo. Set it up once.',
                  'Facebook 不允许服务器读取帖子，所以“自动获取”往往只能得到一部分。书签脚本在你自己的浏览器（已登录 Facebook）中运行，可获得全部文字和所有图片。只需设置一次。'
                )}
              </p>
              <ol className="mt-2 list-decimal space-y-1 pl-4">
                <li>{tr('Bấm “Sao chép mã”. Trên trình duyệt, tạo một dấu trang mới (Ctrl+D), đặt tên “Lấy bài Ignisia” rồi dán mã vào ô địa chỉ (URL).', 'Click “Copy code”. In your browser create a new bookmark (Ctrl+D), name it “Ignisia grab”, and paste the code as its URL.', '点击“复制代码”。在浏览器新建书签（Ctrl+D），命名为“Ignisia 抓取”，把代码粘贴为网址。')}</li>
                <li>{tr('Mở bài trên Facebook ở trang riêng (bấm vào ngày giờ đăng của bài). Chờ bài hiện đủ rồi bấm dấu trang vừa tạo. Trình duyệt báo “Da lay … ky tu va … anh”.', 'Open the post on its own page on Facebook (click the post date/time). Wait until it is fully shown, then click the bookmark. The browser says how many characters and images it got.', '在 Facebook 单独页面打开帖子（点击发布时间）。等内容完整显示后点击该书签，浏览器会提示获取的字符数和图片数。')}</li>
                <li>{tr('Quay lại đây, bấm vào ô bên dưới và dán (Ctrl+V). Dữ liệu tự điền, ảnh tự lưu lên Cloudinary.', 'Come back here, click the box below and paste (Ctrl+V). The data fills in and images are saved to Cloudinary automatically.', '回到这里，点击下方文本框并粘贴（Ctrl+V）。数据会自动填入，图片自动保存到 Cloudinary。')}</li>
              </ol>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={copyBookmarklet} className="rounded-full bg-slate-900 px-3 py-1.5 font-bold text-white hover:bg-slate-800">
                  {tr('Sao chép mã', 'Copy code', '复制代码')}
                </button>
              </div>
              {showCode && (
                <textarea
                  readOnly
                  value={BOOKMARKLET_CODE}
                  rows={3}
                  onFocus={(e) => e.target.select()}
                  className={`${field} mt-2 font-mono text-[10px]`}
                />
              )}
              <textarea
                value={bookmarkText}
                onChange={(e) => setBookmarkText(e.target.value)}
                onPaste={(e) => {
                  if (imageFromPasteEvent(e)) return;
                  const t = e.clipboardData?.getData('text') || '';
                  if (t.trim()) {
                    e.preventDefault();
                    e.stopPropagation();
                    setBookmarkText(t);
                    applyBookmarklet(t);
                  }
                }}
                rows={3}
                placeholder={tr('Dán dữ liệu từ bookmarklet vào đây (hoặc dán chữ bài đã sao chép)', 'Paste the bookmarklet data here (or paste text you copied from the post)', '在此粘贴书签脚本数据（或粘贴从帖子复制的文字）')}
                className={`${field} mt-2`}
              />
              <button
                type="button"
                onClick={() => applyBookmarklet()}
                disabled={!bookmarkText.trim() || working}
                className="mt-2 rounded-full border border-slate-300 bg-white px-3 py-1.5 font-bold disabled:opacity-50"
              >
                {tr('Điền dữ liệu', 'Fill in', '填入')}
              </button>
            </details>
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
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={MAX_IMPORT_TITLE} className={field} />
          </div>

          <div>
            <div className="mb-1 flex items-end justify-between">
              <label className="block text-xs font-bold text-slate-700">{tr('Nội dung bài', 'Post text', '帖子内容')}</label>
              <span className={`text-[11px] ${content.length > MAX_IMPORT_TEXT - 200 ? 'font-bold text-amber-700' : 'text-slate-400'}`}>
                {content.length}/{MAX_IMPORT_TEXT}
              </span>
            </div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={8}
              maxLength={MAX_IMPORT_TEXT}
              className={field}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {tr(
                `Ảnh (${images.length}/${MAX_IMPORT_IMAGES}) — dán bằng Ctrl+V hoặc chọn tệp`,
                `Images (${images.length}/${MAX_IMPORT_IMAGES}) — paste with Ctrl+V or choose files`,
                `图片（${images.length}/${MAX_IMPORT_IMAGES}）— Ctrl+V 粘贴或选择文件`
              )}
            </label>
            <div className="flex flex-wrap gap-2">
              {images.map((src, i) => (
                <div key={`${src}-${i}`} className="relative">
                  <img
                    src={optimizeCloudinaryUrl(src, 'f_auto,q_auto,w_160')}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className={`h-20 w-20 rounded-xl border object-cover ${isTemporaryImageUrl(src) ? 'border-amber-400' : 'border-slate-200'}`}
                  />
                  {i === 0 && (
                    <span className="absolute bottom-1 left-1 rounded bg-slate-900/75 px-1 text-[9px] font-bold text-white">
                      {tr('Ảnh bìa', 'Cover', '封面')}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute -right-1.5 -top-1.5 rounded-full bg-slate-900 p-1 text-white"
                    aria-label={tr('Xóa ảnh', 'Remove image', '移除图片')}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={working || images.length >= MAX_IMPORT_IMAGES}
                aria-label={tr('Thêm ảnh', 'Add images', '添加图片')}
                className="flex h-20 w-20 items-center justify-center rounded-xl border border-dashed border-slate-300 text-slate-500 hover:border-brand hover:text-brand disabled:opacity-50"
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
            {images.some(isTemporaryImageUrl) && (
              <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-50 p-2 text-[11px] font-semibold text-amber-800">
                <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
                <span>
                  {tr(
                    'Ảnh viền vàng đang là link Facebook, sẽ hết hạn sau vài ngày. Bấm “Lưu bài”, web sẽ tự lưu chúng lên Cloudinary.',
                    'Images with an amber border are Facebook links that expire in a few days. Press “Save post” and the site will save them to Cloudinary.',
                    '黄色边框的图片是 Facebook 链接，几天后会失效。点击“保存帖子”，网站会自动把它们保存到 Cloudinary。'
                  )}
                </span>
              </p>
            )}
            <div className="mt-2 flex gap-2">
              <textarea
                value={linkText}
                onChange={(e) => setLinkText(e.target.value)}
                rows={1}
                placeholder={tr('Hoặc dán link ảnh (https://..., mỗi dòng một link)', 'Or paste image links (https://..., one per line)', '或粘贴图片链接（https://...，每行一个）')}
                className={`${field} resize-y`}
              />
              <button
                type="button"
                disabled={working}
                onClick={() => {
                  const list = extractImageUrls(linkText);
                  if (!list.length) {
                    setError(tr('Không thấy link ảnh https hợp lệ.', 'No valid https image link found.', '未发现有效的 https 图片链接。'));
                    return;
                  }
                  setLinkText('');
                  addImageLinks(list);
                }}
                className="shrink-0 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:border-brand hover:text-brand disabled:opacity-50"
              >
                {tr('Thêm', 'Add', '添加')}
              </button>
            </div>
            {images.length > 0 && (
              <div className="mt-3">
                <label htmlFor="social-image-description" className="mb-1 block text-xs font-bold text-slate-700">
                  {tr('Mô tả ảnh (không bắt buộc)', 'Image description (optional)', '图片说明（可选）')}
                </label>
                <textarea
                  id="social-image-description"
                  value={imageDescription}
                  onChange={(e) => setImageDescription(e.target.value)}
                  rows={2}
                  maxLength={MAX_IMAGE_DESCRIPTION}
                  placeholder={tr(
                    'Ví dụ: Các bạn trong CLB trao áo ấm cho học sinh ở Bình Thuận.',
                    'Example: Club members hand out warm coats to students in Binh Thuan.',
                    '例如：社团成员向平顺的学生发放暖和的外套。'
                  )}
                  className={`${field} resize-y`}
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  {tr(
                    `Một hai câu cho cả bài. Giúp người khiếm thị đọc được ảnh và giúp Bé Lửa trả lời đúng về ảnh. (${imageDescription.length}/${MAX_IMAGE_DESCRIPTION})`,
                    `One or two sentences for the whole post. Helps people who cannot see the images, and helps Little Flame answer questions about them. (${imageDescription.length}/${MAX_IMAGE_DESCRIPTION})`,
                    `整篇帖子写一两句即可。方便视障用户阅读图片，也能帮助小火苗正确回答与图片相关的问题。（${imageDescription.length}/${MAX_IMAGE_DESCRIPTION}）`
                  )}
                </p>
              </div>
            )}
          </div>

          {progressLabel && progress.total > 0 && (
            <div role="status" aria-live="polite" className="rounded-xl bg-slate-50 p-3 text-xs font-semibold text-slate-700">
              <div className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>
                  {progressLabel} ({progress.done}/{progress.total})
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }} />
              </div>
            </div>
          )}

          {msg && (
            <p role="status" className="flex items-start gap-1.5 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="mt-px h-3.5 w-3.5 shrink-0" />
              <span>{msg}</span>
            </p>
          )}
          {warn && (
            <p role="status" className="flex items-start gap-1.5 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900">
              <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
              <span>{warn}</span>
            </p>
          )}
          {!isNative && fbComments.length > 0 && (
            <div data-testid="fb-comments-panel" className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-extrabold text-slate-900">
                  {tr(`Bình luận Facebook hiện dưới bài (${fbComments.length})`, `Facebook comments shown under the post (${fbComments.length})`, `显示在帖子下方的 Facebook 评论（${fbComments.length}）`)}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={downloadComments} className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1.5 font-bold hover:bg-slate-100">
                    <Download className="h-3.5 w-3.5" />
                    {tr('Tải (.csv)', 'Download (.csv)', '下载 (.csv)')}
                  </button>
                  <button
                    type="button"
                    onClick={removeAllComments}
                    disabled={working}
                    className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white px-3 py-1.5 font-bold text-red-600 hover:bg-red-50 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {tr('Xóa tất cả', 'Remove all', '全部移除')}
                  </button>
                </div>
              </div>
              <p className="mt-1.5 text-[11px] font-semibold leading-relaxed text-slate-600">
                {tr(
                  'Ai vào web cũng thấy: tên, ảnh đại diện và nội dung bình luận. Không có link sang trang Facebook của người bình luận. Bấm × để bỏ bình luận không muốn hiện, rồi bấm Lưu bài.',
                  'Everyone who visits the site sees the commenter’s name, avatar and comment. There is no link to the commenter’s Facebook profile. Press × to drop a comment you do not want to show, then press Save post.',
                  '所有访问网站的人都能看到评论者的姓名、头像和评论内容，且没有指向评论者 Facebook 主页的链接。点击 × 可移除不想显示的评论，然后点击保存帖子。'
                )}
              </p>
              <ul className="mt-2 max-h-64 space-y-2 overflow-y-auto pr-1">
                {fbComments.map((c, i) => (
                  <li key={`${i}-${c.name}`} data-testid="fb-comments-row" className="flex items-start gap-2 rounded-lg bg-white p-2">
                    <Avatar src={c.avatar} name={c.name} size={28} className="mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-slate-900">
                        {c.name || tr('Người dùng Facebook', 'Facebook user', 'Facebook 用户')}
                        {commentAgo(c, tr) && <span className="ml-2 font-semibold text-slate-400">{commentAgo(c, tr)}</span>}
                      </p>
                      <p className="line-clamp-3 whitespace-pre-line break-words text-slate-700">{c.text}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeComment(i)}
                      disabled={working}
                      aria-label={tr(`Bỏ bình luận của ${c.name || 'người này'}`, `Remove the comment by ${c.name || 'this person'}`, `移除 ${c.name || '此人'} 的评论`)}
                      className="shrink-0 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600 disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {error && (
            <div role="alert" className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">
              <p>{error}</p>
              {duplicateKey && (
                <button
                  type="button"
                  onClick={() => onSaved({ key: duplicateKey, platform, empty: false, temporaryImages: 0, edited: false, existing: true })}
                  className="mt-2 rounded-full bg-red-600 px-3 py-1.5 text-white hover:bg-red-700"
                >
                  {tr('Mở bài đã có', 'Open the existing post', '打开已有帖子')}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={requestClose} disabled={working} className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-60">
            {tr('Hủy', 'Cancel', '取消')}
          </button>
          <button
            type="submit"
            disabled={working}
            className="inline-flex items-center gap-1.5 rounded-full bg-orange-700 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-orange-800 disabled:opacity-60"
          >
            {working && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {busy === 'save'
              ? tr('Đang lưu...', 'Saving...', '保存中...')
              : tr('Lưu bài', 'Save post', '保存帖子')}
          </button>
        </div>
      </form>
    </div>
  );
}
