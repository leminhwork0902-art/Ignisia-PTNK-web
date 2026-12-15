// tests/gitignore.test.mjs
/*
 * Lưới an toàn cho .gitignore. Lần trước dòng `data/` (không có dấu / đứng đầu) bị git hiểu là "mọi thư mục tên data",
 * nên cả src/data/ bị chặn: tệp mới ở đó không vào Git, build trên Vercel sẽ thiếu tệp. Test này giữ cho chuyện đó không lặp lại.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const lines = readFileSync(join(ROOT, '.gitignore'), 'utf8').split(/\r?\n/).map((l) => l.trim());

const SKIP_DIRS = new Set(['node_modules', '.test-build', 'dist']);
const SOURCE_ROOTS = ['src', 'api', 'scripts', 'tests', 'e2e', 'supabase', 'docs', 'public'];

function dirNames(dir, out = new Set()) {
  for (const name of readdirSync(join(ROOT, dir))) {
    if (SKIP_DIRS.has(name)) continue;
    const p = `${dir}/${name}`;
    if (statSync(join(ROOT, p)).isDirectory()) {
      out.add(name);
      dirNames(p, out);
    }
  }
  return out;
}

test('.gitignore: không có mẫu thư mục "trần" trùng tên một thư mục mã nguồn', () => {
  const bare = lines.filter((l) => /^[A-Za-z0-9_.-]+\/$/.test(l)).map((l) => l.slice(0, -1));
  const names = new Set();
  for (const r of SOURCE_ROOTS) dirNames(r, names);
  const clash = bare.filter((b) => names.has(b));
  assert.deepEqual(clash, [], `Mẫu ${clash.join(', ')} đang chặn cả thư mục trong mã nguồn. Hãy viết có dấu / đứng đầu (ví dụ /data/) để chỉ chặn ở gốc dự án.`);
});

test('.gitignore: dữ liệu thô data/ ở gốc vẫn bị chặn, src/data/ thì không', () => {
  assert.ok(lines.includes('/data/'), 'phải có dòng /data/ để dữ liệu thô từ fanpage không lên Git');
  assert.ok(!lines.includes('data/'), 'không viết data/ trần vì sẽ chặn cả src/data/');
});

test('Git: không có tệp nào trong src/, api/, tests/, scripts/, e2e/, docs/ bị .gitignore chặn', (t) => {
  const r = spawnSync('git', ['ls-files', '--others', '--ignored', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' });
  if (r.error || r.status !== 0) {
    t.skip('không chạy được git ở đây (không phải kho Git hoặc chưa cài git)');
    return;
  }
  const blocked = r.stdout.split(/\r?\n/).filter((p) => /^(src|api|tests|scripts|e2e|docs)\//.test(p));
  assert.deepEqual(blocked, [], `Các tệp này bị .gitignore chặn nên sẽ không được commit: ${blocked.join(', ')}`);
});

test('.gitignore: dữ liệu thô Facebook, bộ nhớ đệm Cloudinary và đầu ra Playwright không lên Git', () => {
  for (const entry of ['fb-json/', '.cloudinary-social-cache.json', 'test-results/', 'playwright-report/']) {
    assert.ok(lines.includes(entry), `.gitignore thiếu dòng ${entry}`);
  }
});
