import React from 'react';
import { formatDateIso, formatVnd } from '../lib/format';
import { useTr } from '../lib/tr';

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Báo cáo sau chiến dịch trên đúng một tờ A4. Chỉ hiện khi in. Mọi số đều lấy từ `buildCampaignReportModel`. */
export default function CampaignReportSheet({ model, clubName, generatedAt }) {
  const tr = useTr();
  const lang = tr.lang;
  if (!model) return null;
  const money = (v) => formatVnd(v, lang);
  const done = ISO.test(model.completedDate) ? formatDateIso(model.completedDate, lang) : model.completedDate;
  return (
    <section className="sheet" style={{ position: 'relative', height: '266mm', fontSize: '10.5pt', lineHeight: 1.4 }} data-testid="report-sheet">
      <p style={{ fontSize: '9.5pt', fontWeight: 800, letterSpacing: '0.1em', color: '#ea580c' }}>
        {clubName} · {tr('BÁO CÁO SAU CHIẾN DỊCH', 'POST-CAMPAIGN REPORT', '项目结项报告')}
      </p>
      <h1 style={{ fontSize: '22pt', fontWeight: 900, lineHeight: 1.12, marginTop: '2mm' }}>{model.title}</h1>
      <p style={{ marginTop: '2mm', color: '#475569', fontSize: '10pt' }}>
        {model.recipient ? `${tr('Đơn vị tiếp nhận', 'Recipient', '接收单位')}: ${model.recipient}` : ''}
        {model.recipient && done ? ' · ' : ''}
        {done ? `${tr('Nghiệm thu', 'Handover', '验收')}: ${done}` : ''}
      </p>

      {model.summary ? <p style={{ marginTop: '4mm', fontSize: '11pt' }}>{model.summary}</p> : null}

      <div className="grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: '3mm', marginTop: '5mm' }}>
        <Stat
          label={tr('Đã gây quỹ', 'Raised', '已筹')}
          value={model.fundMode === 'pending' ? tr('Đang cập nhật', 'Updating', '更新中') : money(model.raised)}
          note={model.fundMode === 'progress' ? `${model.pct}% ${tr('của mục tiêu', 'of the goal', '的目标')} ${money(model.goal)}` : ''}
        />
        <Stat
          label={tr('Đã chi', 'Spent', '已支出')}
          value={model.spentSource === 'none' ? tr('Chưa có', 'None yet', '暂无') : money(model.spent)}
          note={model.spentSource === 'plan' ? tr('theo cơ cấu chi đã kê', 'per the listed budget', '按已列明的支出结构') : model.spentSource === 'ledger' ? tr('theo sao kê', 'per the ledger', '按收支明细') : ''}
        />
        <Stat
          label={tr('Lượt ủng hộ', 'Donations', '捐赠笔数')}
          value={model.supporters > 0 ? String(model.supporters) : '—'}
          note={model.left !== null ? `${tr('Còn lại', 'Left', '结余')} ${money(model.left)}` : ''}
        />
      </div>

      {model.metrics.length > 0 ? (
        <>
          <h2 style={H2}>{tr('Kết quả', 'Results', '成果')}</h2>
          <div className="grid" style={{ gridTemplateColumns: `repeat(${model.metrics.length}, 1fr)`, gap: '3mm' }}>
            {model.metrics.map((m, i) => (
              <div key={i} style={{ borderTop: '1.2mm solid #f97316', paddingTop: '2mm' }}>
                <p style={{ fontSize: '16pt', fontWeight: 900 }}>{m.value}</p>
                <p style={{ fontSize: '9.5pt', color: '#475569' }}>{m.label}</p>
              </div>
            ))}
          </div>
        </>
      ) : null}

      {model.highlights.length > 0 ? (
        <ul style={{ marginTop: '4mm', paddingLeft: '5mm', listStyle: 'disc' }}>
          {model.highlights.map((h, i) => (
            <li key={i}>{h}</li>
          ))}
        </ul>
      ) : null}

      {model.lines.length > 0 ? (
        <>
          <h2 style={H2}>{tr('Các khoản chi', 'Expenses', '支出明细')}</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10pt' }}>
            <tbody>
              {model.lines.map((l, i) => (
                <tr key={i} style={{ borderBottom: '0.3mm solid #e2e8f0' }}>
                  <td style={{ padding: '1.2mm 0' }}>{l.label}</td>
                  <td style={{ padding: '1.2mm 0', textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 700 }}>{money(l.amount)}</td>
                  <td style={{ padding: '1.2mm 0 1.2mm 3mm', width: '24mm', fontSize: '9pt', color: l.hasReceipt ? '#047857' : '#92400e' }}>
                    {l.hasReceipt ? tr('có chứng từ', 'receipt on file', '有凭证') : tr('chưa chứng từ', 'no receipt yet', '暂无凭证')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {model.hiddenLines > 0 ? (
            <p style={{ fontSize: '9pt', color: '#64748b', marginTop: '1mm' }}>
              {tr(`và ${model.hiddenLines} khoản khác, xem đủ ở mục Sao kê trên website`, `and ${model.hiddenLines} more, see the full list in the Ledger on the website`, `另有 ${model.hiddenLines} 笔，完整清单见网站“收支明细”`)}
            </p>
          ) : null}
          {model.receiptPct !== null ? (
            <p style={{ fontSize: '9.5pt', color: '#334155', marginTop: '1mm' }}>
              {tr(`Chứng từ đã đính kèm: ${model.receiptPct}% giá trị các khoản chi trong sao kê.`, `Receipts attached: ${model.receiptPct}% of the value of ledger expenses.`, `已附凭证：占收支明细中支出金额的 ${model.receiptPct}%。`)}
            </p>
          ) : null}
        </>
      ) : null}

      {model.photos.length > 0 ? (
        <div className="grid" style={{ gridTemplateColumns: `repeat(${model.photos.length}, 1fr)`, gap: '3mm', marginTop: '5mm' }}>
          {model.photos.map((p, i) => (
            <figure key={i} style={{ margin: 0 }}>
              <img src={p.url} alt={p.caption} style={{ width: '100%', height: '30mm', objectFit: 'cover', borderRadius: '1.5mm' }} referrerPolicy="no-referrer" />
              {p.caption ? <figcaption style={{ fontSize: '8.5pt', color: '#64748b', marginTop: '1mm' }}>{p.caption}</figcaption> : null}
            </figure>
          ))}
        </div>
      ) : null}

      <p style={{ position: 'absolute', bottom: 0, fontSize: '8.5pt', color: '#64748b' }}>
        {tr('Lập ngày', 'Prepared on', '制表日期')} {generatedAt} · {tr('Số liệu lấy từ trang chiến dịch và sao kê công khai của câu lạc bộ. Không có tên người ủng hộ.', 'Figures come from the public campaign page and ledger. No donor names.', '数据来自公开的项目页面和收支明细，不含捐赠者姓名。')}
      </p>
    </section>
  );
}

const H2 = { fontSize: '12pt', fontWeight: 900, marginTop: '5mm', marginBottom: '2mm' };

function Stat({ label, value, note }) {
  return (
    <div style={{ background: '#fff7ed', borderRadius: '2mm', padding: '3mm' }}>
      <p style={{ fontSize: '9pt', fontWeight: 800, color: '#9a3412' }}>{label}</p>
      <p style={{ fontSize: '14pt', fontWeight: 900, lineHeight: 1.15, marginTop: '1mm' }}>{value}</p>
      {note ? <p style={{ fontSize: '8.5pt', color: '#64748b', marginTop: '1mm' }}>{note}</p> : null}
    </div>
  );
}
