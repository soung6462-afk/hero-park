# 사주 풀이 연구소

생년월일시로 사주 명식을 계산하고, AI에게 붙여 넣을 사주 풀이 프롬프트를 만드는 정적 웹앱입니다. 빌드 과정 없이 `index.html`을 열면 실행됩니다.

## 구성

| 파일 | 역할 |
| --- | --- |
| `js/engine.js` | 만세력 계산: 네 기둥, 십성, 지장간, 12운성, 합충형파해, 신살, 대운, 세운, 월운 |
| `js/prompt.js` | 프롬프트 원문과 생성기: 주제 7종, 말투 4종, 분량 3종, 앱 개발용 JSON 프롬프트 |
| `js/app.js`, `css/style.css` | 화면 |
| `test/engine.test.js` | `node --test test/engine.test.js` |

프롬프트 문구를 바꾸려면 `js/prompt.js`만 고치면 됩니다.

## 계산 기준

- 년주와 월주는 절기가 드는 시각으로 나눕니다.
- 음력은 한국천문연구원 기준 변환표를 씁니다.
- 한국 표준시 변경과 서머타임을 반영합니다(IANA tz database).
- 지역시 보정은 경도만 반영한 평균태양시입니다. 균시차는 넣지 않았습니다.
- 자시는 자정 기준과 밤 11시 기준 중에서 고릅니다.
- 신강·신약 점수는 자리별 가중치를 더한 약식 참고치입니다.
- 대운은 절기까지의 날수를 3으로 나눠 구합니다. 반올림한 대운수를 쓰는 앱과 1년가량 다를 수 있습니다.

## 프롬프트 설계에 참고한 공개 자료

상용 앱의 비공개 프롬프트가 아니라, 공개된 글의 설계 원칙을 참고해 새로 썼습니다.

- https://www.threads.com/@agents.dev/post/DZcb4S1gZZc/ (분석 순서 지정)
- https://curate.ai.kr/guide/chatgpt-saju-prompt (명식 고정, 재계산 금지)
- https://youngsam.kr/chatgpt-saju-prompt/ (출력 형식, 근거 글자)

외부 라이브러리: lunar-javascript, korean-lunar-calendar (MIT, `js/vendor/LICENSES.txt`)

## 안드로이드 앱

`android/`는 이 웹 화면을 담은 앱입니다. 인터넷 권한 없이 동작합니다. 빌드와 스토어 등록 방법은 `store/플레이스토어-등록안내.md`에 있습니다.
