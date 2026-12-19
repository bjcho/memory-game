# 메모리 게임 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 아이용 카드 짝 맞추기 PWA(동물 / 과일·채소, 2×2·4×4·6×6·8×8)를 퍼즐 앱 구조로 만든다.

**Architecture:** `C:\BJ\workspace\puzzle`의 구조를 복제한다. 빌드 없는 정적 파일: `logic.js`(DOM 없는 규칙, `window.MG` / `require`), `art.js`(동물 SVG 32종, `window.MGART`), `fruits/*.png`(파이썬 도구가 만든 과일·채소 32장), `index.html`(화면·소리·효과), `sw.js`(오프라인).

**Tech Stack:** 순수 HTML/CSS/JS, Canvas/DOM, Web Audio, node:test, Python 3 + Pillow(그림 도구).

**Spec:** `docs/superpowers/specs/2026-12-19-memory-game-design.md`

## Global Constraints
- 판: `LEVELS = [[2,2],[4,4],[6,6],[8,8]]` 한 배열로만 정의.
- 테마 2개, 각 32종(8×8 = 32쌍).
- 무대 1600×1000 고정 후 화면에 맞춤(퍼즐 `fitStage`), 가로 전용, 상태바 아래 배치(퍼즐 `safeTop`).
- 시간 제한·점수·실패 표시 없음. 짝 아니면 약 1초 뒤 덮음, 그동안 입력 무시.
- localStorage 키 접두사 `memory.`; 별 기록 `stars[theme][levelIndex]`.
- 화면 문구는 한국어, 아이가 읽지 못해도 되게 아이콘 위주.
- 아이 그림 13종: 수박, 오이, 가지, 당근, 고구마, 호박, 바나나, 딸기, 체리, 귤, 사과, 토마토, 포도 — 연필 선은 원본 그대로.

## Review Focus
- 짝 아닌 두 장이 열려 있는 1초 동안 세 번째 카드를 연타 → 무시되어야 함 (Task 1 테스트).
- 이미 맞춘 카드나 같은 카드를 다시 누름 → 아무 일 없음 (Task 1 테스트).
- 8×8에서 카드가 무대 밖으로 나가거나 겹침 → 모든 카드가 판 영역 안, 겹치지 않음 (Task 1 테스트).
- 게임 중 홈으로 나갔다 오면 남은 타이머가 새 판을 건드림 → 타이머 정리 (Task 4, 브라우저 확인).
- 오프라인 목록에 그림 파일 누락 → 첫 실행 뒤 비행기 모드에서 빈 카드 (Task 5 테스트).

---

### Task 1: 규칙 (`logic.js`)

**Files:** Create `logic.js`, `tests/logic.test.js`, `package.json`(scripts.test = `node --test tests/`), `.gitignore`; `git init`.

**Interfaces — Produces (`window.MG` / `module.exports`):**
- `STAGE_W=1600, STAGE_H=1000`, `LEVELS`, `BOARD = {x,y,w,h}` (카드 판 영역)
- `fitStage(W,H) -> {S,x,y}` (퍼즐과 동일)
- `mulberry32(seed) -> () => number`, `shuffleWith(arr, rng) -> arr`
- `levelName(i) -> '4장' | '16장' | '36장' | '64장'`
- `cardRects(cols, rows) -> [{x,y,w,h}]` 행 우선, 정사각 카드, 판 가운데 정렬, 간격 = 카드의 8%
- `deal(cols, rows, poolSize, rng) -> number[]` 길이 cols*rows, 그림 번호 각 2번, 서로 다른 그림 cols*rows/2개
- `createGame(faces) -> state`, `flip(state, i) -> 'ignored'|'first'|'match'|'miss'`, `settle(state)` (miss 뒤 두 장 덮기), `isWon(state)`
  state = `{faces, open:[i...], matched:Set, busy:boolean}`

- [ ] **Step 1: 실패 테스트 작성** — `fitStage`(퍼즐 테스트와 같은 화면 크기들), `LEVELS` 깊은 비교 `[[2,2],[4,4],[6,6],[8,8]]`, `deal`이 각 그림 정확히 2번·쌍 수 = n/2·같은 seed 같은 결과, `cardRects(8,8)` 64개 모두 BOARD 안·서로 겹치지 않음·w>=100, `flip` 시나리오: 첫 장 `'first'`, 같은 장 다시 `'ignored'`, 다른 그림 `'miss'` 후 busy 중 세 번째 `'ignored'`, `settle` 후 open 비고 다시 뒤집기 가능, 같은 그림 `'match'`, 맞춘 카드 `'ignored'`, 모두 맞추면 `isWon`.
- [ ] **Step 2:** `npm test` → FAIL (모듈 없음)
- [ ] **Step 3:** 구현. BOARD = `{x:300, y:110, w:1000, h:860}` 기준(8×8 카드 약 100px 이상).
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** commit `logic: levels, dealing, card layout, flip rules`

### Task 2: 아이 그림 13종 (`tools/make_fruits.py`)

**Files:** Create `source/drawing-01.jpg`(업로드 원본 복사), `tools/make_fruits.py`, `fruits/<id>.png` 13장, `fruits/fruits.json`(`[{id, name}]`, 순서 고정).

**Interfaces — Produces:** `fruits/<id>.png` 512×512 투명 PNG, 그림 가운데·여백 8%. id: `watermelon, cucumber, eggplant, carrot, sweetpotato, pumpkin, banana, strawberry, cherry, tangerine, apple, tomato, grape`.

