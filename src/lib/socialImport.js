/*
 * Đưa nội dung một bài Facebook / TikTok vào web: mã bookmarklet đọc bài đang mở, đọc dữ liệu bookmarklet trả về,
 * nhận diện ảnh tạm thời, biến link trong bài thành chữ bấm được.
 * Mọi hàm ở đây là hàm thuần (không đụng trình duyệt / mạng) nên có bài kiểm thử riêng (tests/social.test.mjs).
 */
import { safeHttpUrl, safeImageUrl } from './socialUtil';

export const MAX_IMPORT_IMAGES = 200;
export const MAX_IMPORT_TEXT = 5000;
export const MAX_IMPORT_TITLE = 140;
export const MAX_IMPORT_COMMENTS = 500;
export const DEFAULT_POST_CLOCK = '09:31:00+07:00';
export const PRESERVE_EARLIEST_COUNT = 4;

/** Chuẩn hóa chuỗi ngày YYYY-MM-DD thành mốc ISO với giờ mặc định 09:31 AM (+07:00). */
export function withDefaultPostClock(dateOrIso) {
  const raw = String(dateOrIso ?? '').trim();
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const d = new Date(`${raw}T${DEFAULT_POST_CLOCK}`);
    return Number.isNaN(d.getTime()) ? '' : d.toISOString();
  }
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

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
var av=all(a,'image,img').filter(function(e){return own(e)&&!bs.some(function(b){return b.contains(e);})&&(e.tagName!=='IMG'||(e.naturalWidth||e.clientWidth||0)<=200);}).map(function(e){return e.getAttribute('xlink:href')||e.getAttribute('href')||e.currentSrc||e.src||'';}).filter(function(u){return /^https:/.test(u)&&/fbcdn|scontent/.test(u)&&!/emoji|rsrc\\.php|static\\.xx/.test(u);})[0]||'';
var id=/comment_id=([^&]+)/.exec((nl&&nl.href)||(tl&&tl.href)||'');
var key=name+'|'+body+'|'+(id?id[1]:'');
if((!body&&!name)||seen[key]){return;}
seen[key]=1;k+=body.length;lastEl=a;
var ci=cid((nl&&nl.href)||'')||cid((tl&&tl.href)||'');
out.push({n:name,x:body,t:tl?tx(tl):'',a:av,i:ci});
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
function cid(h){var m=/reply_comment_id=(\\d+)/.exec(h)||/comment_id=(\\d+)/.exec(h);return m?m[1]:'';}
function ctm(){var o={};all(D,'script').forEach(function(s){var t=s.textContent||'',i=-1;while((i=t.indexOf('created_time',i+1))>=0){var m=/created_time\\W{1,6}(\\d{9,11})\\W{1,6}url\\W{1,6}([^"]{0,400})/.exec(t.slice(i,i+700));if(m){var c=cid(m[2]);if(c&&!o[c]){o[c]=+m[1];}}}});return o;}
function pts(){var o={},a=[];all(D,'script').forEach(function(s){var t=s.textContent||'';if(t.indexOf('creation_time')<0){return;}var re=/creation_time\\W{1,6}(\\d{9,11})/g,m;while((m=re.exec(t))){o[m[1]]=(o[m[1]]||0)+1;}});for(var k in o){a.push([+k,o[k]]);}a.sort(function(x,y){return y[1]-x[1];});return a.slice(0,4);}
function ptx(){var b=[];all(root,'a').forEach(function(l){var h=l.getAttribute('href')||'';if(b.length>5||!/\\/posts\\/|\\/videos\\/|\\/reel\\/|pfbid|permalink|story_fbid|fbid=/.test(h)||inCm(l)){return;}var t=l.getAttribute('aria-label')||tx(l);if(t&&t.length<=40&&/[0-9]|yesterday|h\\u00f4m qua|\\u6628/i.test(t)&&b.indexOf(t)<0){b.push(t);}});return b;}
function done(r){
var content=r.c,imgs=r.i;
if(!content&&!imgs.length&&!r.m.length){
alert('Khong doc duoc noi dung. Hay mo bai o trang rieng (bam vao gio/ngay dang cua bai de mo bai), cho bai hien du roi bam lai dau trang nay.');
return;
}
var CT=ctm();
var cs=r.m.map(function(c){return {n:c.n,x:c.x,t:c.t,a:c.a,e:CT[c.i]||0};});
var d={v:3,url:L.href,title:'',content:content,images:imgs,comments:cs,host:host,pt:ptx(),pe:pts()};
var s=JSON.stringify(d);
var ok=function(){alert('Da lay '+content.length+' ky tu chu ('+r.s+'), '+imgs.length+' anh va '+r.m.length+' binh luan. Quay lai trang Ignisia, dan vao o du lieu roi bam Dien du lieu.');};
var ask=function(){W.prompt('Bam Ctrl+C de sao chep doan nay, roi dan vao trang Ignisia:',s);};
if(W.navigator.clipboard&&W.navigator.clipboard.writeText){W.navigator.clipboard.writeText(s).then(ok,ask);}else{ask();}
}
function tot(){var n=0;all(root,'[role="button"]').forEach(function(b){var m=/^([0-9][0-9.,]*)\\s*(comments?|b\\u00ecnh lu\\u1eadn|\\u6761?\\u8bc4\\u8bba|\\u5247?\\u7559\\u8a00)$/i.exec(tx(b));if(m){n=Math.max(n,parseInt(m[1].replace(/[.,]/g,''),10)||0);}});return n;}
function sc(e){var p=e;while(p&&p!==D.body){if(p.scrollHeight>p.clientHeight+50&&/auto|scroll/.test(W.getComputedStyle(p).overflowY)){return p;}p=p.parentElement;}return D.scrollingElement;}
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
var want=tot()>r.m.length;
if(calm>=(want?12:clicked?4:2)||step>=40){done(r);return;}
if(r.l&&r.l.scrollIntoView){try{r.l.scrollIntoView({block:'nearest'});}catch(e){}}
if(want&&r.l){try{var q=sc(r.l);if(q){q.scrollTop=q.scrollHeight;}}catch(e){}}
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

/** Danh sách ảnh hợp lệ (chỉ https), không trùng, tối đa limit (mặc định MAX_IMPORT_IMAGES). */
export function cleanImageList(list, limit = MAX_IMPORT_IMAGES) {
  const out = [];
  (Array.isArray(list) ? list : []).forEach((x) => {
    const s = safeImageUrl(typeof x === 'string' ? x : '');
    if (s && !out.includes(s)) out.push(s);
  });
  return Number.isFinite(limit) ? out.slice(0, limit) : out;
}

/* ------------------------------------------------------------------ bình luận Facebook đăng lên web */

/** Tổng dung lượng tối đa (byte, JSON gọn) của bình luận lưu kèm một bài. Cột fb_comments trong dot-8.sql chặn ở 400000 byte. */
export const MAX_COMMENTS_BYTES = 250000;

function byteLength(str) {
  try {
    return new TextEncoder().encode(str).length;
  } catch {
    return str.length * 3;
  }
}

const MS = { s: 1000, m: 60000, h: 3600000, d: 86400000, w: 604800000, mo: 2592000000, y: 31536000000 };

function unitKey(raw) {
  const u = String(raw || '').toLowerCase();
  if (/^(s|sec|secs|second|seconds|giây|秒)$/.test(u)) return 's';
  if (/^(m|min|mins|minute|minutes|phút|分|分钟|分鐘)$/.test(u)) return 'm';
  if (/^(h|hr|hrs|hour|hours|giờ|tiếng|时|時|小时|小時)$/.test(u)) return 'h';
  if (/^(d|day|days|ngày|天|日)$/.test(u)) return 'd';
  if (/^(w|wk|wks|week|weeks|tuần|周|週|星期)$/.test(u)) return 'w';
  if (/^(mo|mos|month|months|tháng|个月|個月|月)$/.test(u)) return 'mo';
  if (/^(y|yr|yrs|year|years|năm|年)$/.test(u)) return 'y';
  return '';
}

function validMs(ms, now) {
  if (!Number.isFinite(ms)) return 0;
  const year = new Date(ms).getUTCFullYear();
  if (year < 2004 || ms > now + MS.d) return 0;
  return ms;
}

/** Tách "3d", "2 tuần", "1年", "a year ago" thành { n, key } (key: s m h d w mo y). Không phải kiểu "cách đây" thì trả về null. */
function relativeParts(raw) {
  const low = String(raw || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const rel = low.replace(/\s*(ago|trước|前)$/, '').match(/^(?:about |khoảng |约|約)?(\d+|a|an|một)\s*([^\s\d]+)$/);
  if (!rel) return null;
  const key = unitKey(rel[2]);
  if (!key) return null;
  return { n: /^\d+$/.test(rel[1]) ? Number(rel[1]) : 1, key };
}

/** Ngày tháng đầy đủ (không phải "cách đây"): "December 3, 2025 at 8:30 PM", "3 tháng 12, 2025", "2025年12月3日", "Dec 3". Trả về mili giây hoặc 0. */
function absoluteMs(value, now) {
  const raw = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (!raw || raw.length > 60) return 0;
  const low = raw.toLowerCase();
  const nowYear = new Date(now).getFullYear();
  const withYear = (y, mo, d) => {
    let ms = new Date(y || nowYear, mo - 1, d, 12).getTime();
    if (!y && ms > now + MS.d) ms = new Date(nowYear - 1, mo - 1, d, 12).getTime();
    return validMs(ms, now);
  };
  let m = low.match(/(\d{1,2})\s*tháng\s*(\d{1,2})(?:\D+((?:19|20)\d{2}))?/);
  if (m) return withYear(m[3] ? Number(m[3]) : 0, Number(m[2]), Number(m[1]));
  m = raw.match(/(?:((?:19|20)\d{2})年)?\s*(\d{1,2})月\s*(\d{1,2})[日号號]/);
  if (m) return withYear(m[1] ? Number(m[1]) : 0, Number(m[2]), Number(m[3]));
  if (!/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i.test(raw)) return 0;
  const hasYear = /\b(19|20)\d{2}\b/.test(raw);
  const hasClock = /\d{1,2}:\d{2}/.test(raw);
  const text = raw.replace(/\s+(at|lúc)\s+/i, ' ');
  let ms = Date.parse(hasYear ? text : `${text} ${nowYear}`);
  if (!hasYear && Number.isFinite(ms) && ms > now + MS.d) ms = Date.parse(`${text} ${nowYear - 1}`);
  if (Number.isFinite(ms) && !hasClock) ms += 12 * 3600000;
  return validMs(ms, now);
}

/** Ngày tháng đầy đủ -> thời điểm ISO, hoặc '' nếu không hiểu (không đoán kiểu "cách đây"). */
export function parseAbsoluteTime(value, now = Date.now()) {
  const ms = absoluteMs(value, now);
  return ms ? new Date(ms).toISOString() : '';
}

/**
 * Đổi chữ thời gian trên Facebook ("1y", "3 days ago", "5 giờ", "2年", "Yesterday", "December 3, 2025"...) ra thời điểm ISO.
 * Chỉ là ước lượng khi chữ là kiểu "cách đây" (tuần/tháng/năm tính tròn 7/30/365 ngày). Không hiểu được thì trả về ''.
 */
export function parseRelativeTime(value, now = Date.now()) {
  const raw = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (!raw || raw.length > 60) return '';
  const low = raw.toLowerCase();
  if (/^(just now|now|vừa xong|vừa mới|刚刚|剛剛|刚才)$/.test(low)) return new Date(now).toISOString();
  if (/^(yesterday|hôm qua|昨天)/.test(low)) return new Date(now - MS.d).toISOString();
  const rel = relativeParts(raw);
  if (rel) {
    const ms = validMs(now - rel.n * MS[rel.key], now);
    return ms ? new Date(ms).toISOString() : '';
  }
  return parseAbsoluteTime(raw, now);
}

/** Giây Unix (như Facebook nhúng trong trang) -> ISO nếu hợp lý (từ 2004 đến hôm nay), ngược lại ''. */
function epochIso(sec, now) {
  const n = Number(sec);
  if (!Number.isFinite(n) || n <= 0) return '';
  const ms = validMs(n * 1000, now);
  return ms ? new Date(ms).toISOString() : '';
}

export function resolvePostedAt(src, now = Date.now()) {
  const rawTexts = Array.isArray(src?.texts) ? src.texts : typeof src?.texts === 'string' ? [src.texts] : [];
  const texts = rawTexts.map((t) => String(t ?? '').replace(/\s+/g, ' ').trim()).filter((t) => t && t.length <= 60).slice(0, 8);
  const cands = (Array.isArray(src?.epochs) ? src.epochs : [])
    .map((p) => (Array.isArray(p) ? { ms: Number(p[0]) * 1000, n: Number(p[1]) || 1 } : { ms: Number(p) * 1000, n: 1 }))
    .filter((c) => validMs(c.ms, now))
    .sort((x, y) => y.n - x.n)
    .slice(0, 6);
  let understood = false;
  for (const t of texts) {
    const abs = absoluteMs(t, now);
    if (abs) {
      understood = true;
      const hit = cands.find((c) => Math.abs(c.ms - abs) <= 36 * 3600000);
      return new Date(hit ? hit.ms : abs).toISOString();
    }
    const rel = relativeParts(t);
    if (rel) {
      understood = true;
      const unit = MS[rel.key];
      const hit = cands.find((c) => {
        const age = now - c.ms;
        return age >= rel.n * unit - unit * 0.1 && age <= (rel.n + 1) * unit + unit * 0.1;
      });
      if (hit) return new Date(hit.ms).toISOString();
    }
  }
  if (understood) return '';
  if (cands.length === 1) return new Date(cands[0].ms).toISOString();
  if (cands.length > 1 && cands[0].n >= 2 && cands[0].n > cands[1].n) return new Date(cands[0].ms).toISOString();
  return '';
}

function validIso(value, now) {
  if (typeof value !== 'string' || !value) return '';
  const ms = validMs(Date.parse(value), now);
  return ms ? new Date(ms).toISOString() : '';
}

export function cleanComments(list, now = Date.now()) {
  const out = [];
  let bytes = 2;
  (Array.isArray(list) ? list : []).forEach((c) => {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return;
    if (out.length >= MAX_IMPORT_COMMENTS) return;
    const name = cleanText(c.n ?? c.name, 120).replace(/\s*\n+\s*/g, ' ');
    const text = cleanText(c.x ?? c.text, 2000);
    const time = cleanText(c.t ?? c.time, 40).replace(/\s*\n+\s*/g, ' ');
    if (!name && !text) return;
    const rawAvatar = safeImageUrl(String(c.a ?? c.avatar ?? ''));
    const avatar = rawAvatar.length <= 1000 ? rawAvatar : '';
    const at = epochIso(c.e, now) || validIso(c.at, now) || parseRelativeTime(time, now);
    const item = { name, text, time, avatar, at };
    const size = byteLength(JSON.stringify(item)) + 1;
    if (bytes + size > MAX_COMMENTS_BYTES) return;
    bytes += size;
    out.push(item);
  });
  return out;
}

/** Dạng gọn để lưu vào cột fb_comments (bỏ khóa rỗng cho nhẹ). cleanComments đọc lại được đúng dạng này. */
export function commentsForStorage(list, now = Date.now()) {
  return cleanComments(list, now).map((c) => {
    const o = { name: c.name, text: c.text };
    if (c.time) o.time = c.time;
    if (c.avatar) o.avatar = c.avatar;
    if (c.at) o.at = c.at;
    return o;
  });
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
    const isBookmarkletPayload =
      data &&
      typeof data === 'object' &&
      !Array.isArray(data) &&
      ('content' in data || 'images' in data || 'url' in data || 'comments' in data);
    const isFbInteractivePayload =
      data &&
      typeof data === 'object' &&
      !Array.isArray(data) &&
      ('noi_dung' in data || 'danh_sach_anh' in data || 'link_bai_viet' in data);

    if (isBookmarkletPayload) {
      const postedAt = Number.isNaN(Date.parse(data.postedAt || '')) ? resolvePostedAt({ texts: data.pt, epochs: data.pe }) : String(data.postedAt);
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
    if (isFbInteractivePayload) {
      const content = cleanText(data.noi_dung || data.noi_dung_bai_chia_se || '', MAX_IMPORT_TEXT);
      const { iso } = parseFbExportPostedAt(data);
      return {
        ok: true,
        kind: 'json',
        url: safeHttpUrl(String(data.link_bai_viet || '')),
        title: cleanText(data.tieu_de || '', MAX_IMPORT_TITLE),
        content,
        images: cleanImageList(data.danh_sach_anh),
        comments: cleanComments(data.binh_luan),
        postedAt: iso,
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

/* ------------------------------------------------------------------ nhập hàng loạt từ JSON Facebook (Đợt 11) */

/**
 * Đọc ngày đăng từ một bản ghi trong tệp FB_Interactive_V13_2_*.json.
 * - Ưu tiên `unix_timestamp` nếu hợp lệ.
 * - Bỏ qua rác scraper ("+20", URL, "Không rõ ngày đăng").
 * - Nếu chỉ có ngày (DD/MM/YYYY hoặc YYYY-MM-DD) -> gắn giờ mặc định DEFAULT_POST_CLOCK (09:31:00+07:00).
 */
export function parseFbExportPostedAt(post, now = Date.now()) {
  const fromEpoch = epochIso(post?.unix_timestamp, now);
  if (fromEpoch) return { iso: fromEpoch, estimated: false };

  const candidates = [post?.ngay_dang, post?.ngay_hien_thi];
  for (const cand of candidates) {
    const raw = String(cand ?? '').replace(/\s+/g, ' ').trim();
    if (!raw || /^https?:/i.test(raw) || /^\+\d+$/.test(raw) || /không rõ/i.test(raw)) continue;

    // Dạng "HH:mm:ss DD/MM/YYYY" hoặc "HH:mm DD/MM/YYYY"
    const hmsDmy = raw.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s+(\d{1,2})\/(\d{1,2})\/((?:19|20)\d{2})$/);
    if (hmsDmy) {
      const [, hh, mm, ss = '00', dd, mo, yyyy] = hmsDmy;
      const pad = (v) => String(v).padStart(2, '0');
      const ms = validMs(Date.parse(`${yyyy}-${pad(mo)}-${pad(dd)}T${pad(hh)}:${pad(mm)}:${pad(ss)}+07:00`), now);
      if (ms) return { iso: new Date(ms).toISOString(), estimated: false };
    }

    // Dạng chỉ có ngày "DD/MM/YYYY" -> gắn DEFAULT_POST_CLOCK (09:31 AM +07:00)
    const dmy = raw.match(/^(\d{1,2})\/(\d{1,2})\/((?:19|20)\d{2})$/);
    if (dmy) {
      const [, dd, mo, yyyy] = dmy;
      const pad = (v) => String(v).padStart(2, '0');
      const iso = withDefaultPostClock(`${yyyy}-${pad(mo)}-${pad(dd)}`);
      if (iso && validMs(Date.parse(iso), now)) return { iso, estimated: false };
    }

    // Dạng ISO YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const iso = withDefaultPostClock(raw);
      if (iso && validMs(Date.parse(iso), now)) return { iso, estimated: false };
    }

    // Dạng ngày chữ Facebook ("3 tháng 12, 2025", "December 3, 2025"...)
    const absIso = parseAbsoluteTime(raw, now);
    if (absIso) {
      const d = new Date(absIso);
      const hasClock = /\d{1,2}:\d{2}/.test(raw);
      if (hasClock) return { iso: absIso, estimated: false };
      const ymd = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
      return { iso: withDefaultPostClock(ymd), estimated: false };
    }
  }

  return { iso: '', estimated: true };
}

/** Nhận diện bài Video / Reel từ JSON Facebook (FB_Interactive_V13_2). */
export function isFbExportVideoPost(post) {
  if (post?.video?.co_video === true) return true;
  if (Array.isArray(post?.video?.danh_sach_video) && post.video.danh_sach_video.length > 0) return true;
  if (String(post?.tuong_tac?.luot_xem_video || '').trim()) return true;
  const href = safeHttpUrl(String(post?.link_bai_viet || ''));
  if (!href) return false;
  try {
    const u = new URL(href);
    const host = u.hostname.toLowerCase();
    if (host === 'fb.watch') return true;
    return /\/(videos?|reels?|watch)(\/|$)/i.test(u.pathname) || u.searchParams.has('v');
  } catch {
    return false;
  }
}

/** Ánh xạ nội dung bài đăng tới đúng 18 ID chiến dịch/workshop/ấn phẩm trong supabase/dot-11.sql. */
export function inferRelatedCampaignId(text = '') {
  const s = String(text || '').toLowerCase();
  if (!s) return '';
  if (/springlebell/.test(s)) return 'ws-springlebell-2026';
  if (/wrapped in wonder|pre-order merchandise/.test(s)) return 'merch-wrapped-in-wonder-2026';
  if (/thời niên\s*[“"']?khiếu/.test(s)) return 'camp-thoi-nien-khieu-2026';
  if (/club day|gian hàng 19|ignisia merch collection/.test(s)) return 'merch-club-day-2026';
  if (/ignisia\.handmade|đôi bàn tay nhỏ|vòng tay thủ công/.test(s)) return 'merch-vong-tay-handmade-2026';
  if (/hè trong nắng|mái ấm truyền tin/.test(s)) return 'camp-he-trong-nang-2026';
  if (/gói gọn yêu thương|300 suất ăn/.test(s)) return 'camp-goi-gon-yeu-thuong-2026';
  if (/pinocchia/.test(s)) return 'ws-pinocchia-2025';
  if (/người lái đò thầm lặng/.test(s)) return 'camp-nguoi-lai-do-2025';
  if (/gửi miền trung|7\.000\.000|bão lũ miền trung/.test(s)) return 'camp-gui-mien-trung-2025';
  if (/80 năm quốc khánh|long đất/.test(s)) return 'camp-tri-an-2-9-2025';
  if (/reverie/.test(s)) return 'ws-reverie-2025';
  if (/trao em chú gấu nhỏ|mái ấm kim chi/.test(s)) return 'camp-trao-em-chu-gau-nho-2025';
  if (/set quà 8\/3|vở học sinh benignity|vở benignity/.test(s)) return 'merch-set-qua-8-3-vo-2025';
  if (/500 phần ăn/.test(s)) return 'camp-500-phan-an-2025';
  if (/solace/.test(s)) return 'ws-solace-2024';
  if (/cô chú lao công/.test(s)) return 'camp-tri-an-lao-cong-2023';
  if (/chuyến đi.*\bmộc\b|dự án.*\bmộc\b/.test(s)) return 'camp-moc-2023';
  return '';
}

/**
 * Nội suy ngày đăng còn thiếu bằng trung bình tuyến tính giữa 2 bài lân cận có ngày hợp lệ.
 * Ngày ước lượng được chuẩn hóa về giờ mặc định DEFAULT_POST_CLOCK (09:31:00+07:00).
 */
export function interpolateMissingPostDates(items, fallbackLatestIso = '2026-12-11T09:31:00+07:00') {
  const list = Array.isArray(items) ? items : [];
  const msList = list.map((it) => {
    const t = it?.postedAt ? Date.parse(it.postedAt) : NaN;
    return Number.isFinite(t) ? t : null;
  });

  // Tính nhịp đăng trung bình thực tế (median-like clamp 1–7 ngày) từ các cặp bài có ngày
  const diffs = [];
  for (let i = 0; i < msList.length; i += 1) {
    if (msList[i] === null) continue;
    for (let j = i + 1; j < msList.length; j += 1) {
      if (msList[j] === null) continue;
      const step = Math.abs(msList[i] - msList[j]) / (j - i);
      if (step > 0 && step <= 30 * MS.d) diffs.push(step);
      break;
    }
  }
  diffs.sort((a, b) => a - b);
  const medianStepMs = diffs.length ? diffs[Math.floor(diffs.length / 2)] : 3 * MS.d;

  return list.map((item, idx) => {
    if (msList[idx] !== null) return item;

    let prev = idx - 1;
    while (prev >= 0 && msList[prev] === null) prev -= 1;

    let next = idx + 1;
    while (next < msList.length && msList[next] === null) next += 1;

    let estMs;
    if (prev >= 0 && next < msList.length) {
      const ratio = (idx - prev) / (next - prev);
      estMs = Math.round(msList[prev] + (msList[next] - msList[prev]) * ratio);
    } else if (next < msList.length) {
      estMs = Math.round(msList[next] + (next - idx) * medianStepMs);
    } else if (prev >= 0) {
      estMs = Math.round(msList[prev] - (idx - prev) * medianStepMs);
    } else {
      estMs = Date.parse(fallbackLatestIso) - idx * medianStepMs;
    }

    const vnDate = new Date(estMs + 7 * 3600000);
    const ymd = `${vnDate.getUTCFullYear()}-${String(vnDate.getUTCMonth() + 1).padStart(2, '0')}-${String(vnDate.getUTCDate()).padStart(2, '0')}`;
    return {
      ...item,
      postedAt: withDefaultPostClock(ymd),
      postedAtEstimated: true,
    };
  });
}

/**
 * Chuẩn hóa danh sách gộp từ các tệp FB_Interactive_V13_2_*.json.
 * - Giữ đủ 100% ảnh (không giới hạn 20 ảnh), ưu tiên URL Cloudinary vĩnh viễn nếu truyền `cloudinaryMap`.
 * - Đánh dấu `preserveExisting: true` cho `PRESERVE_EARLIEST_COUNT` (4) bài sớm nhất.
 * - Gắn `platform: 'facebook_video'` + thẻ `'facebook_video'` cho bài video/reel.
 * - Nội suy ngày thiếu và gắn `relatedCampaignId` cho liên kết chéo trên Bảng tin.
 */
export function normalizeFbExportBatch(
  rawPosts = [],
  { protectedUrls = new Set(), cloudinaryMap = {}, now = Date.now(), imageLimit = Infinity } = {}
) {
  const prepared = (Array.isArray(rawPosts) ? rawPosts : []).map((post, idx) => {
    const url = safeHttpUrl(String(post?.link_bai_viet || ''));
    const content = cleanText(post?.noi_dung || post?.noi_dung_bai_chia_se || '', MAX_IMPORT_TEXT);
    const { iso, estimated } = parseFbExportPostedAt(post, now);
    const isVideo = isFbExportVideoPost(post);
    const rawImages = Array.isArray(post?.danh_sach_anh) ? post.danh_sach_anh : [];
    const mappedImages = rawImages.map((u) => (typeof u === 'string' && cloudinaryMap[u] ? cloudinaryMap[u] : u));
    const images = cleanImageList(mappedImages, imageLimit);
    const tags = Array.isArray(post?.hashtags) ? post.hashtags.map((t) => String(t || '').trim()).filter(Boolean) : [];
    if (isVideo && !tags.includes('facebook_video')) tags.push('facebook_video');

    return {
      sourceStt: post?.stt ?? idx + 1,
      author: cleanText(post?.tac_gia || 'Ignisia PTNK', 120),
      url,
      platform: isVideo ? 'facebook_video' : 'facebook_post',
      content,
      images,
      postedAt: iso,
      postedAtEstimated: estimated,
      tags,
      sharedLinks: Array.isArray(post?.lien_ket_web_chia_se) ? post.lien_ket_web_chia_se.map(safeHttpUrl).filter(Boolean) : [],
      relatedCampaignId: inferRelatedCampaignId(content),
      preserveExisting: Boolean(url && protectedUrls.has(url)),
    };
  });

  const withDates = interpolateMissingPostDates(prepared);

  if (protectedUrls.size === 0 && withDates.length > PRESERVE_EARLIEST_COUNT) {
    const earliest = [...withDates]
      .sort((a, b) => Date.parse(a.postedAt) - Date.parse(b.postedAt))
      .slice(0, PRESERVE_EARLIEST_COUNT);
    const earliestSet = new Set(earliest);
    return withDates.map((item) => ({
      ...item,
      preserveExisting: earliestSet.has(item),
    }));
  }

  return withDates;
}