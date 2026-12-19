/*
 * Thành tựu của câu lạc bộ cho trang Tổ chức & Nhân sự. Chỉ đếm từ dữ liệu đã công khai trên web; số nào chưa có nguồn thì không trả về.
 */
import { hasAcceptanceReport, isCampaignEnded } from './campaignState';

export function clubImpact(campaigns, stats) {
  const list = (Array.isArray(campaigns) ? campaigns : []).filter((c) => c && c.id);
  const items = [
    ['campaigns', list.length],
    ['done', list.filter((c) => isCampaignEnded(c)).length],
    ['gifts', Number(stats?.inCount) || 0],
    ['spent', Number(stats?.totalOut) || 0],
  ];
  return items.filter(([, v]) => v > 0).map(([id, value]) => ({ id, value }));
}

/** Chiến dịch đã có báo cáo nghiệm thu, giữ thứ tự có sẵn (mới nhất trước). */
export function reportedCampaigns(campaigns, limit = 6) {
  return (Array.isArray(campaigns) ? campaigns : []).filter((c) => c && c.id && hasAcceptanceReport(c)).slice(0, limit);
}
