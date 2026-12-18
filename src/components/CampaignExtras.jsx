import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Download,
  Link2,
  Loader2,
  LogIn,
  MapPin,
  QrCode,
  Share2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import AddToCalendar from './AddToCalendar';
import { FacebookIcon } from './SocialIcons';
import { qrDataUri } from '../lib/qr';
import { SITE_ORIGIN, toCampaignSlug } from '../lib/site';
import { copyToClipboard, facebookShareHref } from '../lib/socialShare';
import { hasMapPlace } from '../lib/mapPlaces';
import { isValidIsoDate } from '../lib/time';
import { isTentativeTime, parseTimeRanges } from '../lib/workshopStatus';
import { TIER, tierRank } from '../lib/permissions';
import { useEditAccess } from '../lib/editAccess';
import { useTr } from '../lib/tr';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import {
  cancelSignup,
  clubApiErrorMessage,
  confirmSignup,
  fetchCampaignSignups,
  fetchMySignup,
  getSignupCount,
  signupCampaign,
} from '../lib/clubApi';
import { uploadManyImages } from '../lib/socialUpload';
import { confirmDialog, noticeDialog } from '../lib/dialog';

/** Liên kết trực tiếp tới một chiến dịch (dùng tên miền đang mở, lùi về tên miền chính thức khi chạy ngoài trình duyệt). */
export function campaignShareLink(campaign) {
  const origin = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : SITE_ORIGIN;
  return `${origin}/chien-dich/${toCampaignSlug(campaign)}`;
}

/** Sự kiện để thêm vào lịch: workshop có ngày diễn ra thì dùng ngày đó, dự án thì nhắc hạn đóng góp. */
export function campaignCalendarEvent(campaign, tr) {
  const url = campaignShareLink(campaign);
  const place = campaign.eventAddress || campaign.location || '';
  if (isValidIsoDate(campaign.eventDate)) {
    return {
      uid: `campaign-${campaign.id}`,
      title: campaign.title,
      date: campaign.eventDate,
      startTime: campaign.eventTime || '',
      endTime: '',
      location: place,
      description: campaign.summary || '',
      url,
    };
  }
  if (isValidIsoDate(campaign.endDate) && Number(campaign.daysLeft) > 0) {
    return {
      uid: `campaign-deadline-${campaign.id}`,
      title: tr(`Hạn đóng góp: ${campaign.title}`, `Donation deadline: ${campaign.title}`, `捐款截止：${campaign.title}`),
      date: campaign.endDate,
      startTime: '',
      endTime: '',
      location: '',
      description: campaign.summary || '',
      url,
    };
  }
  return null;
}

/**
 * Các ca có thể thêm vào lịch của một chiến dịch: [{ label, event }].
 * "Ca 1: 09:00–11:30 | Ca 2: 14:00–16:30" cho hai mục riêng; giờ ghi "dự kiến" thì đánh dấu tạm và ghi chú trong mô tả.
 */
export function campaignCalendarSessions(campaign, tr) {
  const base = campaignCalendarEvent(campaign, tr);
  if (!base) return [];
  if (!isValidIsoDate(campaign.eventDate)) return [{ label: '', event: base }];
  const tentative = isTentativeTime(campaign.eventTime);
  const note = tentative
    ? tr(
        'Giờ dự kiến, có thể thay đổi. Bạn xem trang chiến dịch để biết thông tin mới nhất.',
        'Times are tentative and may change. Check the campaign page for the latest.',
        '时间为暂定，可能调整，请以项目页面的最新信息为准。'
      )
    : '';
  const description = [campaign.summary, note].filter(Boolean).join('\n\n');
  const ranges = parseTimeRanges(campaign.eventTime);
  if (ranges.length <= 1) {
    const r = ranges[0];
    return [{ label: '', event: { ...base, startTime: r?.startTime || '', endTime: r?.endTime || '', description, tentative } }];
  }
  return ranges.map((r, idx) => {
    const n = idx + 1;
    const span = r.endTime ? `${r.startTime}–${r.endTime}` : r.startTime;
    return {
      label: `${tr(`Ca ${n}`, `Session ${n}`, `第 ${n} 场`)} (${span})`,
      event: {
        ...base,
        uid: `${base.uid}-ca${n}`,
        title: `${campaign.title} (${tr(`Ca ${n}`, `Session ${n}`, `第 ${n} 场`)})`,
        startTime: r.startTime,
        endTime: r.endTime,
        description,
        tentative,
      },
    };
  });
}

