import React, { useMemo, useState } from 'react';
import { BellRing, Camera, Check, Copy, HandHeart, Image as ImageIcon, Loader2, PartyPopper, Search } from 'lucide-react';
import Avatar from './Avatar';
import { uploadErrorMessage, uploadImageToCloudinary } from '../lib/cloudinary';
import { foldText, txBelongsToDonor, txMatchesCampaign } from '../lib/engagement';
import { isCampaignEnded } from '../lib/campaignState';
import { isLoginOtpEnabled } from '../lib/authOtp';
import TotpSettingsCard from './TotpSettingsCard';
import { isMissingSchemaError, profileErrorMessage, saveMyProfile, setMyAvatar, setMyUsername } from '../lib/profileApi';
import { supabase } from '../lib/supabaseClient';
import { safeHttpUrl } from '../lib/socialUtil';
import { formatVnd, useTr } from '../lib/tr';
import { downloadBlob, renderThankYou, shareOrDownloadBlob } from '../lib/thankYou';
import { CLUB_CONFIG } from '../data/clubConfig';
import MonthlyReminderButton from './MonthlyReminderButton';

const INPUT =
  'mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-brand focus:ring-2 focus:ring-orange-100';
const BTN =
  'inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-soft to-brand-deep px-10 py-3 text-sm font-extrabold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60';

function Field({ label, required, children }) {
  return (
    <label className="block text-sm font-semibold text-slate-800">
      {label}
      {required && <span className="ml-0.5 text-red-500">*</span>}
      {children}
    </label>
  );
}

