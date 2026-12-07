/*
 * Chạy bộ kiểm thử: `npm test`.
 *
 * Mỗi file tests/*.test.mjs được đóng gói bằng esbuild (đã có sẵn cùng Vite, không cần cài thêm gì) để import được
 * code trong src/ như khi chạy thật (không cần ghi đuôi .js), rồi chạy bằng trình chạy test có sẵn của Node (node --test).
 * Cần Node 20 trở lên. Không cần mạng, không cần Supabase, không đọc file .env.
 */
import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const testsDir = join(root, 'tests');
const outDir = join(root, '.test-build');

const files = readdirSync(testsDir)
  .filter((f) => f.endsWith('.test.mjs'))
  .sort()
  .map((f) => join(testsDir, f));
if (files.length === 0) {
  console.error('Không tìm thấy file nào dạng tests/*.test.mjs');
  process.exit(1);
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

await build({
  entryPoints: files,
  outdir: outDir,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  outExtension: { '.js': '.mjs' },
  packages: 'external', // react, lucide-react, supabase... lấy từ node_modules lúc chạy
  loader: { '.js': 'jsx', '.jsx': 'jsx' },
  define: { 'import.meta.env': JSON.stringify({ DEV: false, PROD: true }) },
  logLevel: 'error',
});

const built = files.map((f) => join(outDir, f.slice(testsDir.length + 1).replace(/\.test\.mjs$/, '.test.mjs')));
const res = spawnSync(process.execPath, ['--test', '--test-reporter=spec', ...built], { cwd: root, stdio: 'inherit' });
rmSync(outDir, { recursive: true, force: true });
process.exit(res.status ?? 1);
