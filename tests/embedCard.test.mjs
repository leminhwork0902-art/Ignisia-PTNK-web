import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EMBED_PREFIX, EMBED_SIZE, embedLang, embedSnippet, embedTargetUrl, embedUrl, isEmbedPath, parseEmbedPath } from '../src/lib/embedCard.js';

const camp = { id: 'x', code: 'MUAHE26', title: 'Mùa hè "xanh" <2026>' };

test('parseEmbedPath: chỉ nhận /nhung/chien-dich/<mã hợp lệ>', () => {
  assert.equal(parseEmbedPath('/nhung/chien-dich/muahe26'), 'muahe26');
  assert.equal(parseEmbedPath('/NHUNG/chien-dich/MuaHe26/'), 'muahe26');
  for (const bad of ['/nhung/chien-dich/', '/nhung/chien-dich', '/nhung/khac/x', '/chien-dich/x', '/nhung/chien-dich/a/b', '/nhung/chien-dich/<x>', '/nhung/chien-dich/%ZZ', '/nhung/chien-dich/-x', '', null, undefined]) {
    assert.equal(parseEmbedPath(bad), null, String(bad));
    assert.equal(isEmbedPath(bad), false);
  }
});

test('embedUrl / embedSnippet: tên miền chính thức, ngôn ngữ hợp lệ, thuộc tính HTML được thoát', () => {
  assert.equal(embedUrl(camp, 'https://ignisia-ptnk.org', 'en'), 'https://ignisia-ptnk.org/nhung/chien-dich/muahe26?lang=en');
  assert.equal(embedUrl(camp, 'http://localhost:5173', 'xx'), 'https://ignisia-ptnk-web.vercel.app/nhung/chien-dich/muahe26?lang=vi');
  const html = embedSnippet(camp, 'https://ignisia-ptnk.org', 'vi');
  assert.match(html, /^<iframe src="https:\/\/ignisia-ptnk\.org\/nhung\/chien-dich\/muahe26\?lang=vi"/);
  assert.match(html, new RegExp(`width="${EMBED_SIZE.width}" height="${EMBED_SIZE.height}"`));
  assert.ok(html.includes('title="Mùa hè &quot;xanh&quot; &lt;2026&gt;"'));
  assert.ok(html.includes('loading="lazy"') && html.includes('referrerpolicy='));
  assert.ok(!/<script|javascript:|onload=/i.test(html));
  assert.equal(html.match(/"/g).length % 2, 0, 'dấu nháy cân đối');
});

test('embedLang và embedTargetUrl', () => {
  assert.equal(embedLang('?lang=zh'), 'zh');
  assert.equal(embedLang('?lang=fr'), null);
  assert.equal(embedLang(''), null);
  assert.equal(embedTargetUrl(camp, 'https://www.ignisia-ptnk.org'), 'https://www.ignisia-ptnk.org/chien-dich/muahe26?utm_source=embed');
});

test('main.jsx dùng đúng tiền tố /nhung/chien-dich/ và không cài service worker trong thẻ nhúng', () => {
  const main = readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
  assert.ok(EMBED_PREFIX === '/nhung/chien-dich/');
  assert.ok(main.includes('\\/nhung\\/chien-dich\\/'), 'điều kiện nhúng trong main.jsx phải khớp EMBED_PREFIX');
  assert.match(main, /'serviceWorker' in navigator && !EMBED_MODE/);
  assert.match(main, /EMBED_MODE \? \(/);
});
