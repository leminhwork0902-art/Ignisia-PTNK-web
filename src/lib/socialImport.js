/*
 * Đưa nội dung một bài Facebook / TikTok vào web: mã bookmarklet đọc bài đang mở, đọc dữ liệu bookmarklet trả về,
 * nhận diện ảnh tạm thời, biến link trong bài thành chữ bấm được.
 * Mọi hàm ở đây là hàm thuần (không đụng trình duyệt / mạng) nên có bài kiểm thử riêng (tests/social.test.mjs).
 */
import { safeHttpUrl, safeImageUrl } from './socialUtil';

export const MAX_IMPORT_IMAGES = 20;
export const MAX_IMPORT_TEXT = 5000;
export const MAX_IMPORT_TITLE = 140;

/* ------------------------------------------------------------------ bookmarklet */

/*
 * Mã chạy trên trang Facebook / TikTok của người dùng (đã đăng nhập, thấy đủ bài). Khác bản cũ:
 *  - Đọc đúng nội dung đang hiện trên trang (chữ + ảnh), không dựa vào thẻ <meta> (Facebook không cập nhật thẻ này khi bấm vào bài).
 *  - Tự bấm "Xem thêm" để lấy đủ chữ.
 *  - Giữ nguyên link đầy đủ (bản cũ cắt mất phần sau dấu ?, làm nhiều bài bị trùng link).
 *  - Báo ngay số ký tự / số ảnh đã lấy được; không lấy được gì thì báo rõ thay vì sao chép dữ liệu rỗng.
 * Quy tắc khi sửa: chỉ dùng cú pháp cũ (var, function), mỗi câu lệnh kết thúc bằng dấu chấm phẩy, không dùng chú thích //,
 * không dùng ký tự % (trình duyệt hiểu nhầm trong địa chỉ javascript:), chữ báo bằng tiếng Việt không dấu.
 */
const BOOKMARKLET_SOURCE = `
(function(){
var D=document,L=location,W=window;
var MORE=/^(\\u2026|\\.\\.\\.)?\\s*(xem th\\u00eam|xem them|see more|\\u67e5\\u770b\\u66f4\\u591a|\\u66f4\\u591a)$/i;
function tx(e){return String(e&&(e.innerText||e.textContent)||'').replace(/\\u00a0/g,' ').replace(/\\r/g,'').trim();}
function all(r,s){return [].slice.call(r.querySelectorAll(s));}
function meta(k){var m=D.querySelector('meta[property="'+k+'"],meta[name="'+k+'"]');return m&&m.content?m.content:'';}
var root=D.querySelector('[role="dialog"] [role="article"]')||D.querySelector('[role="dialog"]')||D.querySelector('[role="article"]')||D.querySelector('[role="main"]')||D.body;
var host=L.hostname;
function more(){var n=0;all(root,'[role="button"],div[tabindex="0"],span[tabindex="0"]').forEach(function(b){if(MORE.test(tx(b))){n++;try{b.click();}catch(e){}}});return n;}
function read(){
var content='';
var m=root.querySelector('[data-ad-rendering-role="story_message"],[data-ad-comet-preview="message"],[data-ad-preview="message"],[data-e2e="browse-video-desc"],[data-e2e="video-desc"]');
if(m){content=tx(m);}
if(!content){
var best='';
all(root,'div[dir="auto"],span[dir="auto"]').forEach(function(e){
if(e.closest('ul')||e.closest('a')||e.closest('[role="button"]')){return;}
var t=tx(e);
if(t.length>best.length){best=t;}
});
content=best;
}
if(!content){content=meta('og:description');}
var seen={},imgs=[];
all(root.tagName==='BODY'?D.body:root,'img').forEach(function(i){
var s=i.currentSrc||i.src||'';
if(!/^https:/.test(s)){return;}
var w=i.naturalWidth||i.width||i.clientWidth||0;
if(w<200){return;}
if(/emoji|rsrc\\.php|static\\.xx|sticker/.test(s)){return;}
if(!/fbcdn|scontent|tiktokcdn|muscdn/.test(s)){return;}
if(i.closest('ul')){return;}
var f=/\\/([^\\/?]+)\\?/.exec(s);
var k=f?f[1]:s;
if(seen[k]){return;}
seen[k]=1;
imgs.push(s);
});
if(!imgs.length){var og=meta('og:image');if(og){imgs.push(og);}}
return {c:content,i:imgs.slice(0,${MAX_IMPORT_IMAGES})};
}
function done(r){
var content=r.c,imgs=r.i;
if(!content&&!imgs.length){
alert('Khong doc duoc noi dung. Hay mo bai o trang rieng (bam vao gio/ngay dang cua bai de mo bai), cho bai hien du roi bam lai dau trang nay.');
return;
}
var d={v:2,url:L.href,title:'',content:content,images:imgs,host:host};
var s=JSON.stringify(d);
var ok=function(){alert('Da lay '+content.length+' ky tu chu va '+imgs.length+' anh. Quay lai trang Ignisia, dan vao o du lieu roi bam Dien du lieu.');};
var ask=function(){W.prompt('Bam Ctrl+C de sao chep doan nay, roi dan vao trang Ignisia:',s);};
if(W.navigator.clipboard&&W.navigator.clipboard.writeText){W.navigator.clipboard.writeText(s).then(ok,ask);}else{ask();}
}
var step=0,last=-1,calm=0;
function tick(){
step++;
var clicked=more();
var r=read();
var size=r.c.length+r.i.length*100000;
if(size===last&&(!clicked||step>5)){calm++;}else{calm=0;}
last=size;
if(calm>=2||step>=14){done(r);return;}
setTimeout(tick,350);
}
tick();
})();
`;

