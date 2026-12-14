// scripts/fetch-logos.mjs
// Chạy: node scripts/fetch-logos.mjs          (chỉ tải logo còn thiếu)
//       node scripts/fetch-logos.mjs --force  (tải lại toàn bộ 24 logo)
//       node scripts/fetch-logos.mjs --insecure (bỏ qua lỗi chứng chỉ SSL cũ ở một số tên miền .vn)

import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const FORCE = process.argv.includes('--force');
if (process.argv.includes('--insecure')) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

const OUTPUT_DIR = path.resolve('public/images/orgs');

const LOGO_SOURCES = {
  // 10 đơn vị Hệ thống ĐHQG-HCM (VNU_SYSTEM_ORGS)
  'ptnk.png': [
    'https://www.google.com/s2/favicons?domain=ptnk.edu.vn&sz=256',
  ],
  'hcmut.png': [
    'https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/HCMUT_official_logo.png/480px-HCMUT_official_logo.png',
    'https://hcmut.edu.vn/img/nhanDienThuongHieu/01_logobachkhoasang.png',
    'https://www.google.com/s2/favicons?domain=mybk.hcmut.edu.vn&sz=256',
  ],
  'hcmus.png': [
    'https://upload.wikimedia.org/wikipedia/vi/thumb/3/3c/Logo_HCMUS.svg/480px-Logo_HCMUS.svg.png',
    'https://www.google.com/s2/favicons?domain=hcmus.edu.vn&sz=256',
  ],
  'hcmussh.png': [
    'https://upload.wikimedia.org/wikipedia/vi/thumb/2/26/Logo_HCMUSSH.svg/480px-Logo_HCMUSSH.svg.png',
    'https://www.google.com/s2/favicons?domain=hcmussh.edu.vn&sz=256',
  ],
  'uit.png': [
    'https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Logo_UIT_updated.svg/480px-Logo_UIT_updated.svg.png',
    'https://www.google.com/s2/favicons?domain=uit.edu.vn&sz=256',
  ],
  'uel.png': [
    'https://upload.wikimedia.org/wikipedia/vi/thumb/b/bf/Logo_UEL.svg/480px-Logo_UEL.svg.png',
    'https://www.google.com/s2/favicons?domain=uel.edu.vn&sz=256',
  ],
  'hcmiu.png': [
    'https://upload.wikimedia.org/wikipedia/vi/thumb/2/29/Logo-HCMIU.svg/480px-Logo-HCMIU.svg.png',
    'https://hcmiu.edu.vn/wp-content/uploads/2017/08/logo-vector-IU-01.png',
    'https://www.google.com/s2/favicons?domain=hcmiu.edu.vn&sz=256',
  ],
  'agu.png': [
    'https://upload.wikimedia.org/wikipedia/vi/thumb/7/7c/Logo_AGU.png/480px-Logo_AGU.png',
    'https://www.google.com/s2/favicons?domain=agu.edu.vn&sz=256',
  ],
  'uhs.png': [
    'https://www.google.com/s2/favicons?domain=uhsvnu.edu.vn&sz=256',
    'https://www.google.com/s2/favicons?domain=medvnu.edu.vn&sz=256',
  ],
  'ier.png': [
    'https://www.google.com/s2/favicons?domain=hcmier.edu.vn&sz=256',
  ],

  // 14 Đối tác & Nhà tài trợ (PARTNER_SPONSOR_ORGS)
  'american-study.png': ['https://www.google.com/s2/favicons?domain=americanstudy.edu.vn&sz=256'],
  'yola.png': ['https://www.google.com/s2/favicons?domain=yola.vn&sz=256'],
  'mr-brown.png': ['https://www.google.com/s2/favicons?domain=mrbrown.com.tw&sz=256'],
  'bidv-metlife.png': ['https://www.google.com/s2/favicons?domain=bidvmetlife.com.vn&sz=256'],
  'potato-clothing.png': ['https://www.google.com/s2/favicons?domain=potatoclothing.vn&sz=256'],
  'tte.png': [
    'https://www.google.com/s2/favicons?domain=tte.com.vn&sz=256',
    'https://www.google.com/s2/favicons?domain=truongthinhcorp.com.vn&sz=256',
    'https://tte.vn/wp-content/uploads/2020/08/logo.png',
  ],
  'edubao.png': ['https://www.google.com/s2/favicons?domain=edubao.org&sz=256'],
  'thuy-loi-4.png': [
    'https://hyco4.com.vn/images/logo.png',
    'https://www.google.com/s2/favicons?domain=hyco4.com.vn&sz=256',
    'https://www.google.com/s2/favicons?domain=hyco4.vn&sz=256',
  ],
  'usnc.png': ['https://www.google.com/s2/favicons?domain=usnc.edu.vn&sz=256'],
  'photo-time.png': ['https://www.google.com/s2/favicons?domain=phototimevn.com&sz=256'],
  'pne.png': ['https://www.google.com/s2/favicons?domain=phuongnameducation.com&sz=256'],
  'eteacher.png': ['https://www.google.com/s2/favicons?domain=eteacher.vn&sz=256'],
  'sugar-vietnam.png': ['https://www.google.com/s2/favicons?domain=sugarvietnam.org&sz=256'],
  'elvia.png': ['https://www.google.com/s2/favicons?domain=facebook.com&sz=256'],
};

async function tryDownload(urls) {
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
          Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) continue;

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('image') && !url.includes('favicons')) continue;

      const buffer = Buffer.from(await res.arrayBuffer());
      if (buffer.length > 500) {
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
  let saved = 0;
  let skipped = 0;
  const failed = [];

  for (const [filename, urls] of Object.entries(LOGO_SOURCES)) {
    const dest = path.join(OUTPUT_DIR, filename);
    if (!FORCE && existsSync(dest)) {
      skipped += 1;
      continue;
    }

    const result = await tryDownload(urls);
    if (!result) {
      failed.push(filename);
      console.error(`❌ Bỏ qua ${filename} (cần lưu tay)`);
      continue;
    }

    try {
      await sharp(result.buffer)
        .resize({ width: 512, height: 512, fit: 'inside', withoutEnlargement: true })
        .png({ quality: 95 })
        .toFile(dest);
      saved += 1;
      console.log(`✅ Đã lưu: ${filename} (từ ${result.url})`);
    } catch (err) {
      failed.push(filename);
      console.error(`❌ Lỗi PNG ${filename}: ${err.message}`);
    }
  }

  console.log(`\nHoàn tất: lưu ${saved}, bỏ qua ${skipped}, cần lưu tay ${failed.length}${failed.length ? ` (${failed.join(', ')})` : ''}.`);
}

run();