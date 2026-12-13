/*
 * Ảnh cảm ơn / giấy ghi nhận ủng hộ do câu lạc bộ gửi tặng người ủng hộ.
 * KHÔNG phải hóa đơn hay biên lai thuế; chỉ là lời cảm ơn kèm thông tin khoản ủng hộ (dòng này in ngay trên ảnh).
 * Vẽ bằng canvas ngay trong trình duyệt, không gửi dữ liệu đi đâu.
 */

/** Ngắt chữ thành các dòng vừa chiều rộng. `measure(text)` trả chiều rộng (để kiểm thử không cần canvas). */
export function wrapLines(text, maxWidth, measure, maxLines = 3) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (measure(next) <= maxWidth || !cur) cur = next;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1].replace(/[.,;:!?…]*$/, '')}…`;
    return kept;
  }
  return lines;
}

export function thankYouCopy(lang) {
  if (lang === 'en') {
    return {
      title: 'Thank you',
      to: 'Dear',
      body: 'Your gift helps IGNISIA PTNK keep lighting the flame of sharing.',
      amount: 'Total given',
      times: 'gifts',
      campaign: 'For',
      date: 'Latest',
      note: 'A thank-you card from the club. It is not an invoice or a tax receipt.',
      general: 'IGNISIA general fund',
      anon: 'Dear friend',
    };
  }
  if (lang === 'zh') {
    return {
      title: '感谢您',
      to: '致',
      body: '您的善意让 IGNISIA PTNK 继续点燃分享的火焰。',
      amount: '累计捐赠',
      times: '次',
      campaign: '项目',
      date: '最近一次',
      note: '这是社团的感谢卡，并非发票或税务收据。',
      general: 'IGNISIA 公共基金',
      anon: '亲爱的朋友',
    };
  }
  return {
    title: 'Cảm ơn bạn',
    to: 'Gửi',
    body: 'Khoản ủng hộ của bạn giúp IGNISIA PTNK tiếp tục thắp ngọn lửa sẻ chia.',
    amount: 'Tổng đã ủng hộ',
    times: 'lượt',
    campaign: 'Dành cho',
    date: 'Gần nhất',
    note: 'Đây là thiệp cảm ơn của câu lạc bộ, không phải hóa đơn hay biên lai thuế.',
    general: 'Quỹ chung IGNISIA',
    anon: 'Bạn thân mến',
  };
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** @returns {Promise<Blob|null>} ảnh PNG 1080x1350 */
export async function renderThankYou({ name, amount, count, campaign, date, lang = 'vi', logo = '/images/logo-ignisia-160.jpg', showAmount = false }) {
  if (typeof document === 'undefined') return null;
  const c = thankYouCopy(lang);
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, W, 520);
  g.addColorStop(0, '#f97316');
  g.addColorStop(1, '#ea580c');
  ctx.fillStyle = '#fff7ed';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 420);

  const img = await loadImage(logo);
  if (img) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, 210, 96, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, W / 2 - 96, 210 - 96, 192, 192);
    ctx.restore();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(W / 2, 210, 100, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 34px system-ui, sans-serif';
  ctx.fillText('IGNISIA PTNK', W / 2, 372);

  ctx.fillStyle = '#9a3412';
  ctx.font = '800 84px system-ui, sans-serif';
  ctx.fillText(c.title, W / 2, 560);

  ctx.fillStyle = '#475569';
  ctx.font = '500 34px system-ui, sans-serif';
  ctx.fillText(c.to, W / 2, 640);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 58px system-ui, sans-serif';
  const nameLines = wrapLines(name || c.anon, 900, (t) => ctx.measureText(t).width, 2);
  nameLines.forEach((ln, i) => ctx.fillText(ln, W / 2, 712 + i * 68));

  ctx.fillStyle = '#475569';
  ctx.font = '500 32px system-ui, sans-serif';
  const bodyLines = wrapLines(c.body, 860, (t) => ctx.measureText(t).width, 3);
  const bodyY = 712 + nameLines.length * 68 + 30;
  bodyLines.forEach((ln, i) => ctx.fillText(ln, W / 2, bodyY + i * 44));

  const boxY = bodyY + bodyLines.length * 44 + 40;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#fed7aa';
  ctx.lineWidth = 3;
  const bx = 110;
  const bw = W - 220;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(bx, boxY, bw, 250, 28) : ctx.rect(bx, boxY, bw, 250);
  ctx.fill();
  ctx.stroke();
  if (showAmount) {
    ctx.fillStyle = '#64748b';
    ctx.font = '600 28px system-ui, sans-serif';
    ctx.fillText(`${c.amount} (${count} ${c.times})`, W / 2, boxY + 62);
    ctx.fillStyle = '#c2410c';
    ctx.font = '800 76px system-ui, sans-serif';
    ctx.fillText(`${new Intl.NumberFormat('vi-VN').format(Math.round(Number(amount) || 0))} ₫`, W / 2, boxY + 148);
    ctx.fillStyle = '#334155';
    ctx.font = '600 28px system-ui, sans-serif';
    const forLine = wrapLines(`${c.campaign}: ${campaign || c.general}`, 840, (t) => ctx.measureText(t).width, 1)[0];
    ctx.fillText(forLine, W / 2, boxY + 200);
  } else {
    // Mặc định không in số tiền: ảnh này hay được đăng công khai, số tiền là chuyện riêng của người ủng hộ.
    ctx.fillStyle = '#64748b';
    ctx.font = '600 28px system-ui, sans-serif';
    ctx.fillText(`${c.campaign} (${count} ${c.times})`, W / 2, boxY + 62);
    ctx.fillStyle = '#c2410c';
    ctx.font = '800 50px system-ui, sans-serif';
    const nameLinesBox = wrapLines(campaign || c.general, 840, (t) => ctx.measureText(t).width, 2);
    const startY = nameLinesBox.length === 1 ? boxY + 150 : boxY + 124;
    nameLinesBox.forEach((ln, i) => ctx.fillText(ln, W / 2, startY + i * 60));
  }
  if (date) {
    ctx.fillStyle = '#64748b';
    ctx.font = '500 26px system-ui, sans-serif';
    ctx.fillText(`${c.date}: ${date}`, W / 2, boxY + 236);
  }

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 24px system-ui, sans-serif';
  wrapLines(c.note, 880, (t) => ctx.measureText(t).width, 2).forEach((ln, i) => ctx.fillText(ln, W / 2, H - 84 + i * 32));

  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
}

/** Chia sẻ ảnh qua menu chia sẻ của hệ điều hành (Zalo, Messenger, Facebook...). Không chia sẻ được thì tải về. */
export async function shareOrDownloadBlob(blob, filename, { title = '', text = '' } = {}) {
  try {
    const file = typeof File === 'function' ? new File([blob], filename, { type: blob.type || 'image/png' }) : null;
    if (file && typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
      await navigator.share({ files: [file], title, text });
      return 'shared';
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return 'cancelled';
  }
  downloadBlob(blob, filename);
  return 'downloaded';
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
