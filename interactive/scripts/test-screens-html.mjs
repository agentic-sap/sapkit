#!/usr/bin/env node
// test-screens-html.mjs — 화면 미리보기 렌더러(tools/spec/screens-to-html.mjs)의 게이트.
//
// 렌더러는 screen-preview 절차가 쓴 화면 정의(JSON)를 SAP GUI 모양의 한 파일짜리
// 오프라인 HTML로 만든다. 이 시험은 그 HTML이 정의와 같은 화면 · 같은 요소를 갖는지,
// 그리고 잘못된 정의를 계약대로 거부하는지를 잰다.
//
// 고정 데이터는 커밋하지 않는다 — 시험이 돌 때마다 임시 폴더에 만든다. SAP 무접촉 ·
// 오프라인 · **브라우저를 절대 띄우지 않는다**(`--open`을 넘기지 않는다).
//
// 고정하는 것:
//   ⑴ 구조: 창 화면마다 .g-win 하나 · 팝업마다 .g-veil 하나 · 화면 목록 단추 = 화면 수 ·
//      설명 칸 = 화면 수 · 첫 창만 보이고 나머지 · 팝업은 hidden
//   ⑵ 설명 번호: `note`가 붙은 요소 수 = 화면 위 배지 수 = 왼쪽 설명 수 · 화면마다 1부터 ·
//      배지와 설명이 같은 키(data-mk-host ↔ data-mk)로 짝지어진다
//   ⑶ 선택화면: 범위(select-options)마다 「까지」 하나 · 다중 선택 단추 하나 · 실행(F8) 단추가
//      next를 가리킨다 · 값 없는 필수 칸에 필수 표시 · 가로 라디오는 한 줄
//   ⑷ ALV: 머리글 수 = 열 수(+ 줄 선택 칸) · 본문 줄 수 = rows · 합계 줄 · 아이콘 칸은 LED 기호 ·
//      `does` 열은 클릭 문구(data-say) · 열쇠 열 색
//   ⑸ 안전: 정의 속 문자열은 **모든 칸에서** 이스케이프(표지를 문자열 칸 전부에 넣어 잰다) · 스크립트는 하나이고
//      CSP 해시와 일치 · 외부 참조 0 · source는 파일 이름만 · 창 · 팝업 틀에 클릭 표지 없음(있으면 틀 안의
//      아무 클릭이나 그 동작이 된다 — 독립 리뷰가 잡은 결함)
//      (src 속성 0 · href는 문서 안 기호 `#i-`만)
//   ⑹ 음성: 모르는 키 · 모르는 항목 종류 · 종류에 없는 화면 키 · 없는 화면을 가리키는 참조 ·
//      팝업을 창 자리에 · 중복 id · 칸 수 불일치 · 아이콘 칸의 모르는 값 · 첫 화면이 팝업 ·
//      모르는 단추 아이콘 · 깨진 JSON → 경로를 담은 오류 · CLI exit 1 · stderr 한 줄 · 출력 없음 ·
//      기존 출력은 바이트 그대로 · 사용법 오류 → exit 2
//   ⑺ 결정성: 생성 시각만 가리면 두 번 돌린 결과가 같다
//   ⑻ --lang: ko/en/ja 문구 · 모르는 값 → en · --draft 표시는 플래그일 때만
//
// exit 0 전부 통과 / 1 실패
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.resolve(HERE, '..', 'tools', 'spec', 'screens-to-html.mjs');
const { renderScreensHtml, validateScreens } = await import(pathToFileURL(CLI).href);

let pass = 0;
let fail = 0;
function check(label, ok, detail) {
  if (ok) {
    pass += 1;
    console.log(`  [ok ] ${label}`);
  } else {
    fail += 1;
    console.log(`  [FAIL] ${label}${detail ? ' — ' + detail : ''}`);
  }
}

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'screens-html-'));
const NOW = new Date('2026-01-02T03:04:05Z');
const count = (text, re) => (text.match(re) || []).length;
const maskTime = (html) => html.replace(/<time[^>]*>[^<]*<\/time>/g, '<time>*</time>');
/** 시험이 렌더러와 독립적으로 쓰는 이스케이프. */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function run(args) {
  if (args.includes('--open')) throw new Error('시험이 실제 브라우저를 띄우려 했다');
  const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout ?? '', err: r.stderr ?? '' };
}

