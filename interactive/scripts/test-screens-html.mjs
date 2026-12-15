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
//   ⑴ 구조: 창 화면마다 .g-win 하나 · 팝업마다 .g-veil 하나 · 화면 탭 = 화면 수(팝업 포함) ·
//      설명 칸 = 화면 수 · 첫 창만 보이고 나머지 · 팝업은 hidden · 팝업은 over(없으면 앞선 창) 위 ·
//      프로그램 하나면 시작 화면 없이 바로 프로그램 보기 · 머리글 h1 = 문서 제목 · 탭 번호 01부터
//   ⑵ 설명 번호: `note`가 붙은 요소 수 = 화면 위 배지 수 = 기능 안내 설명 수 · 화면마다 1부터 ·
//      배지와 설명이 같은 키(data-mk-host ↔ data-mk)로 짝지어진다 · about은 안내 상자 ·
//      about 없는 팝업은 그 팝업을 여는 단추의 note를 빌린다
//   ⑶ 선택화면: 범위(select-options)마다 「까지」 하나 · 다중 선택 단추 하나 · 실행(F8) 단추가
//      next를 가리킨다 · 값 없는 필수 칸에 필수 표시 · 가로 라디오는 한 줄
//   ⑷ ALV: 머리글 수 = 열 수(+ 줄 선택 칸) · 본문 줄 수 = rows · 합계 줄 · 아이콘 칸은 LED 기호 ·
//      `does` 열은 클릭 문구(data-say) · 열쇠 열 색
//   ⑸ 안전: 정의 속 문자열은 **모든 칸에서** 이스케이프(표지를 문자열 칸 전부에 넣어 잰다 — 묶음 · 시작 화면 · 머리글 자리는 ⑿) · 스크립트는 하나이고
//      CSP 해시와 일치 · 외부 참조 0 · source는 파일 이름만 · 창 · 팝업 틀에 클릭 표지 없음(있으면 틀 안의
//      아무 클릭이나 그 동작이 된다 — 독립 리뷰가 잡은 결함)
//      (src 속성 0 · href는 문서 안 기호 `#i-` · 화면 주소 · `#home`만)
//   ⑹ 음성: 모르는 키 · 모르는 항목 종류 · 종류에 없는 화면 키 · 없는 화면을 가리키는 참조 ·
//      팝업을 창 자리에 · 중복 id · 칸 수 불일치 · 아이콘 칸의 모르는 값 · 첫 화면이 팝업 ·
//      모르는 단추 아이콘 · 깨진 JSON → 경로를 담은 오류 · CLI exit 1 · stderr 한 줄 · 출력 없음 ·
//      기존 출력은 바이트 그대로 · 사용법 오류 → exit 2
//   ⑺ 결정성: 생성 시각만 가리면 두 번 돌린 결과가 같다
//   ⑻ --lang: ko/en/ja 문구 · 모르는 값 → en · --draft 표시는 플래그일 때만
//   ⑼ 묶음(group): 묶음마다 프로그램 보기 하나(머리글 · 탭) · 프로그램이 둘 이상이면 시작 화면이
//      프로그램 목록을 보인다 · group 없는 화면은 문서 제목의 프로그램 · 이스케이프 · 떨어진 같은 묶음 거부
//   ⑽ 구분 표지(tags): 없으면 표지 · 범례 없음 · 범례 = 선언 수 · 머리글에 첫 화면의 표지 ·
//      창·팝업 제목 표지(설명 칸엔 없음) · about 없으면 범례 없음 · 화면/칸/선택지/셀의 tag·hint ·
//      셀 단위 edit · 설명 번호 불변 · 이스케이프 · 선언 안 된 표지 · 모르는 색 · 중복 · 셀의 모르는 키 거부 ·
//      roster는 시작 화면의 구역 · 상태별 칩 · go 링크 · 머리글의 상태와 조건
//   ⑾ 여러 문서 묶음(bundle): 주소에 문서 번호 · 방식(edition)마다 열 하나 · 같은 방식은 한 열에 문서 제목 ·
//      질문 · 요약 줄 · 설명 번호 키가 문서 사이에 겹치지 않는다 · 상대 경로 · 묶음 형식 거부(경로 포함) ·
//      시작 화면이 있는 페이지의 id "home" 화면은 번호 붙은 주소 · 묶음이 읽는 문서를 출력 경로로 주면 거부
//   ⑿ 도달성 · 참조: 시작 화면(없으면 첫 창)에서 링크 · 탭 · 단추를 따라 모든 화면에 닿는다(roster가 열지 않는
//      프로그램은 「그 밖의 화면」 줄로) · 화면을 가리키는 참조는 전부 실재 · 머리글 상태는 첫 화면을 여는 항목이
//      정한다 · 묶음 · 방식 · roster · group · 화면 이름까지 모든 문자열 칸에 표지를 넣은 묶음 페이지의 이스케이프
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
check('화면 탭 = 화면 수(3, 팝업 포함) · 번호 01부터', count(html, /<a class="sp-tab" href="#/g) === 3
  && html.includes('<a class="sp-tab" href="#confirm" data-k="confirm" data-n="재집계 확인"><b>03</b>재집계 확인</a>'));
check('설명 칸 = 화면 수(3)', count(html, /<div class="sp-desc"/g) === 3);
check('첫 창만 보인다 · 둘째 창 hidden',
  /<div class="g-win" data-id="sel" data-g="p0">/.test(html) && /<div class="g-win" data-id="list" data-g="p0" data-up="sel" hidden>/.test(html));
check('프로그램 하나 · roster 없음 → 시작 화면 없이 프로그램 보기(머리글 1 · h1 = 문서 제목)',
  !html.includes('id="sp-home"') && html.includes('<div class="sp-pv" id="sp-pv">') && count(html, /<div class="sp-head/g) === 1
  && html.includes('<h1>시험 리포트</h1>') && !html.includes('class="sp-all"') && !html.includes('href="#home"'));
check('기능 안내는 그림 오른쪽 · 단축키 안내 · 넓게 보기 단추', /<section class="sp-stage">[\s\S]*<\/section><aside class="sp-guide"/.test(html)
  && html.includes('<kbd>F8</kbd>실행') && html.includes('id="spWide" aria-pressed="false"'));
// 창 · 팝업 틀 자체가 클릭 표지를 들면 그 안의 아무 클릭이나 그 동작이 된다(closest가 틀을 찾는다).
check('창 · 팝업 틀에는 클릭 표지(data-go/back/close/say)가 없다',
  [...html.matchAll(/<div class="g-(?:win|veil)"[^>]*>/g)].every((m) => !/\sdata-(?:go|back|close|say)\b/.test(m[0])));
check('팝업은 hidden · over 기록', /<div class="g-veil" data-id="confirm" data-g="p0" data-over="list" hidden>/.test(html));
const noOver = (() => { const d = JSON.parse(JSON.stringify(BASE)); delete d.screens[2].over; return renderScreensHtml({ file: writeDef('noover.json', d), lang: 'ko', now: NOW }); })();
check('over 없는 팝업은 바로 앞의 창 위에 뜬다', noOver.includes('<div class="g-veil" data-id="confirm" data-g="p0" data-over="list" hidden>'));

// ⑵ 설명 번호
console.log('⑵ 설명 번호');
const noteCount = JSON.stringify(BASE).match(/"note":/g).length;
check(`배지 수 = note 수(${noteCount})`, count(html, /<i class="g-mk">/g) === noteCount, String(count(html, /<i class="g-mk">/g)));
check(`기능 안내 설명 수 = note 수(${noteCount})`, count(html, /<li data-mk="/g) === noteCount);
const page = html.slice(0, html.indexOf('<script>'));
const hostKeys = [...page.matchAll(/data-mk-host="([^"]+)"/g)].map((m) => m[1]);
const liKeys = [...page.matchAll(/<li data-mk="([^"]+)"/g)].map((m) => m[1]);
check('배지 키 ↔ 설명 키가 같은 순서로 짝', JSON.stringify(hostKeys) === JSON.stringify(liKeys), `${hostKeys} | ${liKeys}`);
check('화면마다 1부터 매긴다(선택 3 · 목록 2 · 팝업 1)', JSON.stringify(liKeys) === JSON.stringify(['0-1', '0-2', '0-3', '1-1', '1-2', '2-1']), String(liKeys));
check('about은 안내 상자 · about 없는 팝업은 여는 단추의 note를 빌린다',
  html.includes('<p class="sp-about">조건을 넣고 실행합니다.</p>') && /data-for="confirm"[^>]*>[^]*?<p class="sp-about">확인 팝업을 엽니다.<\/p>/.test(html));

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
check('외부 참조 0 — src 속성 없음 · href는 #i- 기호 · 화면 주소뿐', !/\ssrc=/.test(html)
  && [...html.matchAll(/href="([^"]*)"/g)].every((m) => m[1].startsWith('#i-') || ['#sel', '#list', '#confirm'].includes(m[1])));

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
  ['group이 문자열이 아님', (d) => { d.screens[0].group = 3; }, /screens\[0\]: "group" must be a string/],
  ['같은 group이 떨어져 있음', (d) => { d.screens[0].group = 'A'; d.screens[1].group = 'B'; d.screens[2].group = 'A'; }, /screens\[2\]: screens of group "A" must be next to each other \(also screens\[0\]\)/],
  ['선언 안 된 tag', (d) => { d.tags = [{ text: '공통', color: 'gray' }]; d.screens[0].tag = '없음'; }, /screens\[0\]: "tag" "없음" is not declared in "tags"/],
  ['tags 색 아님', (d) => { d.tags = [{ text: '공통', color: 'pink' }]; }, /tags\[0\]: "color" must be one of/],
  ['칸의 선언 안 된 tag', (d) => { d.tags = [{ text: 'A', color: 'gray' }]; d.screens[0].blocks[0].items[0].tag = 'B'; }, /items\[0\]: "tag" "B" is not declared/],
  ['셀 객체의 모르는 키', (d) => { d.screens[1].grid.rows[0][2] = { value: 'x', color: 'red' }; }, /rows\[0\]\[2\]: unknown key "color"/],
  ['radio muted 형식', (d) => { d.screens[0].blocks[1].items[0].options[1].muted = 1; }, /options\[1\]: "muted" must be true or false/],
  ['grid pinLast 형식', (d) => { d.screens[1].grid.pinLast = 'yes'; }, /grid: "pinLast" must be true or false/],
  ['roster newLine 형식', (d) => { d.roster = [{ label: 'A', items: [], newLine: 'yes' }]; }, /roster\[0\]: "newLine" must be true or false/],
  ['roster 상태 아님', (d) => { d.roster = [{ label: 'A', items: [{ text: 'x', state: 'maybe' }] }]; }, /roster\[0\]\.items\[0\]: "state" must be one of/],
  ['roster go 없는 화면', (d) => { d.roster = [{ label: 'A', items: [{ text: 'x', state: 'use', go: 'nope' }] }]; }, /roster\[0\]\.items\[0\]\.go: names a screen that is not defined/],
  ['roster 빈 구역', (d) => { d.roster = [{ label: 'A', items: [] }]; }, /roster\[0\]: "items" must list at least one item/],
  ['edition 색 아님', (d) => { d.edition = { text: 'A', color: 'pink' }; }, /\(top\)\.edition: "color" must be one of/],
  ['tags 중복', (d) => { d.tags = [{ text: 'A', color: 'gray' }, { text: 'A', color: 'blue' }]; }, /tags\[1\]: duplicate tag "A"/],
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

// ⑼ 묶음(group) — 프로그램마다 보기 하나
console.log('⑼ 묶음(group)');
const grouped = clone();
grouped.screens[0].group = 'ZTEST01 시험 리포트';
grouped.screens[1].group = 'ZTEST01 시험 리포트';
grouped.screens[2].group = NASTY;
const gHtml = renderScreensHtml({ file: writeDef('grouped.json', grouped), lang: 'ko', now: NOW });
check('머리글 = group 수(2) · 첫 머리글만 보인다', count(gHtml, /<div class="sp-head/g) === 2
  && gHtml.includes('data-g="p0" data-d="0" data-t="ZTEST01 시험 리포트">') && /data-g="p1" data-d="0" data-t="[^"]*" hidden>/.test(gHtml));
check('탭은 자기 묶음의 화면만(2 + 1) · 번호는 묶음마다 01부터',
  count(gHtml, /<a class="sp-tab"/g) === 3 && count(gHtml, /<b>01<\/b>/g) === 2 && count(gHtml, /<b>02<\/b>/g) === 1);
check('창 · 팝업에 자기 프로그램 표시(data-g)', gHtml.includes('data-id="list" data-g="p0"') && gHtml.includes('data-id="confirm" data-g="p1"'));
check('프로그램이 둘 → 시작 화면 · 프로그램 목록(첫 화면으로 가는 링크 2) · 전체 프로그램 링크',
  gHtml.includes('id="sp-home"') && gHtml.includes('<div class="sp-pv" id="sp-pv" hidden>')
  && gHtml.includes('<a class="sp-pg st-use" href="#sel"><b>ZTEST01 시험 리포트</b>') && gHtml.includes('<a class="sp-pg st-use" href="#confirm">')
  && gHtml.includes('<a class="sp-all" href="#home" hidden>전체 프로그램</a>') && gHtml.includes('<a class="sp-brand" href="#home">'));
check('group 문자열도 이스케이프(h1 · 목록 · 제목 속성)', !gHtml.includes(NASTY) && gHtml.includes(`<h1>${esc(NASTY)}</h1>`));
const mixed = clone();
mixed.screens[1].group = 'G';
mixed.screens[2].group = 'G';
const mHtml = renderScreensHtml({ file: writeDef('mixed.json', mixed), lang: 'ko', now: NOW });
check('group 없는 화면은 문서 제목의 프로그램', mHtml.includes('<h1>시험 리포트</h1>') && mHtml.includes('<h1>G</h1>') && count(mHtml, /<div class="sp-head/g) === 2);

// ⑽ 구분 표지(tags) · 방식(edition) · 범위(roster)
console.log('⑽ 구분 표지(tags) · edition · roster');
check('tags가 없으면 표지 · 범례 없음', !html.includes('class="sp-tag') && !html.includes('class="sp-legend"'));
const tagged = clone();
tagged.tags = [{ text: '공통', color: 'gray', about: '두 방식 모두' }, { text: NASTY, color: 'blue' }];
tagged.screens[0].group = 'G1'; tagged.screens[1].group = 'G1'; tagged.screens[2].group = 'G2';
tagged.screens[0].tag = '공통'; tagged.screens[1].tag = NASTY; tagged.screens[2].tag = '공통';
const tHtml = renderScreensHtml({ file: writeDef('tagged.json', tagged), lang: 'ko', now: NOW });
check('범례 = 선언한 tags 수(2) · 설명 문구 · 기능 안내 안', count(tHtml, /<div class="sp-legend" data-d="0" hidden>/g) === 1
  && tHtml.includes('<small>두 방식 모두</small>') && /<aside class="sp-guide"[^]*<div class="sp-legend"/.test(tHtml));
check('머리글마다 첫 화면의 표지(공통 2)', count(tHtml, /<div class="sp-meta"><span class="sp-tag c-gray"[^>]*>공통<\/span><\/div>/g) === 2);
const descs = [...tHtml.matchAll(/<div class="sp-desc[^>]*>[^]*?<\/div>/g)].map((m) => m[0]);
check('표지는 SAP 창 · 팝업 제목에(3) · 설명 칸에는 없음',
  count(tHtml, /<div class="g-ttl">[^<]*<span class="sp-tag/g) === 2 && count(tHtml, /<div class="g-pt"><span>[^<]*<span class="sp-tag/g) === 1
  && descs.length === 3 && descs.every((d) => !d.includes('sp-tag')));
const noAbout = clone();
noAbout.tags = [{ text: '공통', color: 'gray' }];
noAbout.screens[0].tag = '공통';
check('about 없는 tags는 범례를 만들지 않는다', !renderScreensHtml({ file: writeDef('noabout.json', noAbout), lang: 'ko', now: NOW }).includes('class="sp-legend"'));
const marked = clone();
marked.tags = [{ text: '전용', color: 'blue' }];
marked.screens[0].hint = '화면 안내 ' + NASTY;
marked.screens[0].blocks[0].items[0].hint = '칸 안내';
marked.screens[0].blocks[1].items[0].options[1].tag = '전용';
marked.screens[0].blocks[1].items[0].options[1].hint = '선택지 안내';
marked.screens[1].grid.rows[0][2] = { value: '1800000010', tag: '전용', hint: '칸 표지' };
marked.screens[1].grid.rows[0][3] = { value: '1,000', edit: true };
const mk = renderScreensHtml({ file: writeDef('marked.json', marked), lang: 'ko', now: NOW });
check('화면 hint = 창 안 안내줄(번호 없음) · 이스케이프', count(mk, /<div class="g-hint">/g) === 1 && mk.includes(`화면 안내 ${esc(NASTY)}`));
check('칸 hint는 입력칸 옆 표지 자리에', /<span class="g-ann" style="left:\d+px"><span class="sp-hint">칸 안내<\/span><\/span>/.test(mk));
check('라디오 선택지의 tag · hint', /세금계산서 기준<span class="sp-tag c-blue"[^>]*>전용<\/span><span class="sp-hint">선택지 안내/.test(mk));
check('셀 객체: 값 + 표지 + 안내', mk.includes('1800000010<span class="sp-tag c-blue">전용</span><span class="sp-hint">칸 표지</span>'));
check('셀 객체 edit:true는 그 셀만 편집 칸', count(mk, /<td class="g-c[^"]* e"/g) === 1);
const ed = clone();
ed.edition = { text: NASTY, color: 'green' };
const edHtml = renderScreensHtml({ file: writeDef('edition.json', ed), lang: 'ko', now: NOW });
check('edition: 머리글에 방식 표지 · 같은 색 · 이스케이프', edHtml.includes('<div class="sp-head ed-green"')
  && edHtml.includes(`<div class="sp-meta"><span class="sp-ed">${esc(NASTY)}</span></div>`) && !html.includes('class="sp-ed'));
const ro = clone();
ro.edition = { text: 'A', color: 'green' };
ro.roster = [
  { label: '밖에서', items: [{ text: NASTY, sub: '처음', state: 'ext' }] },
  { label: '쓰는 화면', items: [{ text: '첫 화면', sub: '매달', state: 'use', go: ro.screens[1].id }, { text: '가끔', state: 'opt' }] },
  { label: '안 씀', items: [{ text: '옛 화면', sub: '대신 B', state: 'off' }] },
];
const roHtml = renderScreensHtml({ file: writeDef('roster.json', ro), lang: 'ko', now: NOW });
check('roster → 시작 화면(방식 열 하나) · 구역 이름 · 상태별 칩 · 이스케이프', roHtml.includes('id="sp-home"')
  && roHtml.includes('<div class="sp-boards one" style="--n:1"><section class="sp-board ed-green"><div class="sp-hero"><h2>A</h2></div>')
  && roHtml.includes('<div class="sp-lab">안 씀</div>') && roHtml.includes(`<span class="sp-it"><span class="sp-pg st-ext"><b>${esc(NASTY)}</b></span><small>처음</small></span>`)
  && roHtml.includes('<span class="sp-pg st-opt"><b>가끔</b></span>') && roHtml.includes('<span class="sp-it"><span class="sp-pg st-off"><b>옛 화면</b></span><small>대신 B</small></span>')
  && !html.includes('<section class="sp-board'));
check('roster: go 가 있으면 그 화면으로 가는 링크', roHtml.includes(`<a class="sp-pg st-use" href="#${ro.screens[1].id}"><b>첫 화면</b><i aria-hidden="true">›</i></a>`));
check('머리글: 그 프로그램을 여는 roster 항목의 상태와 조건', roHtml.includes('<span class="sp-st st-use">기본 사용</span><span class="sp-cond">매달</span>'));
const opt = clone();
opt.roster = [{ label: '가끔', items: [{ text: '목록', sub: '필요할 때만 ' + NASTY, state: 'opt', go: 'sel' }] }];
const optHtml = renderScreensHtml({ file: writeDef('opt.json', opt), lang: 'ko', now: NOW });
check('조건부(opt)는 머리글에 「조건부」와 조건 · 이스케이프', optHtml.includes(`<span class="sp-st st-opt">조건부</span><span class="sp-cond">필요할 때만 ${esc(NASTY)}</span>`));
check('표지·안내는 설명 번호를 늘리지 않는다', count(mk, /data-mk-host=/g) === count(html, /data-mk-host=/g));
check('표지 문자열도 이스케이프', !tHtml.includes(NASTY));

const layout = clone();
layout.edition = ed.edition;
layout.screens[0].blocks[1].items[0].options[1] = { label: '이전 방식', muted: true, hint: NASTY };
layout.screens[1].grid.pinLast = true;
layout.roster = [ro.roster[1], { ...ro.roster[0], newLine: true }, ro.roster[2]];
const layoutHtml = renderScreensHtml({ file: writeDef('layout.json', layout), lang: 'ko', now: NOW });
check('라디오 muted는 해당 선택지만 흐리게 표시하고 안내를 유지한다', count(layoutHtml, /class="g-opt muted"/g) === 1
  && layoutHtml.includes('이전 방식<span class="sp-hint">' + esc(NASTY)) && !html.includes('class="g-opt muted"'));
check('pinLast는 격자에만 적용하고 열 순서와 합계를 그대로 둔다', count(layoutHtml, /class="g-gsc pin-last"/g) === 1
  && layoutHtml.split('<table>')[1].split('</table>')[0] === html.split('<table>')[1].split('</table>')[0]
  && !html.includes('class="g-gsc pin-last"'));
check('newLine은 받아들이되 시작 화면은 구역마다 한 줄(3)', count(layoutHtml, /<div class="sp-line">/g) === 3);
check('edition이 있으면 탭에서 유형과 문서 제목을 구분하고 이스케이프한다',
  layoutHtml.includes('<title>' + esc(NASTY) + ' · 시험 리포트 · ZTEST01</title>') && html.includes('<title>ZTEST01 — 화면 미리보기</title>'));

// ⑾ 여러 문서 묶음(bundle)
console.log('⑾ 여러 문서 묶음(bundle)');
const BUNDLE_DIR = path.join(TMP, 'bundle');
fs.mkdirSync(path.join(BUNDLE_DIR, 'docs'), { recursive: true });
const writeIn = (name, doc) => { const p = path.join(BUNDLE_DIR, name); fs.writeFileSync(p, typeof doc === 'string' ? doc : JSON.stringify(doc)); return p; };
const docA = clone(); docA.edition = { text: 'A 방식', color: 'green' }; docA.title = '문서 A';
docA.roster = [{ label: '쓰는 화면', items: [{ text: '목록', state: 'use', go: 'list' }] }];
const docB = clone(); docB.edition = { text: 'B 방식', color: 'blue' }; docB.title = '문서 B';
docB.screens[0].blocks[1].items[6].to = 'list'; // 블록 안 단추의 이동도 문서 번호를 따라야 한다
writeIn('docs/a.json', docA);
writeIn('docs/b.json', docB);
const bundleFile = writeIn('manual.json', { title: '묶음 ' + NASTY, question: '어느 방식인가요?', summary: { 'A 방식': '요약 ' + NASTY }, documents: ['docs/a.json', 'docs/b.json'] });
const bHtml = renderScreensHtml({ file: bundleFile, lang: 'ko', now: NOW });
check('주소에 문서 번호 — 같은 id가 두 문서에서 갈린다', bHtml.includes('<div class="g-win" data-id="1-sel" data-g="p0">')
  && bHtml.includes('<div class="g-win" data-id="2-list" data-g="p1" data-up="2-sel" hidden>')
  && bHtml.includes('<div class="g-veil" data-id="2-confirm" data-g="p1" data-over="2-list" hidden>'));
check('   └ 이동 단추 · 탭 · roster 링크도 같은 문서 안으로', /data-key="F8" data-go="2-list"/.test(bHtml) && bHtml.includes('data-go="1-confirm"')
  && bHtml.includes('<a class="sp-tab" href="#2-confirm" data-k="2-confirm"') && bHtml.includes('<a class="sp-pg st-use" href="#1-list">'));
check('방식마다 열(2) · 질문 · 요약 줄 · 이스케이프', bHtml.includes('<div class="sp-boards" style="--n:2">')
  && bHtml.includes('<section class="sp-board ed-green"><div class="sp-hero"><h2>A 방식</h2><p>요약 ' + esc(NASTY) + '</p></div>')
  && bHtml.includes('<section class="sp-board ed-blue"><div class="sp-hero"><h2>B 방식</h2></div>')
  && bHtml.includes('<h1>어느 방식인가요?</h1>') && !bHtml.includes(NASTY));
check('roster 없는 문서는 프로그램 목록으로', bHtml.includes('<a class="sp-pg st-use" href="#2-sel"><b>문서 B</b>'));
const bKeys = [...bHtml.slice(0, bHtml.indexOf('<script>')).matchAll(/data-mk-host="([^"]+)"/g)].map((m) => m[1]);
check('설명 번호 키가 문서 사이에 겹치지 않는다', bKeys.length === 2 * hostKeys.length && new Set(bKeys).size === bKeys.length);
check('페이지 제목 = 묶음 제목 · 머리글에 방식(탭 제목용)', bHtml.includes(`<title>묶음 ${esc(NASTY)}</title>`) && bHtml.includes('data-t="문서 B" data-ed="B 방식" hidden>'));
check('원본 표시는 파일 이름만', bHtml.includes('원본: manual.json · a.json · b.json') && !bHtml.includes(BUNDLE_DIR));
const same = writeIn('same.json', { title: '같은 방식', documents: ['docs/a.json', 'docs/a.json'] });
const sHtml = renderScreensHtml({ file: same, lang: 'ko', now: NOW });
check('같은 방식의 문서는 한 열에 문서 제목으로 나뉜다', sHtml.includes('<div class="sp-boards one" style="--n:1">') && count(sHtml, /<h3>문서 A<\/h3>/g) === 2
  && sHtml.includes('<h1>같은 방식</h1>'));
const plainA = clone(); plainA.title = '평문 A';
writeIn('docs/plain.json', plainA);
const homeId = clone();
homeId.screens[0].id = 'home';
homeId.screens[1].back = 'home';
homeId.roster = [{ label: 'A', items: [{ text: '첫 화면', state: 'use', go: 'home' }] }];
const hHtml = renderScreensHtml({ file: writeDef('homeid.json', homeId), lang: 'ko', now: NOW });
check('시작 화면이 있는 페이지에 id "home" 화면 → 주소에 문서 번호(#home과 겹치지 않게)',
  hHtml.includes('<div class="g-win" data-id="1-home" data-g="p0">') && hHtml.includes('data-up="1-home"') && hHtml.includes('href="#1-home"'));
check('   └ 시작 화면이 없으면 id 그대로', (() => { const d = clone(); d.screens[0].id = 'home'; d.screens[1].back = 'home';
  return renderScreensHtml({ file: writeDef('homeid2.json', d), lang: 'ko', now: NOW }).includes('<div class="g-win" data-id="home" data-g="p0">'); })());
check('edition 없는 묶음 → 열 하나 · 머리 띠 없음', (() => {
  const p = renderScreensHtml({ file: writeIn('plain-bundle.json', { title: 'P', documents: ['docs/plain.json', 'docs/plain.json'] }), lang: 'ko', now: NOW });
  return p.includes('<section class="sp-board">') && !p.includes('<div class="sp-hero"');
})());
const bundleNeg = [
  ['묶음의 모르는 키', { title: 'x', documents: ['docs/a.json'], titel: 1 }, /\(bundle\): unknown key "titel"/],
  ['묶음 제목 없음', { documents: ['docs/a.json'] }, /\(bundle\): "title"/],
  ['문서 목록 비었음', { title: 'x', documents: [] }, /"documents" must list at least one file path/],
  ['한 문서에만 edition', { title: 'x', documents: ['docs/a.json', 'docs/plain.json'] }, /documents\[1\]: "edition" must be given in every document of a bundle or in none/],
  ['요약의 방식이 어느 문서에도 없음', { title: 'x', summary: { 'Z 방식': 'z' }, documents: ['docs/a.json'] }, /\(bundle\)\.summary: "Z 방식" is not the edition of any document/],
  ['요약 형식', { title: 'x', summary: ['a'], documents: ['docs/a.json'] }, /"summary" must map an edition text/],
  ['문서 안의 오류는 문서 경로와 함께', { title: 'x', documents: ['docs/a.json', 'docs/bad.json'] }, /documents\[1\] \(docs\/bad\.json\): screens\[0\]\.next: names a screen that is not defined/],
  ['없는 문서 파일 — 경로 붙은 오류', { title: 'x', documents: ['docs/none.json'] }, /documents\[0\] \(docs\/none\.json\): cannot read .*none\.json/],
];
writeIn('docs/bad.json', (() => { const d = clone(); d.screens[0].next = 'nope'; return d; })());
for (const [label, doc, re] of bundleNeg) {
  let msg = '';
  try { renderScreensHtml({ file: writeIn('neg.json', doc), lang: 'ko', now: NOW }); } catch (error) { msg = error.message; }
  check(`거부: ${label}`, re.test(msg), msg || '(거부하지 않음)');
}
r = run([bundleFile, path.join(TMP, 'bundle-out.html'), '--lang', 'ko']);
check('CLI: 묶음 입력 → WROTE · exit 0', r.code === 0 && r.out.trim() === `WROTE ${path.join(TMP, 'bundle-out.html')}`, JSON.stringify(r));
r = run([writeIn('neg.json', { title: 'x', documents: ['docs/bad.json'] }), path.join(TMP, 'never2.html')]);
check('CLI: 잘못된 묶음 → exit 1 · 출력 없음', r.code === 1 && r.err.includes('documents[0]') && !fs.existsSync(path.join(TMP, 'never2.html')));

// ⑿ 도달성 · 참조 · 새 출력 자리의 이스케이프
console.log('⑿ 도달성 · 참조 · 이스케이프(묶음 전체)');
/** 시작 화면(없으면 첫 창)에서 링크 · 탭 · 단추 · 위로 · 팝업 아래 창을 따라가 닿지 못한 화면들. */
function unreachable(page) {
  const body = page.slice(0, page.indexOf('<script>'));
  const els = [...body.matchAll(/<div class="g-(?:win|veil)" data-id="([^"]+)" data-g="([^"]+)"([^>]*)>/g)]
    .map((m) => ({ key: m[1], g: m[2], attrs: m[3], at: m.index }));
  const toast = body.indexOf('<div class="sp-toast"');
  const sliceOf = (e) => body.slice(e.at, els.map((x) => x.at).filter((x) => x > e.at).sort((a, b) => a - b)[0] ?? toast);
  const headOf = (g) => { const m = body.match(new RegExp(`<div class="sp-head[^"]*" data-g="${g}"[^]*?</nav>`)); return m ? m[0] : ''; };
  const targets = (text) => [...text.matchAll(/(?:data-(?:go|up|over)="([^"]+)")|(?:href="#([^"]+)")/g)].map((m) => m[1] ?? m[2]).filter((k) => k !== 'home');
  const home = body.includes('id="sp-home"') ? body.slice(body.indexOf('id="sp-home"'), body.indexOf('<div class="sp-pv"')) : '';
  const queue = home ? targets(home) : [els[0].key];
  const seen = new Set();
  while (queue.length) {
    const k = queue.shift();
    const e = els.find((x) => x.key === k);
    if (!e || seen.has(k)) continue;
    seen.add(k);
    queue.push(...targets(e.attrs), ...targets(sliceOf(e)), ...targets(headOf(e.g)));
  }
  return els.map((e) => e.key).filter((k) => !seen.has(k));
}
/** 화면을 가리키는 모든 참조(이동 · 위로 · 아래 창 · 설명 · 탭 · 링크) 가운데 없는 화면을 가리키는 것. */
function dangling(page) {
  const body = page.slice(0, page.indexOf('<script>'));
  const ids = new Set([...body.matchAll(/class="g-(?:win|veil)" data-id="([^"]+)"/g)].map((m) => m[1]));
  return [...body.matchAll(/(?:data-(?:go|up|over|for|k)="([^"]+)")|(?:href="#([^"]+)")/g)].map((m) => m[1] ?? m[2])
    .filter((r) => !ids.has(r) && r !== 'home' && !r.startsWith('i-'));
}
const pages = { 기본: html, 묶음group: gHtml, 섞음: mHtml, 표지: tHtml, roster: roHtml, 묶음입력: bHtml, 같은방식: sHtml, home충돌: hHtml };
for (const [name, page] of Object.entries(pages)) {
  const lost = unreachable(page);
  const bad = dangling(page);
  check(`${name}: 모든 화면에 닿는다 · 없는 화면을 가리키는 참조 0`, !lost.length && !bad.length, `닿지 못함 ${lost} · 끊긴 참조 ${bad}`);
}
check('묶음 페이지: 설명 칸 = 화면 수(6) · 모두 번호 붙은 주소', count(bHtml, /<div class="sp-desc[^"]*" data-for="[12]-/g) === 6);
check('묶음 페이지: 외부 참조 0 — href는 #i- · 화면 주소 · #home뿐', !/\ssrc=/.test(bHtml)
  && [...bHtml.matchAll(/href="([^"]*)"/g)].every((m) => m[1].startsWith('#')));

const noGo = clone();
noGo.roster = [{ label: '쓰는 화면', items: [{ text: '목록', state: 'use' }] }];
const noGoHtml = renderScreensHtml({ file: writeDef('nogo.json', noGo), lang: 'ko', now: NOW });
check('roster 항목에 go가 없어도 프로그램은 「그 밖의 화면」 줄로 닿는다', !unreachable(noGoHtml).length
  && noGoHtml.includes('<div class="sp-lab">그 밖의 화면</div>') && noGoHtml.includes('<a class="sp-pg st-use" href="#sel"><b>시험 리포트</b>'));
const half = clone();
half.screens[0].group = 'G1'; half.screens[1].group = 'G1'; half.screens[2].group = 'G2';
half.roster = [{ label: '쓰는 화면', items: [{ text: 'G1', state: 'use', go: 'sel' }] }];
const halfHtml = renderScreensHtml({ file: writeDef('half.json', half), lang: 'ko', now: NOW });
check('roster가 한 프로그램만 열면 나머지가 「그 밖의 화면」에 · 이미 열린 프로그램은 다시 싣지 않는다', !unreachable(halfHtml).length
  && halfHtml.includes('<a class="sp-pg st-use" href="#confirm"><b>G2</b>')
  && count(halfHtml.slice(halfHtml.indexOf('id="sp-home"'), halfHtml.indexOf('<div class="sp-pv"')), /href="#sel"/g) === 1);
check('roster가 모든 프로그램을 열면 「그 밖의 화면」 줄이 없다', !roHtml.includes('그 밖의 화면'));
const pref = clone();
pref.roster = [{ label: 'A', items: [{ text: '팝업', state: 'opt', go: 'confirm' }, { text: '둘째 창', state: 'opt', go: 'list' }, { text: '첫 화면', state: 'use', go: 'sel' }] }];
check('머리글 상태는 첫 화면을 여는 항목이 정한다(roster 순서와 무관)', (() => {
  const p = renderScreensHtml({ file: writeDef('pref.json', pref), lang: 'ko', now: NOW });
  return p.includes('<span class="sp-st st-use">기본 사용</span>') && !p.includes('<span class="sp-st st-opt">');
})());

// 문자열 칸 전부에 표지를 넣은 문서 셋(방식 둘 · 같은 방식 둘)을 묶는다 — 묶음 · 방식 · roster · group · 화면 이름까지.
const FIXED = ['id', 'kind', 'next', 'back', 'over', 'to', 'type', 'icon', 'key', 'name', 'color', 'state', 'go'];
const hostileDoc = (ed) => {
  const d = clone();
  d.screens[1].grid.rows[1] = ['red', 1, '1800000011', '2,000', false];
  d.edition = { text: ed, color: 'green' };
  d.tags = [{ text: '공통', color: 'gray', about: '설명' }];
  d.screens.forEach((x, i) => { x.group = i < 2 ? 'G1' : 'G2'; x.tag = '공통'; });
  d.roster = [{ label: '구역', items: [{ text: '항목', sub: '조건', state: 'opt', go: 'sel' }, { text: '밖', state: 'ext' }] }];
  d.screens[0].blocks[1].items[6].to = 'list';
  const walk = (node, key) => {
    if (Array.isArray(node)) return node.map((v) => walk(v, key));
    if (node && typeof node === 'object') return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, walk(v, k)]));
    return typeof node === 'string' && !FIXED.includes(key) && !['green', 'red', 'yellow', 'gray', 'X', 'S', 'W', 'E', 'I'].includes(node) ? `${node}${MARK}` : node;
  };
  const out = walk(d);
  out.screens.forEach((x) => { x.name = `${x.name}${MARK}`; });
  return out;
};
writeIn('docs/h1.json', hostileDoc('E1'));
writeIn('docs/h2.json', hostileDoc('E1'));
writeIn('docs/h3.json', hostileDoc('E2'));
const hb = renderScreensHtml({
  file: writeIn('hostile-bundle.json', { title: `T${MARK}`, question: `Q${MARK}`, summary: { [`E1${MARK}`]: `S${MARK}` }, documents: ['docs/h1.json', 'docs/h2.json', 'docs/h3.json'] }),
  lang: 'ko', now: NOW,
});
check('묶음 · 방식 · roster · group · 화면 이름의 표지가 날것으로 남지 않는다', !hb.includes('<x-hostile') && !/="[^"]*<x-hostile/.test(hb)
  && !hb.includes('a="1">\'&amp;'), String(hb.split('<x-hostile').length - 1));
const escMark = esc(MARK);
const at = (re) => re.test(hb);
check('   └ 새 자리마다 이스케이프된 표지가 실제로 있다(질문 · 방식 · 요약 · 문서 제목 · 구역 · 칩 · h1 · 탭 · data-ed · data-t · 제목)',
  [`<h1>Q${escMark}</h1>`, `<h2>E1${escMark}</h2>`, `<p>S${escMark}</p>`, `<h3>시험 리포트${escMark}</h3>`, `<div class="sp-lab">구역${escMark}</div>`,
    `<b>항목${escMark}</b>`, `<h1>G1${escMark}</h1>`, `data-n="선택 화면${escMark}"`, `<b>01</b>선택 화면${escMark}</a>`, `data-ed="E2${escMark}"`,
    `data-t="G2${escMark}"`, `<title>T${escMark}</title>`, `<span class="sp-ed">E1${escMark}</span>`, `<span class="sp-cond">조건${escMark}</span>`]
    .every((x) => hb.includes(x)) && at(/<span class="sp-tag c-gray"[^>]*>공통/));
check('   └ 묶음 전체에서 닿지 못한 화면 · 끊긴 참조 0', !unreachable(hb).length && !dangling(hb).length);

const victim = writeIn('docs/victim.json', docA);
r = run([writeIn('victim-bundle.json', { title: 'x', documents: ['docs/victim.json'] }), victim]);
check('CLI: 묶음이 읽는 문서를 출력 경로로 주면 거부 · 원본은 바이트 그대로', r.code === 1 && r.err.includes('is the output path')
  && fs.readFileSync(victim, 'utf8') === JSON.stringify(docA), JSON.stringify(r));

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
check('기능 안내 · 넓게 보기 · 키 안내도 언어를 따른다', html.includes('기능 안내') && html.includes('화면 넓게 보기')
  && en.includes('On this screen') && en.includes('Wider screen') && en.includes('<kbd>F3</kbd>Back')
  && ja.includes('機能案内') && ja.includes('画面を広く'));
const draft = renderScreensHtml({ file: baseFile, lang: 'ko', draft: true, now: NOW });
check('--draft 표시는 플래그일 때만', draft.includes('class="sp-draft"') && !html.includes('class="sp-draft"'));

fs.rmSync(TMP, { recursive: true, force: true });
console.log(`\n통과 ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
