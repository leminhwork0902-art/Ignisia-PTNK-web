import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Crown, EyeOff, Flame, Loader2, LogIn, RefreshCw, Trash2, Trophy, UserRound } from 'lucide-react';
import Avatar from './Avatar';
import { requestLogin } from '../lib/engagement';
import {
  MAX_POINTS_PER_DONATION,
  POINTS_CHANGED_EVENT,
  VND_PER_POINT,
  adminAwardPoints,
  adminDeletePoints,
  adminRecentPoints,
  adminRescanDonations,
  fetchLeaderboard,
  formatDayShort,
  pointsErrorMessage,
} from '../lib/points';
import { goToProfile } from '../lib/profileApi';
import { confirmDialog } from '../lib/dialog';
import { useTr } from '../lib/tr';

const PERIODS = ['week', 'month', 'all'];

function RankBadge({ rank }) {
  const tone = rank === 1 ? 'bg-[#FFB02E] text-white' : rank === 2 ? 'bg-[#C7CDD6] text-white' : rank === 3 ? 'bg-[#E08A4B] text-white' : 'bg-slate-100 text-slate-600';
  return (
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold tabular-nums ${tone}`}>
      {rank === 1 ? (
        <>
          <Crown className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">1</span>
        </>
      ) : (
        rank
      )}
    </span>
  );
}

function Row({ row, tr }) {
  const named = Boolean(row.name);
  const openable = Boolean(row.username);
  const body = (
    <>
      <RankBadge rank={row.rank} />
      {named ? (
        <Avatar src={row.avatar_url} name={row.name} size={40} />
      ) : (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400" aria-hidden="true">
          <UserRound className="h-5 w-5" />
        </span>
      )}
      <div className="min-w-0 flex-1 text-left">
        <p className="truncate text-sm font-extrabold text-slate-900">
          {named ? row.name : tr('Chiến sĩ ẩn danh', 'Anonymous warrior', '匿名战士')}
          {row.is_me && (
            <span className="ml-2 rounded-full bg-[#FF6B2C] px-2 py-0.5 align-middle text-[10px] font-extrabold text-white">{tr('Bạn', 'You', '你')}</span>
          )}
        </p>
        {row.username ? <p className="truncate text-xs text-slate-500">@{row.username}</p> : null}
        {row.is_me && !row.is_public ? (
          <p className="flex items-center gap-1 text-xs text-slate-500">
            <EyeOff className="h-3 w-3 shrink-0" aria-hidden="true" />
            {tr('Chỉ mình bạn thấy tên này', 'Only you can see your name here', '只有您能看到此名称')}
          </p>
        ) : null}
      </div>
      <p className="shrink-0 text-right">
        <span className="text-lg font-extrabold tabular-nums text-[#F2561D]">{row.points}</span>
        <span className="ml-1 text-xs font-semibold text-slate-500">{tr('điểm', 'pts', '分')}</span>
      </p>
    </>
  );
  const cls = `flex items-center gap-3 rounded-2xl border px-3.5 py-3 ${
    row.is_me ? 'border-[#FF6B2C] bg-orange-50/80' : row.rank <= 3 ? 'border-orange-100 bg-orange-50/40' : 'border-slate-200/80 bg-white'
  }`;
  return openable ? (
    <button type="button" onClick={() => goToProfile(row.username)} className={`${cls} w-full transition hover:border-[#FF6B2C]`}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function AdminPanel({ tr }) {
  const [target, setTarget] = useState('');
  const [points, setPoints] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [recent, setRecent] = useState(null);

  const loadRecent = useCallback(async () => {
    try {
      setRecent(await adminRecentPoints(30));
    } catch (e) {
      setRecent([]);
      setMsg({ type: 'err', text: pointsErrorMessage(e, tr) });
    }
  }, [tr]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      const r = await adminAwardPoints(target, points, note);
      const who = r?.display_name || r?.username || target;
      setMsg({ type: 'ok', text: tr(`Đã ghi ${r?.points > 0 ? '+' : ''}${r?.points} điểm cho ${who}.`, `Recorded ${r?.points > 0 ? '+' : ''}${r?.points} points for ${who}.`, `已为 ${who} 记录 ${r?.points > 0 ? '+' : ''}${r?.points} 分。`) });
      setTarget('');
      setPoints('');
      setNote('');
      await loadRecent();
    } catch (err) {
      setMsg({ type: 'err', text: pointsErrorMessage(err, tr) });
    } finally {
      setBusy(false);
    }
  };

  const rescan = async () => {
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      const n = await adminRescanDonations();
      setMsg({
        type: 'ok',
        text: tr(`Đã quét xong: ${n} khoản ủng hộ mới được cộng điểm.`, `Scan finished: ${n} new donations received points.`, `扫描完成：${n} 笔新捐赠已加分。`),
      });
      await loadRecent();
    } catch (err) {
      setMsg({ type: 'err', text: pointsErrorMessage(err, tr) });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    const ok = await confirmDialog({
      title: tr('Xóa lần cộng điểm thủ công này?', 'Delete this manual points entry?', '删除这条手动加分记录？'),
      confirmLabel: tr('Xóa', 'Delete', '删除'),
      tone: 'danger',
    });
    if (!ok) return;
    setBusy(true);
    try {
      await adminDeletePoints(id);
      await loadRecent();
    } catch (err) {
      setMsg({ type: 'err', text: pointsErrorMessage(err, tr) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <details className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs" onToggle={(e) => e.currentTarget.open && recent === null && loadRecent()}>
      <summary className="cursor-pointer text-sm font-extrabold text-slate-900">
        {tr('Dành cho Quản trị viên: cộng điểm thủ công', 'Administrators: add points by hand', '管理员：手动加分')}
      </summary>
      <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-[1fr_7rem]">
        <label className="text-xs font-bold text-slate-700 sm:col-span-2">
          {tr('Mã ủng hộ (IGN…) hoặc @tên người dùng', 'Donor code (IGN…) or @username', '捐赠码（IGN…）或 @用户名')}
          <input
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            required
            maxLength={60}
            placeholder="IGNA1B2C3"
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal outline-none focus:border-[#FF6B2C]"
          />
        </label>
        <label className="text-xs font-bold text-slate-700">
          {tr('Ghi chú (tùy chọn)', 'Note (optional)', '备注（选填）')}
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            placeholder={tr('VD: ủng hộ 200.000đ, quên ghi mã', 'e.g. donated 200,000 VND, forgot the code', '例：捐赠 200,000 越南盾，忘记写码')}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal outline-none focus:border-[#FF6B2C]"
          />
        </label>
        <label className="text-xs font-bold text-slate-700">
          {tr('Điểm', 'Points', '积分')}
          <input
            type="number"
            value={points}
            onChange={(e) => setPoints(e.target.value)}
            required
            min={-1000}
            max={1000}
            step={1}
            placeholder="20"
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal outline-none focus:border-[#FF6B2C]"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white disabled:opacity-60">
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            {tr('Ghi điểm', 'Record points', '记录积分')}
          </button>
          <button type="button" onClick={rescan} disabled={busy} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-[#FF6B2C] hover:text-[#FF6B2C] disabled:opacity-60">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {tr('Quét lại sao kê', 'Rescan statement', '重新扫描账目')}
          </button>
        </div>
      </form>
      <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
        {tr(
          `Khoản ủng hộ có mã IGN trong nội dung chuyển khoản được cộng tự động (1 điểm / ${VND_PER_POINT.toLocaleString('vi-VN')}đ, tối đa ${MAX_POINTS_PER_DONATION} điểm mỗi khoản). Dùng mục này cho khoản quên ghi mã hoặc hoạt động đặc biệt.`,
          `Donations with an IGN code in the transfer note are added automatically (1 point per ${VND_PER_POINT.toLocaleString('en-US')} VND, up to ${MAX_POINTS_PER_DONATION} points per donation). Use this for donations without a code or for special activities.`,
          `转账备注含 IGN 码的捐赠会自动加分（每 ${VND_PER_POINT.toLocaleString('en-US')} 越南盾 1 分，每笔最多 ${MAX_POINTS_PER_DONATION} 分）。未写码的捐赠或特别活动请使用此处。`
        )}
      </p>
      {msg.text && (
        <p role="status" className={`mt-3 rounded-xl border p-3 text-xs font-semibold ${msg.type === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
          {msg.text}
        </p>
      )}
      {recent && recent.length > 0 && (
        <ul className="mt-4 divide-y divide-slate-100 text-xs">
          {recent.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate font-bold text-slate-800">
                  {r.display_name || r.username || '?'} <span className="font-normal text-slate-500">@{r.username || '?'}</span>
                </p>
                <p className="truncate text-slate-500">
                  {formatDayShort(r.day, tr)} ·{' '}
                  {r.kind === 'manual' ? tr('thủ công', 'manual', '手动') : tr('ủng hộ tự động', 'automatic donation', '自动捐赠')}
                  {r.note ? ` · ${r.note}` : ''}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className={`font-extrabold tabular-nums ${r.points < 0 ? 'text-red-600' : 'text-[#F2561D]'}`}>{r.points > 0 ? `+${r.points}` : r.points}</span>
                {r.kind === 'manual' && (
                  <button type="button" onClick={() => remove(r.id)} disabled={busy} aria-label={tr('Xóa', 'Delete', '删除')} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {recent && recent.length === 0 && !msg.text && (
        <p className="mt-4 text-xs text-slate-500">{tr('Chưa có lần cộng điểm nào.', 'No point entries yet.', '暂无加分记录。')}</p>
      )}
    </details>
  );
}

export default function LeaderboardPage({ currentUser, isAdmin, onNavigatePage }) {
  const tr = useTr();
  const [period, setPeriod] = useState('week');
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const reqId = useRef(0);

  const load = useCallback(async () => {
    const id = (reqId.current += 1);
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await fetchLeaderboard(period, 50);
      if (id === reqId.current) setState({ loading: false, data, error: null });
    } catch (error) {
      if (id === reqId.current) setState({ loading: false, data: null, error });
    }
  }, [period]);

  useEffect(() => {
    load();
  }, [load, currentUser?.id]);

  useEffect(() => {
    const on = () => load();
    window.addEventListener(POINTS_CHANGED_EVENT, on);
    return () => window.removeEventListener(POINTS_CHANGED_EVENT, on);
  }, [load]);

  const labels = {
    week: tr('Tuần này', 'This week', '本周'),
    month: tr('Tháng này', 'This month', '本月'),
    all: tr('Tất cả', 'All time', '全部'),
  };
  const data = state.data;
  const rows = Array.isArray(data?.rows) ? data.rows : [];
  const me = data?.me || null;
  const meInList = rows.some((r) => r.is_me);
  const periodNote =
    period === 'all'
      ? tr('Tính từ trước đến nay.', 'Counted since the beginning.', '统计自开始以来的全部积分。')
      : data?.from
        ? tr(
            `Tính từ ${formatDayShort(data.from, tr)} (giờ Việt Nam).`,
            `Counted from ${formatDayShort(data.from, tr)} (Vietnam time).`,
            `自 ${formatDayShort(data.from, tr)} 起统计（越南时间）。`
          )
        : '';

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-8 sm:px-6">
      <div className="rounded-3xl bg-gradient-to-br from-[#FFE3CF] to-[#FFD2B3] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="rounded-2xl bg-white/70 p-2.5 text-[#FF6B2C]">
            <Trophy className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">{tr('Bảng xếp hạng đóng góp', 'Contribution leaderboard', '贡献排行榜')}</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-700">
              {tr(
                `Đăng nhập mỗi ngày được 1 điểm. Ủng hộ qua chuyển khoản được 1 điểm cho mỗi ${VND_PER_POINT.toLocaleString('vi-VN')}đ (tối đa ${MAX_POINTS_PER_DONATION} điểm mỗi khoản) khi nội dung có mã ủng hộ của bạn. Mặc định bảng này chỉ hiện hạng và điểm; tên và ảnh chỉ hiện khi chính bạn bật công khai.`,
                `Sign in each day for 1 point. Donating by bank transfer gives 1 point per ${VND_PER_POINT.toLocaleString('en-US')} VND (up to ${MAX_POINTS_PER_DONATION} points per donation) when the note includes your donor code. By default this board shows only rank and points; names and photos appear only if you make them public.`,
                `每天登录得 1 分。转账捐赠时，备注含您的捐赠码，每 ${VND_PER_POINT.toLocaleString('en-US')} 越南盾得 1 分（每笔最多 ${MAX_POINTS_PER_DONATION} 分）。默认只显示名次和积分；只有您自己选择公开后才会显示姓名和头像。`
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-slate-200 bg-white p-1" role="tablist" aria-label={tr('Khoảng thời gian', 'Time range', '时间范围')}>
          {PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={period === p}
              onClick={() => setPeriod(p)}
              className={`rounded-full px-4 py-1.5 text-xs font-extrabold transition ${period === p ? 'bg-[#FF6B2C] text-white' : 'text-slate-600 hover:text-[#F2561D]'}`}
            >
              {labels[p]}
            </button>
          ))}
        </div>
        {state.loading && <Loader2 className="h-4 w-4 animate-spin text-slate-400" aria-label={tr('Đang tải', 'Loading', '加载中')} />}
      </div>
      {periodNote && <p className="-mt-2 text-xs text-slate-500">{periodNote}</p>}

      {!currentUser && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-orange-50/70 p-4">
          <p className="text-xs font-semibold text-slate-700">
            {tr('Đăng nhập để bắt đầu tích điểm và xem hạng của bạn.', 'Sign in to start earning points and see your rank.', '登录后开始积分并查看您的名次。')}
          </p>
          <button type="button" onClick={() => requestLogin('login')} className="inline-flex items-center gap-1.5 rounded-full bg-[#FF6B2C] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#e85a1d]">
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            {tr('Đăng nhập', 'Sign in', '登录')}
          </button>
        </div>
      )}

      {state.error && <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">{pointsErrorMessage(state.error, tr)}</p>}

      {!state.error && data && rows.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center">
          <Flame className="mx-auto h-8 w-8 text-[#FF6B2C]" aria-hidden="true" />
          <p className="mt-2 text-sm font-bold text-slate-800">{tr('Chưa có ai có điểm trong khoảng này.', 'No one has points in this range yet.', '此时间段内还没有人获得积分。')}</p>
          <p className="mt-1 text-xs text-slate-500">{tr('Hãy là người đầu tiên!', 'Be the first!', '成为第一个吧！')}</p>
        </div>
      )}

      {rows.length > 0 && (
        <ol className="space-y-2">
          {rows.map((r, i) => (
            <li key={i}>
              <Row row={r} tr={tr} />
            </li>
          ))}
        </ol>
      )}

      {currentUser && me && !meInList && (
        <div className="rounded-2xl border border-[#FF6B2C] bg-orange-50/80 p-4 text-sm text-slate-800">
          {tr(
            `Hạng của bạn: #${me.rank} với ${me.points} điểm.`,
            `Your rank: #${me.rank} with ${me.points} points.`,
            `您的名次：第 ${me.rank} 名，共 ${me.points} 分。`
          )}
        </div>
      )}
      {currentUser && data && !me && rows.length > 0 && (
        <p className="text-xs text-slate-500">
          {tr('Bạn chưa có điểm trong khoảng này.', 'You have no points in this range yet.', '您在此时间段内还没有积分。')}
        </p>
      )}

      {currentUser && onNavigatePage && (
        <button type="button" onClick={() => onNavigatePage('profile')} className="text-xs font-bold text-[#F2561D] hover:underline">
          {tr('Xem lịch hoạt động và bật công khai điểm của bạn', 'See your activity calendar and make your points public', '查看您的活动日历并公开您的积分')}
        </button>
      )}

      {isAdmin && <AdminPanel tr={tr} />}
    </div>
  );
}