function writeDef(name, doc) {
  const file = path.join(TMP, name);
  fs.writeFileSync(file, typeof doc === 'string' ? doc : JSON.stringify(doc, null, 2));
  return file;
}

const NASTY = '<script>alert(1)</script> "따옴표" & \'홑\'';

const BASE = {
  program: 'ZTEST01',
  title: '시험 리포트',
  tcode: 'ZT01',
  system: 'DEV (1) 100',
  source: 'spec.md',
  screens: [
    {
      id: 'sel', kind: 'selection', name: '선택 화면', about: '조건을 넣고 실행합니다.', next: 'list',
      blocks: [
        { title: '조회 조건', items: [
          { type: 'param', label: '회사코드', len: 4, required: true, note: '필수입니다.' },
          { type: 'range', label: '기간', len: 10, low: '2026.01.01', high: '2026.03.31', note: '증빙일 기준.' },
          { type: 'range', label: '사업장', len: 4, single: true },
          { type: 'range', label: NASTY, len: 6 },
        ] },
        { title: '옵션', items: [
          { type: 'radio', inline: true, label: '관점', options: [{ label: '전표 기준', on: true }, { label: '세금계산서 기준' }], note: '가로 한 줄.' },
          { type: 'radio', options: [{ label: '전체', on: true }, { label: '중복만' }] },
          { type: 'check', label: '사업장 구분 안 함' },
          { type: 'list', label: '형식', value: 'XLSX' },
          { type: 'skip' },
          { type: 'text', text: '안내 문구' },
          { type: 'button', text: '양식 받기', icon: 'download', does: '엑셀 양식을 내려받습니다' },
        ] },
      ],
    },
    {
      id: 'list', kind: 'list', name: '결과 목록', back: 'sel',
      toolbar: [{ text: '재집계', icon: 'refresh', to: 'confirm', note: '확인 팝업을 엽니다.' }],
      header: ['회사코드 1000'],
      grid: {
        columns: [
          { label: '점검', type: 'icon', note: '맨 앞 칸 LED.' },
          { label: '묶음', type: 'num', key: true },
          { label: '전표번호', name: 'belnr', does: '더블클릭 → FB03' },
          { label: '금액', type: 'num', color: 'yellow' },
          { label: '확인', type: 'check' },
        ],
        rows: [
          ['green', 1, '1800000010', '1,000', true],
          { 점검: 'red', 묶음: 1, belnr: '1800000011', 금액: '2,000', 확인: false },
          ['yellow', null, '', '3,000', 'X'],
        ],
        totals: [null, null, null, '6,000', null],
        toolbar: [{ text: '엑셀', icon: 'export', does: '엑셀로 내보냅니다' }],
      },
      message: { type: 'S', text: '3건이 조회되었습니다.' },
    },
    {
      id: 'confirm', kind: 'popup', name: '재집계 확인', over: 'list', title: '확인', icon: 'question',
      text: ['다시 집계할까요?'],
      buttons: [{ text: '예', icon: 'enter', to: 'list', note: '집계 후 목록으로.' }, { text: '아니오', icon: 'cancel' }],
    },
  ],
};

const baseFile = writeDef('base.json', BASE);
const html = renderScreensHtml({ file: baseFile, lang: 'ko', now: NOW });