/* ------------------------------------------------------------------ Chỉnh sửa thông tin cá nhân */
export function ProfileEditForm({ currentUser, profile, onSaved }) {
  const tr = useTr();
  const [form, setForm] = useState(() => ({
    display_name: profile?.display_name || currentUser?.fullName || '',
    contact_email: profile?.contact_email || '',
    gender: profile?.gender || '',
    facebook_url: profile?.facebook_url || '',
    birthdate: profile?.birthdate || '',
    youtube_url: profile?.youtube_url || '',
    phone: profile?.phone || '',
    tiktok_url: profile?.tiktok_url || '',
    bio: profile?.bio || '',
    address: profile?.address || '',
    donor_alias: profile?.donor_alias || '',
    avatar_url: profile?.avatar_url || currentUser?.avatarUrl || '',
  }));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [avatarNote, setAvatarNote] = useState('');
  const set = (k) => (e) => {
    setDone(false);
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };

  const pickAvatar = async (file) => {
    if (!file) return;
    setUploading(true);
    setError('');
    setAvatarNote('');
    let url = '';
    try {
      // Thu nhỏ về tối đa 640px trước khi gửi: nhanh hơn và nhẹ hơn cho mọi người xem.
      url = await uploadImageToCloudinary(file, { maxSide: 640, quality: 0.86 });
    } catch (e) {
      setError(uploadErrorMessage(e, tr));
      setUploading(false);
      return;
    }
    setForm((f) => ({ ...f, avatar_url: url }));
    setDone(false);
    try {
      // Lưu ngay ảnh đại diện, không cần bấm "Cập nhật". Hàm riêng chỉ đổi ảnh, không ghi đè trường khác.
      const saved = await setMyAvatar(url);
      setAvatarNote(tr('Đã lưu ảnh đại diện mới.', 'Your new profile picture has been saved.', '新头像已保存。'));
      if (onSaved) onSaved(saved);
    } catch (e) {
      if (isMissingSchemaError(e)) {
        // CSDL chưa có hàm lưu riêng ảnh: giữ cách cũ, lưu khi bấm "Cập nhật".
        setAvatarNote(tr('Đã tải ảnh lên. Bấm “Cập nhật” để lưu.', 'Image uploaded. Press “Save changes” to keep it.', '图片已上传，请点击“保存”以确认。'));
      } else {
        setError(profileErrorMessage(e, tr));
      }
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.display_name.trim()) {
      setError(tr('Vui lòng nhập tên tài khoản.', 'Please enter an account name.', '请输入账户名称。'));
      return;
    }
    for (const k of ['facebook_url', 'youtube_url', 'tiktok_url']) {
      if (form[k].trim() && !safeHttpUrl(form[k])) {
        setError(tr('Link mạng xã hội phải bắt đầu bằng https://', 'Social links must start with https://', '社交链接必须以 https:// 开头'));
        return;
      }
    }
    setSaving(true);
    try {
      const saved = await saveMyProfile({
        ...form,
        facebook_url: form.facebook_url.trim(),
        youtube_url: form.youtube_url.trim(),
        tiktok_url: form.tiktok_url.trim(),
      });
      setDone(true);
      if (onSaved) onSaved(saved);
    } catch (err) {
      setError(profileErrorMessage(err, tr));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex justify-center">
        <label className="group relative cursor-pointer">
          <Avatar src={form.avatar_url} name={form.display_name} size={132} className="ring-4 ring-orange-100" />
          <span className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-700 shadow-md transition group-hover:text-brand">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" aria-hidden="true" />}
          </span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const picked = e.target.files?.[0];
              e.target.value = '';
              pickAvatar(picked);
            }}
          />
        </label>
      </div>
      {avatarNote && (
        <p className="mt-3 text-center text-xs font-semibold text-emerald-700" role="status">
          {avatarNote}
        </p>
      )}
      <h2 className="mt-6 text-center text-xl font-extrabold text-slate-900">
        {tr('Chỉnh sửa thông tin cá nhân', 'Edit your profile', '编辑个人信息')}
      </h2>

      <div className="mt-8 grid gap-x-8 gap-y-5 md:grid-cols-2">
        <div className="space-y-5">
          <Field label={tr('Tên tài khoản', 'Account name', '账户名称')} required>
            <input value={form.display_name} onChange={set('display_name')} maxLength={60} className={INPUT} />
          </Field>
          <Field label={tr('Giới tính', 'Gender', '性别')}>
            <select value={form.gender} onChange={set('gender')} className={INPUT}>
              <option value="">{tr('(Không xác định)', '(Not specified)', '（未指定）')}</option>
              <option value="male">{tr('Nam', 'Male', '男')}</option>
              <option value="female">{tr('Nữ', 'Female', '女')}</option>
              <option value="other">{tr('Khác', 'Other', '其他')}</option>
            </select>
          </Field>
          <Field label={tr('Ngày sinh', 'Date of birth', '出生日期')}>
            <input type="date" value={form.birthdate || ''} onChange={set('birthdate')} className={INPUT} />
          </Field>
          <Field label={tr('Số điện thoại', 'Phone number', '手机号码')}>
            <input value={form.phone} onChange={set('phone')} maxLength={20} inputMode="tel" placeholder={tr('Số điện thoại', 'Phone number', '手机号码')} className={INPUT} />
          </Field>
          <Field label={tr('Giới thiệu bản thân', 'About you', '个人简介')}>
            <textarea
              value={form.bio}
              onChange={set('bio')}
              maxLength={255}
              rows={5}
              placeholder={tr('Tối đa 255 ký tự', 'Up to 255 characters', '最多 255 个字符')}
              className={INPUT}
            />
          </Field>
        </div>
        <div className="space-y-5">
          <Field label={tr('Email liên hệ', 'Contact email', '联系邮箱')}>
            <input type="email" value={form.contact_email} onChange={set('contact_email')} placeholder={tr('Email liên hệ', 'Contact email', '联系邮箱')} className={INPUT} />
          </Field>
          <Field label="Link Facebook">
            <input value={form.facebook_url} onChange={set('facebook_url')} placeholder="https://facebook.com/..." className={INPUT} />
          </Field>
          <Field label="Link Youtube">
            <input value={form.youtube_url} onChange={set('youtube_url')} placeholder="https://youtube.com/..." className={INPUT} />
          </Field>
          <Field label="Link Tiktok">
            <input value={form.tiktok_url} onChange={set('tiktok_url')} placeholder="https://tiktok.com/@..." className={INPUT} />
          </Field>
          <Field label={tr('Địa chỉ', 'Address', '地址')}>
            <input value={form.address} onChange={set('address')} maxLength={200} placeholder={tr('Địa chỉ', 'Address', '地址')} className={INPUT} />
          </Field>
          <Field label={tr('Tên hiển thị khi chuyển khoản', 'Name shown on bank transfers', '转账时显示的姓名')}>
            <input value={form.donor_alias} onChange={set('donor_alias')} maxLength={80} placeholder="NGUYEN VAN A" className={INPUT} />
            <span className="mt-1 block text-xs font-normal text-slate-500">
              {tr(
                'Giúp hệ thống tự gom các khoản bạn ủng hộ vào trang “Ủng hộ của tôi”. Điền đúng tên như trong sao kê ngân hàng.',
                'Lets the system gather your donations into “My donations”. Use the name exactly as it appears on the bank statement.',
                '帮助系统把您的捐赠归入“我的捐赠”。请填写与银行流水一致的姓名。'
              )}
            </span>
          </Field>
        </div>
      </div>

      {error && <p className="mx-auto mt-6 max-w-xl rounded-xl border border-red-200 bg-red-50 p-3 text-center text-xs font-semibold text-red-700">{error}</p>}
      {done && (
        <p className="mx-auto mt-6 flex max-w-xl items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center text-xs font-semibold text-emerald-800">
          <Check className="h-4 w-4" aria-hidden="true" />
          {tr('Đã cập nhật thông tin của bạn.', 'Your profile has been updated.', '您的资料已更新。')}
        </p>
      )}

      <div className="mt-8 flex justify-center">
        <button type="submit" disabled={saving || uploading} className={BTN}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {tr('Cập nhật', 'Save changes', '保存')}
        </button>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ Cài đặt tài khoản */
