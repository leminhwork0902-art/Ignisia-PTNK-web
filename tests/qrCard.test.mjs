import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadQrCard, qrFileName, renderQrCard } from '../src/lib/qrCard';

test('qrFileName: bỏ dấu, chỉ chữ thường, số và gạch nối', () => {
  assert.equal(qrFileName('IGNISIA PTNK'), 'ma-qr-ignisia-ptnk.png');
  assert.equal(qrFileName('Câu lạc bộ Đồng Hành!'), 'ma-qr-cau-lac-bo-dong-hanh.png');
  assert.equal(qrFileName(''), 'ma-qr-ignisia.png');
  assert.equal(qrFileName(null), 'ma-qr-ignisia.png');
  assert.ok(/^[a-z0-9.-]+$/.test(qrFileName('Ünï ¢ödé / ../x')));
});

test('renderQrCard: không có document (Node) hoặc không có ảnh thì trả null, không văng', async () => {
  assert.equal(await renderQrCard({ src: '/images/qr-momo.jpg' }), null);
  assert.equal(await renderQrCard({}), null);
  assert.equal(await renderQrCard(), null);
});

test('downloadQrCard: không có trình duyệt thì báo failed, không văng', async () => {
  assert.equal(await downloadQrCard({ src: '/images/qr-momo.jpg', clubName: 'IGNISIA PTNK' }), 'failed');
  assert.equal(await downloadQrCard({ clubName: 'x' }), 'failed');
});
