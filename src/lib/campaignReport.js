/*
 * Báo cáo một trang sau chiến dịch (in ra A4 hoặc lưu PDF). Gộp những gì đã công khai trên trang chiến dịch:
 * số liệu có nguồn, khoản chi đã kê khai, kết quả và ảnh nghiệm thu. Không có tên người ủng hộ và không có thông tin liên hệ cá nhân.
 */
import { campaignFigures, transactionsOfCampaign } from './campaignFacts.js';
import { clip } from './printSheet.js';

const toNum = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const str = (v) => String(v ?? '').trim();
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const HTTPS = /^https:\/\//i;

/**
 * @returns {{
 *  title:string, recipient:string, completedDate:string, summary:string,
 *  fundMode:'progress'|'amount'|'pending', raised:number, goal:number, pct:number, supporters:number,
 *  spent:number, spentSource:'ledger'|'plan'|'none', left:number|null,
 *  receiptPct:number|null, receiptCount:number, expenseCount:number,
 *  lines:{label:string, amount:number, hasReceipt:boolean}[], hiddenLines:number,
 *  metrics:{value:string,label:string}[], highlights:string[], photos:{url:string,caption:string}[]
 * }}
 */
export function buildCampaignReportModel({ campaign, transactions = [], maxLines = 6, maxMetrics = 4, maxPhotos = 3 } = {}) {
  const c = campaign || {};
  const fig = campaignFigures(c);
  const rows = transactionsOfCampaign(c, transactions);
  const donors = rows.filter((t) => t.type === 'IN');
  const outs = rows.filter((t) => t.type === 'OUT');
  const outTotal = outs.reduce((s, t) => s + toNum(t.amount), 0);
  const planLines = (Array.isArray(c.expenseBreakdown) ? c.expenseBreakdown : [])
    .map((e) => ({ label: str(e && (e.label || e.item)), amount: toNum(e && e.amount), hasReceipt: HTTPS.test(str(e && e.receiptUrl)) }))
    .filter((e) => e.label && e.amount > 0);
  const planTotal = planLines.reduce((s, e) => s + e.amount, 0);

  const spentSource = outTotal > 0 ? 'ledger' : planTotal > 0 ? 'plan' : 'none';
  const spent = spentSource === 'ledger' ? outTotal : spentSource === 'plan' ? planTotal : 0;

  // Dòng chi: ưu tiên bảng kê khai của chiến dịch (có tên hạng mục), không có thì lấy từ sao kê.
  const allLines =
    planLines.length > 0
      ? planLines
      : outs
          .map((t) => ({ label: str(t.note || t.sender) || 'Khoản chi', amount: toNum(t.amount), hasReceipt: Boolean(t.receiptUrl || t.receipt || t.proof) }))
          .filter((e) => e.amount > 0);
  const lines = allLines.slice(0, maxLines);

  const withReceipt = outs.filter((t) => t.receiptUrl || t.receipt || t.proof);
  const receiptAmount = withReceipt.reduce((s, t) => s + toNum(t.amount), 0);

  const pr = c.postReport && typeof c.postReport === 'object' ? c.postReport : {};
  const metrics = (Array.isArray(pr.impactMetrics) ? pr.impactMetrics : Array.isArray(pr.impactStats) ? pr.impactStats : [])
    .filter((m) => m && (str(m.value) || str(m.label)))
    .map((m) => ({ value: clip(m.value, 18), label: clip(m.label, 48) }))
    .slice(0, maxMetrics);
  const photos = (Array.isArray(pr.acceptancePhotos) ? pr.acceptancePhotos : Array.isArray(pr.gallery) ? pr.gallery : [])
    .filter((p) => p && HTTPS.test(str(p.url)))
    .map((p) => ({ url: str(p.url), caption: clip(p.caption, 70) }))
    .slice(0, maxPhotos);

  return {
    title: clip(c.title, 110),
    recipient: clip(c.recipientOrg, 90),
    completedDate: ISO.test(str(pr.completedDate)) ? str(pr.completedDate) : str(pr.completedDate).slice(0, 24),
    summary: clip(pr.summary || c.summary, 380),
    fundMode: fig.mode,
    raised: fig.raised,
    goal: fig.goal,
    pct: fig.pct,
    supporters: donors.length || fig.supporters,
    spent,
    spentSource,
    left: fig.raised > 0 && spent > 0 ? Math.max(0, fig.raised - spent) : null,
    receiptPct: outTotal > 0 ? Math.round((receiptAmount / outTotal) * 100) : null,
    receiptCount: outs.length > 0 ? withReceipt.length : planLines.filter((e) => e.hasReceipt).length,
    expenseCount: outs.length > 0 ? outs.length : planLines.length,
    lines,
    hiddenLines: Math.max(0, allLines.length - lines.length),
    metrics,
    highlights: (Array.isArray(pr.highlights) ? pr.highlights : []).map((h) => clip(h, 100)).filter(Boolean).slice(0, 3),
    photos,
  };
}
