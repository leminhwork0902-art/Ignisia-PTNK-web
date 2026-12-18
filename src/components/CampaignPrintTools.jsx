import React, { useMemo, useState } from 'react';
import { Check, Code2, FileText, Printer } from 'lucide-react';
import CampaignPoster from './CampaignPoster';
import CampaignReportSheet from './CampaignReportSheet';
import PrintSheet, { usePrintJob } from './PrintSheet';
import { buildCampaignReportModel } from '../lib/campaignReport';
import { embedSnippet } from '../lib/embedCard';
import { getTodayVn } from '../lib/time';
import { buildPosterModel } from '../lib/posterModel';
import { copyToClipboard } from '../lib/socialShare';
import { useTr } from '../lib/tr';

const BTN =
  'flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 transition hover:border-orange-200 hover:text-brand';

/**
 * Ba công cụ nhỏ ở cột phải trang chiến dịch: áp phích A4 có mã QR (PDF), báo cáo một trang sau chiến dịch (PDF),
 * và mã nhúng thẻ chiến dịch (cho Ban điều hành / Trưởng Phó ban).
 */
export default function CampaignPrintTools({ campaign, transactions = [], clubConfig, tier = 'guest', ended = false, hasReport = false }) {
  const tr = useTr();
  const [job, print] = usePrintJob();
  const [showEmbed, setShowEmbed] = useState(false);
  const [copied, setCopied] = useState(false);
  const canEmbed = tier === 'admin' || tier === 'lead';
  const origin = typeof window === 'undefined' ? '' : window.location.origin;

  const poster = useMemo(
    () => (job === 'poster' ? buildPosterModel(campaign, { origin, lang: tr.lang, ended }) : null),
    [job, campaign, origin, tr.lang, ended]
  );
  const report = useMemo(() => (job === 'report' ? buildCampaignReportModel({ campaign, transactions }) : null), [job, campaign, transactions]);
  const snippet = useMemo(() => (showEmbed ? embedSnippet(campaign, origin, tr.lang) : ''), [showEmbed, campaign, origin, tr.lang]);

  const copy = async () => {
    if (await copyToClipboard(snippet)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div className="mt-2 space-y-2" data-testid="campaign-print-tools">
      <button type="button" onClick={() => print('poster')} className={BTN} data-testid="poster-btn">
        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{tr('Áp phích A4 có mã QR (PDF)', 'A4 poster with QR code (PDF)', '带二维码的 A4 海报（PDF）')}</span>
      </button>
      {(ended || hasReport) && (
        <button type="button" onClick={() => print('report')} className={BTN} data-testid="report-btn">
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{tr('Báo cáo sau chiến dịch, 1 trang (PDF)', 'Post-campaign report, 1 page (PDF)', '项目结项报告，一页（PDF）')}</span>
        </button>
      )}
      {canEmbed && (
        <div>
          <button type="button" onClick={() => setShowEmbed((v) => !v)} className={BTN} aria-expanded={showEmbed} data-testid="embed-btn">
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{tr('Mã nhúng thẻ chiến dịch', 'Embed code for this campaign', '项目卡片嵌入代码')}</span>
          </button>
          {showEmbed && (
            <div className="mt-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <label htmlFor="embed-snippet" className="text-[11px] font-bold text-slate-700">
                {tr('Dán đoạn này vào trang web khác', 'Paste this into another website', '粘贴到其他网站')}
              </label>
              <textarea id="embed-snippet" readOnly rows={4} value={snippet} onFocus={(e) => e.target.select()} className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2 font-mono text-[11px] text-slate-700" data-testid="embed-snippet" />
              <button type="button" onClick={copy} className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-orange-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-orange-800" data-testid="embed-copy">
                {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Code2 className="h-3.5 w-3.5" aria-hidden="true" />}
                {copied ? tr('Đã chép', 'Copied', '已复制') : tr('Chép mã', 'Copy code', '复制代码')}
              </button>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                {tr(
                  'Thẻ chỉ hiện trong trang khác sau khi máy chủ được bật cho phép nhúng. Làm một lần theo tài liệu THE_NHUNG trong thư mục docs.',
                  'The card only shows on other sites once the server allows embedding. Do this once, following the THE_NHUNG guide in the docs folder.',
                  '服务器开启嵌入许可后，卡片才会在其他网站显示。请按 docs 文件夹中的 THE_NHUNG 说明操作一次。'
                )}
              </p>
            </div>
          )}
        </div>
      )}
      {job && (
        <PrintSheet>
          {poster && <CampaignPoster model={poster} clubName={clubConfig?.name || 'IGNISIA PTNK'} logo={clubConfig?.logo} />}
          {report && <CampaignReportSheet model={report} clubName={clubConfig?.name || 'IGNISIA PTNK'} generatedAt={getTodayVn()} />}
        </PrintSheet>
      )}
    </div>
  );
}