/** Chuỗi để dán vào ô địa chỉ (URL) của một dấu trang. */
export const BOOKMARKLET_CODE = `javascript:${BOOKMARKLET_SOURCE.replace(/\s*\n\s*/g, ' ').trim()}`;

/* ------------------------------------------------------------------ đọc dữ liệu bookmarklet */

function cleanText(value, max) {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}

/** Danh sách ảnh hợp lệ (chỉ https), không trùng, tối đa MAX_IMPORT_IMAGES. */
export function cleanImageList(list) {
  const out = [];
  (Array.isArray(list) ? list : []).forEach((x) => {
    const s = safeImageUrl(typeof x === 'string' ? x : '');
    if (s && !out.includes(s)) out.push(s);
  });
  return out.slice(0, MAX_IMPORT_IMAGES);
}

/** Lấy mọi link https trong một đoạn chữ dán vào (mỗi dòng một link, hoặc lẫn trong chữ). */
export function extractImageUrls(text) {
  const found = String(text || '').match(/https:\/\/[^\s<>"'`]+/gi) || [];
  return cleanImageList(found.map((u) => u.replace(/[),.;]+$/, '')));
}

/**
 * Đọc chuỗi người dùng dán vào ô "Dữ liệu từ bookmarklet".
 *  - Là JSON do bookmarklet tạo (kể cả khi có chữ thừa phía trước / sau): lấy url, nội dung, ảnh.
 *  - Bắt đầu bằng { hoặc [ nhưng hỏng / không phải dữ liệu bookmarklet: báo lỗi (không biến đống mã thành nội dung bài).
 *  - Chữ thường: coi là nội dung bài (cách dự phòng: tự bôi đen chữ trên Facebook, Ctrl+C rồi dán).
 */
export function parseImportPayload(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return { ok: false, error: 'empty' };
  const first = text.indexOf('{');
  const last = text.lastIndexOf('}');
  if (first >= 0 && last > first) {
    let data = null;
    try {
      data = JSON.parse(text.slice(first, last + 1));
    } catch {
      data = null;
    }
    const isPayload =
      data && typeof data === 'object' && !Array.isArray(data) && ('content' in data || 'images' in data || 'url' in data);
    if (isPayload) {
      const postedAt = Number.isNaN(Date.parse(data.postedAt || '')) ? '' : String(data.postedAt);
      return {
        ok: true,
        kind: 'json',
        url: safeHttpUrl(String(data.url || '')),
        title: cleanText(data.title, MAX_IMPORT_TITLE),
        content: cleanText(data.content, MAX_IMPORT_TEXT),
        images: cleanImageList(data.images),
        postedAt,
      };
    }
    if (first === 0) return { ok: false, error: 'bad_json' };
  }
  if (text.startsWith('{') || text.startsWith('[')) return { ok: false, error: 'bad_json' };
  return { ok: true, kind: 'text', url: '', title: '', content: cleanText(text, MAX_IMPORT_TEXT), images: [], postedAt: '' };
}

/** Ảnh có link tạm (Facebook / TikTok CDN, có chữ ký hết hạn) và cần lưu lại lên Cloudinary. */
export function isTemporaryImageUrl(url) {
  const href = safeImageUrl(url);
  if (!href) return false;
  try {
    const u = new URL(href);
    const host = u.hostname.toLowerCase();
    if (/(^|\.)(fbcdn\.net|fbsbx\.com|tiktokcdn\.com|tiktokcdn-us\.com|muscdn\.com)$/.test(host)) return true;
    if (/^scontent/.test(host)) return true;
    return u.searchParams.has('oe') && u.searchParams.has('oh');
  } catch {
    return false;
  }
}

/** Nhận xét ngắn sau khi điền dữ liệu, để người dùng biết còn thiếu gì. Trả về { chars, images, level, key }. */
export function describeImport(parsed) {
  const chars = (parsed?.content || '').length;
  const images = (parsed?.images || []).length;
  let level = 'ok';
  let key = 'full';
  if (!chars && !images) {
    level = 'empty';
    key = 'none';
  } else if (!chars) {
    level = 'warn';
    key = 'no_text';
  } else if (!images) {
    level = 'warn';
    key = 'no_images';
  }
  return { chars, images, level, key };
}

/* ------------------------------------------------------------------ chữ trong bài: link bấm được */

const URL_RE = /https?:\/\/[^\s<>"'`]+/gi;
const TRAILING = /[).,;:!?\]}»”’]+$/;

