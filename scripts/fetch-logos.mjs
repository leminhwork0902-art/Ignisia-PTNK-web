import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

// Bỏ qua lỗi chứng chỉ SSL cũ của một số trang web .vn
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const OUTPUT_DIR = path.resolve('public/images/orgs');

const LAST_FOUR = {
  'hcmut.png': [
    'https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/HCMUT_official_logo.png/480px-HCMUT_official_logo.png',
    'https://hcmut.edu.vn/img/nhanDienThuongHieu/01_logobachkhoasang.png',
    'https://www.google.com/s2/favicons?domain=mybk.hcmut.edu.vn&sz=256',
  ],
  'hcmiu.png': [
    'https://upload.wikimedia.org/wikipedia/vi/thumb/2/29/Logo-HCMIU.svg/480px-Logo-HCMIU.svg.png',
    'https://hcmiu.edu.vn/wp-content/uploads/2017/08/logo-vector-IU-01.png',
    'https://www.google.com/s2/favicons?domain=edusoftweb.hcmiu.edu.vn&sz=256',
  ],
  'tte.png': [
    'https://www.google.com/s2/favicons?domain=tte.com.vn&sz=256',
    'https://www.google.com/s2/favicons?domain=truongthinhcorp.com.vn&sz=256',
    'https://tte.vn/wp-content/uploads/2020/08/logo.png',
  ],
  'thuy-loi-4.png': [
    'http://hyco4.com.vn/images/logo.png',
    'https://hyco4.com.vn/images/logo.png',
    'https://www.google.com/s2/favicons?domain=hyco4.vn&sz=256',
  ],
};

async function tryDownload(urls) {
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
        },
      });
      if (!res.ok) continue;

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('image') && !url.includes('favicons')) continue;

      const buffer = Buffer.from(await res.arrayBuffer());
      if (buffer.length > 800) {
        return { buffer, url };
      }
    } catch {
      // Thử link tiếp theo
    }
  }
  return null;
}

async function run() {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  for (const [filename, urls] of Object.entries(LAST_FOUR)) {
    const result = await tryDownload(urls);
    if (!result) {
      console.error(`❌ Bỏ qua ${filename} (cần lưu tay)`);
      continue;
    }

    try {
      await sharp(result.buffer)
        .resize({ width: 512, height: 512, fit: 'inside', withoutEnlargement: true })
        .png({ quality: 95 })
        .toFile(path.join(OUTPUT_DIR, filename));

      console.log(`✅ Đã lưu: ${filename} (từ ${result.url})`);
    } catch (err) {
      console.error(`❌ Lỗi PNG ${filename}: ${err.message}`);
    }
  }
}

run();