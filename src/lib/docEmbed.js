// Nhận dạng liên kết tài liệu làm việc và đổi sang địa chỉ nhúng được vào khung "Làm task".
// Chỉ các máy chủ có trong CSP (vercel.json > frame-src) mới nhúng được; các liên kết khác chỉ mở tab mới.
import { safeUrl } from './safeUrl';

/**
 * @typedef {'docs'|'sheets'|'slides'|'forms'|'drive'|'canva'|'figma'|'other'} DocKind
 * @returns {{ kind: DocKind, embedUrl: string, canEmbed: boolean, viewOnly: boolean, url: string }}
 */
export function classifyDocUrl(raw) {
  const url = typeof raw === 'string' ? raw.trim() : '';
  const none = { kind: 'other', embedUrl: '', canEmbed: false, viewOnly: false, url };
  if (!url) return none;
  let u;
  try {
    u = new URL(url);
  } catch {
    return none;
  }
  if (u.protocol !== 'https:') return none;
  const host = u.hostname.toLowerCase();
  const path = u.pathname;

  if (host === 'docs.google.com') {
    const m = path.match(/^\/(document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]+)/);
    if (m) {
      const kind = m[1] === 'document' ? 'docs' : m[1] === 'spreadsheets' ? 'sheets' : 'slides';
      let embedUrl = `https://docs.google.com/${m[1]}/d/${m[2]}/edit?rm=minimal`;
      // Giữ đúng trang tính đang trỏ tới (gid) để mở đúng tab của Google Sheet.
      if (kind === 'sheets') {
        const gid = (u.hash.match(/gid=(\d+)/) || u.search.match(/[?&]gid=(\d+)/) || [])[1];
        if (gid) embedUrl += `#gid=${gid}`;
      }
      return { kind, embedUrl, canEmbed: true, viewOnly: false, url };
    }
    if (path.startsWith('/forms/')) {
      const clean = new URL(u.toString());
      clean.searchParams.set('embedded', 'true');
      return { kind: 'forms', embedUrl: clean.toString(), canEmbed: true, viewOnly: false, url };
    }
    return { kind: 'other', embedUrl: u.toString(), canEmbed: true, viewOnly: false, url };
  }

  if (host === 'drive.google.com') {
    const file = path.match(/^\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (file) {
      return { kind: 'drive', embedUrl: `https://drive.google.com/file/d/${file[1]}/preview`, canEmbed: true, viewOnly: true, url };
    }
    const folder = path.match(/^\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]+)/);
    if (folder) {
      return { kind: 'drive', embedUrl: `https://drive.google.com/embeddedfolderview?id=${folder[1]}#list`, canEmbed: true, viewOnly: true, url };
    }
    const id = u.searchParams.get('id');
    if (path === '/open' && id && /^[a-zA-Z0-9_-]+$/.test(id)) {
      return { kind: 'drive', embedUrl: `https://drive.google.com/file/d/${id}/preview`, canEmbed: true, viewOnly: true, url };
    }
    return none;
  }

  if (host === 'canva.com' || host === 'www.canva.com') {
    const m = path.match(/^\/design\/([A-Za-z0-9_-]+)\/([A-Za-z0-9_-]+)/);
    if (m) {
      // Canva chỉ nhúng được chế độ xem; chỉnh sửa phải mở tab mới.
      return { kind: 'canva', embedUrl: `https://www.canva.com/design/${m[1]}/${m[2]}/view?embed`, canEmbed: true, viewOnly: true, url };
    }
    return { ...none, kind: 'canva' };
  }

  if (host === 'figma.com' || host === 'www.figma.com') {
    if (/^\/(file|design|proto|board|slides|deck)\//.test(path)) {
      const embedUrl = `https://www.figma.com/embed?embed_host=ignisia&url=${encodeURIComponent(u.toString())}`;
      return { kind: 'figma', embedUrl, canEmbed: true, viewOnly: true, url };
    }
    return { ...none, kind: 'figma' };
  }

  return none;
}

/** Gộp mọi liên kết tài liệu của một task: "Tài liệu chính", các khối link, rồi bài đã nộp. Bỏ trùng theo link. */
export function getTaskDocs(task, tr = (vi) => vi) {
  const out = [];
  const seen = new Set();
  const add = (label, rawUrl, role = 'work') => {
    const url = typeof rawUrl === 'string' ? rawUrl.trim() : '';
    if (!url || seen.has(url) || safeUrl(url, '') === '') return;
    seen.add(url);
    out.push({ id: `${role}-${out.length}`, label: String(label || '').trim(), url, role });
  };
  add(tr('Tài liệu chính', 'Main document', '主要文档'), task?.docUrl, 'main');
  if (Array.isArray(task?.taskBlocks)) {
    task.taskBlocks.forEach((b, i) => {
      if (b && b.type === 'link') {
        add(b.label || tr(`Tài liệu #${i + 1}`, `Document #${i + 1}`, `文档 #${i + 1}`), b.url, 'link');
      }
    });
  }
  add(tr('Sản phẩm nộp bài', 'Submitted work', '已提交作品'), task?.submissionUrl, 'submission');
  return out;
}

export function docKindLabel(kind, tr) {
  const map = {
    docs: tr('Google Docs', 'Google Docs', 'Google 文档'),
    sheets: tr('Google Sheets', 'Google Sheets', 'Google 表格'),
    slides: tr('Google Slides', 'Google Slides', 'Google 幻灯片'),
    forms: tr('Google Forms', 'Google Forms', 'Google 表单'),
    drive: tr('Google Drive', 'Google Drive', 'Google 云端硬盘'),
    canva: 'Canva',
    figma: 'Figma',
    other: tr('Liên kết khác', 'Other link', '其他链接'),
  };
  return map[kind] || map.other;
}
