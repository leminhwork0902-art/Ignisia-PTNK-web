/*
 * Đưa nội dung một bài Facebook / TikTok vào web: mã bookmarklet đọc bài đang mở, đọc dữ liệu bookmarklet trả về,
 * nhận diện ảnh tạm thời, biến link trong bài thành chữ bấm được.
 * Mọi hàm ở đây là hàm thuần (không đụng trình duyệt / mạng) nên có bài kiểm thử riêng (tests/social.test.mjs).
 */
import { safeHttpUrl, safeImageUrl } from './socialUtil';

export const MAX_IMPORT_IMAGES = 20;
export const MAX_IMPORT_TEXT = 5000;
export const MAX_IMPORT_TITLE = 140;
export const MAX_IMPORT_COMMENTS = 500;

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
var EXP=/^(view|see|show|xem|hi\\u1ec3n th\\u1ecb|\\u67e5\\u770b|\\u663e\\u793a|\\u986f\\u793a).*(comment|repl|b\\u00ecnh lu\\u1eadn|ph\\u1ea3n h\\u1ed3i|\\u8bc4\\u8bba|\\u56de\\u590d|\\u7559\\u8a00|\\u56de\\u8986)/i;
var SORT=/^(most relevant|newest|ph\\u00f9 h\\u1ee3p nh\\u1ea5t|m\\u1edbi nh\\u1ea5t|\\u6700\\u76f8\\u5173|\\u6700\\u76f8\\u95dc|\\u6700\\u65b0)$/i;
var ALL=/^(all comments|t\\u1ea5t c\\u1ea3 b\\u00ecnh lu\\u1eadn|\\u6240\\u6709(\\u8bc4\\u8bba|\\u7559\\u8a00))/i;
var CM=/comment|b\\u00ecnh lu\\u1eadn|ph\\u1ea3n h\\u1ed3i|repl|\\u8bc4\\u8bba|\\u8a55\\u8ad6|\\u7559\\u8a00|\\u56de\\u590d|\\u56de\\u8986/i;
var MSG='[data-ad-rendering-role="story_message"],[data-ad-comet-preview="message"],[data-ad-preview="message"],[data-e2e="browse-video-desc"],[data-e2e="video-desc"]';
var ART='[role="article"]';
var root=D.body,host=L.hostname;
function tx(e){return String(e&&(e.innerText||e.textContent)||'').replace(/\\u00a0/g,' ').replace(/\\r/g,'').trim();}
function all(r,s){return [].slice.call(r.querySelectorAll(s));}
function meta(k){var m=D.querySelector('meta[property="'+k+'"],meta[name="'+k+'"]');return m&&m.content?m.content:'';}
function txe(e){var a=[];all(e,'img[alt]').forEach(function(i){if(i.alt&&i.parentNode&&/emoji/.test(i.src||'')){var t=D.createTextNode(i.alt);i.parentNode.insertBefore(t,i);a.push(t);}});var s=tx(e);a.forEach(function(t){if(t.parentNode){t.parentNode.removeChild(t);}});return s;}
function up(e){var p=e.parentElement,q=p&&p.closest(ART);return q&&root.contains(q)?q:null;}
function cmA(a){return CM.test(a.getAttribute('aria-label')||'')||!!up(a)||all(a,'a[href*="comment_id="]').some(function(l){return l.closest(ART)===a;});}
function inCm(e){var a=e.closest(ART);while(a&&root.contains(a)){if(cmA(a)){return true;}a=up(a);}return false;}
function pick(){var b=null,n=0;all(D,'[role="dialog"]').forEach(function(d){var l=tx(d).length;if(l>n&&(d.querySelector(MSG)||d.querySelector(ART)||l>400)){n=l;b=d;}});return b||D.querySelector('[role="main"]')||D.body;}
function press(sel,re,sc){var f=0;all(sc,sel).forEach(function(b){if(!f&&re.test(tx(b).split('\\n')[0])){f=1;try{b.click();}catch(e){}}});return f;}
function more(){var n=0,hit=[];all(root,'[role="button"],div[tabindex="0"],span[tabindex="0"]').forEach(function(b){var t=tx(b);if(t.length>=60||!(MORE.test(t)||EXP.test(t))){return;}if(hit.some(function(h){return h.contains(b);})){return;}hit.push(b);n++;if(n>12||(b.__ig&&Date.now()-b.__ig<1500)){return;}b.__ig=Date.now();try{b.click();}catch(e){}});return n;}
function cread(){
var out=[],seen={},k=0,lastEl=null;
all(root,ART).forEach(function(a){
if(!cmA(a)){return;}
var own=function(e){return e.closest(ART)===a;};
var ls=all(a,'a').filter(own).filter(function(l){return tx(l);});
var bs=all(a,'[dir="auto"]').filter(function(e){var p=e.parentElement&&e.parentElement.closest('[dir="auto"]');return own(e)&&!e.closest('a')&&!e.closest('[role="button"]')&&!(p&&a.contains(p)&&!p.closest('a'));});
var inB=function(l){return bs.some(function(b){return b.contains(l);});};
var tl=ls.filter(function(l){return !inB(l)&&/pfbid|\\/posts\\/|permalink|story_fbid|fbid=/.test(l.getAttribute('href')||'');})[0];
var nl=ls.filter(function(l){return l!==tl&&!inB(l);})[0];
var name=nl?tx(nl):'';
if(!nl&&bs.length){var f=tx(bs[0]);if(bs.length>1||(a.getAttribute('aria-label')||'').indexOf(f)>=0){name=f;bs=bs.slice(1);}}
var body=bs.map(txe).filter(function(t){return t&&t!==name;}).join('\\n');
var id=/comment_id=([^&]+)/.exec((nl&&nl.href)||(tl&&tl.href)||'');
var key=name+'|'+body+'|'+(id?id[1]:'');
if((!body&&!name)||seen[key]){return;}
seen[key]=1;k+=body.length;lastEl=a;
out.push({n:name,x:body,t:tl?tx(tl):''});
});
return {m:out,k:k,l:lastEl};
}
function read(){
var content='',src='',el=null;
all(root,MSG).forEach(function(e){if(inCm(e)){return;}var t=tx(e);if(t.length>=content.length){content=t;el=e;src='msg';}});
if(!content){
all(root,'div[dir="auto"],span[dir="auto"]').forEach(function(e){
if(inCm(e)||e.closest('ul')||e.closest('a')||e.closest('[role="button"]')){return;}
var t=tx(e);
if(t.length>content.length){content=t;el=e;src='dir';}
});
}
var pr=src==='dir'&&el.parentElement;if(pr&&pr!==root&&pr.children.length>1&&[].every.call(pr.children,function(c){return c.getAttribute('dir')==='auto';})){el=pr;}
if(el){content=txe(el);}
if(!content){content=meta('og:description');src='og';}
var seen={},imgs=[];
all(root,'img').forEach(function(i){
var s=i.currentSrc||i.src||'';
if(!/^https:/.test(s)){return;}
var w=i.naturalWidth||i.width||i.clientWidth||0;
if(w<200){return;}
if(/emoji|rsrc\\.php|static\\.xx|sticker/.test(s)){return;}
if(!/fbcdn|scontent|tiktokcdn|muscdn/.test(s)){return;}
if(i.closest('ul')||inCm(i)){return;}
var f=/\\/([^\\/?]+)\\?/.exec(s);
var k=f?f[1]:s;
if(seen[k]){return;}
seen[k]=1;
imgs.push(s);
});
if(!imgs.length){var og=meta('og:image');if(og){imgs.push(og);}}
var c=cread();
return {c:content,s:src,i:imgs.slice(0,${MAX_IMPORT_IMAGES}),m:c.m.slice(0,${MAX_IMPORT_COMMENTS}),k:c.k,l:c.l};
}
function done(r){
var content=r.c,imgs=r.i;
if(!content&&!imgs.length&&!r.m.length){
alert('Khong doc duoc noi dung. Hay mo bai o trang rieng (bam vao gio/ngay dang cua bai de mo bai), cho bai hien du roi bam lai dau trang nay.');
return;
}
var d={v:3,url:L.href,title:'',content:content,images:imgs,comments:r.m,host:host};
var s=JSON.stringify(d);
var ok=function(){alert('Da lay '+content.length+' ky tu chu ('+r.s+'), '+imgs.length+' anh va '+r.m.length+' binh luan. Quay lai trang Ignisia, dan vao o du lieu roi bam Dien du lieu.');};
var ask=function(){W.prompt('Bam Ctrl+C de sao chep doan nay, roi dan vao trang Ignisia:',s);};
if(W.navigator.clipboard&&W.navigator.clipboard.writeText){W.navigator.clipboard.writeText(s).then(ok,ask);}else{ask();}
}
var step=0,last='',calm=0,st=0,hold=0;
function tick(){
step++;root=pick();
var clicked=more();
if(st<1&&step<=6){st=press('[role="button"]',SORT,root)?1:0;}
else if(st===1){if(press('[role="menuitem"],[role="menuitemradio"],[role="option"]',ALL,D)){st=2;hold=4;}else if(step>8){st=2;}}
var r=read();
var sig=r.c.length+'|'+r.i.length+'|'+r.m.length+'|'+r.k;
var busy=(step<20&&!!root.querySelector('[role="progressbar"]'))||st===1||hold>0;
if(hold>0){hold--;}
if(sig===last&&!busy&&(!clicked||step>5)){calm++;}else{calm=0;}
last=sig;
if(calm>=(clicked?4:2)||step>=40){done(r);return;}
if(r.l&&r.l.scrollIntoView){try{r.l.scrollIntoView({block:'nearest'});}catch(e){}}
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

/**
 * Bình luận do bookmarklet lấy về ({ n: tên, x: nội dung, t: thời gian }), làm sạch và giới hạn độ dài.
 * Chỉ để xem / tải về, không tự đăng lên web.
 */
export function cleanComments(list) {
  const out = [];
  (Array.isArray(list) ? list : []).forEach((c) => {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return;
    const name = cleanText(c.n ?? c.name, 120).replace(/\s*\n+\s*/g, ' ');
    const text = cleanText(c.x ?? c.text, 2000);
    const time = cleanText(c.t ?? c.time, 40).replace(/\s*\n+\s*/g, ' ');
    if (!name && !text) return;
    out.push({ name, text, time });
  });
  return out.slice(0, MAX_IMPORT_COMMENTS);
}

/** Các dòng để xuất CSV: STT, người bình luận, thời gian, nội dung. */
export function commentsCsvRows(comments) {
  return (Array.isArray(comments) ? comments : []).map((c, i) => [i + 1, c.name || '', c.time || '', c.text || '']);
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
      data && typeof data === 'object' && !Array.isArray(data) && ('content' in data || 'images' in data || 'url' in data || 'comments' in data);
    if (isPayload) {
      const postedAt = Number.isNaN(Date.parse(data.postedAt || '')) ? '' : String(data.postedAt);
      return {
        ok: true,
        kind: 'json',
        url: safeHttpUrl(String(data.url || '')),
        title: cleanText(data.title, MAX_IMPORT_TITLE),
        content: cleanText(data.content, MAX_IMPORT_TEXT),
        images: cleanImageList(data.images),
        comments: cleanComments(data.comments),
        postedAt,
      };
    }
    if (first === 0) return { ok: false, error: 'bad_json' };
  }
  if (text.startsWith('{') || text.startsWith('[')) return { ok: false, error: 'bad_json' };
  return { ok: true, kind: 'text', url: '', title: '', content: cleanText(text, MAX_IMPORT_TEXT), images: [], comments: [], postedAt: '' };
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

/** Nhận xét ngắn sau khi điền dữ liệu, để người dùng biết còn thiếu gì. Trả về { chars, images, comments, level, key }. */
export function describeImport(parsed) {
  const chars = (parsed?.content || '').length;
  const images = (parsed?.images || []).length;
  const comments = (parsed?.comments || []).length;
  let level = 'ok';
  let key = 'full';
  if (!chars && !images && !comments) {
    level = 'empty';
    key = 'none';
  } else if (!chars) {
    level = 'warn';
    key = 'no_text';
  } else if (!images) {
    level = 'warn';
    key = 'no_images';
  }
  return { chars, images, comments, level, key };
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