function SettingRow({ title, value, actionLabel, onAction, open, children }) {
  return (
    <div className="border-b border-slate-100 pb-4">
      <p className="text-sm font-semibold text-slate-800">
        {title} {value && <span className="ml-1 font-normal text-slate-500 break-all">{value}</span>}
      </p>
      {actionLabel && (
        <button type="button" onClick={onAction} className="mt-1 text-xs font-semibold text-brand-deep hover:underline">
          {actionLabel}
        </button>
      )}
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}

export function AccountSettings({ currentUser, profile, onProfileChange }) {
  const tr = useTr();
  const [panel, setPanel] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [newEmail, setNewEmail] = useState('');
  const [username, setUsername] = useState(profile?.username || '');
  const [pw1, setPw1] = useState('');
  const [pw2, setPw2] = useState('');
  const toggle = (name) => {
    setMsg({ type: '', text: '' });
    setPanel((p) => (p === name ? '' : name));
  };
  const ok = (text) => setMsg({ type: 'ok', text });
  const bad = (text) => setMsg({ type: 'err', text });

  const changeEmail = async (e) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ email: newEmail.trim() });
    setBusy(false);
    if (error) return bad(error.message || tr('Chưa đổi được email.', 'Could not change the email.', '无法更改邮箱。'));
    setNewEmail('');
    setPanel('');
    return ok(
      tr(
        'Đã gửi link xác nhận. Bạn mở email (có thể ở cả hộp thư cũ và mới) và bấm vào link để hoàn tất.',
        'A confirmation link was sent. Open your email (possibly both old and new inboxes) and click it to finish.',
        '确认链接已发送。请打开邮箱（新旧邮箱都可能收到）并点击链接完成。'
      )
    );
  };

  const changeUsername = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const p = await setMyUsername(username);
      if (onProfileChange) onProfileChange(p);
      setPanel('');
      ok(tr('Đã đổi tên người dùng.', 'Username updated.', '用户名已更新。'));
    } catch (err) {
      bad(profileErrorMessage(err, tr));
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw1.length < 8) return bad(tr('Mật khẩu cần ít nhất 8 ký tự.', 'Password needs at least 8 characters.', '密码至少需要 8 个字符。'));
    if (pw1 !== pw2) return bad(tr('Hai mật khẩu chưa giống nhau.', 'The two passwords do not match.', '两次输入的密码不一致。'));
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw1 });
    setBusy(false);
    if (error) return bad(error.message || tr('Chưa đổi được mật khẩu.', 'Could not change the password.', '无法修改密码。'));
    setPw1('');
    setPw2('');
    setPanel('');
    return ok(tr('Đã đổi mật khẩu.', 'Password changed.', '密码已修改。'));
  };

  const uname = profile?.username || '';
  const otpOn = isLoginOtpEnabled();

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-10 sm:px-6 md:grid-cols-[18rem_1fr]">
      <div className="text-center">
        <div className="flex justify-center">
          <Avatar src={profile?.avatar_url || currentUser?.avatarUrl} name={profile?.display_name || currentUser?.fullName} size={176} className="ring-4 ring-orange-100" />
        </div>
        <p className="mt-4 text-lg font-extrabold text-slate-900">{profile?.display_name || currentUser?.fullName}</p>
        {uname && <p className="text-sm text-slate-600">@{uname}</p>}
      </div>

      <div className="space-y-5">
        <h2 className="text-xl font-extrabold text-slate-900">{tr('Cài đặt tài khoản', 'Account settings', '账户设置')}</h2>
        {msg.text && (
          <p className={`rounded-xl border p-3 text-xs font-semibold ${msg.type === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
            {msg.text}
          </p>
        )}

        <SettingRow
          title={tr('Email đăng nhập', 'Sign-in email', '登录邮箱')}
          value={currentUser?.email}
          actionLabel={tr('Thay đổi email', 'Change email', '更改邮箱')}
          onAction={() => toggle('email')}
          open={panel === 'email'}
        >
          <form onSubmit={changeEmail} className="flex flex-col gap-2 sm:flex-row">
            <input type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder={tr('Email mới', 'New email', '新邮箱')} className={`${INPUT} mt-0`} />
            <button type="submit" disabled={busy} className="shrink-0 rounded-xl bg-slate-900 px-5 py-3 text-xs font-bold text-white disabled:opacity-60">
              {tr('Gửi link xác nhận', 'Send confirmation', '发送确认')}
            </button>
          </form>
        </SettingRow>

        <SettingRow
          title={tr('Tên người dùng', 'Username', '用户名')}
          value={uname}
          actionLabel={tr('Thay đổi tên người dùng', 'Change username', '更改用户名')}
          onAction={() => {
            setUsername(uname);
            toggle('username');
          }}
          open={panel === 'username'}
        >
          <form onSubmit={changeUsername} className="flex flex-col gap-2 sm:flex-row">
            <input required value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} maxLength={30} className={`${INPUT} mt-0`} />
            <button type="submit" disabled={busy} className="shrink-0 rounded-xl bg-slate-900 px-5 py-3 text-xs font-bold text-white disabled:opacity-60">
              {tr('Lưu', 'Save', '保存')}
            </button>
          </form>
          <p className="mt-1 text-xs text-slate-500">
            {tr('3–30 ký tự: chữ thường, số, dấu chấm hoặc gạch dưới.', '3–30 characters: lowercase letters, digits, dots or underscores.', '3–30 个字符：小写字母、数字、点或下划线。')}
          </p>
        </SettingRow>

        <SettingRow
          title={tr('Mật khẩu', 'Password', '密码')}
          actionLabel={tr('Đổi mật khẩu', 'Change password', '修改密码')}
          onAction={() => toggle('password')}
          open={panel === 'password'}
        >
          <form onSubmit={changePassword} className="grid gap-2 sm:grid-cols-2">
            <input type="password" autoComplete="new-password" value={pw1} onChange={(e) => setPw1(e.target.value)} placeholder={tr('Mật khẩu mới', 'New password', '新密码')} className={`${INPUT} mt-0`} />
            <input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder={tr('Nhập lại mật khẩu', 'Repeat password', '重复密码')} className={`${INPUT} mt-0`} />
            <button type="submit" disabled={busy} className="rounded-xl bg-slate-900 px-5 py-3 text-xs font-bold text-white disabled:opacity-60 sm:col-span-2 sm:justify-self-start">
              {tr('Đổi mật khẩu', 'Change password', '修改密码')}
            </button>
          </form>
        </SettingRow>

        <div>
          <p className="text-sm font-semibold text-slate-800">{tr('Phương thức đăng nhập', 'Sign-in method', '登录方式')}</p>
          <div className="mt-2 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
            <span>Email</span>
            <span aria-hidden="true" className="relative inline-block h-5 w-9 rounded-full bg-brand-deep">
              <span className="absolute right-0.5 top-0.5 h-4 w-4 rounded-full bg-white" />
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {otpOn
              ? tr('Xác thực 2 bước bằng mã OTP qua email: đang bật.', 'Two-step verification by email OTP: on.', '邮箱 OTP 两步验证：已开启。')
              : tr('Xác thực 2 bước bằng mã OTP: đang tắt.', 'Two-step verification by OTP: off.', 'OTP 两步验证：已关闭。')}
          </p>
        </div>

        {currentUser?.isAdmin && <TotpSettingsCard />}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Ủng hộ của tôi */
export function useMyDonations(profile, transactions, campaigns) {
  return useMemo(() => {
    const mine = (transactions || []).filter((tx) =>
      txBelongsToDonor(tx, { donorCode: profile?.donor_code, donorAlias: profile?.donor_alias })
    );
    const list = mine
      .map((tx) => ({
        tx,
        campaign: (campaigns || []).find((c) => txMatchesCampaign(tx, c)) || null,
      }))
      .sort((a, b) => String(b.tx.date).localeCompare(String(a.tx.date)));
    const total = list.reduce((s, r) => s + (Number(r.tx.amount) || 0), 0);
    const campaignIds = new Set(list.filter((r) => r.campaign).map((r) => r.campaign.id));
    return { list, total, campaignCount: campaignIds.size, campaignIds };
  }, [profile?.donor_code, profile?.donor_alias, transactions, campaigns]);
}

export function MySupport({ profile, transactions, campaigns, onOpenDonate, onNavigatePage }) {
  const tr = useTr();
  const [copied, setCopied] = useState(false);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const { list, total, campaignCount } = useMyDonations(profile, transactions, campaigns);
  const [makingId, setMakingId] = useState('');
  const [cardAmount, setCardAmount] = useState(false);
  const [cardMsg, setCardMsg] = useState('');
  const code = profile?.donor_code || '';
  const makeThankYou = async (row, title, mode = 'download') => {
    setMakingId(row.key);
    setCardMsg('');
    try {
      const blob = await renderThankYou({
        name: profile?.display_name || profile?.username || '',
        amount: row.sum,
        count: row.count,
        campaign: title,
        date: row.last,
        lang: tr.lang,
        showAmount: cardAmount,
      });
      if (!blob) return;
      const filename = `cam-on-ignisia-${(row.last || 'ung-ho').replace(/[^0-9-]/g, '')}.png`;
      if (mode === 'share') {
        const res = await shareOrDownloadBlob(blob, filename, {
          title: tr('Thiệp cảm ơn từ IGNISIA PTNK', 'A thank-you card from IGNISIA PTNK', '来自 IGNISIA PTNK 的感谢卡'),
          text: tr('Mình vừa ủng hộ một chiến dịch của IGNISIA PTNK.', 'I just supported an IGNISIA PTNK campaign.', '我刚刚支持了 IGNISIA PTNK 的一个项目。'),
        });
        if (res === 'downloaded') setCardMsg(tr('Máy bạn chưa mở được menu chia sẻ ảnh, nên ảnh đã được tải về. Bạn gửi ảnh qua Zalo hoặc Facebook như bình thường nhé.', 'Your device cannot open the share sheet for images, so the picture was downloaded. Send it through Zalo or Facebook as usual.', '您的设备无法打开图片分享菜单，图片已下载。请照常通过 Zalo 或 Facebook 发送。'));
      } else {
        downloadBlob(blob, filename);
      }
    } finally {
      setMakingId('');
    }
  };
  const canShareImages = typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof navigator.canShare === 'function';
  const generalName = tr('Quỹ chung IGNISIA', 'IGNISIA general fund', 'IGNISIA 公共基金');

  // Gom các khoản ủng hộ theo chiến dịch (mỗi dòng bảng = một chiến dịch).
  const rows = useMemo(() => {
    const map = new Map();
    for (const { tx, campaign } of list) {
      const key = campaign ? `c:${campaign.id}` : 'general';
      const cur = map.get(key) || { key, campaign, count: 0, sum: 0, last: '' };
      cur.count += 1;
      cur.sum += Number(tx.amount) || 0;
      if (String(tx.date || '') > cur.last) cur.last = String(tx.date || '');
      map.set(key, cur);
    }
    return [...map.values()].sort((a, b) => b.last.localeCompare(a.last));
  }, [list]);

  const filtered = useMemo(() => {
    const needle = foldText(q);
    return rows.filter((r) => {
      const title = r.campaign?.title || generalName;
      if (needle && !foldText(title).includes(needle)) return false;
      if (status !== 'all') {
        if (!r.campaign) return false;
        const ended = isCampaignEnded(r.campaign);
        if ((status === 'active' && ended) || (status === 'ended' && !ended)) return false;
      }
      return true;
    });
  }, [rows, q, status, generalName]);

  const PAGE_SIZE = 10;
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const curPage = Math.min(page, pages);
  const pageRows = filtered.slice((curPage - 1) * PAGE_SIZE, curPage * PAGE_SIZE);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <h2 className="text-xl font-extrabold text-slate-900">{tr('Ủng hộ của tôi', 'My donations', '我的捐赠')}</h2>

      <div className="rounded-3xl bg-gradient-to-br from-brand-peach to-brand-apricot p-5">
        <p className="text-sm font-extrabold text-slate-900">{tr('Đã ủng hộ và đồng hành', 'Donated and walked with us', '已捐赠并同行')}</p>
        <p className="mt-1 text-3xl font-extrabold tabular-nums text-brand-deep">{formatVnd(total, tr.lang)}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/70 p-4">
            <HandHeart className="h-5 w-5 text-brand" aria-hidden="true" />
            <p className="mt-2 text-xl font-extrabold tabular-nums text-slate-900">{list.length}</p>
            <p className="text-xs text-slate-600">{tr('Lượt ủng hộ', 'Donations', '捐赠次数')}</p>
          </div>
          <div className="rounded-2xl bg-white/70 p-4">
            <PartyPopper className="h-5 w-5 text-brand" aria-hidden="true" />
            <p className="mt-2 text-xl font-extrabold tabular-nums text-slate-900">{campaignCount}</p>
            <p className="text-xs text-slate-600">{tr('Chiến dịch', 'Campaigns', '项目')}</p>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <p className="text-sm font-extrabold text-slate-900">{tr('Mã ủng hộ của bạn', 'Your donor code', '您的捐赠码')}</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <code className="rounded-xl bg-slate-100 px-4 py-2 font-mono text-lg font-bold tracking-wider text-slate-900" translate="no">
            {code || '...'}
          </code>
          <button type="button" onClick={copy} disabled={!code} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:border-brand hover:text-brand disabled:opacity-50">
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? tr('Đã sao chép', 'Copied', '已复制') : tr('Sao chép', 'Copy', '复制')}
          </button>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-600">
          {tr(
            'Ghi mã này vào nội dung chuyển khoản (ví dụ: IGNISIA UNG HO + mã) để khoản ủng hộ tự động hiện ở đây. Bạn cũng có thể điền “Tên hiển thị khi chuyển khoản” trong phần chỉnh sửa thông tin cá nhân.',
            'Put this code in the transfer note (for example: IGNISIA UNG HO + the code) and your donation shows up here automatically. You can also fill in “Name shown on bank transfers” in your profile.',
            '请在转账备注中写上此码（例如：IGNISIA UNG HO + 捐赠码），捐赠就会自动显示在这里。您也可以在个人资料中填写“转账时显示的姓名”。'
          )}
        </p>
        <button type="button" onClick={() => onNavigatePage && onNavigatePage('profileedit')} className="mt-2 text-xs font-bold text-brand-deep hover:underline">
          {tr('Chỉnh sửa thông tin cá nhân', 'Edit profile', '编辑个人信息')}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-orange-200 bg-orange-50/60 p-5">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
            <BellRing className="h-4 w-4 text-brand" aria-hidden="true" />
            {tr('Nhắc tôi ủng hộ hằng tháng', 'Remind me to give every month', '每月提醒我捐赠')}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            {tr(
              'Thêm một lời nhắc lặp lại mỗi tháng vào lịch của bạn. Số tiền và thời điểm do bạn tự quyết định, web không tự trừ tiền.',
              'Adds a monthly repeating reminder to your calendar. You decide the amount and when; the site never charges you.',
              '在日历中添加每月重复的提醒。金额和时间由您决定，网站不会自动扣款。'
            )}
          </p>
        </div>
        <MonthlyReminderButton clubConfig={CLUB_CONFIG} donorCode={code} />
      </div>

      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label={tr('Trạng thái', 'Status', '状态')}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-brand"
          >
            <option value="all">{tr('Trạng thái: tất cả', 'Status: all', '状态：全部')}</option>
            <option value="active">{tr('Đang diễn ra', 'Ongoing', '进行中')}</option>
            <option value="ended">{tr('Đã kết thúc', 'Ended', '已结束')}</option>
          </select>
          <div className="relative min-w-[160px] flex-1">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand" aria-hidden="true" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder={tr('Tìm kiếm', 'Search', '搜索')}
              aria-label={tr('Tìm kiếm', 'Search', '搜索')}
              className="w-full rounded-full border border-slate-200 bg-white py-2 pl-4 pr-10 text-xs text-slate-800 outline-none focus:border-brand"
            />
          </div>
        </div>

        {filtered.length > 0 && (
          <label className="mt-3 flex items-start gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={cardAmount}
              onChange={(e) => setCardAmount(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-orange-600"
              data-testid="thank-you-show-amount"
            />
            <span>
              {tr(
                'Hiện số tiền trên thiệp cảm ơn (mặc định tắt, vì ảnh thường được đăng công khai).',
                'Show the amount on the thank-you card (off by default, since the picture is often posted publicly).',
                '在感谢卡上显示金额（默认关闭，因为图片常会公开发布）。'
              )}
            </span>
          </label>
        )}
        {cardMsg && (
          <p className="mt-2 rounded-xl bg-orange-50 px-3 py-2 text-xs text-slate-700" role="status">
            {cardMsg}
          </p>
        )}

        {filtered.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <p className="text-sm text-slate-500">
              {list.length === 0
                ? tr('Chưa có khoản ủng hộ nào được ghi nhận cho bạn.', 'No donations have been recorded for you yet.', '暂时没有记录到您的捐赠。')
                : tr('Không có kết quả phù hợp', 'No matching results', '没有符合条件的结果')}
            </p>
            {list.length === 0 && (
              <button
                type="button"
                onClick={() => onOpenDonate && onOpenDonate(null)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-brand px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-hover"
              >
                <HandHeart className="h-4 w-4" aria-hidden="true" />
                {tr('Ủng hộ ngay', 'Donate now', '立即捐赠')}
              </button>
            )}
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-extrabold text-slate-900">
                  <th className="px-2 py-3">{tr('Chiến dịch', 'Campaign', '项目')}</th>
                  <th className="px-2 py-3">{tr('Số lượt ủng hộ', 'Donations', '捐赠次数')}</th>
                  <th className="px-2 py-3">{tr('Mục tiêu', 'Goal', '目标')}</th>
                  <th className="px-2 py-3">{tr('Đã đạt được', 'Raised', '已筹得')}</th>
                  <th className="px-2 py-3">{tr('Thiệp cảm ơn', 'Thank-you card', '感谢卡')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageRows.map((r) => (
                  <tr key={r.key}>
                    <td className="px-2 py-3 font-bold text-slate-900">{r.campaign?.title || generalName}</td>
                    <td className="px-2 py-3 tabular-nums">
                      {r.count}
                      <span className="ml-1.5 text-xs font-semibold text-emerald-700">+{formatVnd(r.sum, tr.lang)}</span>
                    </td>
                    <td className="px-2 py-3 tabular-nums text-slate-600">{r.campaign?.goal ? formatVnd(r.campaign.goal, tr.lang) : '—'}</td>
                    <td className="px-2 py-3 tabular-nums text-slate-600">{r.campaign ? formatVnd(r.campaign.raised || 0, tr.lang) : '—'}</td>
                    <td className="px-2 py-3">
                      <button
                        type="button"
                        onClick={() => makeThankYou(r, r.campaign?.title || generalName)}
                        disabled={makingId === r.key}
                        className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1.5 text-[11px] font-extrabold text-brand hover:bg-orange-100 disabled:opacity-60"
                        data-testid="thank-you-btn"
                      >
                        {makingId === r.key ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : <ImageIcon className="h-3 w-3" aria-hidden="true" />}
                        {tr('Tải ảnh', 'Download', '下载图片')}
                      </button>
                      {canShareImages && (
                        <button
                          type="button"
                          onClick={() => makeThankYou(r, r.campaign?.title || generalName, 'share')}
                          disabled={makingId === r.key}
                          className="ml-1.5 inline-flex items-center gap-1 rounded-full border border-orange-200 bg-white px-3 py-1.5 text-[11px] font-extrabold text-brand hover:bg-orange-50 disabled:opacity-60"
                          data-testid="thank-you-share-btn"
                        >
                          {tr('Chia sẻ', 'Share', '分享')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > PAGE_SIZE && (
          <div className="mt-3 flex items-center justify-end gap-3 text-xs text-slate-500">
            <span className="tabular-nums">{curPage}/{pages}</span>
            <button type="button" disabled={curPage <= 1} onClick={() => setPage(curPage - 1)} className="font-semibold hover:text-brand disabled:opacity-40">
              {tr('Trang trước', 'Previous', '上一页')}
            </button>
            <button type="button" disabled={curPage >= pages} onClick={() => setPage(curPage + 1)} className="font-semibold hover:text-brand disabled:opacity-40">
              {tr('Trang sau', 'Next', '下一页')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