- [ ] **Step 1:** 원본에서 13개 영역 상자(원본 1620×2296 좌표)와 색칠 정보(영역별 씨앗 점 + 색)를 도구 안 표로 적는다. 오이/가지는 위아래 따로.
- [ ] **Step 2:** 처리: 회색조 → 종이 흰색 제거(밝기 문턱) → 선을 알파로(연필 농도 유지). 색칠: 선을 3~4px 팽창해 틈을 막은 마스크에서 씨앗 점 flood fill → 영역을 살짝 줄이고 크레용 질감(잡음 + 약간 들쭉날쭉한 가장자리)으로 채움 → 선 아래에 깐다. 흐린 밑그림(지워진 연필 자국)은 문턱으로 제거.
- [ ] **Step 3:** `python tools/make_fruits.py` 실행 → 13장 생성, 각 장을 눈으로 확인(색이 선 밖으로 새지 않음, 선이 그대로).
- [ ] **Step 4:** commit `fruits: color the child's 13 drawings`

### Task 3: 추가 과일·채소 19종 (같은 도구)

**Files:** Modify `tools/make_fruits.py`, `fruits/fruits.json`; Create `fruits/<id>.png` 19장.

추가 목록: peach 복숭아, pear 배, pineapple 파인애플, kiwi 키위, lemon 레몬, melon 멜론, blueberry 블루베리, persimmon 감, mango 망고, pomegranate 석류, broccoli 브로콜리, corn 옥수수, onion 양파, potato 감자, mushroom 버섯, paprika 파프리카, radish 무, cabbage 배추, garlic 마늘.

- [ ] **Step 1:** 각 그림을 단순 도형 목록(타원·다각형·선)으로 정의하고, 선은 흔들림(작은 잡음 변위) + 연필 회색·굵기 변화로 그려 아이 선과 비슷하게. 색칠은 Task 2와 같은 함수 재사용. 아이처럼 옆으로 누운 꼭지 등 단순한 형태.
- [ ] **Step 2:** 실행 → 32장, 아이 그림과 나란히 놓은 확인용 시트(`tools/preview.png`, git 제외) 생성해 눈으로 확인.
- [ ] **Step 3:** `tests/assets.test.js`에 테스트: `fruits.json` 32개, id 중복 없음, 파일 모두 존재.
- [ ] **Step 4:** commit `fruits: 19 more in the same pencil style`

### Task 4: 동물 32종 (`art.js`)

**Files:** Create `art.js`, Modify `tests/assets.test.js`.

**Interfaces — Produces:** `window.MGART.ANIMALS = [{id, name, svg}]` 32개, svg는 `viewBox="0 0 400 400"` 한 마리 얼굴/몸, 퍼즐 화풍(외곽선 `#4A3A3A` 5px, 둥근 눈·볼 연지; 퍼즐 `art.js`의 eyes/cheeks/smile 도우미 복사). 32마리: 고양이 강아지 곰 토끼 사자 펭귄 돼지 코끼리 여우 판다 코알라 원숭이 기린 얼룩말 호랑이 소 양 말 닭 병아리 오리 부엉이 개구리 거북 물고기 고래 문어 게 쥐 다람쥐 하마 악어. 서로 색·실루엣이 겹치지 않게.

- [ ] **Step 1:** 테스트: 32개, id 중복 없음, 각 svg가 `<svg`로 시작해 `</svg>`로 끝남.
- [ ] **Step 2:** FAIL 확인 → 구현 → PASS. 전체를 한 페이지에 띄워 눈으로 확인.
- [ ] **Step 3:** commit `art: 32 animal faces`

### Task 5: 화면 (`index.html`) + PWA

**Files:** Create `index.html`, `sw.js`, `manifest.webmanifest`, `tools/make_icons.py`, `icons/*`, `audio/sounds.json`(`[]`), `README.md`, `.claude/launch.json`(python http.server 8766); Modify `tests/assets.test.js`(퍼즐 assets 테스트 복사 + `SHELL`에 `fruits/*.png`, `fruits/fruits.json` 모두 포함 확인).

**Consumes:** Task 1 `MG.*`, Task 3 `fruits/fruits.json`, Task 4 `MGART.ANIMALS`.

퍼즐 `index.html`에서 그대로 가져올 것: 무대 스케일·`safeTop`, 전체 화면, 오디오 깨우기, 배경음 합성·음소거 버튼, `sounds.json` 파일 대체, 색종이 효과, 가로 안내, 타이머 정리(`clearTimers`).

- [ ] **Step 1:** 홈: 제목 "짝꿍 찾기", 테마 탭 2개(대표 그림 아이콘), 판 버튼 4개(`levelName`, 별), 음악 버튼.
- [ ] **Step 2:** 게임: `cardRects`로 카드 DOM 배치, 앞면은 그림(동물 svg → `img` data URL, 과일 png), 뒷면 테마색 + 무늬. 터치는 `pointerdown`. 뒤집기 CSS 3D 회전 0.3s. `match` → 반짝 + 딩(오르는 음), `miss` → 1s 뒤 `settle`, `isWon` → 색종이 + 집/다음 판 버튼, 별 저장. 시작하면 카드가 덮인 채로 바로 시작(미리 보여주기 없음).
- [ ] **Step 3:** sw.js(`memory-v1`, 퍼즐과 같은 전략), manifest(이름 "짝꿍 찾기"), 아이콘 생성.
- [ ] **Step 4:** `npm test` PASS.
- [ ] **Step 5:** 브라우저로 1180×820(아이패드)·1340×800(갤럭시 탭) 크기에서 두 테마 × 4판 한 판씩 끝까지, 홈 왕복 중 타이머 문제 없는지 확인.
- [ ] **Step 6:** commit `game: home, board, sounds, PWA`
