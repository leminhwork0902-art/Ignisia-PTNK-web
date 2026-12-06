import React, { useEffect, useState } from 'react';
import { HandHeart, Loader2 } from 'lucide-react';
import { fetchMyVolunteerHistory } from '../lib/clubApi';
import { goToPath } from '../lib/profileApi';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { useTr } from '../lib/tr';

const dateVn = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('vi-VN');
};

/** Các hoạt động thiện nguyện đã được Ban điều hành xác nhận cho chính mình. */
export default function VolunteerHistory({ onNavigatePage }) {
  const tr = useTr();
  const [rows, setRows] = useState(null);

  useEffect(() => {
    let alive = true;
    if (!isSupabaseConfigured) {
      setRows([]);
      return undefined;
    }
    fetchMyVolunteerHistory().then((r) => alive && setRows(r));
    return () => {
      alive = false;
    };
  }, []);

  if (rows === null) return <Loader2 className="h-5 w-5 animate-spin text-slate-400" />;

  return (
    <div data-testid="volunteer-history">
      {rows.length === 0 ? (
        <p className="flex items-start gap-2 text-sm text-slate-500">
          <HandHeart className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B2C]" aria-hidden="true" />
          {tr(
            'Chưa có hoạt động nào được xác nhận. Bấm “Đăng ký hỗ trợ” trong trang chi tiết chiến dịch, Ban điều hành xác nhận xong sẽ hiện ở đây.',
            'No confirmed activity yet. Press “Sign up to help” on a campaign page. Once the Executive Board confirms, it shows up here.',
            '暂无已确认的活动。在项目页面点击“报名参与”，执行委员会确认后会显示在这里。'
          )}
        </p>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((r) => (
            <li key={`${r.campaign_id}-${r.confirmed_at}`} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
              <button type="button" onClick={() => goToPath(`/chien-dich/${encodeURIComponent(r.campaign_id)}`)} className="min-w-0 text-left">
                <p className="truncate text-sm font-extrabold text-slate-900 hover:text-[#FF6B2C]">{r.campaign_title || r.campaign_id}</p>
                <p className="text-[11px] text-slate-500">{tr('Xác nhận ngày', 'Confirmed on', '确认日期')} {dateVn(r.confirmed_at)}</p>
              </button>
              {r.points_awarded > 0 && (
                <span className="shrink-0 rounded-full bg-orange-50 px-3 py-1 text-xs font-extrabold text-[#E2501A]">+{r.points_awarded} {tr('điểm', 'pts', '分')}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      <button type="button" onClick={() => onNavigatePage && onNavigatePage('campaigns', 'schedule')} className="mt-4 text-xs font-bold text-[#F2561D] hover:underline">
        {tr('Xem lịch hoạt động của câu lạc bộ', 'See the club schedule', '查看社团活动日程')}
      </button>
    </div>
  );
}
