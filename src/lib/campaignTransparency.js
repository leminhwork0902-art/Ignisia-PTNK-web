/*
 * Bốn mốc minh bạch của một chiến dịch, để người xem thấy ngay chiến dịch đã công khai đến đâu.
 * Mỗi mốc chỉ "đạt" khi có dữ kiện thật trong dữ liệu công khai; không có thì để trống, không suy đoán và không bịa số.
 *
 *   plan     Có kế hoạch công khai (mô tả, câu chuyện, mục tiêu, ngày diễn ra hoặc bảng chi dự kiến)
 *   received Đã ghi nhận khoản thu (số đã gây quỹ có nguồn hoặc giao dịch thu trong sao kê)
 *   spent    Đã ghi nhận khoản chi (giao dịch chi trong sao kê hoặc bảng chi đã kê khai)
 *   proof    Đã có chứng từ (ít nhất một hóa đơn kèm đường dẫn https, hoặc hồ sơ nghiệm thu)
 *
 * Chạy được cả ở trình duyệt lẫn Node, không kéo React vào.
 */
import { campaignFigures, transactionsOfCampaign } from './campaignFacts.js';
import { hasAcceptanceReport } from './campaignState.js';

export const TRANSPARENCY_STEPS = ['plan', 'received', 'spent', 'proof'];

const str = (v) => String(v ?? '').trim();
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const HTTPS = /^https:\/\//i;

/**
 * @param {object} campaign
 * @param {object[]} transactions  sao kê công khai { type:'IN'|'OUT', campaign, note, amount, receiptUrl? }
 * @returns {{ steps: {id:string, done:boolean}[], done:number, total:number, hasProof:boolean, complete:boolean }}
 */
export function campaignTransparency(campaign, transactions = []) {
  const c = campaign && typeof campaign === 'object' ? campaign : {};
  const rows = transactionsOfCampaign(c, transactions);
  const ins = rows.filter((t) => t.type === 'IN');
  const outs = rows.filter((t) => t.type === 'OUT');
  const plan = Array.isArray(c.expenseBreakdown) ? c.expenseBreakdown : [];
  const planned = plan.filter((e) => e && str(e.label || e.item) && num(e.amount) > 0);

  const hasPlan = Boolean(
    str(c.summary) || str(c.storyContent) || num(c.goal) > 0 || str(c.eventDate) || str(c.endDate) || planned.length > 0
  );
  const hasReceived = campaignFigures(c).raised > 0 || ins.length > 0;
  const hasSpent = outs.some((t) => num(t.amount) > 0) || planned.length > 0;
  const hasReceipt =
    outs.some((t) => HTTPS.test(str(t.receiptUrl || t.receipt || t.proof))) ||
    planned.some((e) => HTTPS.test(str(e.receiptUrl)));
  const hasProof = hasReceipt || hasAcceptanceReport(c);

  const flags = { plan: hasPlan, received: hasReceived, spent: hasSpent, proof: hasProof };
  const steps = TRANSPARENCY_STEPS.map((id) => ({ id, done: flags[id] }));
  const done = steps.filter((s) => s.done).length;
  return { steps, done, total: steps.length, hasProof, complete: done === steps.length };
}

/** Nhãn ba ngôn ngữ cho từng mốc: { vi, en, zh }. */
export const TRANSPARENCY_LABELS = {
  plan: { vi: 'Kế hoạch công khai', en: 'Public plan', zh: '公开计划' },
  received: { vi: 'Đã ghi nhận thu', en: 'Income recorded', zh: '已记录收入' },
  spent: { vi: 'Đã ghi nhận chi', en: 'Spending recorded', zh: '已记录支出' },
  proof: { vi: 'Đã có chứng từ', en: 'Receipts published', zh: '已有凭证' },
};
