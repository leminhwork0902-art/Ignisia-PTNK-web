import React from 'react';
import { createPortal } from 'react-dom';
import { formatVnd } from '../lib/statementTools';
import { useTr } from '../lib/tr';

/**
 * Báo cáo minh bạch để in / lưu PDF. Chỉ hiện khi in (xem index.css, lớp `printing-report`); trên màn hình bị ẩn.
 * Tên người ủng hộ đã được che theo quy tắc "Nguyễn V** A".
 */
export default function StatementReport({ report, clubName, generatedAt }) {
  const tr = useTr();
  if (!report || typeof document === 'undefined') return null;
  const range = report.from || report.to ? `${report.from || '…'} → ${report.to || '…'}` : tr('Toàn bộ thời gian', 'All time', '全部时间');
  return createPortal(
    <div id="report-print-root" aria-hidden="true">
      <h1>{tr('Báo cáo minh bạch thu chi', 'Financial transparency report', '收支透明度报告')}</h1>
      <p className="meta">
        {clubName} · {range} · {tr('Lập ngày', 'Generated', '生成日期')} {generatedAt}
      </p>
      <table className="summary">
        <tbody>
          <tr>
            <th>{tr('Tổng thu', 'Total income', '总收入')}</th>
            <td>{formatVnd(report.summary.totalIn)} ({report.summary.inCount})</td>
            <th>{tr('Tổng chi', 'Total expense', '总支出')}</th>
            <td>{formatVnd(report.summary.totalOut)} ({report.summary.outCount})</td>
            <th>{tr('Chênh lệch', 'Balance', '结余')}</th>
            <td>{formatVnd(report.summary.balance)}</td>
          </tr>
        </tbody>
      </table>
      <h2>{tr('Theo chiến dịch', 'By campaign', '按项目')}</h2>
      <table>
        <thead>
          <tr>
            <th>{tr('Chiến dịch', 'Campaign', '项目')}</th>
            <th>{tr('Thu', 'In', '收入')}</th>
            <th>{tr('Chi', 'Out', '支出')}</th>
            <th>{tr('Còn lại', 'Left', '结余')}</th>
          </tr>
        </thead>
        <tbody>
          {report.byCampaign.map((g) => (
            <tr key={g.campaign}>
              <td>{g.campaign}</td>
              <td>{formatVnd(g.totalIn)}</td>
              <td>{formatVnd(g.totalOut)}</td>
              <td>{formatVnd(g.balance)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>{tr('Chi tiết giao dịch', 'Transactions', '交易明细')}</h2>
      <table>
        <thead>
          <tr>
            <th>{tr('Ngày', 'Date', '日期')}</th>
            <th>{tr('Loại', 'Type', '类型')}</th>
            <th>{tr('Người', 'Party', '对象')}</th>
            <th>{tr('Nội dung', 'Note', '内容')}</th>
            <th>{tr('Số tiền', 'Amount', '金额')}</th>
          </tr>
        </thead>
        <tbody>
          {report.rows.map((r) => (
            <tr key={r.id || `${r.date}-${r.amount}-${r.note}`}>
              <td>{r.date}</td>
              <td>{r.type === 'IN' ? tr('Thu', 'In', '收') : tr('Chi', 'Out', '支')}</td>
              <td>{r.who}</td>
              <td>{r.note}</td>
              <td>{r.type === 'IN' ? '+' : '−'}{formatVnd(r.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="meta">
        {tr(
          'Số liệu đồng bộ từ tài khoản quỹ của câu lạc bộ. Tên người ủng hộ được che một phần để bảo vệ quyền riêng tư.',
          'Figures are synced from the club’s fund account. Donor names are partially masked to protect privacy.',
          '数据同步自社团基金账户。为保护隐私，捐赠者姓名已部分隐去。'
        )}
      </p>
    </div>,
    document.body
  );
}
