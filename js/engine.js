// 만세력 엔진: 사주 명식을 규칙대로 계산한다. (AI는 이 값을 해석만 한다)
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const { Solar } = node ? require('./vendor/lunar.js') : root;
  const KLC = node ? require('./vendor/korean-lunar-calendar.js') : root.KoreanLunarCalendar;

  const STEMS = [...'甲乙丙丁戊己庚辛壬癸'], BRANCHES = [...'子丑寅卯辰巳午未申酉戌亥'];
  const STEM_KO = [...'갑을병정무기경신임계'], BRANCH_KO = [...'자축인묘진사오미신유술해'];
  const ELEMENTS = ['목', '화', '토', '금', '수'];           // 상생 순서
  const ELEMENT_HANJA = [...'木火土金水'];
  const BRANCH_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  const HIDDEN = ['癸', '己癸辛', '甲丙戊', '乙', '戊乙癸', '丙庚戊', '丁己', '己丁乙', '庚壬戊', '辛', '戊辛丁', '壬甲']; // 첫 글자가 정기
  const STAGES = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
  const STAGE_START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];
  const POS = ['년', '월', '일', '시'];
  const mod = (n, m) => ((n % m) + m) % m;
  const MIN = 60000, DAY = 86400000;

  // 한국 법정시 변천(UTC 기준 시작 시각, 분 단위 오프셋). 출처: IANA tz database Asia/Seoul
  const ZONES = [
    ['1800-01-01T00:00Z', 508], ['1908-03-31T16:00Z', 510], ['1911-12-31T16:00Z', 540],
    ['1948-05-31T15:00Z', 600], ['1948-09-12T14:00Z', 540], ['1949-04-02T15:00Z', 600], ['1949-09-10T14:00Z', 540],
    ['1950-03-31T15:00Z', 600], ['1950-09-09T14:00Z', 540], ['1951-05-05T15:00Z', 600], ['1951-09-08T14:00Z', 540],
    ['1954-03-20T15:00Z', 510], ['1955-05-04T16:00Z', 570], ['1955-09-08T15:00Z', 510], ['1956-05-19T16:00Z', 570],
    ['1956-09-29T15:00Z', 510], ['1957-05-04T16:00Z', 570], ['1957-09-21T15:00Z', 510], ['1958-05-03T16:00Z', 570],
    ['1958-09-20T15:00Z', 510], ['1959-05-02T16:00Z', 570], ['1959-09-19T15:00Z', 510], ['1960-04-30T16:00Z', 570],
    ['1960-09-17T15:00Z', 510], ['1961-08-09T16:00Z', 540], ['1987-05-09T17:00Z', 600], ['1987-10-10T17:00Z', 540],
    ['1988-05-07T17:00Z', 600], ['1988-10-08T17:00Z', 540]
  ].map(([t, o]) => [Date.parse(t), o]);
  const isDst = o => o === 600 || o === 570;
  const offsetAt = t => { let o = ZONES[0][1]; for (const z of ZONES) if (t >= z[0]) o = z[1]; return o; };
  function wallToUtc(wall) {
    for (const o of [600, 570, 540, 510, 508]) if (offsetAt(wall - o * MIN) === o) return { utc: wall - o * MIN, offset: o };
    return { utc: wall - 540 * MIN, offset: 540 }; // 시계가 앞당겨져 존재하지 않는 시각
  }

  const gz = (s, b) => ({ s: mod(s, 10), b: mod(b, 12) });
  const fromIndex = i => gz(i, i);
  const parseGz = t => ({ s: STEMS.indexOf(t[0]), b: BRANCHES.indexOf(t[1]) });
  const indexOf = p => { for (let i = 0; i < 60; i++) if (i % 10 === p.s && i % 12 === p.b) return i; };
  const ko = p => STEM_KO[p.s] + BRANCH_KO[p.b];
  const hanja = p => STEMS[p.s] + BRANCHES[p.b];
  const label = p => `${ko(p)}(${hanja(p)})`;
  const stemEl = s => s >> 1;

  function tenGod(day, s) {
    const d = mod(stemEl(s) - stemEl(day), 5), same = day % 2 === s % 2;
    return [['비견', '겁재'], ['식신', '상관'], ['편재', '정재'], ['편관', '정관'], ['편인', '정인']][d][same ? 0 : 1];
  }
  const mainStem = b => STEMS.indexOf(HIDDEN[b][0]);
  const branchGod = (day, b) => tenGod(day, mainStem(b));
  const stage = (day, b) => STAGES[day % 2 === 0 ? mod(b - STAGE_START[day], 12) : mod(STAGE_START[day] - b, 12)];
  const yearPillar = y => fromIndex(mod(y - 4, 60));
  const dayPillar = ms => fromIndex(mod(Math.floor(ms / DAY) + 17, 60)); // 1970-01-01 = 辛巳

  function termsAt(utc) {
    const d = new Date(utc + 8 * 60 * MIN); // 라이브러리의 절기 시각은 UTC+8
    const l = Solar.fromYmdHms(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()).getLunar();
    const toUtc = j => { const s = j.getSolar(); return Date.UTC(s.getYear(), s.getMonth() - 1, s.getDay(), s.getHour(), s.getMinute(), s.getSecond()) - 8 * 60 * MIN; };
    return { year: parseGz(l.getYearInGanZhiExact()), month: parseGz(l.getMonthInGanZhiExact()), prev: toUtc(l.getPrevJie()), next: toUtc(l.getNextJie()) };
  }

  const pairSet = str => str.split(' ').map(p => [...p]);
  const has = (set, a, b) => set.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const S_HAP = pairSet('甲己 乙庚 丙辛 丁壬 戊癸'), S_CHUNG = pairSet('甲庚 乙辛 丙壬 丁癸');
  const B_REL = {
    육합: pairSet('子丑 寅亥 卯戌 辰酉 巳申 午未'), 충: pairSet('子午 丑未 寅申 卯酉 辰戌 巳亥'),
    형: pairSet('寅巳 巳申 寅申 丑戌 戌未 丑未 子卯 辰辰 午午 酉酉 亥亥'),
    파: pairSet('子酉 丑辰 寅亥 卯午 巳申 戌未'), 해: pairSet('子未 丑午 寅巳 卯辰 申亥 酉戌'),
    반합: pairSet('申子 子辰 寅午 午戌 亥卯 卯未 巳酉 酉丑')
  };
  const TRIPLES = [['삼합 수국', '申子辰'], ['삼합 화국', '寅午戌'], ['삼합 목국', '亥卯未'], ['삼합 금국', '巳酉丑'],
    ['방합 목', '寅卯辰'], ['방합 화', '巳午未'], ['방합 금', '申酉戌'], ['방합 수', '亥子丑']];
  const sName = s => STEM_KO[s] + STEMS[s], bName = b => BRANCH_KO[b] + BRANCHES[b];

  // 두 기둥 목록 사이(또는 한 목록 안)의 합충형파해
  function relations(A, B) {
    const out = [], self = !B; B = B || A;
    A.forEach((x, i) => B.forEach((y, j) => {
      if (self && j <= i) return;
      const where = `${x.pos}-${y.pos}`;
      if (has(S_HAP, STEMS[x.s], STEMS[y.s])) out.push(`${where} 천간합 ${sName(x.s)}·${sName(y.s)}`);
      if (has(S_CHUNG, STEMS[x.s], STEMS[y.s])) out.push(`${where} 천간충 ${sName(x.s)}·${sName(y.s)}`);
      for (const k in B_REL) if (has(B_REL[k], BRANCHES[x.b], BRANCHES[y.b])) out.push(`${where} 지지${k} ${bName(x.b)}·${bName(y.b)}`);
    }));
    const all = new Set((self ? A : [...A, ...B]).map(p => BRANCHES[p.b]));
    if (self) for (const [n, t] of TRIPLES) if ([...t].every(c => all.has(c))) out.push(`${n} ${t}`);
    return out;
  }

  function stars(p) {
    const out = [], day = p[2].s, ds = STEMS[day];
    const group = b => mod(b, 4); // 0 申子辰, 1 巳酉丑, 2 寅午戌, 3 亥卯未
    const add = (name, targets, skip) => p.forEach((x, i) => { if (i !== skip && targets.includes(BRANCHES[x.b])) out.push(`${name}(${x.pos}지 ${bName(x.b)})`); });
    const uniq = f => [...new Set([f(group(p[0].b)), f(group(p[2].b))])].join('');
    add('도화', uniq(g => '酉午卯子'[g]));
    add('역마', uniq(g => '寅亥申巳'[g]));
    add('화개', uniq(g => '辰丑戌未'[g]));
    add('천을귀인', { 甲: '丑未', 戊: '丑未', 庚: '丑未', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 壬: '巳卯', 癸: '巳卯', 辛: '午寅' }[ds]);
    const yangin = { 甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子' }[ds];
    if (yangin) add('양인', yangin);
    const start = mod(indexOf(p[2]) - p[2].s, 60) % 12, empty = [mod(start + 10, 12), mod(start + 11, 12)];
    add('공망', empty.map(b => BRANCHES[b]).join(''), 2);
    return { list: out, empty: empty.map(bName).join('·') };
  }

  function strength(p) {
    const me = stemEl(p[2].s), sw = [8, 12, 0, 12], bw = [10, 30, 16, 12];
    let sup = 0, tot = 0;
    p.forEach((x, i) => [[stemEl(x.s), sw[i]], [BRANCH_EL[x.b], bw[i]]].forEach(([e, w]) => {
      tot += w; if (e === me || mod(e + 1, 5) === me) sup += w;
    }));
    const score = Math.round(sup / tot * 100);
    return { score, name: score < 40 ? '신약' : score <= 55 ? '중화' : '신강' };
  }

  /**
   * input: {calendar:'solar'|'lunar', leap, year, month, day, hour, minute, unknownTime, gender:'M'|'F',
   *         longitude(없으면 지역시 보정 안 함), zi:'midnight'|'zi'}
   */
  function calculate(input, now = Date.now()) {
    let { year, month, day } = input;
    const cal = new KLC();
    if (input.calendar === 'lunar') {
      if (!cal.setLunarDate(year, month, day, !!input.leap)) throw new Error(input.leap ? '그 해에 없는 윤달이거나 없는 음력 날짜입니다.' : '없는 음력 날짜입니다.');
      ({ year, month, day } = cal.getSolarCalendar());
    } else if (!cal.setSolarDate(year, month, day)) throw new Error('없는 날짜입니다. 연·월·일을 확인해 주세요.');
    if (year < 1900 || year > 2050) throw new Error('1900년부터 2050년까지 계산할 수 있습니다.');
    const lunar = cal.getLunarCalendar(), unknown = !!input.unknownTime;
    const h = unknown ? 12 : input.hour, m = unknown ? 0 : input.minute;
    if (!(h >= 0 && h < 24 && m >= 0 && m < 60)) throw new Error('태어난 시각을 확인해 주세요.');

    const wall = Date.UTC(year, month - 1, day, h, m), { utc, offset } = wallToUtc(wall);
    if (utc > now) throw new Error('아직 오지 않은 날짜입니다.');
    const notes = [], t = termsAt(utc), useLocal = input.longitude != null && !unknown;
    // 일주·시주는 지역 평균태양시(경도 1도 = 4분), 보정을 끄면 서머타임만 뺀 표준시
    const local = unknown ? wall : useLocal ? utc + Math.round(input.longitude * 4) * MIN : wall - (isDst(offset) ? 60 * MIN : 0);
    const L = new Date(local), lh = L.getUTCHours();
    const hb = Math.floor((lh + 1) / 2) % 12;
    let dayMs = local;
    if (lh === 23 && input.zi === 'zi') dayMs += DAY;
    const dp = dayPillar(dayMs);
    const pillars = [t.year, t.month, dp];
    if (!unknown) {
      const base = dayPillar(lh === 23 ? local + DAY : local).s; // 자시의 천간은 항상 다음 날 기준
      pillars.push(gz((base % 5) * 2 + hb, hb));
    }
    const dayStem = dp.s;
    const P = pillars.map((p, i) => ({
      ...p, pos: POS[i], ko: ko(p), hanja: hanja(p), stemEl: stemEl(p.s), branchEl: BRANCH_EL[p.b],
      stemGod: i === 2 ? '일간' : tenGod(dayStem, p.s), branchGod: branchGod(dayStem, p.b),
      hidden: [...HIDDEN[p.b]].map(c => { const s = STEMS.indexOf(c); return { c, ko: STEM_KO[s], god: tenGod(dayStem, s) }; }),
      stage: stage(dayStem, p.b)
    }));

    if (isDst(offset)) notes.push('서머타임 시행 기간 출생이라 시계 시각에서 1시간을 뺐습니다.');
    if (useLocal) notes.push(`시계 ${hm(new Date(wall))} → 출생지 지역시 ${hm(L)} 기준으로 일주·시주를 세웠습니다.`);
    if (unknown) {
      const a = termsAt(wallToUtc(Date.UTC(year, month - 1, day)).utc), b = termsAt(wallToUtc(Date.UTC(year, month - 1, day, 23, 59)).utc);
      if (hanja(a.month) !== hanja(b.month)) notes.push('태어난 날에 절기가 바뀝니다. 시각에 따라 월주(입춘이면 년주도)가 달라지니 출생 시각 확인이 필요합니다.');
      notes.push('시각을 몰라 시주 없이 여섯 글자로 봅니다. 밤 11시~새벽 1시 무렵 출생이라면 일주도 달라질 수 있습니다.');
    } else {
      const gap = Math.min(utc - t.prev, t.next - utc);
      if (gap < 30 * MIN) notes.push('절기가 바뀌는 시각과 30분 이내입니다. 출생 시각 오차에 따라 월주가 달라질 수 있습니다.');
      const inHour = (lh * 60 + L.getUTCMinutes() + 60) % 120;
      if (Math.min(inHour, 120 - inHour) <= 10) notes.push('시주가 바뀌는 경계에서 10분 이내입니다. 앞뒤 시주도 함께 비교해 보세요.');
    }

    const counts = [0, 0, 0, 0, 0];
    P.forEach(p => { counts[p.stemEl]++; counts[p.branchEl]++; });

    const forward = (t.year.s % 2 === 0) === (input.gender === 'M');
    const span = forward ? t.next - utc : utc - t.prev;
    const startAge = span / DAY / 3, startAt = utc + startAge * 365.2425 * DAY, mi = indexOf(t.month);
    const luck = Array.from({ length: 10 }, (_, i) => {
      const p = fromIndex(mod(mi + (forward ? i + 1 : -i - 1), 60)), from = new Date(startAt); from.setUTCFullYear(from.getUTCFullYear() + i * 10);
      const to = new Date(startAt); to.setUTCFullYear(to.getUTCFullYear() + i * 10 + 10);
      return { ...p, ko: ko(p), hanja: hanja(p), age: Math.floor(startAge + i * 10), year: from.getUTCFullYear(),
        stemGod: tenGod(dayStem, p.s), branchGod: branchGod(dayStem, p.b), stage: stage(dayStem, p.b), now: now >= from && now < to };
    });
    const today = new Date(now + 9 * 60 * MIN);
    let age = today.getUTCFullYear() - year;
    if (today.getUTCMonth() + 1 < month || (today.getUTCMonth() + 1 === month && today.getUTCDate() < day)) age--;

    return { solar: { year, month, day }, lunar, unknown, gender: input.gender, pillars: P, dayStem, counts, strength: strength(P),
      relations: relations(P), stars: stars(P), luck, forward, startAge, notes, age, localTime: unknown ? null : hm(L) };
  }
  const hm = d => String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');

  // 특정 해의 세운과 월운(양력 2월 절기부터 다음 해 1월 절기까지)
  function yearLuck(chart, y) {
    const wrap = p => ({ ...p, ko: ko(p), hanja: hanja(p), stemGod: tenGod(chart.dayStem, p.s), branchGod: branchGod(chart.dayStem, p.b) });
    const yp = yearPillar(y);
    const months = Array.from({ length: 12 }, (_, i) => ({ ...wrap(gz((yp.s % 5) * 2 + 2 + i, 2 + i)), solarMonth: (i + 1) % 12 + 1 }));
    return { year: y, ...wrap(yp), months, relations: relations([{ ...yp, pos: '세운' }], chart.pillars) };
  }

  const api = { calculate, yearLuck, relations, tenGod, dayPillar, yearPillar, hanja, ko, label, offsetAt, wallToUtc, STEMS, BRANCHES, STEM_KO, BRANCH_KO, ELEMENTS, ELEMENT_HANJA, BRANCH_EL };
  if (node) module.exports = api; else root.SajuEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
