import test from 'node:test';
import assert from 'node:assert/strict';
import { buildIcs, googleCalendarUrl } from '../src/lib/ics.js';
import { isTentativeTime, parseTimeRanges } from '../src/lib/workshopStatus.js';

test('lịch: parseTimeRanges tách đúng từng ca, nhận nhãn Ca 1 / Ca 2', () => {
  const r = parseTimeRanges('Dự kiến: Ca 1 09:00–11:30 | Ca 2 14:00–16:30');
  assert.deepEqual(r.map((x) => [x.label, x.startTime, x.endTime]), [
    ['Ca 1', '09:00', '11:30'],
    ['Ca 2', '14:00', '16:30'],
  ]);
  assert.equal(parseTimeRanges('08:00 - 11:30').length, 1);
  assert.deepEqual(parseTimeRanges('Ca sáng & Ca chiều (01/06/2025)'), []);
  assert.equal(parseTimeRanges('9h30')[0].startTime, '09:30');
  assert.equal(parseTimeRanges('')[0], undefined);
});

test('lịch: nhận ra chữ "dự kiến"', () => {
  assert.ok(isTentativeTime('Dự kiến: Ca 1 09:00'));
  assert.ok(isTentativeTime('du kien 9h'));
  assert.ok(!isTentativeTime('Ca 1: 09:00–11:30'));
});

test('lịch: tệp .ics đổi giờ Việt Nam sang UTC, có hai lời nhắc, đánh dấu tạm khi giờ dự kiến', () => {
  const ics = buildIcs(
    { uid: 'campaign-ws-springlebell-2026-ca1', title: 'Workshop Giáng sinh "Springlebell" (Ca 1)', date: '2026-12-20', startTime: '09:00', endTime: '11:30', location: 'Hội trường lầu 5, 153 Nguyễn Chí Thanh, Q.5', description: 'Giờ dự kiến; có thể đổi.', tentative: true },
    new Date('2026-12-13T08:00:00Z')
  );
  assert.match(ics, /DTSTART:20261220T020000Z/); // 09:00 +07 = 02:00 UTC
  assert.match(ics, /DTEND:20261220T043000Z/);
  assert.match(ics, /STATUS:TENTATIVE/);
  assert.match(ics, /TRIGGER:-P1D/);
  assert.match(ics, /TRIGGER:-PT1H/);
  assert.ok(ics.includes('LOCATION:Hội trường lầu 5\\, 153 Nguyễn Chí Thanh\\, Q.5'));
  assert.ok(ics.includes('DESCRIPTION:Giờ dự kiến\\; có thể đổi.'));
  assert.ok(ics.endsWith('\r\n'));
  // mỗi dòng không quá 75 byte
  for (const line of ics.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75, line);
});

test('lịch: sự kiện không giờ là cả ngày, có nhắc trước 1 ngày nhưng không có nhắc 1 giờ', () => {
  const ics = buildIcs({ title: 'Hạn đóng góp', date: '2026-12-24' });
  assert.match(ics, /DTSTART;VALUE=DATE:20261224/);
  assert.match(ics, /DTEND;VALUE=DATE:20261225/);
  assert.match(ics, /TRIGGER:-P1D/);
  assert.ok(!/TRIGGER:-PT1H/.test(ics));
  assert.ok(!/STATUS:TENTATIVE/.test(ics));
});

test('lịch: liên kết Google Calendar có múi giờ Việt Nam và đúng khoảng giờ', () => {
  const u = new URL(googleCalendarUrl({ title: 'Springlebell', date: '2026-12-20', startTime: '14:00', endTime: '16:30', location: 'PTNK' }));
  assert.equal(u.origin + u.pathname, 'https://calendar.google.com/calendar/render');
  assert.equal(u.searchParams.get('action'), 'TEMPLATE');
  assert.equal(u.searchParams.get('ctz'), 'Asia/Ho_Chi_Minh');
  assert.equal(u.searchParams.get('dates'), '20261220T070000Z/20261220T093000Z');
  assert.equal(googleCalendarUrl({ title: 'x', date: 'không phải ngày' }), '');
  assert.equal(buildIcs({ title: 'x', date: '2026-02-31' }), null);
});

test('lịch: ca qua nửa đêm hoặc không có giờ kết thúc thì mặc định 2 giờ, không vượt quá 23:59', () => {
  const ics = buildIcs({ title: 'x', date: '2026-12-20', startTime: '23:10' }, new Date('2026-12-13T00:00:00Z'));
  assert.match(ics, /DTSTART:20261220T161000Z/);
  assert.match(ics, /DTEND:20261220T165900Z/);
  const g = buildIcs({ title: 'x', date: '2026-12-20', startTime: '09:00' }, new Date('2026-12-13T00:00:00Z'));
  assert.match(g, /DTEND:20261220T040000Z/);
});
