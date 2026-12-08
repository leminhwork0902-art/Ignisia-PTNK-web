/*
 * Tìm kiếm theo từ (token) có % tương đồng, không phụ thuộc dấu tiếng Việt, hiểu cả chữ Hán.
 * Dùng cho thanh tìm kiếm trên web (Ctrl+K, "/") và cho Bé Lửa chọn câu hỏi thường gặp gần nhất.
 *
 * Điểm 0..1 = 75% "câu hỏi phủ được bao nhiêu từ của mục" (từ hiếm nặng hơn từ phổ biến như "là", "gì", "the")
 *           + 25% độ giống chuỗi ký tự (Dice trên bộ ba ký tự).
 * Từ khớp được tính: giống hệt (1.0), đầu từ (0.85), gõ sai một chữ (0.7). Gõ trọn cả cụm nằm trong mục thì tối thiểu 0.9.
 */

export function normalizeSearch(input) {
  return String(input ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9㐀-鿿]+/g, ' ')
    .trim();
}

const CJK = /[㐀-鿿]/;

/** Tách từ: chữ Latin theo khoảng trắng; chữ Hán tách từng chữ (mỗi chữ là một từ vì tiếng Trung không có khoảng trắng). */
export function tokenize(input) {
  const norm = normalizeSearch(input);
  if (!norm) return [];
  const out = [];
  for (const word of norm.split(' ')) {
    if (!word) continue;
    if (CJK.test(word)) {
      let latin = '';
      for (const ch of word) {
        if (CJK.test(ch)) {
          if (latin) {
            out.push(latin);
            latin = '';
          }
          out.push(ch);
        } else latin += ch;
      }
      if (latin) out.push(latin);
    } else out.push(word);
  }
  return out;
}

function levenshtein(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    let diag = prev[0];
    prev[0] = i;
    let rowMin = prev[0];
    for (let j = 1; j <= b.length; j += 1) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
      if (prev[j] < rowMin) rowMin = prev[j];
    }
    if (rowMin > max) return max + 1;
  }
  return prev[b.length];
}

/** Mức khớp của một từ truy vấn với tập từ của mục: 0, 0.7, 0.85 hoặc 1. */
export function tokenMatch(q, docTokens) {
  let best = 0;
  const isCjk = CJK.test(q);
  for (const d of docTokens) {
    if (d === q) return 1;
    if (isCjk) continue;
    if (q.length >= 3 && d.startsWith(q)) best = Math.max(best, 0.85);
    else if (q.length >= 4 && d.length >= 4) {
      const max = q.length >= 8 ? 2 : 1;
      if (levenshtein(q, d, max) <= max) best = Math.max(best, 0.7);
    }
  }
  return best;
}

function trigrams(s) {
  const t = ` ${s} `;
  const set = new Set();
  for (let i = 0; i + 3 <= t.length; i += 1) set.add(t.slice(i, i + 3));
  return set;
}

function dice(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  a.forEach((x) => {
    if (b.has(x)) inter += 1;
  });
  return (2 * inter) / (a.size + b.size);
}

/**
 * Chuẩn bị một "chỉ mục" từ danh sách chữ để chấm điểm nhanh nhiều lần.
 * @param {string[]} texts  mỗi phần tử là toàn bộ chữ của một mục (đã nối các ngôn ngữ / từ khóa nếu cần)
 */
export function buildIndex(texts) {
  const docs = texts.map((t) => {
    const norm = normalizeSearch(t);
    const tokens = tokenize(t);
    return { norm, tokens, set: new Set(tokens), tri: trigrams(norm) };
  });
  const df = new Map();
  docs.forEach((d) => d.set.forEach((tok) => df.set(tok, (df.get(tok) || 0) + 1)));
  const n = Math.max(1, docs.length);
  const idf = (tok) => Math.log(1 + n / (1 + (df.get(tok) || 0)));
  return { docs, idf };
}

/** Điểm 0..1 của truy vấn với mục thứ i trong chỉ mục. */
export function scoreAt(index, i, query) {
  const doc = index.docs[i];
  const qTokens = [...new Set(tokenize(query))];
  const qNorm = normalizeSearch(query);
  if (!doc || !qTokens.length || !doc.norm) return 0;
  let num = 0;
  let den = 0;
  for (const q of qTokens) {
    const w = index.idf(q) + 0.05;
    den += w;
    num += w * tokenMatch(q, doc.tokens);
  }
  const cover = den ? num / den : 0;
  const sim = dice(trigrams(qNorm), doc.tri);
  let score = 0.75 * cover + 0.25 * sim;
  if (qNorm.length >= 3 && doc.norm.includes(qNorm)) score = Math.max(score, 0.9);
  // Chỉ một từ rất ngắn / chung chung không đủ để coi là "giống": giữ trần thấp.
  if (qTokens.length === 1 && qTokens[0].length < 3 && !CJK.test(qTokens[0])) score = Math.min(score, 0.5);
  return Math.max(0, Math.min(1, score));
}

/**
 * Xếp hạng danh sách mục theo truy vấn.
 * @returns {{item: any, score: number, percent: number, index: number}[]} đã lọc theo ngưỡng, điểm cao trước
 */
export function rankItems(query, items, getText, { threshold = 0.6, limit = 20, index } = {}) {
  if (!normalizeSearch(query)) return [];
  const idx = index || buildIndex(items.map((it) => getText(it)));
  const out = [];
  for (let i = 0; i < items.length; i += 1) {
    const score = scoreAt(idx, i, query);
    if (score >= threshold) out.push({ item: items[i], score, percent: Math.round(score * 100), index: i });
  }
  out.sort((a, b) => b.score - a.score || a.index - b.index);
  return out.slice(0, limit);
}