// ⑴ 구조
console.log('⑴ 구조');
check('창 화면마다 .g-win 하나(2)', count(html, /<div class="g-win"/g) === 2);
check('팝업마다 .g-veil 하나(1)', count(html, /<div class="g-veil"/g) === 1);
check('화면 목록 단추 = 화면 수(3)', count(html, /class="sp-scr[^"]*" data-go=/g) === 3);
check('설명 칸 = 화면 수(3)', count(html, /<div class="sp-desc"/g) === 3);
check('첫 창만 보인다 · 둘째 창 hidden',
  /<div class="g-win" data-id="sel">/.test(html) && /<div class="g-win" data-id="list" data-up="sel" hidden>/.test(html));
// 창 · 팝업 틀 자체가 클릭 표지를 들면 그 안의 아무 클릭이나 그 동작이 된다(closest가 틀을 찾는다).
check('창 · 팝업 틀에는 클릭 표지(data-go/back/close/say)가 없다',
  [...html.matchAll(/<div class="g-(?:win|veil)"[^>]*>/g)].every((m) => !/\sdata-(?:go|back|close|say)\b/.test(m[0])));
check('팝업은 hidden · over 기록', /<div class="g-veil" data-id="confirm" data-over="list" hidden>/.test(html));

// ⑵ 설명 번호
console.log('⑵ 설명 번호');
const noteCount = JSON.stringify(BASE).match(/"note":/g).length;
check(`배지 수 = note 수(${noteCount})`, count(html, /<i class="g-mk">/g) === noteCount, String(count(html, /<i class="g-mk">/g)));
check(`왼쪽 설명 수 = note 수(${noteCount})`, count(html, /<li data-mk="/g) === noteCount);
const page = html.slice(0, html.indexOf('<script>'));
const hostKeys = [...page.matchAll(/data-mk-host="([^"]+)"/g)].map((m) => m[1]);
const liKeys = [...page.matchAll(/<li data-mk="([^"]+)"/g)].map((m) => m[1]);
check('배지 키 ↔ 설명 키가 같은 순서로 짝', JSON.stringify(hostKeys) === JSON.stringify(liKeys), `${hostKeys} | ${liKeys}`);
check('화면마다 1부터 매긴다(선택 3 · 목록 2 · 팝업 1)', JSON.stringify(liKeys) === JSON.stringify(['0-1', '0-2', '0-3', '1-1', '1-2', '2-1']), String(liKeys));

// ⑶ 선택화면
console.log('⑶ 선택화면');
const sel = html.slice(html.indexOf('<div class="g-win" data-id="sel"'), html.indexOf('<div class="g-win" data-id="list"'));
check('범위(interval) 2개 → 「까지」 2개', count(sel, /<span class="g-to"[^>]*>까지<\/span>/g) === 2);
check('범위 3개 → 다중 선택 단추 3개', count(sel, /class="g-mb"/g) === 3);
check('실행(F8)이 next를 가리킨다', /data-key="F8" data-go="list"/.test(sel));
check('값 없는 필수 칸에 필수 표시', count(sel, /class="g-req"/g) === 1);
check('가로 라디오 = 한 줄(g-inl) 안에 선택지 2', /class="g-row g-host g-inl"[^>]*><i class="g-mk">3<\/i>(?:(?!<\/div>).)*<span class="g-rb on"><\/span>전표 기준<\/span><span class="g-opt"><span class="g-rb"><\/span>세금계산서 기준/.test(sel));
check('세로 라디오 = 줄 2개', count(sel, /<div class="g-row"><span class="g-opt"><span class="g-rb/g) === 2);
check('목록 상자 · 체크박스 · 글줄 · 빈 줄 · 단추', /g-in g-dd/.test(sel) && /class="g-cb"/.test(sel) && /안내 문구/.test(sel) && /g-skip/.test(sel) && /data-say="엑셀 양식을 내려받습니다"/.test(sel));

// ⑷ ALV
console.log('⑷ ALV');
const list = html.slice(html.indexOf('<div class="g-win" data-id="list"'), html.indexOf('<div class="g-veil"'));
check('머리글 = 열 5 + 줄 선택 1', count(list, /<th[ >]/g) === 6, String(count(list, /<th[ >]/g)));
const tbody = list.slice(list.indexOf('<tbody>'), list.indexOf('</tbody>'));
check('본문 줄 = rows 3 + 합계 1', count(tbody, /<tr( class="z")?>/g) === 3 && count(tbody, /<tr class="g-tot">/g) === 1, String(count(tbody, /<tr/g)));
check('아이콘 칸 → LED 기호 3종', /#i-led-green/.test(list) && /#i-led-red/.test(list) && /#i-led-yellow/.test(list));
check('does 열 → 클릭 문구 · 밑줄(hs) · 빈 칸엔 없음', count(list, /class="g-c hs" data-say="더블클릭 → FB03"/g) === 2);
check('열쇠 열 · 색 열 · 합계 표식', /class="g-c k n"/.test(list) && /c-yellow/.test(list) && /<em>▪<\/em> 6,000/.test(list));
check('체크 칸: true · "X" → 켜짐 2 · false → 꺼짐 1', count(list, /<span class="g-cb on"><\/span>/g) === 2 && count(list, /<span class="g-cb"><\/span>/g) === 1);
check('표준 툴바 + 사용자 단추 · 상태줄 메시지', /title="필터"/.test(list) && /data-say="엑셀로 내보냅니다"/.test(list) && /3건이 조회되었습니다/.test(list));
const split = (() => {
  const d = JSON.parse(JSON.stringify(BASE));
  const g = d.screens[1].grid;
  d.screens[1].grid = [{ ...g, title: '위 목록' }, { title: '아래 목록', columns: [{ label: '받은 행' }], rows: [['A'], ['B']] }];
  return renderScreensHtml({ file: writeDef('split.json', d), lang: 'ko', now: NOW });
})();
check('grid 목록 → 분할 화면: 격자 2 · 제목 2', count(split, /<div class="g-split"><div class="g-grid">/g) === 2
  && split.includes('<div class="g-gcap">위 목록</div>') && split.includes('<div class="g-gcap">아래 목록</div>'));
check('팝업 단추: to → data-go · 없으면 닫기', /data-go="list"><svg[^>]*><use href="#i-enter"\/><\/svg><span>예<\/span>/.test(html) && /data-close><svg[^>]*><use href="#i-cancel"\/>/.test(html));

// ⑸ 안전
console.log('⑸ 안전');
check('정의 속 <script>는 이스케이프되어 실행되지 않는다', !html.includes('<script>alert(1)') && html.includes(esc(NASTY)));
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const hash = scripts.length === 1 ? createHash('sha256').update(scripts[0][1], 'utf8').digest('base64') : '';
check('스크립트 하나 · CSP 해시와 일치', scripts.length === 1 && html.includes(`script-src 'sha256-${hash}'`));
check('외부 참조 0 — src 속성 없음 · href는 #i- 기호만', !/\ssrc=/.test(html) && [...html.matchAll(/href="([^"]*)"/g)].every((m) => m[1].startsWith('#i-')));

// 문자열 칸 **전부**에 같은 표지를 넣는다 — 한 자리만 재면 다른 자리의 이스케이프가 빠져도 통과한다.
const MARK = '<x-hostile a="1">\'&';
const everywhere = (() => {
  const d = JSON.parse(JSON.stringify(BASE));
  d.screens[1].grid.rows[1] = ['red', 1, '1800000011', '2,000', false]; // 열 제목에도 표지가 붙으니 객체 줄은 칸 순서로
  const tag = (s) => `${s}${MARK}`;
  const walk = (node, key) => {
    if (Array.isArray(node)) return node.map((v) => walk(v, key));
    if (node && typeof node === 'object') {
      return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, walk(v, k)]));
    }
    // 식별자 · 참조 · 열거값 · 셀 기호는 검증이 형식을 강제하므로 건드리지 않는다.
    const fixed = ['id', 'kind', 'next', 'back', 'over', 'to', 'type', 'icon', 'key', 'name', 'color'];
    return typeof node === 'string' && !fixed.includes(key) && !['green', 'red', 'yellow', 'gray', 'X', 'S', 'W', 'E', 'I'].includes(node) ? tag(node) : node;
  };
  const out = walk(d);
  out.screens[1].grid.columns[2].name = 'belnr';
  return out;
})();
const hostile = renderScreensHtml({ file: writeDef('hostile.json', everywhere), lang: 'ko', now: NOW });
const markers = JSON.stringify(everywhere).split('x-hostile').length - 1;
check(`모든 문자열 칸(${markers}곳)의 표지가 날것으로 남지 않는다`,
  markers > 40 && !hostile.includes('<x-hostile') && hostile.split(esc(MARK)).length - 1 >= 1, String(hostile.split('<x-hostile').length - 1));
check('   └ 속성 안의 표지도 이스케이프 — 날 따옴표가 속성을 끊지 않는다', !/="[^"]*<x-hostile/.test(hostile) && !hostile.includes('a="1">\'&amp;'));

const srcPath = renderScreensHtml({ file: writeDef('src.json', { ...BASE, source: 'C:\\Users\\someone\\proj\\.sapkit\\program\\ZTEST01\\spec.md' }), lang: 'ko', now: NOW });
check('source는 파일 이름만 — 폴더 경로가 페이지에 실리지 않는다', srcPath.includes('설계서 spec.md 기준') && !srcPath.includes('someone'));

// ⑹ 음성
console.log('⑹ 음성');
const clone = () => JSON.parse(JSON.stringify(BASE));
const negatives = [
  ['모르는 최상위 키', (d) => { d.titel = 'x'; }, /\(top\): unknown key "titel"/],
  ['모르는 항목 종류', (d) => { d.screens[0].blocks[0].items[0].type = 'field'; }, /screens\[0\]\.blocks\[0\]\.items\[0\]: unknown item type "field"/],
  ['종류에 없는 화면 키(선택화면의 grid)', (d) => { d.screens[0].grid = d.screens[1].grid; }, /screens\[0\] \(selection\): unknown key "grid"/],
  ['항목의 모르는 키', (d) => { d.screens[0].blocks[0].items[0].lable = 'x'; }, /items\[0\]: unknown key "lable"/],
  ['없는 화면을 가리키는 next', (d) => { d.screens[0].next = 'nope'; }, /screens\[0\]\.next: names a screen that is not defined: "nope"/],
  ['단추의 없는 to', (d) => { d.screens[1].toolbar[0].to = 'gone'; }, /screens\[1\]\.toolbar\[0\]\.to: names a screen that is not defined/],
  ['back이 팝업을 가리킨다', (d) => { d.screens[1].back = 'confirm'; }, /screens\[1\]\.back: must name a window/],
  ['중복 id', (d) => { d.screens[2].id = 'sel'; }, /duplicate id "sel"/],
  ['칸 수 불일치', (d) => { d.screens[1].grid.rows[0].pop(); }, /grid\.rows\[0\]: has 4 cells but the grid has 5 columns/],
  ['객체 줄의 모르는 열', (d) => { d.screens[1].grid.rows[1].없는열 = 1; }, /rows\[1\]: "없는열" matches no column/],
  ['아이콘 칸의 모르는 값', (d) => { d.screens[1].grid.rows[0][0] = 'blue'; }, /an icon cell takes/],
  ['첫 화면이 팝업', (d) => { d.screens.unshift({ id: 'p0', kind: 'popup', name: 'x' }); }, /screens\[0\]: the first screen must be a window/],
  ['모르는 단추 아이콘', (d) => { d.screens[1].toolbar[0].icon = 'rocket'; }, /unknown icon "rocket"/],
  ['라디오 선택지 하나', (d) => { d.screens[0].blocks[1].items[0].options.pop(); }, /"options" must list at least two choices/],
  ['len 범위 밖', (d) => { d.screens[0].blocks[0].items[0].len = 0; }, /"len" must be a whole number/],
  ['single 범위의 high(갈 칸이 없다)', (d) => { d.screens[0].blocks[0].items[2].high = '9999'; }, /"high" has no field to go in when "single" is true/],
  ['객체 줄이 같은 열을 이름과 제목으로 두 번', (d) => { d.screens[1].grid.rows[1]['전표번호'] = 'x'; }, /"전표번호" names a column this row already gave a value for/],
  ['분할 격자 안의 칸 수 불일치', (d) => { d.screens[1].grid = [d.screens[1].grid, { columns: [{ label: 'a' }], rows: [['x', 'y']] }]; }, /grid\[1\]\.rows\[0\]: has 2 cells but the grid has 1 columns/],
];
for (const [label, mutate, re] of negatives) {
  const d = clone();
  mutate(d);
  let msg = '';
  try { validateScreens(d); } catch (error) { msg = error.message; }
  check(`거부: ${label}`, re.test(msg), msg || '(거부하지 않음)');
}
check('정상 정의는 통과한다', (() => { try { validateScreens(clone()); return true; } catch { return false; } })());

const badFile = writeDef('bad.json', (() => { const d = clone(); d.screens[0].next = 'nope'; return d; })());
const outNew = path.join(TMP, 'never.html');
let r = run([badFile, outNew]);
check('CLI: 잘못된 정의 → exit 1 · stderr 한 줄 · stdout 없음 · 출력 없음',
  r.code === 1 && r.err.trim().split('\n').length === 1 && r.err.includes('screens[0].next') && r.out === '' && !fs.existsSync(outNew), JSON.stringify(r));
const outOld = path.join(TMP, 'old.html');
fs.writeFileSync(outOld, 'PREVIOUS');
r = run([badFile, outOld]);
check('CLI: 실패해도 기존 출력은 바이트 그대로', r.code === 1 && fs.readFileSync(outOld, 'utf8') === 'PREVIOUS');
r = run([writeDef('broken.json', '{ "program": '), outNew]);
check('CLI: 깨진 JSON → exit 1 · 「not valid JSON」', r.code === 1 && r.err.includes('not valid JSON') && !fs.existsSync(outNew));
r = run([path.join(TMP, 'missing.json'), outNew]);
check('CLI: 없는 파일 → exit 1', r.code === 1 && r.err.includes('cannot read') && !fs.existsSync(outNew));
r = run([baseFile]);
check('CLI: 사용법 오류 → exit 2', r.code === 2 && r.err.includes('usage:'));
r = run([baseFile, path.join(TMP, 'ok', 'deep', 'out.html'), '--lang', 'ko', '--draft']);
check('CLI: 성공 → WROTE <절대경로> · 없는 폴더는 만든다 · exit 0',
  r.code === 0 && r.out.trim() === `WROTE ${path.join(TMP, 'ok', 'deep', 'out.html')}` && fs.existsSync(path.join(TMP, 'ok', 'deep', 'out.html')), JSON.stringify(r));

// ⑺ 결정성
console.log('⑺ 결정성');
const again = renderScreensHtml({ file: baseFile, lang: 'ko', now: new Date('2027-05-06T07:08:09Z') });
check('시각만 가리면 두 번 돌린 결과가 같다', maskTime(html) === maskTime(again));

// ⑻ --lang · --draft
console.log('⑻ --lang · --draft');
const en = renderScreensHtml({ file: baseFile, lang: 'en', now: NOW });
const ja = renderScreensHtml({ file: baseFile, lang: 'ja', now: NOW });
const xx = renderScreensHtml({ file: baseFile, lang: 'xx', now: NOW });
check('ko: 「화면 미리보기」 · 「까지」 · 메뉴 「프로그램(P)」', html.includes('화면 미리보기') && html.includes('>까지<') && html.includes('프로그램(P)') && html.includes('lang="ko"'));
check('en: 「Screen preview」 · 「to」 · 메뉴 「Program」', en.includes('Screen preview') && en.includes('>to<') && en.includes('<span>Program</span>') && en.includes('lang="en"'));
check('ja: 「画面プレビュー」 · 메뉴 「プログラム(P)」', ja.includes('画面プレビュー') && ja.includes('プログラム(P)') && ja.includes('lang="ja"'));
check('모르는 값 → en', xx.includes('lang="en"') && xx.includes('Screen preview'));
const draft = renderScreensHtml({ file: baseFile, lang: 'ko', draft: true, now: NOW });
check('--draft 표시는 플래그일 때만', draft.includes('class="sp-draft"') && !html.includes('class="sp-draft"'));

fs.rmSync(TMP, { recursive: true, force: true });
console.log(`\n통과 ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
