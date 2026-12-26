{
  const $ = id => document.getElementById(id), E = SajuEngine, P = SajuPrompt;
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const CITIES = [['서울·인천·경기', 126.98], ['부산', 129.08], ['대구', 128.6], ['광주', 126.85], ['대전·세종', 127.38], ['울산', 129.31], ['강원(춘천)', 127.73], ['강원(강릉)', 128.88], ['충북(청주)', 127.49], ['충남(홍성)', 126.66], ['전북(전주)', 127.15], ['전남(목포)', 126.39], ['경북(안동)', 128.73], ['경남(창원)', 128.68], ['제주', 126.53]];

  // 배경: 해, 달, 다섯 봉우리, 물결
  const peak = (x, y, w, c, d) => `<path fill="${c}" d="M${x - w} 900C${x - w * .72} ${y + 260} ${x - w * .42} ${y + 60} ${x - w * .16} ${y + 12}Q${x} ${y - 14} ${x + w * .16} ${y + 12}C${x + w * .42} ${y + 60} ${x + w * .72} ${y + 260} ${x + w} 900Z"/><path fill="none" stroke="${d}" stroke-width="5" stroke-linecap="round" opacity=".55" d="M${x} ${y + 30}q-26 90-10 170t-34 190M${x + w * .2} ${y + 90}q26 80 14 150t40 160M${x - w * .24} ${y + 120}q-24 70-18 140"/>`;
  const wave = (y, c) => `<path fill="${c}" stroke="#e9f4ee" stroke-width="3" d="M-40 1000V${y}${Array.from({ length: 28 }, () => 'q30-44 60 0').join('')}V1000Z"/>`;
  $('scene').innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><rect width="1600" height="900" fill="#14707a"/><circle cx="1180" cy="150" r="78" fill="#e2452c"/><circle cx="420" cy="150" r="78" fill="#f6f1e1"/>${peak(180, 380, 330, '#1b5e8c', '#7fc0d8')}${peak(1420, 380, 330, '#1b5e8c', '#7fc0d8')}${peak(480, 290, 330, '#238463', '#a6dcb4')}${peak(1120, 290, 330, '#238463', '#a6dcb4')}${peak(800, 190, 380, '#1a4f86', '#8cc4e2')}${wave(760, '#1d7f8c')}${wave(810, '#155f70')}${wave(860, '#0e4a5a')}</svg>`;

  const person = k => `
    <div class="row two"><div><label for="${k}-gender">성별</label><select id="${k}-gender"><option value="F">여성</option><option value="M">남성</option></select></div>
    <div><label for="${k}-cal">달력</label><select id="${k}-cal"><option value="solar">양력</option><option value="lunar">음력 평달</option><option value="leap">음력 윤달</option></select></div></div>
    <div class="row"><div><label for="${k}-y">년</label><input id="${k}-y" inputmode="numeric" maxlength="4"></div><div><label for="${k}-m">월</label><input id="${k}-m" inputmode="numeric" maxlength="2"></div><div><label for="${k}-d">일</label><input id="${k}-d" inputmode="numeric" maxlength="2"></div></div>
    <div class="row two"><div><label for="${k}-time">시각</label><input id="${k}-time" type="time"></div>
    <div><label for="${k}-city">태어난 곳</label><select id="${k}-city">${CITIES.map(([n, l]) => `<option value="${l}">${n}</option>`).join('')}<option value="">지역시 보정 안 함</option></select></div></div>
    <label class="check" for="${k}-unknown"><input type="checkbox" id="${k}-unknown"> 태어난 시각을 모름</label>`;
  $('me').innerHTML = person('a'); $('you').innerHTML = person('b');
  const fill = (k, g, y, m, d, t) => { $(k + '-gender').value = g; $(k + '-y').value = y; $(k + '-m').value = m; $(k + '-d').value = d; $(k + '-time').value = t; };
  fill('a', 'F', 1995, 5, 15, '14:20');
  for (const k of 'ab') $(k + '-unknown').onchange = e => { $(k + '-time').disabled = e.target.checked; };

  const options = o => Object.entries(o).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');
  $('tone').innerHTML = options(P.TONES); $('len').innerHTML = options(P.LENGTHS); $('len').value = 'normal';
  const now = new Date(), Y = now.getFullYear();
  $('year').innerHTML = [Y, Y + 1, Y + 2].map(y => `<option value="${y}">${y}년 ${E.ko(E.yearPillar(y))}년</option>`).join('');
  $('year').value = now.getMonth() >= 10 ? Y + 1 : Y;
  const today = `${Y}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  let topic = 'life', kind = 'user', chart = null, partner = null, stale = false;
  $('topics').innerHTML = Object.entries(P.TOPICS).map(([k, t]) => `<button type="button" role="radio" data-topic="${k}" aria-checked="${k === topic}">${t.name}</button>`).join('');

  function read(k) {
    const v = s => $(`${k}-${s}`).value.trim(), num = s => /^\d+$/.test(v(s)) ? +v(s) : NaN;
    if ([num('y'), num('m'), num('d')].some(Number.isNaN)) throw new Error('년, 월, 일을 숫자로 입력해 주세요.');
    const unknownTime = $(k + '-unknown').checked;
    if (!unknownTime && !v('time')) throw new Error('태어난 시각을 넣거나 "시각을 모름"을 선택해 주세요.');
    const [hour, minute] = unknownTime ? [] : v('time').split(':').map(Number);
    return E.calculate({ calendar: v('cal') === 'solar' ? 'solar' : 'lunar', leap: v('cal') === 'leap', year: num('y'), month: num('m'), day: num('d'),
      hour, minute, unknownTime, gender: v('gender'), longitude: v('city') ? +v('city') : null, zi: $('zi').value });
  }

  const pillarHtml = c => {
    const cells = [3, 2, 1, 0].map(i => {
      const p = c.pillars[i], n = ['년주', '월주', '일주', '시주'][i];
      if (!p) return `<div><small>${n}</small><small>모름</small><div class="tile none"><b>?</b><span>천간</span></div><div class="tile none"><b>?</b><span>지지</span></div><small>모름</small></div>`;
      const tile = (ch, k, e) => `<div class="tile e${e}"><b>${ch}</b><span>${k} ${E.ELEMENTS[e]}</span></div>`;
      return `<div><small>${n}</small><small>${p.stemGod}</small>${tile(E.STEMS[p.s], E.STEM_KO[p.s], p.stemEl)}${tile(E.BRANCHES[p.b], E.BRANCH_KO[p.b], p.branchEl)}<small>${p.branchGod}</small><small>${p.stage}</small></div>`;
    });
    return `<div class="pillars">${cells.join('')}</div>`;
  };
  const bar = c => `<div class="bar" role="img" aria-label="오행 분포 ${c.counts.map((n, i) => E.ELEMENTS[i] + n).join(' ')}">${c.counts.map((n, i) => n ? `<div class="e${i}" style="flex:${n}">${E.ELEMENTS[i]} ${n}</div>` : '').join('')}</div>`;

  function draw() {
    const c = chart, ds = E.STEM_KO[c.dayStem] + E.ELEMENTS[c.dayStem >> 1], lack = E.ELEMENTS.filter((_, i) => !c.counts[i]);
    $('chart').innerHTML = `<h2>${ds} 일간, ${c.pillars[2].ko}일에 태어난 만 ${c.age}세</h2>${pillarHtml(c)}${bar(c)}
      <ul class="facts"><li>${lack.length ? `겉글자에 없는 오행은 ${lack.join('·')}입니다.` : '다섯 오행을 모두 갖췄습니다.'} 일간의 힘은 약식 계산으로 ${c.strength.name} 쪽입니다.</li>
      <li>양력 ${c.solar.year}.${c.solar.month}.${c.solar.day} / 음력 ${c.lunar.year}.${c.lunar.month}.${c.lunar.day}${c.lunar.intercalation ? ' 윤달' : ''}</li>${c.notes.map(n => `<li class="small" style="margin:0">${esc(n)}</li>`).join('')}</ul>`;
    const y = E.yearLuck(c, +$('year').value);
    const card = (top, p, on) => `<div${on ? ' class="now"' : ''}>${top}<b>${p.hanja}</b>${p.ko}<br>${p.stemGod}<br>${p.branchGod}</div>`;
    $('flow').innerHTML = `<h2>운의 흐름</h2><h3 style="margin-top:0">10년마다 바뀌는 대운 (${c.forward ? '순행' : '역행'}, 만 나이)</h3><div class="luck" tabindex="0" aria-label="대운">${c.luck.map(d => card(d.age + '세~', d, d.now)).join('')}</div>
      <h3>${y.year}년 ${y.ko}년의 월운</h3><div class="luck" tabindex="0" aria-label="월운">${y.months.map(m => card(m.solarMonth + '월', m)).join('')}</div>
      <h3>글자끼리의 관계</h3><div>${c.relations.join(', ') || '두드러진 합충이 없습니다.'}</div>
      <h3>신살</h3><div>${c.stars.list.join(', ') || '해당 없음'} / 공망 ${c.stars.empty}</div>
      ${partner ? `<h3>상대의 명식</h3>${pillarHtml(partner)}${bar(partner)}${partner.notes.map(n => `<p class="small">${esc(n)}</p>`).join('')}` : ''}`;
  }
  const userPrompt = () => P.build({ topic, tone: $('tone').value, length: $('len').value, chart, partner, year: +$('year').value, question: $('question').value.trim(), birth: $('birth').checked, today });
  function refresh() {
    let text, ok = true;
    if (kind === 'dev') text = P.developer(topic, $('tone').value);
    else if (stale) { text = '입력이 바뀌었습니다. "사주 세우기"를 누르면 프롬프트를 새로 만듭니다.'; ok = false; }
    else try { text = userPrompt(); } catch (e) { text = e.message + ' 위의 "궁합 볼 상대 추가"를 열어 입력한 뒤 "사주 세우기"를 눌러 주세요.'; ok = false; }
    $('out').textContent = text; $('copy').disabled = $('share').disabled = !ok; $('read').disabled = stale || (P.TOPICS[topic].pair && !partner);
    $('kindNote').textContent = kind === 'dev' ? '사주 앱을 직접 만들 때 API의 시스템 프롬프트로 씁니다. 대화창용 프롬프트의 "확정 명식" 부분을 사용자 메시지로 보내면 JSON이 돌아옵니다.' : '복사해서 Claude, ChatGPT, Gemini 대화창에 그대로 붙여 넣으세요.';
  }
  // 상대 칸을 펼치기만 하고 비워 두었으면 혼자 보는 풀이로 처리한다
  const wantsPartner = () => $('partnerBox').open && ['y', 'm', 'd'].some(x => $('b-' + x).value.trim());
  function calc(scroll) {
    try {
      const a = read('a'), b = wantsPartner() ? read('b') : null;
      chart = a; partner = b; stale = false; $('error').textContent = '';
      draw(); refresh();
      if (scroll && innerWidth <= 860) $('chart').scrollIntoView({ behavior: 'smooth' });
    } catch (e) { $('error').textContent = e.message; }
  }
  $('form').onsubmit = e => { e.preventDefault(); calc(true); };
  $('form').addEventListener('input', () => { stale = true; refresh(); });
  $('partnerBox').addEventListener('toggle', () => { if (!$('partnerBox').open && partner) { partner = null; draw(); } else if (!partner && wantsPartner()) stale = true; refresh(); });
  $('topics').onclick = e => {
    const k = e.target.dataset.topic; if (!k) return; topic = k;
    for (const b of $('topics').children) b.setAttribute('aria-checked', b === e.target);
    if (P.TOPICS[k].pair) $('partnerBox').open = true;
    refresh();
  };
  document.querySelectorAll('[data-kind]').forEach(b => b.onclick = () => { kind = b.dataset.kind; document.querySelectorAll('[data-kind]').forEach(x => x.setAttribute('aria-checked', x === b)); refresh(); });
  for (const id of ['tone', 'len', 'question', 'birth']) $(id).addEventListener('input', refresh);
  $('year').onchange = () => { draw(); refresh(); };
  $('copy').onclick = async () => {
    let msg = '복사했습니다';
    try { if (window.AndroidApp) AndroidApp.copy($('out').textContent); else await navigator.clipboard.writeText($('out').textContent); }
    catch { getSelection().selectAllChildren($('out')); msg = '본문을 선택했습니다. 직접 복사해 주세요'; }
    $('copy').textContent = msg; setTimeout(() => $('copy').textContent = '프롬프트 복사', 2500);
  };

  // 안드로이드 앱에서만 켜지는 공유 기능
  if (window.AndroidApp) { $('share').hidden = false; $('share').onclick = () => AndroidApp.share($('out').textContent); }

  // claude.ai 링크로 열었을 때만 켜지는 바로 풀이 기능
  let sample = null, history = [], abort = null;
  const say = (text, mine) => { const p = document.createElement('p'); p.textContent = text; if (mine) p.className = 'mine'; $('talk').append(p); return p; };
  async function run(content) {
    const p = say('명식을 살펴보는 중입니다.'), turn = [...history, { role: 'user', content }];
    abort = new AbortController(); $('stop').hidden = false; $('more').hidden = true; $('read').disabled = true;
    try {
      const r = await sample(turn, { modelTier: 'default', cache: false, signal: abort.signal, onText: ({ text }) => { p.textContent = text; } });
      p.textContent = r.text + (r.truncated ? '\n(분량이 길어 여기서 끊겼습니다. 이어서 써 달라고 요청해 보세요.)' : '');
      history = [...turn, { role: 'assistant', content: r.text }];
    } catch (e) {
      const why = e.code === 'not_granted' ? 'AI 사용이 허용되지 않았습니다. 아래 프롬프트를 복사해서 사용해 주세요.' : e.code === 'rate_limited' ? '요청이 많습니다. 잠시 뒤 다시 시도해 주세요.' : abort.signal.aborted ? '풀이를 멈췄습니다.' : '풀이를 받지 못했습니다. 다시 시도하거나 아래 프롬프트를 복사해 주세요.';
      p.textContent = (e.text ? e.text + '\n' : '') + why;
    }
    $('stop').hidden = true; $('more').hidden = !history.length; refresh();
  }
  $('read').onclick = () => { history = []; $('talk').textContent = ''; $('result').hidden = false; $('result').scrollIntoView({ behavior: 'smooth' }); run(userPrompt()); };
  $('more').onsubmit = e => { e.preventDefault(); const q = $('next').value.trim(); if (!q) return; $('next').value = ''; say(q, true); run(q); };
  $('stop').onclick = () => abort?.abort();
  calc();
  window.claude?.use?.('sample').then(s => { if (s) { sample = s; $('read').hidden = $('readNote').hidden = false; } }).catch(() => {});

  // claude.ai에서 새 버전이 올라와 화면이 다시 열릴 때 입력을 되살린다
  const ids = [...document.querySelectorAll('input,select,textarea')].map(e => e.id);
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ topic, open: $('partnerBox').open, stale, v: ids.map(i => [i, $(i).type === 'checkbox' ? $(i).checked : $(i).value]) }));
  hot?.ready?.(d => {
    if (!d?.v) return;
    d.v.forEach(([i, v]) => { const e = $(i); if (e) { if (e.type === 'checkbox') e.checked = v; else e.value = v; } });
    for (const k of 'ab') $(k + '-time').disabled = $(k + '-unknown').checked;
    $('partnerBox').open = d.open; $('topics').querySelector(`[data-topic="${d.topic}"]`)?.click(); calc();
  });
}
