import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTION_STATUS_FLOW, groupFeedback, noteDraftFromFeedback, questionsToCsvRows } from '../src/lib/monitorCore';

const fb = (rating, question, extra = {}) => ({ id: Math.random(), at: '2026-12-10T10:00:00Z', rating, question, answer: 'Câu trả lời cũ', lang: 'vi', source: 'ai', ...extra });

test('monitor: gom phản hồi theo câu hỏi, không phân biệt hoa thường, dấu và dấu câu; nhiều 👎 lên trước', () => {
  const rows = [
    fb(-1, 'Làm sao để tham gia CLB?', { at: '2026-12-01T00:00:00Z' }),
    fb(-1, 'lam sao de tham gia clb', { at: '2026-12-05T00:00:00Z', answer: 'Mới hơn' }),
    fb(1, 'Làm sao để tham gia CLB???'),
    fb(-1, 'Ủng hộ bằng cách nào?'),
    fb(1, 'Chỉ có 👍 thôi'),
    fb(0, 'Điểm lạ'),
    null,
    fb(-1, ''),
  ];
  const g = groupFeedback(rows);
  assert.equal(g.length, 2, 'bỏ nhóm chỉ có 👍, điểm lạ và câu hỏi rỗng');
  assert.equal(g[0].down, 2);
  assert.equal(g[0].up, 1);
  assert.equal(g[0].answer, 'Mới hơn', 'lấy câu trả lời của lượt 👎 mới nhất');
  assert.equal(g[1].question, 'Ủng hộ bằng cách nào?');
  assert.deepEqual(groupFeedback(null), []);
  const withPhone = groupFeedback([fb(-1, 'Gọi giúp mình 0912 345 678 nhé', { answer: 'Email bao@gmail.com' })]);
  assert.doesNotMatch(JSON.stringify(withPhone), /0912|bao@gmail/, 'màn hình giám sát không hiện thông tin cá nhân');
});

test('monitor: bản nháp ghi chú luôn là nháp, che thông tin nhạy cảm và nằm trong giới hạn của bảng bot_notes', () => {
  const g = { question: 'Số của mình 0912 345 678 và email bao@gmail.com thì sao? ' + 'x'.repeat(400), answer: 'Trả lời '.repeat(100), down: 3 };
  const d = noteDraftFromFeedback(g);
  assert.equal(d.status, 'draft');
  assert.equal(d.audience, 'public');
  assert.ok(d.title.length >= 1 && d.title.length <= 160);
  assert.ok(d.body.length >= 1 && d.body.length <= 4000);
  assert.doesNotMatch(`${d.title} ${d.body}`, /0912|bao@gmail/);
  assert.match(d.body, /3 lượt 👎/);
  const empty = noteDraftFromFeedback({ question: '', answer: '' });
  assert.equal(empty.status, 'draft');
  assert.ok(empty.title.length > 0);
});

test('monitor: CSV câu hỏi không chứa cách liên hệ', () => {
  const { headers, rows } = questionsToCsvRows([{ created_at: '2026-12-10T08:00:00Z', status: 'new', lang: 'vi', question: 'Câu hỏi?', contact: 'a@b.com', note: 'ghi chú' }]);
  assert.deepEqual(headers, ['Ngày', 'Trạng thái', 'Ngôn ngữ', 'Câu hỏi', 'Ghi chú']);
  assert.deepEqual(rows[0], ['2026-12-10', 'new', 'vi', 'Câu hỏi?', 'ghi chú']);
  assert.ok(!JSON.stringify(rows).includes('a@b.com'));
  assert.deepEqual(questionsToCsvRows(null).rows, []);
});

test('monitor: các trạng thái khớp ràng buộc của bảng club_questions', () => {
  assert.deepEqual(QUESTION_STATUS_FLOW, ['new', 'answered', 'added_to_faq', 'spam']);
});
