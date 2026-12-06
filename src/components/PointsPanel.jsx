import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Check, EyeOff, Flame, HandHeart, Loader2, LogIn, Trophy } from 'lucide-react';
import {
  POINTS_CHANGED_EVENT,
  MAX_POINTS_PER_DONATION,
  VND_PER_POINT,
  buildHeatmap,
  fetchMyPoints,
  fetchPublicPoints,
  formatDayLong,
  monthLabel,
  pointsErrorMessage,
  setPointsPublic,
  weekdayLabel,
} from '../lib/points';
import { getTodayVn } from '../lib/time';
import { useTr } from '../lib/tr';

// 5 mức cam: 0 nhạt nhất (không có điểm) đến 4 đậm nhất.
const LEVEL_CLASS = ['bg-[#FFF1E6]', 'bg-[#FFD3B0]', 'bg-[#FFA866]', 'bg-[#FF7A2E]', 'bg-[#D9480F]'];
const CELL = 'h-[11px] w-[11px] rounded-[3px] ring-1 ring-inset ring-black/[0.04]';

function Tile({ icon: Icon, label, value, hint }) {
  return (
    <div className="rounded-2xl bg-orange-50/70 p-4">
      <Icon className="h-5 w-5 text-[#FF6B2C]" aria-hidden="true" />
      <p className="mt-2 text-2xl font-extrabold tabular-nums text-slate-900">{value}</p>
      <p className="text-xs font-semibold text-slate-700">{label}</p>
      {hint && <p className="mt-0.5 text-[11px] text-slate-500">{hint}</p>}
    </div>
  );
}

