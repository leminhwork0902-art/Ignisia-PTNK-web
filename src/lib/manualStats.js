/*
 * Số liệu LỊCH SỬ nhập tay (trước khi có web / trước khi có sao kê). Ban Điều hành bật ở "Quản lý nội dung → home.manual".
 * Nguyên tắc: chỉ CỘNG thêm vào số tự tính từ sao kê, không thay thế; số âm / không hợp lệ coi như 0; tắt công tắc là về như cũ.
 */
const num = (v) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function applyManualStats(stats, manual) {
  const base = {
    totalIn: Number(stats?.totalIn) || 0,
    totalOut: Number(stats?.totalOut) || 0,
    balance: Number(stats?.balance) || 0,
  };
  if (!manual || manual.on !== true) return { ...base, campaigns: 0, people: 0, meals: 0, gifts: 0, active: false, asOf: '', note: null };
  const amountIn = num(manual.amountIn);
  const amountOut = num(manual.amountOut);
  const totalIn = base.totalIn + amountIn;
  const totalOut = base.totalOut + amountOut;
  return {
    totalIn,
    totalOut,
    balance: totalIn - totalOut,
    campaigns: num(manual.campaigns),
    people: num(manual.people),
    meals: num(manual.meals),
    gifts: num(manual.gifts),
    active: amountIn + amountOut + num(manual.campaigns) + num(manual.people) + num(manual.meals) + num(manual.gifts) > 0,
    asOf: /^\d{4}-\d{2}-\d{2}$/.test(String(manual.asOf || '')) ? manual.asOf : '',
    note: manual.note && typeof manual.note === 'object' ? manual.note : null,
  };
}

/** Gộp số liệu mạng xã hội nhập tay (social.stats) với bản gốc, bỏ qua số không hợp lệ. */
export function mergeSocialStats(base, override) {
  const pick = (b, o) => {
    const out = { ...b };
    if (o && typeof o === 'object') {
      ['followers', 'following', 'likes'].forEach((k) => {
        const n = Number(o[k]);
        if (o[k] !== undefined && o[k] !== '' && Number.isFinite(n) && n >= 0) out[k] = Math.floor(n);
      });
      ['followersApprox', 'likesApprox'].forEach((k) => {
        if (typeof o[k] === 'boolean') out[k] = o[k];
      });
    }
    return out;
  };
  return {
    asOf: /^\d{4}-\d{2}-\d{2}$/.test(String(override?.asOf || '')) ? override.asOf : base.asOf,
    facebook: pick(base.facebook, override?.facebook),
    tiktok: pick(base.tiktok, override?.tiktok),
  };
}