/**
 * Tách chữ thành các đoạn { type: 'text' | 'link' | 'tag', value, href? }.
 * Chỉ link http / https mới thành link bấm được. Nối lại các đoạn ra đúng chữ ban đầu.
 */
export function linkifySegments(text) {
  const src = String(text ?? '');
  const out = [];
  let last = 0;
  const pushText = (value) => {
    if (!value) return;
    const parts = value.split(/(#[\p{L}\p{N}_]+)/u);
    parts.forEach((p) => {
      if (!p) return;
      out.push(/^#[\p{L}\p{N}_]+$/u.test(p) ? { type: 'tag', value: p } : { type: 'text', value: p });
    });
  };
  URL_RE.lastIndex = 0;
  let m = URL_RE.exec(src);
  while (m) {
    let url = m[0];
    const trail = TRAILING.exec(url);
    if (trail) url = url.slice(0, trail.index);
    const start = m.index;
    pushText(src.slice(last, start));
    const href = safeHttpUrl(url);
    if (href) out.push({ type: 'link', value: url, href });
    else out.push({ type: 'text', value: url });
    last = start + url.length;
    URL_RE.lastIndex = last;
    m = URL_RE.exec(src);
  }
  pushText(src.slice(last));
  return out;
}

/** Bài dài tới mức nên thu gọn (kèm nút "Xem thêm")? Chữ dưới ngưỡng này luôn hiện đủ. */
export const LONG_TEXT_CHARS = 1500;
export const LONG_TEXT_LINES = 28;
export function isVeryLongText(text) {
  const t = String(text || '');
  return t.length > LONG_TEXT_CHARS || t.split('\n').length > LONG_TEXT_LINES;
}

/* ------------------------------------------------------------------ video nhúng */

/** Địa chỉ khung phát video tại chỗ (chỉ Facebook và TikTok, đúng các miền đã cho phép trong CSP). Không có thì trả chuỗi rỗng. */
export function videoEmbedUrl(platform, url) {
  const href = safeHttpUrl(url);
  if (!href) return '';
  try {
    const u = new URL(href);
    const host = u.hostname.toLowerCase();
    if (platform === 'tiktok') {
      const id = /\/video\/(\d{8,25})/.exec(u.pathname)?.[1];
      return id ? `https://www.tiktok.com/embed/v2/${id}` : '';
    }
    if (platform === 'facebook_video') {
      if (host === 'fb.watch' || host.endsWith('facebook.com') || host.endsWith('fb.com')) {
        return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(href)}&show_text=false&t=0`;
      }
    }
  } catch {
    return '';
  }
  return '';
}
