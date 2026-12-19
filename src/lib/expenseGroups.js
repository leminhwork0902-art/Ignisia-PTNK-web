/*
 * Nhóm khoản chi của chiến dịch. Nhóm do Ban Điều hành chọn cho từng dòng; dòng chưa chọn nằm ở "Chưa phân nhóm", web không tự đoán.
 */
export const EXPENSE_GROUPS = [
  { id: 'goods', label: { vi: 'Hiện vật & nguyên liệu', en: 'Goods & materials', zh: '物资与原料' } },
  { id: 'delivery', label: { vi: 'Trao tặng & vận chuyển', en: 'Handover & transport', zh: '发放与运输' } },
  { id: 'operation', label: { vi: 'Tổ chức & vận động', en: 'Running & fundraising', zh: '组织与筹款' } },
  { id: 'other', label: { vi: 'Khác', en: 'Other', zh: '其他' } },
];
export const UNGROUPED = { id: '', label: { vi: 'Chưa phân nhóm', en: 'Not grouped yet', zh: '未分组' } };

export function cleanExpenseGroup(value) {
  const id = String(value ?? '').trim();
  return EXPENSE_GROUPS.some((g) => g.id === id) ? id : '';
}

/** Tổng theo nhóm [{ id, label, amount, count, pct }]. Chưa dòng nào có nhóm thì trả [] (giao diện giữ danh sách phẳng như cũ). */
export function summarizeExpenseGroups(items) {
  const rows = (Array.isArray(items) ? items : []).filter((it) => it && Number(it.amount) > 0);
  if (!rows.some((it) => cleanExpenseGroup(it.group))) return [];
  const total = rows.reduce((s, it) => s + Number(it.amount), 0);
  return [...EXPENSE_GROUPS, UNGROUPED]
    .map((g) => {
      const mine = rows.filter((it) => cleanExpenseGroup(it.group) === g.id);
      const amount = mine.reduce((s, it) => s + Number(it.amount), 0);
      return { ...g, amount, count: mine.length, pct: Math.round((amount / total) * 100) };
    })
    .filter((g) => g.count > 0);
}