function Heatmap({ days, todayIso, tr }) {
  const grid = useMemo(() => buildHeatmap(days, todayIso), [days, todayIso]);
  const byDay = useMemo(() => {
    const m = new Map();
    grid.weeks.forEach((col) => col.forEach((c) => c && m.set(c.d, c)));
    return m;
  }, [grid]);
  const [picked, setPicked] = useState(todayIso);
  const scroller = useRef(null);

  // Mở ra là thấy ngay các tuần gần nhất (bên phải), giống lịch hoạt động của GitHub.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [grid]);

  const pick = (e) => {
    const d = e.target?.dataset?.d;
    if (d) setPicked(d);
  };
  const cur = byDay.get(picked) || byDay.get(todayIso);
  const pts = cur ? cur.p : 0;
  const summary = tr(
    `Lịch điểm 12 tháng qua: ${grid.rangeActive} ngày có hoạt động, tổng ${grid.rangeTotal} điểm.`,
    `Points calendar for the past 12 months: ${grid.rangeActive} active days, ${grid.rangeTotal} points in total.`,
    `近 12 个月积分日历：${grid.rangeActive} 天有活动，共 ${grid.rangeTotal} 分。`
  );

  return (
    <div>
      <div ref={scroller} className="overflow-x-auto pb-2">
        <div className="inline-flex min-w-max gap-2" role="img" aria-label={summary}>
          <div className="flex flex-col pt-[18px] text-[10px] leading-none text-slate-400" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5, 6].map((r) => (
              <span key={r} className="flex h-[11px] items-center" style={{ marginBottom: 3 }}>
                {r % 2 === 0 ? weekdayLabel(r, tr) : ''}
              </span>
            ))}
          </div>
          <div>
            <div className="relative h-[15px] text-[10px] leading-none text-slate-400" aria-hidden="true" style={{ width: grid.weeks.length * 14 }}>
              {grid.months.map((m) => (
                <span key={m.col} className="absolute top-0" style={{ left: m.col * 14 }}>
                  {monthLabel(m.month, tr)}
                </span>
              ))}
            </div>
            <div className="mt-[3px] flex gap-[3px]" onMouseOver={pick} onClick={pick}>
              {grid.weeks.map((col, ci) => (
                <div key={ci} className="flex flex-col gap-[3px]">
                  {col.map((c, ri) =>
                    c ? (
                      <div
                        key={c.d}
                        data-d={c.d}
                        title={`${formatDayLong(c.d, tr)}: ${c.p} ${tr('điểm', 'pts', '分')}`}
                        className={`${CELL} ${LEVEL_CLASS[c.level]} ${c.today ? 'outline outline-2 -outline-offset-1 outline-[#FF6B2C]' : ''}`}
                      />
                    ) : (
                      <div key={`e${ci}-${ri}`} className="h-[11px] w-[11px]" />
                    )
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <p aria-live="polite">
          {cur ? (
            <>
              <b className="text-slate-800">{formatDayLong(cur.d, tr)}</b>:{' '}
              {pts > 0 ? `${pts} ${tr('điểm', 'points', '分')}` : tr('chưa có điểm', 'no points', '暂无积分')}
            </>
          ) : null}
        </p>
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span>{tr('Ít', 'Less', '少')}</span>
          {LEVEL_CLASS.map((c) => (
            <span key={c} className={`${CELL} ${c}`} />
          ))}
          <span>{tr('Nhiều', 'More', '多')}</span>
        </div>
      </div>
      <p className="mt-1 text-[11px] text-slate-500">
        {tr(
          `${grid.rangeActive} ngày có hoạt động trong 12 tháng qua`,
          `${grid.rangeActive} active days in the past 12 months`,
          `近 12 个月共有 ${grid.rangeActive} 天有活动`
        )}
      </p>
    </div>
  );
}

/**
 * Tab "Điểm đóng góp" trên trang cá nhân.
 * - Của mình: luôn xem được, kèm cách nhận điểm và công tắc công khai.
 * - Của người khác: chỉ xem được khi họ đã bật công khai.
 */
export default function PointsPanel({ isOwn, userId, onNavigatePage }) {
  const tr = useTr();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    try {
      setError(null);
      setData((isOwn ? await fetchMyPoints() : await fetchPublicPoints(userId)) || {});
    } catch (e) {
      setError(e);
      setData({});
    }
  }, [isOwn, userId]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  useEffect(() => {
    if (!isOwn) return undefined;
    const on = () => load();
    window.addEventListener(POINTS_CHANGED_EVENT, on);
    return () => window.removeEventListener(POINTS_CHANGED_EVENT, on);
  }, [isOwn, load]);

  const togglePublic = async () => {
    if (busy || !data) return;
    setBusy(true);
    setNote('');
    const next = !data.points_public;
    try {
      const saved = await setPointsPublic(next);
      setData((d) => ({ ...d, points_public: saved }));
      setNote(
        saved
          ? tr('Đã bật công khai. Tên và ảnh của bạn sẽ hiện trên bảng xếp hạng.', 'Now public. Your name and photo will show on the leaderboard.', '已公开。您的姓名和头像将显示在排行榜上。')
          : tr('Đã tắt công khai. Bạn sẽ hiện là “Chiến sĩ ẩn danh”.', 'Now private. You will appear as “Anonymous warrior”.', '已取消公开。您将显示为“匿名战士”。')
      );
    } catch (e) {
      setNote(pointsErrorMessage(e, tr));
    } finally {
      setBusy(false);
    }
  };

  if (data === null) {
    return <Loader2 className="h-5 w-5 animate-spin text-slate-400" aria-label={tr('Đang tải', 'Loading', '加载中')} />;
  }
  if (error) {
    return <p className="text-sm text-slate-600">{pointsErrorMessage(error, tr)}</p>;
  }
  if (!isOwn && data.hidden) {
    return (
      <div className="flex items-start gap-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
        <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <p>{tr('Người này chưa công khai điểm đóng góp của mình.', 'This person has not made their contribution points public.', '该用户尚未公开其贡献积分。')}</p>
      </div>
    );
  }

  const todayIso = String(data.today_date || getTodayVn()).slice(0, 10);
  const kinds = data.by_kind || {};
  const code = data.donor_code || '';
  const days = Number(data.streak) || 0;
  const dayWord = (n) => tr(`${n} ngày`, n === 1 ? '1 day' : `${n} days`, `${n} 天`);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-extrabold text-slate-900">{tr('Điểm đóng góp', 'Contribution points', '贡献积分')}</h3>
        {onNavigatePage && (
          <button
            type="button"
            onClick={() => onNavigatePage('leaderboard')}
            className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3.5 py-1.5 text-xs font-extrabold text-[#F2561D] hover:bg-orange-100"
          >
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            {tr('Xem bảng xếp hạng', 'View leaderboard', '查看排行榜')}
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile icon={Trophy} label={tr('Tổng điểm', 'Total points', '总积分')} value={Number(data.total) || 0} />
        <Tile icon={CalendarDays} label={tr('Tuần này', 'This week', '本周')} value={Number(data.week) || 0} />
        <Tile icon={CalendarDays} label={tr('Tháng này', 'This month', '本月')} value={Number(data.month) || 0} />
        <Tile
          icon={Flame}
          label={tr('Chuỗi ngày liên tiếp', 'Day streak', '连续天数')}
          value={dayWord(days)}
          hint={tr(`Kỷ lục ${dayWord(Number(data.best_streak) || 0)}`, `Best: ${dayWord(Number(data.best_streak) || 0)}`, `最长 ${dayWord(Number(data.best_streak) || 0)}`)}
        />
      </div>

      <Heatmap days={data.days} todayIso={todayIso} tr={tr} />

      {isOwn && (
        <>
          <div className="rounded-2xl border border-slate-200/80 p-4">
            <p className="text-sm font-extrabold text-slate-900">{tr('Cách nhận điểm', 'How to earn points', '如何获得积分')}</p>
            <ul className="mt-2 space-y-2 text-xs leading-relaxed text-slate-600">
              <li className="flex gap-2">
                <LogIn className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF6B2C]" aria-hidden="true" />
                <span>
                  {tr(
                    'Đăng nhập mỗi ngày: +1 điểm (tính theo giờ Việt Nam).',
                    'Sign in each day: +1 point (Vietnam time).',
                    '每天登录：+1 分（按越南时间计算）。'
                  )}{' '}
                  <b className="text-slate-800">{Number(kinds.login) || 0}</b>
                </span>
              </li>
              <li className="flex gap-2">
                <HandHeart className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF6B2C]" aria-hidden="true" />
                <span>
                  {tr(
                    `Ủng hộ qua chuyển khoản: +1 điểm cho mỗi ${VND_PER_POINT.toLocaleString('vi-VN')}đ (tối đa ${MAX_POINTS_PER_DONATION} điểm mỗi khoản), khi nội dung chuyển khoản có mã của bạn`,
                    `Donating by bank transfer: +1 point per ${VND_PER_POINT.toLocaleString('en-US')} VND (up to ${MAX_POINTS_PER_DONATION} points per donation), when the transfer note includes your code`,
                    `转账捐赠：每 ${VND_PER_POINT.toLocaleString('en-US')} 越南盾 +1 分（每笔最多 ${MAX_POINTS_PER_DONATION} 分），转账备注需包含您的捐赠码`
                  )}{' '}
                  {code && (
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-bold text-slate-900" translate="no">
                      {code}
                    </code>
                  )}{' '}
                  <b className="text-slate-800">{Number(kinds.donation) || 0}</b>
                </span>
              </li>
              <li className="flex gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF6B2C]" aria-hidden="true" />
                <span>
                  {tr(
                    'Chuyển khoản quên ghi mã hoặc hoạt động đặc biệt: Quản trị viên cộng điểm thủ công.',
                    'Forgot the code, or a special activity: an administrator adds points by hand.',
                    '转账忘记写捐赠码或特别活动：由管理员手动加分。'
                  )}{' '}
                  <b className="text-slate-800">{Number(kinds.manual) || 0}</b>
                </span>
              </li>
            </ul>
            {onNavigatePage && (
              <button type="button" onClick={() => onNavigatePage('mysupport')} className="mt-3 text-xs font-bold text-[#F2561D] hover:underline">
                {tr('Xem mã ủng hộ và các khoản ủng hộ của tôi', 'See my donor code and donations', '查看我的捐赠码和捐赠记录')}
              </button>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p id="pts-public-label" className="text-sm font-extrabold text-slate-900">
                  {tr('Công khai điểm của tôi', 'Make my points public', '公开我的积分')}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {tr(
                    'Mặc định tắt: bảng xếp hạng chỉ hiện hạng và số điểm của bạn dưới tên “Chiến sĩ ẩn danh”. Khi bật, tên, ảnh đại diện và lịch hoạt động của bạn hiện công khai trên bảng xếp hạng và trang cá nhân. Bạn tắt lại được bất cứ lúc nào.',
                    'Off by default: the leaderboard only shows your rank and points as “Anonymous warrior”. When on, your name, photo and activity calendar are shown publicly on the leaderboard and your profile. You can turn it off at any time.',
                    '默认关闭：排行榜仅以“匿名战士”显示您的名次和积分。开启后，您的姓名、头像和活动日历将公开显示在排行榜和个人主页。您可随时关闭。'
                  )}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(data.points_public)}
                aria-labelledby="pts-public-label"
                onClick={togglePublic}
                disabled={busy}
                className={`relative mt-0.5 inline-block h-6 w-11 shrink-0 rounded-full transition disabled:opacity-60 ${data.points_public ? 'bg-[#F2561D]' : 'bg-slate-300'}`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${data.points_public ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>
            {note && (
              <p className="mt-2 text-xs font-semibold text-slate-700" role="status">
                {note}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}