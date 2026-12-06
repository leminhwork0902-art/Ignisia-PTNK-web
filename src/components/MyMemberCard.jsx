import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Save, UserSquare2 } from 'lucide-react';
import { clubApiErrorMessage, fetchMyMemberCard, updateMyMemberCard } from '../lib/clubApi';
import { noticeDialog } from '../lib/dialog';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { useTr } from '../lib/tr';

/**
 * Thành viên CLB tự sửa phần giới thiệu trên thẻ nhân sự của mình (tiểu sử, thành tích, Facebook, TikTok).
 * Ban, chức vụ và ảnh vẫn do Ban điều hành giữ. Chưa có thẻ gắn với email thì khối này ẩn.
 */
export default function MyMemberCard() {
  const tr = useTr();
  const [state, setState] = useState({ loading: true, card: null });
  const [form, setForm] = useState({ bio: '', achievements: '', facebook_url: '', tiktok_url: '' });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!isSupabaseConfigured) {
      setState({ loading: false, card: null });
      return undefined;
    }
    fetchMyMemberCard().then((card) => {
      if (!alive) return;
      setState({ loading: false, card });
      if (card) setForm({ bio: card.bio || '', achievements: card.achievements || '', facebook_url: card.facebook_url || '', tiktok_url: card.tiktok_url || '' });
    });
    return () => {
      alive = false;
    };
  }, []);

  if (state.loading) {
    return (
      <div className="mt-6 flex justify-center py-6">
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
      </div>
    );
  }
  if (!state.card) return null;

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await updateMyMemberCard(form);
      setSaved(true);
      window.dispatchEvent(new Event('ignisia:profile-changed'));
    } catch (err) {
      await noticeDialog({ message: clubApiErrorMessage(err, tr), tone: 'warning' });
    } finally {
      setSaving(false);
    }
  };

  const field = 'mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#FF6B2C]';

  return (
    <form onSubmit={submit} className="mx-auto mt-6 max-w-3xl rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6" data-testid="my-member-card">
      <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
        <UserSquare2 className="h-4 w-4 text-[#FF6B2C]" aria-hidden="true" />
        {tr('Thẻ giới thiệu của tôi trên trang Về chúng tôi', 'My card on the About page', '我在“关于我们”页面的名片')}
      </h2>
      <p className="mt-1 text-xs text-slate-500">
        {tr(
          `Thẻ của ${state.card.full_name} (${state.card.department}). Ban, chức vụ và ảnh do Ban điều hành quản lý.`,
          `Card of ${state.card.full_name} (${state.card.department}). The department, role and photo are managed by the Executive Board.`,
          `${state.card.full_name}（${state.card.department}）的名片。部门、职务和照片由执行委员会管理。`
        )}
      </p>
      <label className="mt-4 block text-xs font-bold text-slate-700">
        {tr('Giới thiệu bản thân', 'About me', '自我介绍')}
        <textarea rows={3} maxLength={600} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className={field} />
      </label>
      <label className="mt-3 block text-xs font-bold text-slate-700">
        {tr('Thành tích / Đóng góp', 'Achievements / Contributions', '成就 / 贡献')}
        <textarea rows={3} maxLength={800} value={form.achievements} onChange={(e) => setForm({ ...form, achievements: e.target.value })} className={field} />
      </label>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-bold text-slate-700">
          Facebook
          <input type="url" value={form.facebook_url} onChange={(e) => setForm({ ...form, facebook_url: e.target.value })} placeholder="https://facebook.com/..." className={field} />
        </label>
        <label className="block text-xs font-bold text-slate-700">
          TikTok
          <input type="url" value={form.tiktok_url} onChange={(e) => setForm({ ...form, tiktok_url: e.target.value })} placeholder="https://tiktok.com/@..." className={field} />
        </label>
      </div>
      <div className="mt-4 flex items-center justify-end gap-3">
        {saved && (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {tr('Đã lưu', 'Saved', '已保存')}
          </span>
        )}
        <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-full bg-[#FF6B2C] px-5 py-2 text-xs font-bold text-white hover:bg-[#e85a1d] disabled:opacity-60">
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          {tr('Lưu thẻ của tôi', 'Save my card', '保存我的名片')}
        </button>
      </div>
    </form>
  );
}