/* ------------------------------------------------------------------ chia sẻ + mã QR + thêm vào lịch */
export function CampaignSharePanel({ campaign, onOpenMap }) {
  const tr = useTr();
  const [showQr, setShowQr] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const link = campaignShareLink(campaign);
  const qr = showQr ? qrDataUri(link) : '';
  const calSessions = campaignCalendarSessions(campaign, tr);
  const canNative = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copy = async () => {
    if (await copyToClipboard(link)) {
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2200);
    }
  };
  const nativeShare = async () => {
    try {
      await navigator.share({ title: campaign.title, text: campaign.summary || campaign.title, url: link });
    } catch {
      // người dùng đóng hộp chia sẻ
    }
  };

  const btn =
    'inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-brand';

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5" data-testid="campaign-share">
      <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
        <Share2 className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
        {tr('Chia sẻ chiến dịch này', 'Share this campaign', '分享此项目')}
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <button type="button" onClick={copy} className={btn}>
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Link2 className="h-3.5 w-3.5" />}
          <span>{copied ? tr('Đã chép link', 'Link copied', '链接已复制') : tr('Chép liên kết', 'Copy link', '复制链接')}</span>
        </button>
        <a href={facebookShareHref(link)} target="_blank" rel="noopener noreferrer" className={btn}>
          <FacebookIcon className="h-3.5 w-3.5 text-blue-600" />
          <span>Facebook</span>
        </a>
        {canNative && (
          <button type="button" onClick={nativeShare} className={btn}>
            <Share2 className="h-3.5 w-3.5" />
            <span>{tr('Chia sẻ khác', 'More', '更多')}</span>
          </button>
        )}
        <button type="button" onClick={() => setShowQr((v) => !v)} aria-expanded={showQr} className={btn}>
          <QrCode className="h-3.5 w-3.5" />
          <span>{showQr ? tr('Ẩn mã QR', 'Hide QR', '隐藏二维码') : tr('Mã QR', 'QR code', '二维码')}</span>
        </button>
        {calSessions.length > 0 && <AddToCalendar compact sessions={calSessions} />}
        {onOpenMap && hasMapPlace(campaign, 'campaign') && (
          <button type="button" onClick={() => onOpenMap({ campaignId: campaign.id })} className={btn}>
            <MapPin className="h-3.5 w-3.5 text-brand" />
            <span>{tr('Xem trên bản đồ', 'View on the map', '在地图上查看')}</span>
          </button>
        )}
      </div>
      {showQr && qr && (
        <div className="mt-3 flex flex-col items-center gap-2 rounded-2xl bg-white p-3 sm:flex-row sm:items-center sm:gap-4">
          <img src={qr} alt={tr('Mã QR mở trang chiến dịch', 'QR code that opens the campaign page', '打开项目页面的二维码')} width="148" height="148" className="h-36 w-36 shrink-0" />
          <div className="text-center sm:text-left">
            <p className="text-xs font-bold text-slate-800">
              {tr('Quét để mở trang chiến dịch', 'Scan to open the campaign page', '扫码打开项目页面')}
            </p>
            <p className="mt-0.5 break-all text-[11px] text-slate-500">{link}</p>
            <a
              href={qr}
              download={`ignisia-qr-${toCampaignSlug(campaign) || 'chien-dich'}.svg`}
              className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:border-orange-200 hover:text-brand"
            >
              <Download className="h-3 w-3" aria-hidden="true" />
              {tr('Tải mã QR (.svg)', 'Download QR (.svg)', '下载二维码 (.svg)')}
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ đăng ký hỗ trợ hoạt động */
const STATUS_TEXT = {
  registered: ['Đã đăng ký, chờ Ban điều hành xác nhận', 'Registered, waiting for confirmation', '已报名，等待确认'],
  confirmed: ['Đã được xác nhận tham gia', 'Your participation is confirmed', '已确认参加'],
  declined: ['Ban điều hành chưa nhận đăng ký này', 'This sign-up was not accepted', '本次报名未被接受'],
  cancelled: ['Bạn đã hủy đăng ký', 'You cancelled your sign-up', '你已取消报名'],
};

export function CampaignVolunteerPanel({ campaign, currentUser, tier, isEnded, onOpenLogin }) {
  const tr = useTr();
  const [count, setCount] = useState(null);
  const [mine, setMine] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [list, setList] = useState([]);
  const [showList, setShowList] = useState(false);
  const [points, setPoints] = useState(10);
  const [available, setAvailable] = useState(isSupabaseConfigured);
  const isAdmin = tier === TIER.ADMIN;
  const userId = currentUser?.id;

  const load = useCallback(async () => {
    if (!isSupabaseConfigured || !campaign?.id) return;
    const c = await getSignupCount(campaign.id);
    if (c === null) {
      setAvailable(false); // chưa chạy dot-6.sql: ẩn khối này, website vẫn chạy bình thường
      return;
    }
    setAvailable(true);
    setCount(c);
    if (userId) setMine(await fetchMySignup(campaign.id, userId));
    if (isAdmin) {
      try {
        setList(await fetchCampaignSignups(campaign.id));
      } catch {
        setList([]);
      }
    }
  }, [campaign?.id, userId, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  if (!available || !isSupabaseConfigured) return null;

  const active = mine && (mine.status === 'registered' || mine.status === 'confirmed');
  const fail = (err) => noticeDialog({ message: clubApiErrorMessage(err, tr), tone: 'warning' });

  const doSignup = async () => {
    setBusy(true);
    try {
      await signupCampaign(campaign.id, campaign.title, note.trim());
      setNote('');
      await load();
    } catch (err) {
      await fail(err);
    } finally {
      setBusy(false);
    }
  };
  const doCancel = async () => {
    const ok = await confirmDialog({
      title: tr('Hủy đăng ký?', 'Cancel your sign-up?', '取消报名？'),
      message: tr('Bạn có chắc muốn hủy đăng ký hỗ trợ hoạt động này không?', 'Are you sure you want to cancel your sign-up for this activity?', '确定要取消报名此活动吗？'),
      confirmLabel: tr('Hủy đăng ký', 'Cancel sign-up', '取消报名'),
      tone: 'danger',
    });
    if (!ok) return;
    setBusy(true);
    try {
      await cancelSignup(campaign.id);
      await load();
    } catch (err) {
      await fail(err);
    } finally {
      setBusy(false);
    }
  };
  const doConfirm = async (row, status) => {
    try {
      await confirmSignup(row.id, status, status === 'confirmed' ? points : 0);
      await load();
    } catch (err) {
      await fail(err);
    }
  };

  const statusLabel = mine ? tr(...(STATUS_TEXT[mine.status] || STATUS_TEXT.registered)) : '';

  return (
    <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5" data-testid="campaign-volunteer">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
          {tr('Đăng ký hỗ trợ hoạt động', 'Sign up to help', '报名参与活动')}
        </p>
        {count !== null && (
          <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
            {tr(`${count} bạn đã đăng ký`, `${count} signed up`, `${count} 人已报名`)}
          </span>
        )}
      </div>

      {isEnded ? (
        <p className="mt-2 text-xs text-slate-600">
          {tr('Hoạt động đã diễn ra nên không nhận thêm đăng ký.', 'This activity has taken place, so sign-ups are closed.', '活动已举行，不再接受报名。')}
        </p>
      ) : !currentUser ? (
        <button
          type="button"
          onClick={() => onOpenLogin?.('login')}
          className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
        >
          <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
          {tr('Đăng nhập để đăng ký hỗ trợ', 'Sign in to sign up', '登录后报名')}
        </button>
      ) : active ? (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {statusLabel}
          </p>
          {mine.status === 'registered' && (
            <button
              type="button"
              disabled={busy}
              onClick={doCancel}
              className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {tr('Hủy đăng ký', 'Cancel sign-up', '取消报名')}
            </button>
          )}
        </div>
      ) : (
        <div className="mt-2.5 space-y-2">
          {mine && <p className="text-[11px] font-semibold text-slate-600">{statusLabel}</p>}
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
            rows={2}
            placeholder={tr('Lời nhắn cho Ban tổ chức (không bắt buộc)', 'A note for the organisers (optional)', '给组织者的留言（选填）')}
            className="w-full resize-none rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
          />
          <button
            type="button"
            disabled={busy}
            onClick={doSignup}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />}
            {tr('Đăng ký hỗ trợ', 'Sign up to help', '报名参与')}
          </button>
          <p className="text-[11px] text-slate-500">
            {tr(
              'Sau khi Ban điều hành xác nhận, hoạt động sẽ vào “Lịch sử hoạt động thiện nguyện” trên trang cá nhân của bạn và được cộng điểm.',
              'Once the Executive Board confirms, the activity shows in “Volunteer history” on your profile and earns points.',
              '执行委员会确认后，该活动会出现在你个人主页的“志愿历史”中并获得积分。'
            )}
          </p>
        </div>
      )}

      {isAdmin && (
        <div className="mt-3 border-t border-emerald-200 pt-2.5">
          <button
            type="button"
            onClick={() => setShowList((v) => !v)}
            aria-expanded={showList}
            className="text-[11px] font-extrabold text-emerald-900 underline-offset-2 hover:underline"
          >
            {tr(`Danh sách đăng ký (${list.length})`, `Sign-ups (${list.length})`, `报名名单（${list.length}）`)}
          </button>
          {showList && (
            <div className="mt-2 space-y-1.5">
              <label className="flex items-center gap-2 text-[11px] text-slate-600">
                {tr('Điểm cộng khi xác nhận', 'Points when confirming', '确认时加分')}
                <select value={points} onChange={(e) => setPoints(Number(e.target.value))} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px]">
                  {[0, 5, 10, 15, 20].map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
              {list.length === 0 && <p className="text-[11px] text-slate-500">{tr('Chưa có ai đăng ký.', 'Nobody has signed up yet.', '暂无人报名。')}</p>}
              {list.map((row) => (
                <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs">
                  <span className="min-w-0">
                    <strong className="block truncate text-slate-900">{row.display_name || tr('Thành viên', 'Member', '成员')}</strong>
                    {row.note && <span className="block truncate text-[11px] text-slate-500">{row.note}</span>}
                    <span className="text-[10px] font-semibold uppercase text-slate-500">{row.status}</span>
                  </span>
                  <span className="flex shrink-0 gap-1.5">
                    {row.status !== 'confirmed' && row.status !== 'cancelled' && (
                      <button type="button" onClick={() => doConfirm(row, 'confirmed')} className="rounded-full bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800">
                        {tr('Xác nhận', 'Confirm', '确认')}
                      </button>
                    )}
                    {row.status === 'registered' && (
                      <button type="button" onClick={() => doConfirm(row, 'declined')} className="rounded-full border border-slate-300 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50">
                        {tr('Từ chối', 'Decline', '拒绝')}
                      </button>
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ thành viên gửi ảnh hậu trường */
export function CampaignPhotoSubmit({ campaign, onSubmitPhoto }) {
  const tr = useTr();
  const { mode, tier } = useEditAccess();
  const [busy, setBusy] = useState(false);
  const [caption, setCaption] = useState('');
  const fileRef = useRef(null);
  const m = mode('campaign_photo');
  if (m === 'hidden' || tierRank(tier) < tierRank(TIER.MEMBER) || !onSubmitPhoto) return null;

  const onPick = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 5);
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    try {
      const { urls, failed } = await uploadManyImages(files);
      let sent = 0;
      for (const url of urls) {
        // eslint-disable-next-line no-await-in-loop
        const ok = await onSubmitPhoto(campaign, { url, caption: caption.trim() });
        if (ok) sent += 1;
      }
      if (failed) {
        await noticeDialog({
          message: tr(`${failed} ảnh chưa tải lên được, bạn thử lại nhé.`, `${failed} photo(s) could not be uploaded, please try again.`, `${failed} 张照片上传失败，请重试。`),
          tone: 'warning',
        });
      }
      if (sent > 0) setCaption('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-3.5" data-testid="campaign-photo-submit">
      <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
        <Camera className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
        {tr('Gửi ảnh hậu trường', 'Send behind-the-scenes photos', '提交幕后照片')}
      </p>
      <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
        {m === 'propose'
          ? tr(
              'Ảnh của bạn sẽ chờ Ban điều hành duyệt rồi mới vào thư viện ảnh của chiến dịch.',
              'Your photos wait for the Executive Board to approve them before they join the campaign gallery.',
              '你的照片需经执行委员会审核后才会加入项目相册。'
            )
          : tr('Ảnh được thêm thẳng vào thư viện ảnh của chiến dịch.', 'Photos are added straight to the campaign gallery.', '照片将直接加入项目相册。')}
      </p>
      <input
        type="text"
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        maxLength={140}
        placeholder={tr('Chú thích ngắn (không bắt buộc)', 'Short caption (optional)', '简短说明（选填）')}
        className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand"
      />
      <input ref={fileRef} type="file" accept="image/*" multiple onChange={onPick} className="hidden" />
      <button
        type="button"
        disabled={busy}
        onClick={() => fileRef.current?.click()}
        className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-bold text-brand hover:bg-orange-100 disabled:opacity-60"
      >
        {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        <Camera className="h-3.5 w-3.5" aria-hidden="true" />
        {busy ? tr('Đang tải ảnh...', 'Uploading...', '上传中…') : tr('Chọn ảnh (tối đa 5)', 'Choose photos (max 5)', '选择照片（最多5张）')}
      </button>
    </div>
  );
}
