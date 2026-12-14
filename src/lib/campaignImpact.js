/*
 * "Đơn vị tác động" của một chiến dịch: Ban Điều hành tự khai một đơn vị và đơn giá, ví dụ "suất ăn" với 25.000 đ,
 * để người ủng hộ hình dung số tiền của mình tương đương bao nhiêu. Chỉ là cách nói quy đổi, KHÔNG phải cam kết:
 * không khai thì không hiện gì, không tự suy ra đơn giá.
 *
 * Lưu trong club_settings.config.campaignDetailsById[id] với hai trường impactUnitLabel (chữ) và impactUnitCost (số đồng).
 * Chạy được cả ở trình duyệt lẫn Node.
 */
export const IMPACT_LABEL_MAX = 40;
export const IMPACT_COST_MIN = 1000;
export const IMPACT_COST_MAX = 100000000;

const str = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();

/** Chuẩn hóa nhãn: bỏ khoảng trắng thừa, cắt còn tối đa IMPACT_LABEL_MAX ký tự. */
export function cleanImpactLabel(value) {
  return str(value).slice(0, IMPACT_LABEL_MAX).trim();
}

/** @returns {{label:string, cost:number}|null} null nếu chiến dịch chưa khai đủ cả nhãn lẫn đơn giá hợp lệ. */
export function impactUnit(campaign) {
  const c = campaign && typeof campaign === 'object' ? campaign : {};
  const label = cleanImpactLabel(c.impactUnitLabel);
  const cost = Math.round(Number(c.impactUnitCost));
  if (!label || !Number.isFinite(cost) || cost < IMPACT_COST_MIN || cost > IMPACT_COST_MAX) return null;
  return { label, cost };
}

/** Số đơn vị tương đương với một số tiền (làm tròn xuống). 0 nếu chưa khai đơn vị hoặc số tiền chưa đủ một đơn vị. */
export function impactCount(campaign, amount) {
  const u = impactUnit(campaign);
  const a = Number(amount);
  if (!u || !Number.isFinite(a) || a <= 0) return 0;
  return Math.floor(a / u.cost);
}

/**
 * Dòng chữ gợi ý khi người ủng hộ chọn số tiền: ví dụ { count: 4, label: 'suất ăn', cost: 25000 }.
 * null nếu không có gì để nói (chưa khai đơn vị, hoặc số tiền chưa đủ một đơn vị).
 */
export function impactForDonation(campaign, amount) {
  const u = impactUnit(campaign);
  const count = impactCount(campaign, amount);
  return u && count > 0 ? { count, label: u.label, cost: u.cost } : null;
}

/** Số đơn vị đã gây quỹ được: chỉ khi số đã gây quỹ có thật (> 0), không bao giờ từ số mục tiêu. */
export function impactRaised(campaign, raised) {
  const u = impactUnit(campaign);
  const count = impactCount(campaign, raised);
  return u && count > 0 ? { count, label: u.label, cost: u.cost } : null;
}

/** Kiểm tra hai ô nhập. Trả về null nếu ổn (kể cả để trống cả hai), hoặc 'both' | 'cost' | 'label'. */
export function validateImpactFields(label, costParsed, costRaw = '') {
  const hasLabel = Boolean(cleanImpactLabel(label));
  const hasCostText = Boolean(str(costRaw));
  if (!hasLabel && !hasCostText) return null;
  if (hasLabel !== hasCostText) return 'both';
  if (costParsed === null || costParsed < IMPACT_COST_MIN || costParsed > IMPACT_COST_MAX) return 'cost';
  return null;
}
