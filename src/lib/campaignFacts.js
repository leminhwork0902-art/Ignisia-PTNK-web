/**
 * Số liệu gây quỹ của một chiến dịch: quyết định hiện thanh tiến độ, hiện số đã gây quỹ, hay chỉ ghi "đang cập nhật".
 *
 * Nguyên tắc (Đợt 12): chỉ hiện số có nguồn (booklet, sao kê). goal / raised bằng 0 nghĩa là chưa có số liệu có nguồn,
 * nên không vẽ thanh 0% hay ghi "0 đ" làm người xem tưởng chiến dịch chưa ai ủng hộ.
 *
 *  - 'progress': có mục tiêu (goal > 0) → số đã gây quỹ + % + thanh tiến độ.
 *  - 'amount':   chưa có mục tiêu nhưng có số đã gây quỹ → chỉ hiện số tiền.
 *  - 'pending':  chưa có số nào → "Đang cập nhật số liệu".
 */
const toNum = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function campaignFigures(camp) {
  const goal = toNum(camp?.goal);
  const raised = toNum(camp?.raised);
  const supporters = Math.floor(toNum(camp?.supporters));
  if (goal > 0) {
    const pct = Math.max(0, Math.min(100, Math.round((raised / goal) * 100)));
    return { mode: 'progress', goal, raised, supporters, pct };
  }
  if (raised > 0) return { mode: 'amount', goal: 0, raised, supporters, pct: 0 };
  return { mode: 'pending', goal: 0, raised: 0, supporters, pct: 0 };
}

/** Phần trăm tiến độ để xếp hạng: chiến dịch chưa có mục tiêu tính 0. */
export function progressPct(camp) {
  return campaignFigures(camp).pct;
}

/** Giao dịch trong sao kê thuộc về một chiến dịch (khớp theo mã nội bộ, mã chiến dịch hoặc tên). */
export function transactionsOfCampaign(campaign, transactions) {
  if (!campaign || !Array.isArray(transactions)) return [];
  const campId = String(campaign.id || '').trim().toLowerCase();
  const code = String(campaign.code || '').trim().toLowerCase();
  const title = String(campaign.title || '').trim().toLowerCase();
  return transactions.filter((item) => {
    const txCampId = String(item.campaignId || item.campaign_id || '').trim().toLowerCase();
    const txCamp = String(item.campaign || '').toLowerCase();
    const txNote = String(item.note || '').toLowerCase();
    if (campId && txCampId && txCampId === campId) return true;
    if (code && (txCamp.includes(code) || txNote.includes(code))) return true;
    if (title && txCamp.includes(title)) return true;
    return false;
  });
}
