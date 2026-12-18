import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BadgeCheck, ImagePlus, Loader2, MessageCircle, Send, Trash2, X } from 'lucide-react';
import Avatar from './Avatar';
import HeartButton from './HeartButton';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  requestLogin,
  setCommentCount,
  useCommentCount,
  useEngagementUser,
} from '../lib/engagement';
import { useMemberBadges } from '../lib/clubApi';
import { confirmDialog, noticeDialog } from '../lib/dialog';
import { deleteConfirmed } from '../lib/dbGuard';
import { getMyProfileOnce, goToProfile, isMissingSchemaError } from '../lib/profileApi';
import { imageFromPasteEvent, uploadOneImage } from '../lib/socialUpload';
import { safeImageUrl } from '../lib/socialUtil';
import { optimizeCloudinaryUrl } from '../lib/cloudinary';
import { timeAgo, useTr } from '../lib/tr';

const MAX_LEN = 2000;
const COLUMNS =
  'id, target_type, target_id, parent_id, user_id, author_name, author_avatar, author_username, body, image_url, created_at, edited_at';

/** Nhãn "N bình luận" dùng ở thanh tương tác. legacyCount là số bình luận cũ lưu dạng JSON (bảng tin nội bộ). */
export function CommentCountLabel({ type, id, legacyCount = 0 }) {
  const tr = useTr();
  const n = useCommentCount(type, id) + (Number(legacyCount) || 0);
  return <span>{tr(`${n} bình luận`, n === 1 ? '1 comment' : `${n} comments`, `${n} 条评论`)}</span>;
}

function errorText(err, tr) {
  const msg = String(err?.message || err || '');
  if (msg.includes('rate_limited')) {
    return tr(
      'Bạn bình luận hơi nhanh, đợi một phút rồi gửi tiếp nhé.',
      'You are commenting a bit fast. Wait a minute and try again.',
      '评论太频繁了，请等一分钟再试。'
    );
  }
  if (isMissingSchemaError(err)) {
    return tr(
      'Bình luận chưa được bật. Ban Dev cần chạy supabase/social-v2.sql.',
      'Comments are not enabled yet. The web team needs to run supabase/social-v2.sql.',
      '评论功能尚未启用，需要网站组运行 supabase/social-v2.sql。'
    );
  }
  if (/row-level security|permission/i.test(msg)) {
    return tr('Bạn chưa có quyền bình luận ở đây.', 'You do not have permission to comment here.', '您没有在此评论的权限。');
  }
  return tr('Chưa gửi được, bạn thử lại nhé.', 'Could not send, please try again.', '发送失败，请重试。');
}

