const test = require('node:test'), assert = require('node:assert');
const E = require('../js/engine.js'), P = require('../js/prompt.js');
const { Solar } = require('../js/vendor/lunar.js'), KLC = require('../js/vendor/korean-lunar-calendar.js');
const NOW = Date.parse('2026-12-26T03:00:00Z');
const base = { calendar: 'solar', year: 1995, month: 5, day: 15, hour: 13, minute: 30, gender: 'M', zi: 'midnight' };
const calc = o => E.calculate({ ...base, ...o }, NOW);
const str = c => c.pillars.map(p => p.ko).join(' ');

test('일주가 독립 구현 두 개와 1900~2050년 내내 일치', () => {
  const k = new KLC();
  for (let t = Date.UTC(1900, 1, 1); t < Date.UTC(2050, 0, 1); t += 86400000 * 7) {
    const d = new Date(t), y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, a = d.getUTCDate(), g = E.hanja(E.dayPillar(t));
    assert.equal(g, Solar.fromYmd(y, m, a).getLunar().getDayInGanZhi());
    k.setSolarDate(y, m, a); assert.equal(g, k.getChineseGapja().day.slice(0, 2));
  }
});
test('시주를 포함한 네 기둥이 라이브러리와 일치(자시 제외)', () => {
  for (let i = 0; i < 600; i++) {
    const t = Date.UTC(1962 + i % 24, i % 12, 1 + i % 28, 1 + (i * 7) % 22, 30), d = new Date(t), b = new Date(t - 3600000);
    const c = calc({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: d.getUTCHours(), minute: 30 });
    const l = Solar.fromYmdHms(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), 30, 0).getLunar();
    const l8 = Solar.fromYmdHms(b.getUTCFullYear(), b.getUTCMonth() + 1, b.getUTCDate(), b.getUTCHours(), 30, 0).getLunar();
    assert.deepEqual(c.pillars.map(p => p.hanja), [l8.getYearInGanZhiExact(), l8.getMonthInGanZhiExact(), l.getDayInGanZhi(), l.getTimeInGanZhi()]);
  }
});
test('입춘 전후로 년주와 월주가 바뀐다 (2024-02-04 17:27 KST)', () => {
  assert.match(str(calc({ year: 2024, month: 2, day: 4, hour: 17, minute: 20 })), /^계묘 을축/);
  assert.match(str(calc({ year: 2024, month: 2, day: 4, hour: 17, minute: 35 })), /^갑진 병인/);
});
test('한국 음력 기준: 1997년 설날은 2월 8일(중국은 2월 7일)', () => {
  assert.deepEqual(calc({ calendar: 'lunar', year: 1997, month: 1, day: 1 }).solar, { year: 1997, month: 2, day: 8 });
});
test('없는 날짜와 윤달은 거절', () => {
  assert.throws(() => calc({ month: 2, day: 30 })); assert.throws(() => calc({ calendar: 'lunar', leap: true, month: 3 }));
  assert.doesNotThrow(() => calc({ calendar: 'lunar', leap: true, month: 8 }));
});
test('서머타임과 지역시 보정', () => {
  assert.equal(calc({ year: 1988, month: 7, day: 1, hour: 12, minute: 30 }).localTime, '11:30');
  assert.equal(calc({ year: 1988, month: 7, day: 1, hour: 12, minute: 30, longitude: 126.98 }).localTime, '10:58');
  assert.equal(calc({ longitude: 129.31 }).localTime, '13:07');
  assert.equal(calc({ year: 1957, month: 1, day: 5, hour: 12, minute: 0, longitude: 127.5 }).localTime, '12:00');
});
test('자시 처리: 일주는 규칙에 따라, 시주는 동일', () => {
  const a = calc({ hour: 23, minute: 40 }), b = calc({ hour: 23, minute: 40, zi: 'zi' });
  assert.equal(a.pillars[2].ko, '병오'); assert.equal(b.pillars[2].ko, '정미'); assert.equal(a.pillars[3].ko, b.pillars[3].ko);
});
test('대운 방향과 시작', () => {
  const m = calc({}), f = calc({ gender: 'F' });
  assert.equal(m.forward, false); assert.equal(m.luck[0].ko, '경진'); assert.equal(f.luck[0].ko, '임오');
  assert.ok(Math.abs(m.startAge - 3.07) < 0.05); assert.equal(m.luck.filter(x => x.now).length, 1);
});
test('세운·월운·십성·공망', () => {
  const c = calc({}), y = E.yearLuck(c, 2027);
  assert.equal(y.ko, '정미'); assert.equal(y.months[0].ko, '임인'); assert.equal(y.months[11].ko, '계축'); assert.equal(y.months[11].solarMonth, 1);
  assert.equal(E.tenGod(0, 6), '편관'); assert.equal(E.tenGod(0, 9), '정인'); assert.equal(c.stars.empty, '인寅·묘卯');
});
test('모든 주제의 프롬프트에 빈 값이 없다', () => {
  const c = calc({}), partner = calc({ unknownTime: true, gender: 'F', year: 1996 });
  for (const topic in P.TOPICS) for (const tone in P.TONES) {
    const s = P.build({ topic, tone, length: 'normal', chart: c, partner, year: 2027, today: '2026-12-26', question: 'x', birth: true });
    assert.doesNotMatch(s, /undefined|NaN|null|\[object/);
    assert.ok(P.developer(topic, tone).includes('basis'));
  }
  assert.throws(() => P.build({ topic: 'match', tone: 'warm', length: 'short', chart: c, year: 2027, today: '' }));
  assert.ok(!P.build({ topic: 'life', tone: 'warm', length: 'short', chart: c, year: 2027, today: '2026-12-26' }).includes('1995'));
});
