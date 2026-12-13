import React from 'react';
import { useTr } from '../lib/tr';

/**
 * Áp phích A4 (dọc). Dựng trong `PrintSheet`, chỉ hiện khi in. Một cỡ chữ lớn cho tiêu đề, một mã QR lớn ở giữa,
 * thông tin ngắn ở hai đầu: đọc được từ xa 2 đến 3 mét khi dán bảng tin.
 */
export default function CampaignPoster({ model, clubName, logo }) {
  const tr = useTr();
  if (!model) return null;
  return (
    <section
      className="sheet flex flex-col"
      style={{ height: '266mm', width: '100%', fontFamily: 'inherit' }}
      data-testid="poster-sheet"
    >
      <header className="flex items-center gap-3 border-b-2 border-orange-500 pb-3">
        {logo ? <img src={logo} alt="" style={{ height: '14mm', width: '14mm', objectFit: 'cover', borderRadius: '50%' }} /> : null}
        <div>
          <p style={{ fontSize: '15pt', fontWeight: 800, lineHeight: 1.1 }}>{clubName}</p>
          <p style={{ fontSize: '9.5pt', color: '#475569' }}>{tr('Câu lạc bộ Thiện nguyện · Trường Phổ thông Năng khiếu', 'Charity Club · VNU-HCM High School for the Gifted', '公益社团 · 胡志明市国家大学附属天才高中')}</p>
        </div>
      </header>

      <div className="mt-8">
        <p style={{ fontSize: '11pt', fontWeight: 800, letterSpacing: '0.12em', color: '#ea580c' }}>
          {model.ended ? tr('ĐÃ DIỄN RA', 'COMPLETED', '已结束') : tr('CÙNG THAM GIA', 'JOIN US', '欢迎参加')}
        </p>
        <h1 style={{ fontSize: '38pt', fontWeight: 900, lineHeight: 1.08, marginTop: '3mm', letterSpacing: '-0.01em' }}>{model.title}</h1>
        {model.summary ? <p style={{ fontSize: '14pt', lineHeight: 1.45, color: '#334155', marginTop: '6mm' }}>{model.summary}</p> : null}
      </div>

      {(model.when || model.where) && (
        <dl className="mt-8 grid gap-4" style={{ gridTemplateColumns: model.when && model.where ? '1fr 1fr' : '1fr' }}>
          {model.when ? (
            <div style={{ borderLeft: '3mm solid #f97316', paddingLeft: '4mm' }}>
              <dt style={{ fontSize: '10pt', fontWeight: 800, color: '#64748b' }}>{tr('Thời gian', 'When', '时间')}</dt>
              <dd style={{ fontSize: '15pt', fontWeight: 800, marginTop: '1mm' }}>{model.when}</dd>
            </div>
          ) : null}
          {model.where ? (
            <div style={{ borderLeft: '3mm solid #f97316', paddingLeft: '4mm' }}>
              <dt style={{ fontSize: '10pt', fontWeight: 800, color: '#64748b' }}>{tr('Địa điểm', 'Where', '地点')}</dt>
              <dd style={{ fontSize: '15pt', fontWeight: 800, marginTop: '1mm' }}>{model.where}</dd>
            </div>
          ) : null}
        </dl>
      )}

      <div className="mt-auto flex items-center gap-8" style={{ marginBottom: '2mm' }}>
        <div style={{ border: '2mm solid #0f172a', padding: '4mm', background: '#fff', borderRadius: '3mm' }}>
          <img src={model.qr} alt={tr('Mã QR tới trang chiến dịch', 'QR code to the campaign page', '项目页面二维码')} style={{ width: '62mm', height: '62mm', display: 'block' }} />
        </div>
        <div>
          <p style={{ fontSize: '20pt', fontWeight: 900, lineHeight: 1.15 }}>
            {model.ended
              ? tr('Quét mã để xem kết quả', 'Scan to see the results', '扫码查看成果')
              : tr('Quét mã để xem chi tiết và ủng hộ', 'Scan for details and to donate', '扫码了解详情并支持')}
          </p>
          <p style={{ fontSize: '11pt', color: '#475569', marginTop: '3mm', wordBreak: 'break-all' }}>{model.shortUrl}</p>
          <p style={{ fontSize: '10.5pt', color: '#475569', marginTop: '4mm', lineHeight: 1.4 }}>
            {tr('Mọi khoản thu và chi đều công khai tại mục Sao kê trên website.', 'Every donation and expense is public in the Ledger on our website.', '所有收支都公开在网站的“收支明细”栏目。')}
          </p>
        </div>
      </div>
    </section>
  );
}