function Composer({ user, tr, placeholder, autoFocus, onSubmit, onCancel, compact }) {
  const [text, setText] = useState('');
  const [image, setImage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState('');
  const fileRef = useRef(null);
  const boxRef = useRef(null);

  useEffect(() => {
    if (autoFocus && boxRef.current) boxRef.current.focus();
  }, [autoFocus]);

  const attach = useCallback(
    async (file) => {
      if (!file) return;
      setErr('');
      setUploading(true);
      try {
        setImage(await uploadOneImage(file));
      } catch (e) {
        setErr(e?.message || tr('Không tải được ảnh.', 'Could not upload the image.', '图片上传失败。'));
      } finally {
        setUploading(false);
      }
    },
    [tr]
  );

  const onPaste = (e) => {
    const file = imageFromPasteEvent(e);
    if (file) {
      e.preventDefault();
      attach(file);
    }
  };

  const send = async () => {
    const body = text.trim();
    if ((!body && !image) || sending || uploading) return;
    setSending(true);
    setErr('');
    try {
      await onSubmit({ body: body || '📷', imageUrl: image });
      setText('');
      setImage('');
    } catch (e) {
      setErr(errorText(e, tr));
    } finally {
      setSending(false);
    }
  };

  if (!user) {
    return (
      <button
        type="button"
        onClick={() => requestLogin('login')}
        className="w-full rounded-full border border-dashed border-slate-300 bg-slate-50 px-4 py-2.5 text-left text-xs font-semibold text-slate-500 transition hover:border-brand hover:text-brand"
      >
        {tr('Đăng nhập để bình luận', 'Sign in to comment', '登录后评论')}
      </button>
    );
  }

  return (
    <div className="flex items-start gap-2.5">
      <Avatar src={user.avatarUrl} name={user.fullName} size={compact ? 28 : 34} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 focus-within:border-brand focus-within:bg-white">
          <textarea
            ref={boxRef}
            value={text}
            maxLength={MAX_LEN}
            rows={1}
            placeholder={placeholder}
            onChange={(e) => {
              setText(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
            }}
            onPaste={onPaste}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
            className="block w-full resize-none bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500"
          />
          {image && (
            <div className="relative mt-2 inline-block">
              <img
                src={optimizeCloudinaryUrl(image, 'f_auto,q_auto,w_320')}
                alt=""
                className="max-h-32 rounded-xl border border-slate-200 object-cover"
              />
              <button
                type="button"
                onClick={() => setImage('')}
                className="absolute -right-2 -top-2 rounded-full bg-slate-900 p-1 text-white shadow"
                aria-label={tr('Gỡ ảnh', 'Remove image', '移除图片')}
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
          <div className="mt-1 flex items-center justify-between">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                title={tr('Đính kèm ảnh (hoặc dán bằng Ctrl+V)', 'Attach an image (or paste with Ctrl+V)', '添加图片（或按 Ctrl+V 粘贴）')}
                className="rounded-full p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-brand disabled:opacity-50"
              >
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  attach(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="rounded-full px-2 py-1 text-[11px] font-bold text-slate-500 hover:bg-slate-100"
                >
                  {tr('Hủy', 'Cancel', '取消')}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={send}
              disabled={sending || uploading || (!text.trim() && !image)}
              className="rounded-full bg-orange-700 p-1.5 text-white transition hover:bg-orange-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              title={tr('Gửi bình luận', 'Send comment', '发送评论')}
              aria-label={tr('Gửi bình luận', 'Send comment', '发送评论')}
            >
              {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
        {err && <p className="mt-1 px-2 text-[11px] font-semibold text-red-600">{err}</p>}
      </div>
    </div>
  );
}

/** Nhãn nhỏ cạnh tên: thành viên CLB (kèm ban) hoặc Ban điều hành. */
function MemberBadge({ badge, tr }) {
  if (!badge) return null;
  const text = badge.isAdmin
    ? tr('Ban điều hành', 'Executive Board', '执行委员会')
    : badge.department
      ? tr(`Thành viên CLB • ${badge.department}`, `Club member • ${badge.department}`, `社团成员 • ${badge.department}`)
      : tr('Thành viên CLB', 'Club member', '社团成员');
  return (
    <span
      data-testid="member-badge"
      className="ml-1.5 inline-flex items-center gap-0.5 rounded-full bg-orange-100 px-1.5 py-px align-middle text-[10px] font-bold text-orange-700"
    >
      <BadgeCheck className="h-3 w-3" aria-hidden="true" />
      {text}
    </span>
  );
}

function CommentItem({ c, user, tr, isReply, onReply, onDelete, onEdit, compact, badge }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(c.body);
  const [busy, setBusy] = useState(false);
  const mine = user && c.user_id === user.id;
  const canDelete = mine || (user && user.isAdmin);
  const img = safeImageUrl(c.image_url);

  const save = async () => {
    const body = draft.trim();
    if (!body || busy) return;
    setBusy(true);
    try {
      await onEdit(c, body);
      setEditing(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-start gap-2.5">
      <Avatar
        src={c.author_avatar}
        name={c.author_name}
        size={isReply || compact ? 26 : 34}
        className="mt-0.5"
        onClick={c.author_username ? () => goToProfile(c.author_username) : undefined}
        label={tr('Xem trang cá nhân', 'View profile', '查看个人主页')}
      />
      <div className="min-w-0 flex-1">
        {editing ? (
          <div className="rounded-2xl border border-brand bg-white px-3 py-2">
            <textarea
              value={draft}
              maxLength={MAX_LEN}
              rows={2}
              onChange={(e) => setDraft(e.target.value)}
              className="block w-full resize-none bg-transparent text-sm outline-none"
            />
            <div className="mt-1 flex justify-end gap-2 text-[11px] font-bold">
              <button type="button" onClick={() => setEditing(false)} className="text-slate-500 hover:text-slate-800">
                {tr('Hủy', 'Cancel', '取消')}
              </button>
              <button type="button" onClick={save} disabled={busy} className="text-brand hover:underline">
                {tr('Lưu', 'Save', '保存')}
              </button>
            </div>
          </div>
        ) : (
          <div className="inline-block max-w-full rounded-2xl bg-slate-100 px-3.5 py-2">
            {c.author_username ? (
              <button
                type="button"
                onClick={() => goToProfile(c.author_username)}
                className="text-xs font-extrabold text-slate-900 hover:underline"
              >
                {c.author_name}
              </button>
            ) : (
              <span className="text-xs font-extrabold text-slate-900">{c.author_name}</span>
            )}
            <MemberBadge badge={badge} tr={tr} />
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800">{c.body}</p>
          </div>
        )}
        {img && !editing && (
          <a href={img} target="_blank" rel="noopener noreferrer" aria-label="Xem ảnh" className="mt-1.5 block">
            <img
              src={optimizeCloudinaryUrl(img, 'f_auto,q_auto,w_480')}
              alt=""
              loading="lazy"
              className="max-h-56 max-w-full rounded-2xl border border-slate-200 object-cover"
            />
          </a>
        )}
        {!editing && (
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 px-1.5 text-[11px] text-slate-500">
            <HeartButton type="comment" id={c.id} variant="text" />
            <button type="button" onClick={() => onReply(c)} className="font-bold hover:text-brand">
              {tr('Phản hồi', 'Reply', '回复')}
            </button>
            <span>{timeAgo(c.created_at, tr)}</span>
            {c.edited_at && <span>{tr('· đã chỉnh sửa', '· edited', '· 已编辑')}</span>}
            {mine && (
              <button
                type="button"
                onClick={() => {
                  setDraft(c.body);
                  setEditing(true);
                }}
                className="font-bold hover:text-brand"
              >
                {tr('Sửa', 'Edit', '编辑')}
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => onDelete(c)}
                className="inline-flex items-center gap-0.5 font-bold hover:text-red-600"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                {tr('Xóa', 'Delete', '删除')}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Bình luận kiểu Facebook: bình luận gốc, phản hồi 1 cấp, thả tim từng bình luận, kèm ảnh (dán Ctrl+V được), cập nhật trực tiếp.
 * targetType: 'campaign' | 'social_post' | 'internal_post'
 */
export default function CommentThread({
  targetType,
  targetId,
  compact = false,
  legacyComments = [],
  className = '',
}) {
  const tr = useTr();
  const user = useEngagementUser();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [visible, setVisible] = useState(compact ? 3 : 5);
  const tid = String(targetId ?? '');

  const upsertRow = useCallback((row) => {
    setRows((prev) => {
      const idx = prev.findIndex((r) => r.id === row.id);
      if (idx === -1) {
        return [...prev, row].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      }
      const next = prev.slice();
      next[idx] = { ...prev[idx], ...row };
      return next;
    });
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !tid) {
      setLoading(false);
      return undefined;
    }
    let alive = true;
    setLoading(true);
    setLoadError('');
    setRows([]);
    setVisible(compact ? 3 : 5);
    supabase
      .from('comments')
      .select(COLUMNS)
      .eq('target_type', targetType)
      .eq('target_id', tid)
      .order('created_at', { ascending: true })
      .limit(500)
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) {
          setLoadError(errorText(error, tr));
        } else {
          setRows(data || []);
          setCommentCount(targetType, tid, (data || []).length);
        }
        setLoading(false);
      });

    const channel = supabase
      .channel(`comments:${targetType}:${tid}:${Math.random().toString(36).slice(2, 7)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'comments', filter: `target_id=eq.${tid}` },
        (payload) => {
          if (!alive) return;
          if (payload.eventType === 'DELETE') {
            const id = payload.old?.id;
            if (id) setRows((prev) => prev.filter((r) => r.id !== id && r.parent_id !== id));
          } else if (payload.new?.target_type === targetType) {
            upsertRow(payload.new);
          }
        }
      )
      .subscribe();

    return () => {
      alive = false;
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetType, tid]);

  useEffect(() => {
    if (!loading) setCommentCount(targetType, tid, rows.length);
  }, [rows.length, loading, targetType, tid]);

  const { roots, repliesOf } = useMemo(() => {
    const map = new Map();
    const top = [];
    rows.forEach((r) => {
      if (r.parent_id) {
        if (!map.has(r.parent_id)) map.set(r.parent_id, []);
        map.get(r.parent_id).push(r);
      } else {
        top.push(r);
      }
    });
    return { roots: top, repliesOf: map };
  }, [rows]);

  const submit = async ({ body, imageUrl }, parent) => {
    if (!user) {
      requestLogin('login');
      throw new Error('not_authenticated');
    }
    const prof = await getMyProfileOnce(user.id);
    const payload = {
      target_type: targetType,
      target_id: tid,
      parent_id: parent ? parent.id : null,
      user_id: user.id,
      author_name: prof?.display_name || user.fullName || 'Thành viên',
      author_avatar: prof?.avatar_url || user.avatarUrl || null,
      author_username: prof?.username || null,
      body,
      image_url: imageUrl || null,
    };
    const { data, error } = await supabase.from('comments').insert(payload).select(COLUMNS).single();
    if (error) throw error;
    upsertRow(data);
    setReplyTo(null);
    if (!parent) setVisible((v) => Math.max(v, roots.length + 1));
  };

  const remove = async (c) => {
    const ok = await confirmDialog({
      title: tr('Xóa bình luận này?', 'Delete this comment?', '删除这条评论？'),
      confirmLabel: tr('Xóa', 'Delete', '删除'),
      tone: 'danger',
    });
    if (!ok) return;
    try {
      // Chỉ bỏ bình luận khỏi màn hình sau khi máy chủ xác nhận đã xóa (RLS chặn thì trả 0 dòng mà không báo lỗi).
      await deleteConfirmed(supabase, 'comments', c.id);
      setRows((prev) => prev.filter((r) => r.id !== c.id && r.parent_id !== c.id));
    } catch {
      noticeDialog({
        message: tr(
          'Chưa xóa được bình luận. Máy chủ không nhận thay đổi này, bạn đăng nhập lại rồi thử lại nhé.',
          'Could not delete the comment. The server did not accept the change, so sign in again and retry.',
          '无法删除评论。服务器未接受该更改，请重新登录后再试。'
        ),
        tone: 'warning',
      });
    }
  };

  const edit = async (c, body) => {
    const { data, error } = await supabase
      .from('comments')
      .update({ body })
      .eq('id', c.id)
      .select(COLUMNS)
      .single();
    if (error) throw error;
    upsertRow(data);
  };

  const badges = useMemberBadges(rows.map((r) => r.user_id));
  const hidden = Math.max(0, roots.length - visible);
  const shown = hidden > 0 ? roots.slice(roots.length - visible) : roots;
  const legacy = Array.isArray(legacyComments) ? legacyComments : [];

  return (
    <div className={`space-y-3 ${className}`}>
      {!compact && (
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
          <MessageCircle className="h-4 w-4 text-brand" aria-hidden="true" />
          <CommentCountLabel type={targetType} id={tid} legacyCount={legacy.length} />
        </h3>
      )}

      {legacy.length > 0 && (
        <div className="space-y-1.5 border-b border-slate-100 pb-2">
          {legacy.map((cmt) => (
            <div key={cmt.id} className="rounded-2xl bg-slate-50 px-3 py-1.5 text-xs">
              <span className="font-extrabold text-slate-800">{cmt.author}: </span>
              <span className="text-slate-600">{cmt.text}</span>
              <span className="ml-1.5 text-[10px] text-slate-500">{cmt.createdAt}</span>
            </div>
          ))}
        </div>
      )}

      {loading && (
        <p className="flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          {tr('Đang tải bình luận...', 'Loading comments...', '正在加载评论...')}
        </p>
      )}
      {loadError && <p className="text-xs font-semibold text-red-600">{loadError}</p>}

      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setVisible((v) => v + 10)}
          className="text-xs font-bold text-slate-500 hover:text-brand"
        >
          {tr(
            `Xem ${Math.min(10, hidden)} bình luận trước đó`,
            `View ${Math.min(10, hidden)} earlier comments`,
            `查看之前的 ${Math.min(10, hidden)} 条评论`
          )}
        </button>
      )}

      <div className="space-y-3">
        {shown.map((c) => {
          const kids = repliesOf.get(c.id) || [];
          return (
            <div key={c.id} className="space-y-2">
              <CommentItem
                c={c}
                user={user}
                tr={tr}
                badge={badges[c.user_id]}
                compact={compact}
                onReply={(target) => setReplyTo({ parent: c, mention: target.author_name })}
                onDelete={remove}
                onEdit={edit}
              />
              {kids.length > 0 && (
                <div className="ml-9 space-y-2 border-l-2 border-slate-100 pl-3">
                  {kids.map((k) => (
                    <CommentItem
                      key={k.id}
                      c={k}
                      user={user}
                      tr={tr}
                      isReply
                      badge={badges[k.user_id]}
                      compact={compact}
                      onReply={(target) => setReplyTo({ parent: c, mention: target.author_name })}
                      onDelete={remove}
                      onEdit={edit}
                    />
                  ))}
                </div>
              )}
              {replyTo && replyTo.parent.id === c.id && (
                <div className="ml-9 pl-3">
                  <Composer
                    user={user}
                    tr={tr}
                    compact
                    autoFocus
                    placeholder={tr(`Phản hồi ${replyTo.mention}...`, `Reply to ${replyTo.mention}...`, `回复 ${replyTo.mention}...`)}
                    onCancel={() => setReplyTo(null)}
                    onSubmit={(payload) => submit(payload, c)}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!loading && roots.length === 0 && legacy.length === 0 && !loadError && (
        <p className="text-xs text-slate-500">
          {tr('Chưa có bình luận nào. Bạn là người đầu tiên nhé!', 'No comments yet. Be the first!', '还没有评论，来抢沙发吧！')}
        </p>
      )}

      <Composer
        user={user}
        tr={tr}
        compact={compact}
        placeholder={tr('Viết bình luận...', 'Write a comment...', '写下你的评论...')}
        onSubmit={(payload) => submit(payload, null)}
      />
    </div>
  );
}
