import test from 'node:test';
import assert from 'node:assert/strict';
import { applyFundChange, buildFundPayload, fundErrorKey, fundErrorMessage } from '../src/lib/fundLock';
import { REAUTH_TTL_MS, createReauth } from '../src/lib/reauthCore';

const prev = {
  qrImage: '/images/qr-momo.jpg',
  fundAccount: { owner: 'A', bank: 'MoMo', accountNumber: 'PSG111111', defaultSyntax: 'IGN' },
  charityLocations: [],
};

test('fundLock: chỉ gửi các mục thực sự đổi, bỏ qua khoảng trắng thừa', () => {
  assert.deepEqual(buildFundPayload(prev, { ...prev, charityLocations: [{ id: 1 }] }), {});
  assert.deepEqual(buildFundPayload(prev, { ...prev, fundAccount: { ...prev.fundAccount, accountNumber: ' PSG111111 ' } }), {});
  assert.deepEqual(buildFundPayload(prev, { ...prev, fundAccount: { ...prev.fundAccount, accountNumber: 'PSG222222' } }), { fundAccount: { accountNumber: 'PSG222222' } });
  assert.deepEqual(buildFundPayload(prev, { ...prev, qrImage: 'https://x.co/qr.png' }), { qrImage: 'https://x.co/qr.png' });
  assert.deepEqual(
    buildFundPayload(prev, { ...prev, qrImage: '', fundAccount: { ...prev.fundAccount, owner: 'B', bank: 'MB' } }),
    { fundAccount: { owner: 'B', bank: 'MB' }, qrImage: '' }
  );
  assert.deepEqual(buildFundPayload(undefined, null), {});
});

test('fundLock: gọi set_fund_config bằng client tạm đã xác minh OTP', async () => {
  const calls = [];
  const proof = { rpc: async (name, args) => (calls.push([name, args]), { error: null }) };
  const res = await applyFundChange({ proof, prev, next: { ...prev, qrImage: 'https://x.co/qr.png' } });
  assert.deepEqual(res, { ok: true });
  assert.deepEqual(calls, [['set_fund_config', { p: { qrImage: 'https://x.co/qr.png' } }]]);
});

test('fundLock: không đổi gì liên quan tới tiền thì không gọi máy chủ', async () => {
  const proof = { rpc: async () => { throw new Error('không được gọi'); } };
  assert.deepEqual(await applyFundChange({ proof, prev, next: { ...prev, charityLocations: [1] } }), { ok: true, skipped: 'nochange' });
});

test('fundLock: thiếu client OTP thì từ chối, không lặng lẽ cho qua', async () => {
  const res = await applyFundChange({ proof: null, prev, next: { ...prev, qrImage: 'https://x.co/qr.png' } });
  assert.deepEqual(res, { ok: false, error: 'need_otp' });
});

test('fundLock: máy chủ chưa cài hàm (chưa chạy dot-12d) thì cho luồng cũ tiếp tục', async () => {
  const proof = { rpc: async () => ({ error: { code: 'PGRST202', message: 'Could not find the function public.set_fund_config(p) in the schema cache' } }) };
  const res = await applyFundChange({ proof, prev, next: { ...prev, qrImage: 'https://x.co/qr.png' } });
  assert.deepEqual(res, { ok: true, skipped: 'missing' });
});

test('fundLock: lỗi máy chủ được quy về mã gọn và có câu thông báo đủ 3 ngôn ngữ', async () => {
  assert.equal(fundErrorKey({ message: 'fund_forbidden' }), 'forbidden');
  assert.equal(fundErrorKey({ message: 'fund_need_otp' }), 'need_otp');
  assert.equal(fundErrorKey({ message: 'fund_locked', code: '42501' }), 'locked');
  assert.equal(fundErrorKey({ message: 'invalid_input' }), 'invalid');
  assert.equal(fundErrorKey({ message: 'not_signed_in' }), 'signed_out');
  assert.equal(fundErrorKey({ message: 'boom' }), 'other');
  for (const [code, msg] of [['fund_forbidden', 'forbidden'], ['fund_need_otp', 'need_otp'], ['fund_locked', 'locked']]) {
    const proof = { rpc: async () => ({ error: { message: code } }) };
    assert.deepEqual(await applyFundChange({ proof, prev, next: { ...prev, qrImage: 'https://x.co/q.png' } }), { ok: false, error: msg });
  }
  const tr = (vi, en, zh) => ({ vi, en, zh });
  for (const key of ['forbidden', 'need_otp', 'locked', 'signed_out', 'invalid', 'other']) {
    const m = fundErrorMessage(key, tr);
    assert.ok(m.vi && m.en && m.zh, key);
    assert.notEqual(m.en, m.vi, key);
    assert.match(m.zh, /[一-鿿]/, key);
    assert.doesNotMatch(m.en, /[àáảãạăâđêôơưÀÁẢÃẠĂÂĐÊÔƠƯ]/, key);
  }
});

test('reauthCore: client tạm chỉ được giữ trong thời hạn xác nhận rồi bị bỏ', async () => {
  let t = 5_000_000;
  const probe = { auth: { verifyOtp: async () => ({ error: null }) } };
  const guard = { canSend: () => ({ ok: true }), lockLeft: () => 0, recordFail() {}, recordSend() {}, recordSuccess() {} };
  const r = createReauth({ client: { auth: {} }, probeClient: () => probe, guard, now: () => t });
  assert.equal(r.proofClient(), null);
  assert.deepEqual(await r.confirm('a@b.com', '123456'), { ok: true });
  assert.equal(r.proofClient(), probe);
  t += REAUTH_TTL_MS + 1;
  assert.equal(r.proofClient(), null, 'quá hạn thì không còn dùng được');
  assert.deepEqual(await r.confirm('a@b.com', '123456'), { ok: true });
  r.forget();
  assert.equal(r.proofClient(), null);
});

test('reauthCore: mã sai thì không có client tạm', async () => {
  const probe = { auth: { verifyOtp: async () => ({ error: { message: 'invalid' } }) } };
  const guard = { canSend: () => ({ ok: true }), lockLeft: () => 0, recordFail() {}, recordSend() {}, recordSuccess() {} };
  const r = createReauth({ client: { auth: {} }, probeClient: () => probe, guard, now: () => 1 });
  assert.equal((await r.confirm('a@b.com', '123456')).ok, false);
  assert.equal(r.proofClient(), null);
});
