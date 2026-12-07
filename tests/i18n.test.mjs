// Từ điển dịch (tách riêng, chỉ tải khi chọn EN/ZH) và bản dịch pháp lý ba ngôn ngữ.
import test from 'node:test';
import assert from 'node:assert/strict';
import { translateTextString } from '../src/lib/i18nDict';
import { getLegalPack } from '../src/data/legalContent';
import { CLUB_CONFIG } from '../src/data/clubConfig';

test('translateTextString: tiếng Việt giữ nguyên, câu có trong từ điển được dịch, câu lạ giữ nguyên', () => {
  assert.equal(translateTextString('Ủng hộ ngay', 'vi'), 'Ủng hộ ngay');
  const en1 = translateTextString('Ủng hộ ngay', 'en');
  const zh1 = translateTextString('Ủng hộ ngay', 'zh');
  assert.ok(en1 && en1 !== 'Ủng hộ ngay' && !/[ạảãấầẩẫậắằẳẵặẹẻẽếềểễệ]/.test(en1), `en: ${en1}`);
  assert.ok(/[一-鿿]/.test(zh1), `zh: ${zh1}`);
  assert.equal(translateTextString('  Ủng hộ ngay  ', 'en'), `  ${en1}  `, 'giữ khoảng trắng đầu và cuối');
  assert.equal(translateTextString('Câu này không có trong từ điển ạ', 'en'), 'Câu này không có trong từ điển ạ');
  assert.equal(translateTextString('', 'en'), '');
});

test('translateTextString: mẫu động "Thêm ..." và tiêu đề chiến dịch', () => {
  assert.equal(translateTextString('Thêm bài viết xyz', 'en'), 'Add bài viết xyz');
  assert.equal(translateTextString('Mùa hè xanh | Chiến dịch IGNISIA PTNK', 'en'), 'Mùa hè xanh | IGNISIA PTNK Campaign');
});

function shape(node) {
  if (Array.isArray(node)) return node.map(shape);
  if (node && typeof node === 'object') return Object.fromEntries(Object.keys(node).sort().map((k) => [k, shape(node[k])]));
  return typeof node;
}

test('nội dung pháp lý: ba ngôn ngữ có cùng cấu trúc (không thiếu mục nào)', () => {
  const [v, e, z] = ['vi', 'en', 'zh'].map((lang) => getLegalPack(lang, CLUB_CONFIG));
  assert.ok(Object.keys(v).length > 0, 'nội dung pháp lý trống');
  assert.deepEqual(shape(e), shape(v), 'en lệch vi');
  assert.deepEqual(shape(z), shape(v), 'zh lệch vi');
});
