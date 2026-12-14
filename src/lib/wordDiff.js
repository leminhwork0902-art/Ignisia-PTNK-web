/*
 * So sánh hai đoạn chữ theo từng từ (Q74): phần bị bỏ tô đỏ gạch ngang, phần thêm tô xanh gạch chân.
 * Tự viết thuật toán LCS (dãy con chung dài nhất), không dùng thư viện ngoài. Thuần JS để kiểm thử được.
 */

// Một "từ" là: dãy khoảng trắng, một chữ Hán (mỗi chữ một từ vì tiếng Trung không có dấu cách), dãy chữ/số liền nhau
// (kể cả chữ có dấu tiếng Việt), hoặc một dấu câu.
const CJK = '\\u3400-\\u4dbf\\u4e00-\\u9fff\\uf900-\\ufaff';
const TOKEN = new RegExp(`\\s+|[${CJK}]|(?:(?![${CJK}])[\\p{L}\\p{N}\\p{M}_’'])+|[^\\s]`, 'gu');

export function tokenize(text) {
  return String(text == null ? '' : text).match(TOKEN) || [];
}

/** Số ô tối đa của bảng LCS. Vượt quá thì dùng cách thô (bỏ hết đoạn giữa, thêm hết đoạn giữa) để trình duyệt không bị đơ. */
export const MAX_CELLS = 360000;

function pushSeg(out, type, text) {
  if (!text) return;
  const last = out[out.length - 1];
  if (last && last.type === type) last.text += text;
  else out.push({ type, text });
}

/**
 * @returns {{ segments: {type:'same'|'del'|'add', text:string}[], changed: boolean, coarse: boolean }}
 *   Ghép các đoạn 'same' + 'del' ra đúng bản cũ; ghép 'same' + 'add' ra đúng bản mới.
 */
export function diffWords(before, after) {
  const a = tokenize(before);
  const b = tokenize(after);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA -= 1;
    endB -= 1;
  }
  const out = [];
  pushSeg(out, 'same', a.slice(0, start).join(''));
  const midA = a.slice(start, endA);
  const midB = b.slice(start, endB);
  let coarse = false;
  if (midA.length === 0 || midB.length === 0) {
    pushSeg(out, 'del', midA.join(''));
    pushSeg(out, 'add', midB.join(''));
  } else if ((midA.length + 1) * (midB.length + 1) > MAX_CELLS) {
    coarse = true;
    pushSeg(out, 'del', midA.join(''));
    pushSeg(out, 'add', midB.join(''));
  } else {
    const n = midA.length;
    const m = midB.length;
    const w = m + 1;
    const dp = new Uint32Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i -= 1) {
      for (let j = m - 1; j >= 0; j -= 1) {
        dp[i * w + j] = midA[i] === midB[j] ? dp[(i + 1) * w + j + 1] + 1 : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    const dels = [];
    const adds = [];
    const flush = () => {
      pushSeg(out, 'del', dels.join(''));
      pushSeg(out, 'add', adds.join(''));
      dels.length = 0;
      adds.length = 0;
    };
    while (i < n && j < m) {
      if (midA[i] === midB[j]) {
        flush();
        pushSeg(out, 'same', midA[i]);
        i += 1;
        j += 1;
      } else if (dp[(i + 1) * w + j] >= dp[i * w + j + 1]) {
        dels.push(midA[i]);
        i += 1;
      } else {
        adds.push(midB[j]);
        j += 1;
      }
    }
    while (i < n) {
      dels.push(midA[i]);
      i += 1;
    }
    while (j < m) {
      adds.push(midB[j]);
      j += 1;
    }
    flush();
  }
  pushSeg(out, 'same', a.slice(endA).join(''));
  return { segments: out, changed: out.some((s) => s.type !== 'same'), coarse };
}

/** Các đoạn hiển thị cho một phía: 'before' = same + del (del được đánh dấu), 'after' = same + add. */
export function sidePartsOf(segments, side) {
  const drop = side === 'before' ? 'add' : 'del';
  const mark = side === 'before' ? 'del' : 'add';
  return segments.filter((s) => s.type !== drop).map((s) => ({ text: s.text, mark: s.type === mark }));
}

/**
 * Cắt gọn khi chữ dài mà vẫn thấy chỗ khác biệt đầu tiên: cửa sổ `limit` ký tự bắt đầu trước chỗ khác biệt `lead` ký tự.
 * @returns {{ parts: {text:string, mark:boolean}[], cutStart: boolean, cutEnd: boolean }}
 */
export function windowParts(parts, limit = 220, lead = 60) {
  const total = parts.reduce((s, p) => s + p.text.length, 0);
  if (total <= limit) return { parts, cutStart: false, cutEnd: false };
  let offset = 0;
  let first = -1;
  for (const p of parts) {
    if (p.mark) {
      first = offset;
      break;
    }
    offset += p.text.length;
  }
  const from = first < 0 ? 0 : Math.max(0, first - lead);
  const to = Math.min(total, from + limit);
  const out = [];
  let pos = 0;
  for (const p of parts) {
    const s = pos;
    const e = pos + p.text.length;
    pos = e;
    if (e <= from || s >= to) continue;
    out.push({ text: p.text.slice(Math.max(0, from - s), Math.min(p.text.length, to - s)), mark: p.mark });
  }
  return { parts: out, cutStart: from > 0, cutEnd: to < total };
}
