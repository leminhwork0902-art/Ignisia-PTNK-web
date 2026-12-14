import React, { useEffect, useState } from 'react';
import { FileText, HandHeart, Loader2 } from 'lucide-react';
import PrintSheet, { usePrintJob } from './PrintSheet';
import VolunteerCertificateSheet from './VolunteerCertificateSheet';
import { CLUB_CONFIG } from '../data/clubConfig';
import { buildCertificateModel } from '../lib/certificate';
import { getTodayVn } from '../lib/time';
import { fetchMyVolunteerHistory } from '../lib/clubApi';
import { goToPath } from '../lib/profileApi';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { useTr } from '../lib/tr';

const dateVn = (iso, lang = 'vi') => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(lang === 'zh' ? 'zh-CN' : lang === 'en' ? 'en-GB' : 'vi-VN');
};

/** Các hoạt động thiện nguyện đã được Ban điều hành xác nhận cho chính mình. */
export default function VolunteerHistory({ onNavigatePage, displayName = '' }) {
  const tr = useTr();
  const [rows, setRows] = useState(null);
  const [job, print] = usePrintJob();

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

  if (rows === null) return <Loader2 className="h-5 w-5 animate-spin text-slate-500" />;

  return (
    <div data-testid="volunteer-history">
      {rows.length === 0 ? (
        <p className="flex items-start gap-2 text-sm text-slate-500">
          <HandHeart className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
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
                <p className="truncate text-sm font-extrabold text-slate-900 hover:text-brand">{r.campaign_title || r.campaign_id}</p>
                <p className="text-[11px] text-slate-500">{tr('Xác nhận ngày', 'Confirmed on', '确认日期')} {dateVn(r.confirmed_at, tr.lang)}</p>
              </button>
              {r.points_awarded > 0 && (
                <span className="shrink-0 rounded-full bg-orange-50 px-3 py-1 text-xs font-extrabold text-brand-ember">+{r.points_awarded} {tr('điểm', 'pts', '分')}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {rows.length > 0 && String(displayName).trim() ? (
        <div className="mt-4">
          <button type="button" onClick={() => print('certificate')} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2 text-xs font-extrabold text-slate-700 hover:border-orange-200 hover:text-brand" data-testid="certificate-btn">
            <FileText className="h-4 w-4" aria-hidden="true" />
            {tr('Tải giấy xác nhận tham gia (PDF)', 'Download participation certificate (PDF)', '下载参与证明（PDF）')}
          </button>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
            {tr(
              'Giấy cần chữ ký của Ban Điều Hành mới có giá trị. Hãy in ra rồi nhờ Ban Điều Hành ký.',
              'The certificate is valid only with the Executive Board signature. Print it and ask the board to sign.',
              '证明须有执行委员会签名才有效。请打印后请委员会签字。'
            )}
          </p>
        </div>
      ) : null}
      {job && (
        <PrintSheet>
          <VolunteerCertificateSheet
            model={buildCertificateModel({ name: displayName, rows, issuedAt: getTodayVn() })}
            clubName={CLUB_CONFIG.name}
            logo={CLUB_CONFIG.logo}
          />
        </PrintSheet>
      )}
      <button type="button" onClick={() => onNavigatePage && onNavigatePage('campaigns', 'schedule')} className="mt-4 text-xs font-bold text-brand-deep hover:underline">
        {tr('Xem lịch hoạt động của câu lạc bộ', 'See the club schedule', '查看社团活动日程')}
      </button>
    </div>
  );
}
