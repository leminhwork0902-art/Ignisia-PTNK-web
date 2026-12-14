import React from 'react';
import { formatDateIso } from '../lib/format';
import { useTr } from '../lib/tr';

/** Giấy xác nhận tham gia thiện nguyện, một tờ A4. Chỉ hiện khi in. Có chỗ cho chữ ký và dấu của Ban Điều hành. */
export default function VolunteerCertificateSheet({ model, clubName, logo }) {
  const tr = useTr();
  const lang = tr.lang;
  if (!model) return null;
  const d = (iso) => formatDateIso(iso, lang);
  return (
    <section className="sheet" style={{ position: 'relative', height: '266mm', border: '1.2mm solid #f97316', padding: '14mm 14mm 12mm' }} data-testid="certificate-sheet">
      <header style={{ textAlign: 'center' }}>
        {logo ? <img src={logo} alt="" style={{ height: '22mm', width: '22mm', objectFit: 'cover', borderRadius: '50%', margin: '0 auto' }} /> : null}
        <p style={{ marginTop: '3mm', fontSize: '13pt', fontWeight: 900 }}>{clubName}</p>
        <p style={{ fontSize: '9.5pt', color: '#475569' }}>{tr('Câu lạc bộ Thiện nguyện · Trường Phổ thông Năng khiếu, ĐHQG-HCM', 'Charity Club · VNU-HCM High School for the Gifted', '公益社团 · 胡志明市国家大学附属天才高中')}</p>
      </header>

      <h1 style={{ textAlign: 'center', fontSize: '24pt', fontWeight: 900, marginTop: '12mm', lineHeight: 1.15 }}>
        {tr('GIẤY XÁC NHẬN THAM GIA THIỆN NGUYỆN', 'VOLUNTEER PARTICIPATION CERTIFICATE', '志愿参与证明')}
      </h1>

      <p style={{ marginTop: '10mm', fontSize: '12pt', textAlign: 'center' }}>
        {tr(`Ban Điều Hành ${clubName} xác nhận:`, `The Executive Board of ${clubName} confirms that:`, `${clubName} 执行委员会兹证明：`)}
      </p>
      <p style={{ marginTop: '4mm', textAlign: 'center', fontSize: '22pt', fontWeight: 900 }} data-testid="certificate-name">{model.name}</p>
      <p style={{ marginTop: '5mm', fontSize: '12pt', lineHeight: 1.6 }}>
        {tr(
          `đã tham gia ${model.count} hoạt động thiện nguyện do câu lạc bộ tổ chức, trong khoảng từ ${d(model.firstDate)} đến ${d(model.lastDate)}. Các hoạt động dưới đây đã được Ban Điều Hành xác nhận trên hệ thống của câu lạc bộ.`,
          `took part in ${model.count} charity activities organised by the club between ${d(model.firstDate)} and ${d(model.lastDate)}. The activities below were confirmed by the Executive Board in the club's system.`,
          `在 ${d(model.firstDate)} 至 ${d(model.lastDate)} 期间参加了社团组织的 ${model.count} 项公益活动。以下活动均已由执行委员会在社团系统中确认。`
        )}
      </p>

      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '8mm', fontSize: '11pt' }}>
        <thead>
          <tr style={{ background: '#fff7ed', textAlign: 'left' }}>
            <th style={{ padding: '2mm', width: '12mm' }}>#</th>
            <th style={{ padding: '2mm' }}>{tr('Hoạt động', 'Activity', '活动')}</th>
            <th style={{ padding: '2mm', width: '34mm' }}>{tr('Ngày xác nhận', 'Confirmed on', '确认日期')}</th>
          </tr>
        </thead>
        <tbody>
          {model.rows.map((r, i) => (
            <tr key={`${r.campaignId}-${r.date}`} style={{ borderBottom: '0.3mm solid #e2e8f0' }}>
              <td style={{ padding: '1.8mm 2mm' }}>{i + 1}</td>
              <td style={{ padding: '1.8mm 2mm' }}>{r.title}</td>
              <td style={{ padding: '1.8mm 2mm', whiteSpace: 'nowrap' }}>{d(r.date)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {model.hidden > 0 ? (
        <p style={{ fontSize: '9.5pt', color: '#64748b', marginTop: '2mm' }}>
          {tr(`và ${model.hidden} hoạt động khác (có trong hồ sơ của câu lạc bộ)`, `and ${model.hidden} more (on file with the club)`, `另有 ${model.hidden} 项活动（社团档案中有记录）`)}
        </p>
      ) : null}

      <div style={{ position: 'absolute', left: '14mm', right: '14mm', bottom: '12mm' }}>
        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '10mm', textAlign: 'center', fontSize: '10.5pt' }}>
          <div>
            <p style={{ fontStyle: 'italic' }}>{tr('Ngày lập', 'Issued on', '出具日期')}: {d(model.issuedAt)}</p>
            <p style={{ marginTop: '1mm', fontWeight: 800 }}>{tr('Người nhận', 'Recipient', '持有人')}</p>
            <p style={{ marginTop: '14mm', color: '#475569' }}>{model.name}</p>
          </div>
          <div>
            <p style={{ fontWeight: 800, marginTop: '5.2mm' }}>{tr('Đại diện Ban Điều Hành', 'On behalf of the Executive Board', '执行委员会代表')}</p>
            <p style={{ fontSize: '9pt', color: '#64748b' }}>{tr('(ký, ghi rõ họ tên, đóng dấu nếu có)', '(sign, print name, stamp if available)', '（签名、署名，如有请盖章）')}</p>
          </div>
        </div>
        <p style={{ marginTop: '9mm', borderTop: '0.3mm solid #cbd5e1', paddingTop: '2mm', fontSize: '8.5pt', color: '#64748b' }}>
          {tr('Mã tham chiếu', 'Reference code', '参考编号')}: <strong>{model.code}</strong>.{' '}
          {tr(
            'Giấy này lập tự động từ hồ sơ trên website của câu lạc bộ và chỉ có giá trị khi có chữ ký của Ban Điều Hành. Mã tham chiếu chỉ giúp câu lạc bộ tra lại hồ sơ.',
            "This certificate is generated from the club's website records and is valid only with the Executive Board's signature. The reference code only helps the club look up the record.",
            '本证明由社团网站记录自动生成，须有执行委员会签名方为有效。参考编号仅用于社团查阅记录。'
          )}
        </p>
      </div>
    </section>
  );
}
