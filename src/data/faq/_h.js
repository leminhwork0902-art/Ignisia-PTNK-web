/* Hàm dựng một mục FAQ: f(id, nhóm, hỏiVI, hỏiEN, hỏiZH, đápVI, đápEN, đápZH, từ khóa thêm).
 * Mọi mục có đủ 3 ngôn ngữ (kiểm tra trong tests/faq.test.mjs). Chỉ ghi dữ kiện có trong web, 4 booklet hoặc mô tả công việc. */
export const f = (id, cat, qv, qe, qz, av, ae, az, kw = '') => ({
  id,
  cat,
  q: { vi: qv, en: qe, zh: qz },
  a: { vi: av, en: ae, zh: az },
  kw,
  audience: 'public',
});
