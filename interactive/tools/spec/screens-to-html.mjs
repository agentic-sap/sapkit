// sapkit — screen preview: a screen definition (JSON) → one offline HTML file
// that shows a program's screens the way SAP GUI draws them.
//
// WHY THIS EXISTS
//   A design document describes the selection screen and the result list in
//   tables and sentences. A business reader checks those far better when they
//   see the screen itself — that the radio buttons sit on one line, that the
//   status shows as a traffic light in the first column, which button opens
//   which pop-up. The screen-preview procedure writes `{PROG}-screens.json`
//   out of `spec.md`; this tool turns it into a page with the screen list and
//   numbered explanations on the left and the SAP window on the right.
//
// WHAT IT LOOKS LIKE
//   SAP GUI's Blue Crystal theme in its default blue (no system colour):
//   menu bar, system toolbar with the command field, title band, application
//   toolbar, the screen body, status bar. Selection screens use SAP's fixed
//   columns (label · low · "to" · high · multiple selection). Lists are ALV
//   grids (standard toolbar, key columns in blue, LED icons, a yellow totals
//   row). Pop-ups open over the window. It is a drawing, not a running
//   program: values are representative, and buttons only move between the
//   screens the definition draws (or say in one line what they would do).
//
// THE INPUT IS CHECKED, STRICTLY
//   An unknown key, an unknown item type, a reference to a screen that is not
//   defined, a row whose cells do not match the columns — each one stops the
//   run with the path of the offending element (exit 1, nothing written). A
//   typo must not turn into a silently missing field on the page.
//
// SAFETY
//   Every string is escaped. The page shell (html-page.mjs) carries the CSP:
//   no fetch of any kind, and only this file's one script may run (pinned by
//   its SHA-256). Icons are inline SVG symbols in the page itself.
//
// CLI
//   node screens-to-html.mjs <screens.json> <out.html> [--lang <ko|en|ja>] [--draft] [--open]
//   Contract (stdout lines, exit codes) lives in html-page.mjs.
//
// node built-ins only.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeHtml, normalizeLang, renderPage, runCli } from './html-page.mjs';

// =============================================================
// Words on the page (ko / en / ja)
// =============================================================

const UI = {
  ko: {
    preview: '화면 미리보기',
    basis: (src) => `설계서 ${src} 기준`,
    draft: '초안 — 설계 승인 전',
    screens: '화면 목록',
    roster: '이 문서가 다루는 범위',
    nums: '설명 번호',
    keys: 'F8 실행 · F3 뒤로 · Esc 닫기 — 화면의 버튼을 눌러도 이동합니다',
    approx: '실제 SAP 화면과 글꼴·간격은 조금 다를 수 있습니다. 값은 예시입니다.',
    kinds: { selection: '선택화면', list: '목록', screen: '화면', popup: '팝업' },
    to: '까지',
    execute: '실행',
    multi: '다중 선택',
    ok: '확인',
    noAction: '이 버튼이 여는 화면은 설계서에 그려지지 않았습니다',
    menu: {
      selection: ['프로그램(P)', '편집(E)', '이동(G)', '시스템(Y)', '도움말(H)'],
      list: ['리스트(L)', '편집(E)', '이동(G)', '설정(S)', '시스템(Y)', '도움말(H)'],
      screen: ['편집(E)', '이동(G)', '시스템(Y)', '도움말(H)'],
    },
    sys: { enter: '확인', save: '저장', back: '뒤로 (F3)', exit: '종료', cancel: '취소', print: '인쇄', find: '찾기', help: '도움말' },
    alv: { detail: '세부사항', sortA: '오름차순 정렬', sortD: '내림차순 정렬', find: '찾기', filter: '필터', sum: '합계', subtot: '소계', print: '인쇄', export: '내보내기', layout: '레이아웃', info: '정보' },
  },
  en: {
    preview: 'Screen preview',
    basis: (src) => `from design document ${src}`,
    draft: 'Draft — design not yet approved',
    screens: 'Screens',
    roster: 'What this page covers',
    nums: 'Numbers',
    keys: 'F8 Execute · F3 Back · Esc Close — the buttons on the screen move too',
    approx: 'Fonts and spacing differ slightly from real SAP GUI. Values are examples.',
    kinds: { selection: 'Selection', list: 'List', screen: 'Screen', popup: 'Pop-up' },
    to: 'to',
    execute: 'Execute',
    multi: 'Multiple selection',
    ok: 'OK',
    noAction: 'The screen this button opens is not drawn in the design document',
    menu: {
      selection: ['Program', 'Edit', 'Goto', 'System', 'Help'],
      list: ['List', 'Edit', 'Goto', 'Settings', 'System', 'Help'],
      screen: ['Edit', 'Goto', 'System', 'Help'],
    },
    sys: { enter: 'Enter', save: 'Save', back: 'Back (F3)', exit: 'Exit', cancel: 'Cancel', print: 'Print', find: 'Find', help: 'Help' },
    alv: { detail: 'Details', sortA: 'Sort ascending', sortD: 'Sort descending', find: 'Find', filter: 'Filter', sum: 'Total', subtot: 'Subtotals', print: 'Print', export: 'Export', layout: 'Layout', info: 'Information' },
  },
  ja: {
    preview: '画面プレビュー',
    basis: (src) => `設計書 ${src} に基づく`,
    draft: '下書き — 設計承認前',
    screens: '画面一覧',
    roster: 'このページの範囲',
    nums: '説明番号',
    keys: 'F8 実行 · F3 戻る · Esc 閉じる — 画面のボタンでも移動できます',
    approx: '実際の SAP 画面とはフォントや間隔が少し異なります。値は例です。',
    kinds: { selection: '選択画面', list: '一覧', screen: '画面', popup: 'ポップアップ' },
    to: '～',
    execute: '実行',
    multi: '複数選択',
    ok: 'OK',
    noAction: 'このボタンが開く画面は設計書に描かれていません',
    menu: {
      selection: ['プログラム(P)', '編集(E)', 'ジャンプ(G)', 'システム(Y)', 'ヘルプ(H)'],
      list: ['一覧(L)', '編集(E)', 'ジャンプ(G)', '設定(S)', 'システム(Y)', 'ヘルプ(H)'],
      screen: ['編集(E)', 'ジャンプ(G)', 'システム(Y)', 'ヘルプ(H)'],
    },
    sys: { enter: '確認', save: '保存', back: '戻る (F3)', exit: '終了', cancel: '中止', print: '印刷', find: '検索', help: 'ヘルプ' },
    alv: { detail: '詳細', sortA: '昇順ソート', sortD: '降順ソート', find: '検索', filter: 'フィルタ', sum: '合計', subtot: '小計', print: '印刷', export: 'エクスポート', layout: 'レイアウト', info: '情報' },
  },
};

// =============================================================
// Icons — inline SVG symbols (16×16)
// =============================================================

const SYMBOLS = {
  enter: '<circle cx="8" cy="8" r="7" fill="#3c9a3c"/><path d="M4.5 8.3l2.3 2.3 4.7-4.9" stroke="#fff" stroke-width="2" fill="none"/>',
  save: '<rect x="2" y="2" width="12" height="12" rx="1" fill="#2f6db5"/><rect x="4.5" y="2" width="7" height="4.5" fill="#e8f0f9"/><rect x="4" y="9" width="8" height="5" fill="#fff"/>',
  back: '<circle cx="8" cy="8" r="7" fill="#3c9a3c"/><path d="M9.8 4.5L6.2 8l3.6 3.5" stroke="#fff" stroke-width="2.2" fill="none"/>',
  exit: '<circle cx="8" cy="8" r="7" fill="#e8a317"/><path d="M4.6 9.6L8 6.2l3.4 3.4" stroke="#fff" stroke-width="2.2" fill="none"/>',
  cancel: '<circle cx="8" cy="8" r="7" fill="#d23c2c"/><path d="M5.2 5.2l5.6 5.6M10.8 5.2l-5.6 5.6" stroke="#fff" stroke-width="2"/>',
  print: '<rect x="4" y="2" width="8" height="4" fill="#fff" stroke="#667"/><rect x="2" y="6" width="12" height="6" rx="1" fill="#8a96a3"/><rect x="4" y="10" width="8" height="4" fill="#fff" stroke="#667"/>',
  find: '<circle cx="5" cy="9" r="3.3" fill="#9aa6b2" stroke="#556"/><circle cx="11" cy="9" r="3.3" fill="#9aa6b2" stroke="#556"/><rect x="6.5" y="5" width="3" height="3" fill="#556"/>',
  page: '<path d="M4 2h6l3 3v9H4z" fill="#fff" stroke="#7d8996"/><path d="M6 8h5M6 10.5h5" stroke="#7d8996"/>',
  session: '<rect x="2" y="3" width="12" height="10" fill="#fff" stroke="#3b6fa8"/><rect x="2" y="3" width="12" height="3" fill="#3b6fa8"/>',
  help: '<circle cx="8" cy="8" r="7" fill="#2f6db5"/><path d="M6 6.2a2 2 0 1 1 2.6 1.9c-.5.2-.6.6-.6 1.2" stroke="#fff" stroke-width="1.6" fill="none"/><circle cx="8" cy="11.8" r="1" fill="#fff"/>',
  layout: '<rect x="1.5" y="2.5" width="13" height="9" fill="#5b8fd0" stroke="#2c5a92"/><rect x="5.5" y="12" width="5" height="2" fill="#7d8996"/><path d="M4 9l3-3 2 2 3-3" stroke="#fff" fill="none"/>',
  execute: '<circle cx="7.5" cy="8.5" r="6" fill="#fff" stroke="#6b7785"/><path d="M7.5 5v3.6l2.2 1.3" stroke="#6b7785" stroke-width="1.2" fill="none"/><path d="M8.6 9.2l2.1 2.4 4.4-6" stroke="#2f9a3a" stroke-width="2.2" fill="none"/>',
  multi: '<rect x="1" y="1" width="14" height="14" rx="2" fill="#f6d55c" stroke="#b8901d"/><path d="M4 8h6M8 5l3 3-3 3" stroke="#6a4a00" stroke-width="1.6" fill="none"/>',
  req: '<rect x="1" y="1" width="9" height="9" fill="#fff" stroke="#6d8bb0"/><path d="M2.8 5.6l1.7 1.7 3.4-3.6" stroke="#2b5a94" stroke-width="1.4" fill="none"/>',
  'led-green': '<circle cx="8" cy="8" r="5.5" fill="#37b34a" stroke="#1d6f2a"/><circle cx="6.5" cy="6.5" r="1.6" fill="#c9f2cf"/>',
  'led-red': '<circle cx="8" cy="8" r="5.5" fill="#e0372b" stroke="#8e1a12"/><circle cx="6.5" cy="6.5" r="1.6" fill="#f8c7c2"/>',
  'led-yellow': '<circle cx="8" cy="8" r="5.5" fill="#f4c52a" stroke="#9c7a08"/><circle cx="6.5" cy="6.5" r="1.6" fill="#fdf0bf"/>',
  'led-gray': '<circle cx="8" cy="8" r="5.5" fill="#b9c0c8" stroke="#6f7881"/><circle cx="6.5" cy="6.5" r="1.6" fill="#eef1f4"/>',
  detail: '<circle cx="6.5" cy="6.5" r="4.2" fill="#e6f0fa" stroke="#3a64a0" stroke-width="1.6"/><path d="M9.6 9.6l4.4 4.4" stroke="#3a64a0" stroke-width="2.2"/>',
  'sort-asc': '<path d="M2 13h3M2 9.5h6M2 6h9M2 2.5h12" stroke="#2f5e98" stroke-width="1.8"/>',
  'sort-desc': '<path d="M2 2.5h3M2 6h6M2 9.5h9M2 13h12" stroke="#2f5e98" stroke-width="1.8"/>',
  filter: '<path d="M1.5 2.5h13l-5 5.5v5l-3 1.5v-6.5z" fill="#4f81bd" stroke="#2c5a92"/>',
  sum: '<path d="M12.5 3H3.5l4.5 5-4.5 5h9" stroke="#2f5e98" stroke-width="2" fill="none"/>',
  subtotal: '<path d="M9 3H3l3 4-3 4h6" stroke="#2f5e98" stroke-width="1.8" fill="none"/><path d="M11 6h4M11 9h4M11 12h4" stroke="#2f5e98" stroke-width="1.4"/>',
  export: '<rect x="2" y="2" width="12" height="12" fill="#fff" stroke="#2e7d32"/><path d="M2 6h12M2 10h12M6 2v12M10 2v12" stroke="#2e7d32"/>',
  grid: '<rect x="2" y="2" width="12" height="12" fill="#fff" stroke="#3a64a0"/><rect x="2" y="2" width="12" height="3" fill="#3a64a0"/><path d="M2 8.5h12M6 5v9M10 5v9" stroke="#3a64a0"/>',
  info: '<circle cx="8" cy="8" r="7" fill="#2f6db5"/><rect x="7" y="7" width="2" height="5" fill="#fff"/><circle cx="8" cy="4.6" r="1.1" fill="#fff"/>',
  warning: '<path d="M8 1.5l7 12.5H1z" fill="#f4c52a" stroke="#9c7a08"/><rect x="7.2" y="5.5" width="1.6" height="4.6" fill="#4a3a00"/><circle cx="8" cy="11.8" r="0.9" fill="#4a3a00"/>',
  error: '<circle cx="8" cy="8" r="7" fill="#d23c2c"/><rect x="3.5" y="7" width="9" height="2" fill="#fff"/>',
  question: '<circle cx="8" cy="8" r="7" fill="#2f6db5"/><path d="M6 6.2a2 2 0 1 1 2.6 1.9c-.5.2-.6.6-.6 1.2" stroke="#fff" stroke-width="1.6" fill="none"/><circle cx="8" cy="11.8" r="1" fill="#fff"/>',
  create: '<path d="M3 2h6l3 3v9H3z" fill="#fff" stroke="#7d8996"/><circle cx="11.5" cy="4.5" r="3.5" fill="#f4c52a" stroke="#9c7a08"/><path d="M11.5 2.6v3.8M9.6 4.5h3.8" stroke="#6a4a00" stroke-width="1.2"/>',
  change: '<path d="M3 13l1-3.5 7.5-7.5 2.5 2.5L6.5 12z" fill="#f4c52a" stroke="#8a6a00"/><path d="M3 13l1-3.5 2.5 2.5z" fill="#555"/>',
  display: '<circle cx="4.5" cy="9" r="3" fill="#e6f0fa" stroke="#3a4a5a" stroke-width="1.4"/><circle cx="11.5" cy="9" r="3" fill="#e6f0fa" stroke="#3a4a5a" stroke-width="1.4"/><path d="M7.5 9h1M1.5 8L3 4M14.5 8L13 4" stroke="#3a4a5a" stroke-width="1.4"/>',
  delete: '<rect x="4" y="5" width="8" height="9" fill="#9aa6b2" stroke="#556"/><rect x="2.5" y="3" width="11" height="2" fill="#556"/><rect x="6" y="1.5" width="4" height="1.5" fill="#556"/>',
  refresh: '<path d="M13 7A5 5 0 1 0 12 11" stroke="#3c9a3c" stroke-width="2" fill="none"/><path d="M13.8 3v4.4H9.4z" fill="#3c9a3c"/>',
  upload: '<rect x="2" y="11" width="12" height="3" fill="#7d8996"/><path d="M8 10V3M4.5 6.2L8 2.7l3.5 3.5" stroke="#2f6db5" stroke-width="2" fill="none"/>',
  download: '<rect x="2" y="11" width="12" height="3" fill="#7d8996"/><path d="M8 2v7M4.5 5.8L8 9.3l3.5-3.5" stroke="#2f6db5" stroke-width="2" fill="none"/>',
  check: '<rect x="1.5" y="1.5" width="13" height="13" rx="2" fill="#fff" stroke="#3c9a3c"/><path d="M4.2 8.2l2.4 2.4 5-5.2" stroke="#3c9a3c" stroke-width="2" fill="none"/>',
  mail: '<rect x="1.5" y="3.5" width="13" height="9" fill="#fff" stroke="#3a64a0"/><path d="M1.5 3.5L8 9l6.5-5.5" stroke="#3a64a0" fill="none"/>',
  lock: '<rect x="3" y="7" width="10" height="7" rx="1" fill="#e8a317" stroke="#8a5d00"/><path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="#8a5d00" stroke-width="1.6" fill="none"/>',
  unlock: '<rect x="3" y="7" width="10" height="7" rx="1" fill="#9aa6b2" stroke="#556"/><path d="M5 7V5a3 3 0 0 1 6 0" stroke="#556" stroke-width="1.6" fill="none"/>',
};

/** Icons an author may name on a button — the rest are the window's own. */
const BUTTON_ICONS = [
  'execute', 'enter', 'save', 'back', 'cancel', 'print', 'find', 'detail', 'filter', 'sum', 'export',
  'create', 'change', 'display', 'delete', 'refresh', 'upload', 'download', 'check', 'mail', 'lock',
  'unlock', 'info', 'warning', 'error', 'question', 'grid', 'help',
];

const LEDS = { green: 'led-green', red: 'led-red', yellow: 'led-yellow', gray: 'led-gray', grey: 'led-gray' };

const icon = (name, cls = 'g-i') => `<svg class="${cls}" viewBox="0 0 16 16" aria-hidden="true"><use href="#i-${name}"/></svg>`;

const symbolSheet = () => '<svg class="sp-defs" aria-hidden="true"><defs>'
  + Object.entries(SYMBOLS).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 16 16">${v}</symbol>`).join('')
  + '</defs></svg>';

// =============================================================
// Validation
// =============================================================

class DefinitionError extends Error {}

const KINDS = ['selection', 'list', 'screen', 'popup'];
const SCREEN_KEYS = {
  selection: ['id', 'kind', 'name', 'group', 'tag', 'hint', 'title', 'about', 'next', 'back', 'menu', 'toolbar', 'blocks', 'message'],
  list: ['id', 'kind', 'name', 'group', 'tag', 'hint', 'title', 'about', 'back', 'menu', 'toolbar', 'header', 'blocks', 'grid', 'message'],
  screen: ['id', 'kind', 'name', 'group', 'tag', 'hint', 'title', 'about', 'back', 'menu', 'toolbar', 'header', 'blocks', 'grid', 'message'],
  popup: ['id', 'kind', 'name', 'group', 'tag', 'hint', 'title', 'about', 'over', 'icon', 'text', 'blocks', 'grid', 'buttons'],
};
const ITEM_KEYS = {
  param: ['type', 'label', 'value', 'len', 'required', 'display', 'tag', 'hint', 'note'],
  range: ['type', 'label', 'low', 'high', 'len', 'required', 'single', 'tag', 'hint', 'note'],
  radio: ['type', 'label', 'options', 'inline', 'note'],
  check: ['type', 'label', 'on', 'tag', 'hint', 'note'],
  list: ['type', 'label', 'value', 'len', 'tag', 'hint', 'note'],
  button: ['type', 'text', 'icon', 'to', 'does', 'note'],
  text: ['type', 'text', 'note'],
  skip: ['type'],
};
const BUTTON_KEYS = ['text', 'icon', 'key', 'to', 'does', 'note'];
const COLUMN_KEYS = ['label', 'name', 'type', 'key', 'len', 'does', 'color', 'edit', 'note'];
const COLUMN_TYPES = ['text', 'num', 'date', 'icon', 'check'];
const COLORS = ['blue', 'green', 'yellow', 'orange', 'red'];
const POPUP_ICONS = ['question', 'info', 'warning', 'error'];
const TOP_KEYS = ['program', 'title', 'tcode', 'system', 'source', 'edition', 'roster', 'tags', 'screens'];
const ROSTER_STATES = ['use', 'opt', 'off', 'ext'];
const TAG_KEYS = ['text', 'color', 'about'];
const TAG_COLORS = ['gray', 'blue', 'green', 'orange', 'purple'];

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStr = (v) => typeof v === 'string';
const isScalar = (v) => v === null || ['string', 'number', 'boolean'].includes(typeof v);
/** Tags declared at the top of the definition being validated (validateScreens fills it first). */
let declaredTags = new Set();
/** `tag` (a declared tag) and `hint` (a short line shown on the screen itself, no number) are allowed together on several elements. */
function checkMark(obj, path) {
  optStr(obj, 'tag', path);
  optStr(obj, 'hint', path);
  if (obj.tag !== undefined && !declaredTags.has(obj.tag)) fail(path, `"tag" "${obj.tag}" is not declared in "tags"`);
}

function fail(path, msg) {
  throw new DefinitionError(`${path}: ${msg}`);
}

function keysOnly(obj, allowed, path) {
  if (!isObj(obj)) fail(path, 'must be an object');
  for (const k of Object.keys(obj)) {
    if (!allowed.includes(k)) fail(path, `unknown key "${k}" (accepts: ${allowed.join(', ')})`);
  }
}

function needStr(obj, key, path) {
  if (!isStr(obj[key]) || !obj[key].trim()) fail(path, `"${key}" is required (a non-empty string)`);
}

function optStr(obj, key, path) {
  if (obj[key] !== undefined && !isStr(obj[key])) fail(path, `"${key}" must be a string`);
}

function optBool(obj, key, path) {
  if (obj[key] !== undefined && typeof obj[key] !== 'boolean') fail(path, `"${key}" must be true or false`);
}

function optLen(obj, path) {
  if (obj.len !== undefined && !(Number.isInteger(obj.len) && obj.len >= 1 && obj.len <= 132)) {
    fail(path, '"len" must be a whole number from 1 to 132 (visible characters)');
  }
}

function checkButton(b, path, refs) {
  keysOnly(b, BUTTON_KEYS, path);
  if (!isStr(b.text) && !isStr(b.icon)) fail(path, 'a button needs "text", "icon" or both');
  for (const k of ['text', 'key', 'to', 'does', 'note']) optStr(b, k, path);
  if (b.icon !== undefined && !BUTTON_ICONS.includes(b.icon)) {
    fail(path, `unknown icon "${b.icon}" (accepts: ${BUTTON_ICONS.join(', ')})`);
  }
  if (b.to !== undefined) refs.push({ path: `${path}.to`, id: b.to });
}

function checkButtons(list, path, refs) {
  if (list === undefined) return;
  if (!Array.isArray(list)) fail(path, 'must be a list');
  list.forEach((b, i) => checkButton(b, `${path}[${i}]`, refs));
}

function checkItem(it, path, refs) {
  if (!isObj(it)) fail(path, 'must be an object');
  if (!Object.hasOwn(ITEM_KEYS, it.type)) {
    fail(path, `unknown item type ${JSON.stringify(it.type)} (accepts: ${Object.keys(ITEM_KEYS).join(', ')})`);
  }
  keysOnly(it, ITEM_KEYS[it.type], path);
  optStr(it, 'note', path);
  checkMark(it, path);
  switch (it.type) {
    case 'param':
    case 'list':
      needStr(it, 'label', path);
      if (it.value !== undefined && !isScalar(it.value)) fail(path, '"value" must be text or a number');
      optLen(it, path);
      optBool(it, 'required', path);
      optBool(it, 'display', path);
      break;
    case 'range':
      needStr(it, 'label', path);
      for (const k of ['low', 'high']) if (it[k] !== undefined && !isScalar(it[k])) fail(path, `"${k}" must be text or a number`);
      optLen(it, path);
      optBool(it, 'required', path);
      optBool(it, 'single', path);
      if (it.single && it.high !== undefined) fail(path, '"high" has no field to go in when "single" is true');
      break;
    case 'radio':
      optStr(it, 'label', path);
      optBool(it, 'inline', path);
      if (!Array.isArray(it.options) || it.options.length < 2) fail(path, '"options" must list at least two choices');
      it.options.forEach((o, i) => {
        keysOnly(o, ['label', 'on', 'muted', 'tag', 'hint'], `${path}.options[${i}]`);
        needStr(o, 'label', `${path}.options[${i}]`);
        checkMark(o, `${path}.options[${i}]`);
        optBool(o, 'muted', `${path}.options[${i}]`);
        optBool(o, 'on', `${path}.options[${i}]`);
      });
      if (it.options.filter((o) => o.on).length > 1) fail(path, 'only one radio option can be "on"');
      break;
    case 'check':
      needStr(it, 'label', path);
      optBool(it, 'on', path);
      break;
    case 'button':
      needStr(it, 'text', path);
      checkButton({ text: it.text, icon: it.icon, to: it.to, does: it.does, note: it.note }, path, refs);
      break;
    case 'text':
      needStr(it, 'text', path);
      break;
    default:
      break;
  }
}

function checkBlocks(blocks, path, refs) {
  if (blocks === undefined) return;
  if (!Array.isArray(blocks)) fail(path, 'must be a list');
  blocks.forEach((b, i) => {
    const p = `${path}[${i}]`;
    keysOnly(b, ['title', 'frame', 'items'], p);
    optStr(b, 'title', p);
    optBool(b, 'frame', p);
    if (!Array.isArray(b.items) || !b.items.length) fail(p, '"items" must list at least one item');
    b.items.forEach((it, j) => checkItem(it, `${p}.items[${j}]`, refs));
  });
}

function checkCell(v, col, path) {
  // A cell may be an object when it needs a mark or its own edit state; `value` then holds the cell.
  if (isObj(v)) {
    keysOnly(v, ['value', 'tag', 'hint', 'edit'], path);
    checkMark(v, path);
    optBool(v, 'edit', path);
    v = v.value === undefined ? null : v.value;
  }
  if (!isScalar(v)) fail(path, 'a cell must be text, a number, true/false or null');
  if (col.type === 'icon' && isStr(v) && v && !Object.hasOwn(LEDS, v)) {
    fail(path, `an icon cell takes ${Object.keys(LEDS).join(' / ')} (or empty), not ${JSON.stringify(v)}`);
  }
}

function checkRow(row, cols, path) {
  if (Array.isArray(row)) {
    if (row.length !== cols.length) fail(path, `has ${row.length} cells but the grid has ${cols.length} columns`);
    row.forEach((v, i) => checkCell(v, cols[i], `${path}[${i}]`));
    return;
  }
  if (!isObj(row)) fail(path, 'a row is a list of cells (in column order) or an object keyed by column name/label');
  const seen = new Set();
  for (const [k, v] of Object.entries(row)) {
    const col = cols.find((c) => (c.name ?? c.label) === k || c.label === k);
    if (!col) fail(path, `"${k}" matches no column name or label`);
    if (seen.has(col)) fail(path, `"${k}" names a column this row already gave a value for`);
    seen.add(col);
    checkCell(v, col, `${path}.${k}`);
  }
}

function checkGrid(g, path, refs) {
  if (g === undefined) return;
  if (Array.isArray(g)) {
    // Several grids on one screen (a split screen): stacked top to bottom.
    if (!g.length) fail(path, 'an empty list of grids — leave "grid" out instead');
    g.forEach((one, i) => checkGrid(one, `${path}[${i}]`, refs));
    return;
  }
  keysOnly(g, ['title', 'columns', 'rows', 'totals', 'toolbar', 'standard', 'select', 'pinLast'], path);
  optStr(g, 'title', path);
  optBool(g, 'standard', path);
  optBool(g, 'select', path);
  optBool(g, 'pinLast', path);
  if (!Array.isArray(g.columns) || !g.columns.length) fail(path, '"columns" must list at least one column');
  g.columns.forEach((c, i) => {
    const p = `${path}.columns[${i}]`;
    keysOnly(c, COLUMN_KEYS, p);
    needStr(c, 'label', p);
    for (const k of ['name', 'does', 'note']) optStr(c, k, p);
    if (c.type !== undefined && !COLUMN_TYPES.includes(c.type)) fail(p, `unknown column type "${c.type}" (accepts: ${COLUMN_TYPES.join(', ')})`);
    if (c.color !== undefined && !COLORS.includes(c.color)) fail(p, `unknown color "${c.color}" (accepts: ${COLORS.join(', ')})`);
    optBool(c, 'key', p);
    optBool(c, 'edit', p);
    optLen(c, p);
  });
  if (g.rows !== undefined && !Array.isArray(g.rows)) fail(`${path}.rows`, 'must be a list');
  (g.rows ?? []).forEach((r, i) => checkRow(r, g.columns, `${path}.rows[${i}]`));
  if (g.totals !== undefined) checkRow(g.totals, g.columns, `${path}.totals`);
  checkButtons(g.toolbar, `${path}.toolbar`, refs);
}

/** Throws DefinitionError on the first problem; returns the definition untouched otherwise. */
export function validateScreens(doc) {
  keysOnly(doc, TOP_KEYS, '(top)');
  needStr(doc, 'program', '(top)');
  needStr(doc, 'title', '(top)');
  for (const k of ['tcode', 'system', 'source']) optStr(doc, k, '(top)');
  if (!Array.isArray(doc.screens) || !doc.screens.length) fail('(top)', '"screens" must list at least one screen');
  // Tags mark which variant of the process a screen belongs to; each is declared once with its colour.
  // edition: which variant this whole page documents (one page per variant), shown large in the top bar.
  if (doc.edition !== undefined) {
    keysOnly(doc.edition, ['text', 'color'], '(top).edition');
    needStr(doc.edition, 'text', '(top).edition');
    if (!TAG_COLORS.includes(doc.edition.color)) fail('(top).edition', `"color" must be one of ${TAG_COLORS.join(', ')}`);
  }
  const tagNames = new Set();
  declaredTags = tagNames;
  if (doc.tags !== undefined) {
    if (!Array.isArray(doc.tags) || !doc.tags.length) fail('(top)', '"tags" must list at least one tag');
    doc.tags.forEach((g, i) => {
      const p = `tags[${i}]`;
      keysOnly(g, TAG_KEYS, p);
      needStr(g, 'text', p);
      optStr(g, 'about', p);
      if (!TAG_COLORS.includes(g.color)) fail(p, `"color" must be one of ${TAG_COLORS.join(', ')}`);
      if (tagNames.has(g.text)) fail(p, `duplicate tag "${g.text}"`);
      tagNames.add(g.text);
    });
  }
  const refs = [];
  // roster: what this page's variant uses, at a glance — sections of chips under the top bar.
  // state: use (used) · opt (used only when it applies) · off (not used here) · ext (done outside these screens).
  if (doc.roster !== undefined) {
    if (!Array.isArray(doc.roster) || !doc.roster.length) fail('(top)', '"roster" must list at least one section');
    doc.roster.forEach((sec, i) => {
      const p = `roster[${i}]`;
      keysOnly(sec, ['label', 'items', 'newLine'], p);
      optBool(sec, 'newLine', p);
      needStr(sec, 'label', p);
      if (!Array.isArray(sec.items) || !sec.items.length) fail(p, '"items" must list at least one item');
      sec.items.forEach((it, k) => {
        const q = `${p}.items[${k}]`;
        keysOnly(it, ['text', 'sub', 'state', 'go'], q);
        needStr(it, 'text', q);
        optStr(it, 'sub', q);
        if (!ROSTER_STATES.includes(it.state)) fail(q, `"state" must be one of ${ROSTER_STATES.join(', ')}`);
        if (it.go !== undefined) {
          optStr(it, 'go', q);
          refs.push({ path: `${q}.go`, id: it.go, window: false });
        }
      });
    });
  }
  const ids = new Map();
  const groupAt = new Map();
  doc.screens.forEach((s, i) => {
    const p = `screens[${i}]`;
    if (!isObj(s)) fail(p, 'must be an object');
    if (!KINDS.includes(s.kind)) fail(p, `"kind" must be one of ${KINDS.join(', ')}`);
    keysOnly(s, SCREEN_KEYS[s.kind], `${p} (${s.kind})`);
    needStr(s, 'id', p);
    if (!/^[A-Za-z0-9_-]+$/.test(s.id)) fail(p, '"id" may hold only letters, digits, "_" and "-"');
    if (ids.has(s.id)) fail(p, `duplicate id "${s.id}" (also screens[${ids.get(s.id)}])`);
    ids.set(s.id, i);
    needStr(s, 'name', p);
    for (const k of ['group', 'title', 'about']) optStr(s, k, p);
    checkMark(s, p);
    // One program's screens sit together, so the screen list can draw them as one branch.
    if (s.group !== undefined && s.group !== doc.screens[i - 1]?.group && groupAt.has(s.group)) {
      fail(p, `screens of group "${s.group}" must be next to each other (also screens[${groupAt.get(s.group)}])`);
    }
    if (s.group !== undefined && !groupAt.has(s.group)) groupAt.set(s.group, i);
    if (s.menu !== undefined && !(Array.isArray(s.menu) && s.menu.every(isStr))) fail(p, '"menu" must be a list of strings');
    if (s.header !== undefined && !(Array.isArray(s.header) && s.header.every(isStr))) fail(p, '"header" must be a list of strings');
    if (s.text !== undefined && !(Array.isArray(s.text) && s.text.every(isStr))) fail(p, '"text" must be a list of strings');
    if (s.icon !== undefined && !POPUP_ICONS.includes(s.icon)) fail(p, `"icon" must be one of ${POPUP_ICONS.join(', ')}`);
    if (s.message !== undefined) {
      keysOnly(s.message, ['type', 'text'], `${p}.message`);
      if (!['S', 'W', 'E', 'I'].includes(s.message.type)) fail(`${p}.message`, '"type" must be S, W, E or I');
      needStr(s.message, 'text', `${p}.message`);
    }
    for (const k of ['next', 'back', 'over']) {
      if (s[k] !== undefined) {
        optStr(s, k, p);
        refs.push({ path: `${p}.${k}`, id: s[k], window: k === 'over' || k === 'back' });
      }
    }
    checkButtons(s.toolbar, `${p}.toolbar`, refs);
    checkButtons(s.buttons, `${p}.buttons`, refs);
    checkBlocks(s.blocks, `${p}.blocks`, refs);
    checkGrid(s.grid, `${p}.grid`, refs);
  });
  if (doc.screens[0].kind === 'popup') fail('screens[0]', 'the first screen must be a window (selection, list or screen), not a popup');
  for (const r of refs) {
    if (!ids.has(r.id)) fail(r.path, `names a screen that is not defined: "${r.id}"`);
    if (r.window && doc.screens[ids.get(r.id)].kind === 'popup') fail(r.path, `must name a window, but "${r.id}" is a popup`);
  }
  return doc;
}

// =============================================================
// Rendering
// =============================================================

const h = escapeHtml;
const lines = (s) => h(s).replace(/\n/g, '<br>');
const pxFor = (len, fallback, max) => Math.min(max, Math.max(22, (len ?? fallback) * 8 + 8));

/** Numbering of explained elements, per screen, in the order they are drawn. */
function makeNotes(screenIndex) {
  const list = [];
  return {
    list,
    /** Returns [hostAttrs, badgeHtml] for an element; empty when it has no note. */
    mark(label, note) {
      if (!isStr(note) || !note.trim()) return ['', ''];
      const n = list.length + 1;
      const key = `${screenIndex}-${n}`;
      list.push({ n, key, label, note });
      return [` data-mk-host="${key}"`, `<i class="g-mk">${n}</i>`];
    },
  };
}

function buttonHtml(b, t, notes, extraCls = '') {
  const [host, badge] = notes.mark(b.text ?? b.icon, b.note);
  const attrs = [];
  if (b.to) attrs.push(`data-go="${h(b.to)}"`);
  if (b.does) attrs.push(`data-say="${h(b.does)}"`);
  else if (!b.to) attrs.push(`data-say="${h(`${b.text ?? ''} — ${t.noAction}`)}"`);
  if (b.key) attrs.push(`data-key="${h(b.key)}"`);
  const tip = b.key ? `${b.text ?? b.icon} (${b.key})` : (b.text ?? b.icon);
  const label = b.text ? `<span>${h(b.text)}</span>` : '';
  return `<button type="button" class="g-btn g-host${extraCls}"${host} title="${h(tip)}" ${attrs.join(' ')}>`
    + `${b.icon ? icon(b.icon) : ''}${label}${badge}</button>`;
}

/**
 * SAP's fixed selection-screen columns, in px from the start of a row:
 * label · low field · "to" · high field · multiple-selection button. A pop-up
 * is narrower, so its label column is shorter.
 */
const GEO = {
  win: { lw: 222, fx: 228, tx: 368, hx: 408, mx: 546 },
  pop: { lw: 150, fx: 156, tx: 296, hx: 336, mx: 474 },
};

/** Rough advance width at 12.5 px: CJK and Hangul take about twice an ASCII cell. */
/** The width a tag chip and hint take beside an element. */
const markPx = (m) => (m.tag ? textPx(m.tag) + 22 : 0) + (m.hint ? textPx(m.hint) * 0.9 + 8 : 0);
/** A tag chip and/or hint drawn on the screen itself, beside the element they qualify. */
function markHtml(doc, m) {
  if (!m.tag && !m.hint) return '';
  return `${m.tag ? tagChip(doc, m.tag) : ''}${m.hint ? `<span class="sp-hint">${h(m.hint)}</span>` : ''}`;
}

const textPx = (s) => [...String(s ?? '')].reduce((w, ch) => w + (ch.codePointAt(0) > 0x2e7f ? 13 : 7), 0);

function fieldHtml(value, len, { left, required = false, display = false, max = 400, fallback = 10 }) {
  const w = pxFor(len, fallback, max);
  const v = value === undefined || value === null ? '' : String(value);
  const req = required && !v ? icon('req', 'g-req') : '';
  return `<span class="g-in${display ? ' g-ro' : ''}" style="left:${left}px;width:${w}px">${req}${h(v)}</span>`;
}

/** The right edge an item reaches, so its block can be given a width that holds it. */
function itemRight(it, g) {
  switch (it.type) {
    case 'param': return g.fx + pxFor(it.len, 10, 400) + (markPx(it) ? markPx(it) + 10 : 0);
    case 'list': return g.fx + pxFor(it.len, 16, 320) + (markPx(it) ? markPx(it) + 10 : 0);
    case 'range': return g.mx + 22 + (markPx(it) ? markPx(it) + 10 : 0);
    case 'radio': {
      const opts = it.options.reduce((w, o) => w + textPx(o.label) + 45 + markPx(o), 0);
      return it.inline ? (it.label ? g.fx : 0) + opts : Math.max(textPx(it.label), ...it.options.map((o) => textPx(o.label) + 20 + markPx(o)));
    }
    case 'check': return textPx(it.label) + 20 + markPx(it);
    case 'button': return textPx(it.text) + (it.icon ? 42 : 22);
    case 'text': return Math.max(...String(it.text).split('\n').map(textPx));
    default: return 0;
  }
}

function itemHtml(it, t, notes, g, doc) {
  const ann = (left) => (it.tag || it.hint ? `<span class="g-ann" style="left:${left}px">${markHtml(doc, it)}</span>` : '');
  const [host, badge] = notes.mark(it.label ?? it.text ?? '', it.note);
  const row = (cls, inner) => `<div class="g-row g-host${cls}"${host}>${badge}${inner}</div>`;
  const lab = (text) => `<span class="g-lab" style="width:${g.lw}px">${h(text)}</span>`;
  const multi = `<span class="g-mb" style="left:${g.mx}px" title="${h(t.multi)}">${icon('multi')}</span>`;
  switch (it.type) {
    case 'param':
      return row('', lab(it.label)
        + fieldHtml(it.value, it.len, { left: g.fx, required: it.required, display: it.display })
        + ann(g.fx + pxFor(it.len, 10, 400) + 10));
    case 'list': {
      const w = pxFor(it.len, 16, 320);
      return row('', lab(it.label)
        + `<span class="g-in g-dd" style="left:${g.fx}px;width:${w}px">${h(it.value ?? '')}<b>▾</b></span>` + ann(g.fx + w + 10));
    }
    case 'range': {
      const low = fieldHtml(it.low, it.len, { left: g.fx, required: it.required, max: g.tx - g.fx - 6 });
      if (it.single) return row('', `${lab(it.label)}${low}${multi}${ann(g.mx + 32)}`);
      return row('', `${lab(it.label)}${low}`
        + `<span class="g-to" style="left:${g.tx}px">${h(t.to)}</span>`
        + fieldHtml(it.high, it.len, { left: g.hx, max: g.mx - g.hx - 4 })
        + multi + ann(g.mx + 32));
    }
    case 'radio': {
      const opts = it.options.map((o) => `<span class="g-opt${o.muted ? ' muted' : ''}"><span class="g-rb${o.on ? ' on' : ''}"></span>${h(o.label)}${markHtml(doc, o)}</span>`);
      if (it.inline) {
        const lead = it.label ? lab(it.label) : '';
        return row(' g-inl', `${lead}<span class="g-opts" style="left:${it.label ? g.fx : 0}px">${opts.join('')}</span>`);
      }
      const head = it.label ? `<div class="g-row"><span class="g-cm">${h(it.label)}</span></div>` : '';
      return `<div class="g-host g-stack"${host}>${badge}${head}${opts.map((o) => `<div class="g-row">${o}</div>`).join('')}</div>`;
    }
    case 'check':
      return row('', `<span class="g-opt"><span class="g-cb${it.on ? ' on' : ''}"></span>${h(it.label)}${markHtml(doc, it)}</span>`);
    case 'button': {
      const attrs = it.to ? `data-go="${h(it.to)}"` : `data-say="${h(it.does ?? `${it.text} — ${t.noAction}`)}"`;
      const extra = it.to && it.does ? ` data-say="${h(it.does)}"` : '';
      return row('', `<button type="button" class="g-pb" ${attrs}${extra}>${it.icon ? icon(it.icon) : ''}${h(it.text)}</button>`);
    }
    case 'text':
      return row('', `<span class="g-cm">${lines(it.text)}</span>`);
    case 'skip':
      return '<div class="g-row g-skip"></div>';
    default:
      return '';
  }
}

function blocksHtml(blocks, t, notes, g, doc) {
  return (blocks ?? []).map((b) => {
    const frame = b.frame !== false;
    const title = b.title ? `<h4>${h(b.title)}</h4>` : '';
    // Rows are absolutely laid out (SAP's fixed columns), so they give the
    // block no width of their own: size it from the widest row (+ margins).
    const width = Math.max(textPx(b.title) + 30, ...b.items.map((it) => itemRight(it, g))) + 46;
    return `<div class="g-blk${frame ? '' : ' nf'}" style="min-width:${width}px">${title}`
      + `${b.items.map((it) => itemHtml(it, t, notes, g, doc)).join('')}</div>`;
  }).join('');
}

function cellValue(row, cols, i) {
  if (Array.isArray(row)) return row[i];
  const c = cols[i];
  if (Object.hasOwn(row, c.name ?? c.label)) return row[c.name ?? c.label];
  return Object.hasOwn(row, c.label) ? row[c.label] : undefined;
}

function cellHtml(v, c, totals, doc) {
  const m = isObj(v) ? v : null;
  if (m) v = m.value;
  const cls = ['g-c'];
  if (c.key) cls.push('k');
  if (c.color) cls.push(`c-${c.color}`);
  if (c.type === 'num') cls.push('n');
  if (c.type === 'icon' || c.type === 'check') cls.push('m');
  if ((m && m.edit !== undefined ? m.edit : c.edit) && !totals) cls.push('e');
  let inner;
  if (v === undefined || v === null || v === '') inner = '';
  else if (c.type === 'icon' && Object.hasOwn(LEDS, v)) inner = icon(LEDS[v]);
  else if (c.type === 'check') inner = `<span class="g-cb${v === true || v === 'X' || v === 'x' ? ' on' : ''}"></span>`;
  else inner = h(v);
  if (totals && inner && c.type === 'num') inner = `<em>▪</em> ${inner}`;
  if (m) inner += markHtml(doc, m);
  const say = !totals && c.does && inner ? ` data-say="${h(c.does)}"` : '';
  if (say) cls.push('hs');
  return `<td class="${cls.join(' ')}"${say}>${inner}</td>`;
}

function gridHtml(g, t, notes, doc) {
  if (!g) return '';
  if (Array.isArray(g)) return g.map((one) => `<div class="g-split">${gridHtml(one, t, notes, doc)}</div>`).join('');
  const tb = [];
  if (g.standard !== false) {
    const a = t.alv;
    const ib = (name, tip, dd = false) => `<span class="g-tb" title="${h(tip)}">${icon(name)}${dd ? '<b>▾</b>' : ''}</span>`;
    tb.push(ib('detail', a.detail), '<i class="g-sep"></i>', ib('sort-asc', a.sortA), ib('sort-desc', a.sortD),
      ib('find', a.find), ib('filter', a.filter, true), '<i class="g-sep"></i>', ib('sum', a.sum, true),
      ib('subtotal', a.subtot, true), '<i class="g-sep"></i>', ib('print', a.print), ib('export', a.export, true),
      '<i class="g-sep"></i>', ib('grid', a.layout, true), '<i class="g-sep"></i>', ib('info', a.info));
  }
  if (g.toolbar && g.toolbar.length) {
    if (tb.length) tb.push('<i class="g-sep"></i>');
    tb.push(...g.toolbar.map((b) => buttonHtml(b, t, notes, ' g-tbb')));
  }
  const sel = g.select !== false;
  const head = g.columns.map((c) => {
    const [host, badge] = notes.mark(c.label, c.note);
    const w = c.len ? ` style="min-width:${Math.max(18, c.len * 7 + 8)}px"` : '';
    return `<th class="g-host${c.type === 'num' ? ' n' : ''}"${host}${w}>${badge}${h(c.label)}</th>`;
  }).join('');
  const body = (g.rows ?? []).map((r, ri) => `<tr${ri % 2 ? ' class="z"' : ''}>${sel ? '<td class="g-sel"></td>' : ''}`
    + g.columns.map((c, i) => cellHtml(cellValue(r, g.columns, i), c, false, doc)).join('') + '</tr>').join('');
  const totals = g.totals
    ? `<tr class="g-tot">${sel ? '<td class="g-sel"></td>' : ''}${g.columns.map((c, i) => cellHtml(cellValue(g.totals, g.columns, i), c, true, doc)).join('')}</tr>`
    : '';
  const caption = g.title ? `<div class="g-gcap">${h(g.title)}</div>` : '';
  return `<div class="g-grid">${caption}${tb.length ? `<div class="g-gtb">${tb.join('')}</div>` : ''}`
    + `<div class="g-gsc${g.pinLast ? ' pin-last' : ''}"><table><thead><tr>${sel ? '<th class="g-sel">' + icon('grid', 'g-i g-si') + '</th>' : ''}${head}</tr></thead>`
    + `<tbody>${body}${totals}</tbody></table></div></div>`;
}

const SYS_ICONS = (t) => [
  `<span class="g-sb" title="${h(t.sys.enter)}">${icon('enter')}</span>`,
  '<span class="g-cmd"><b>▾</b></span><span class="g-sb g-dim">«</span>',
  `<span class="g-sb g-dim" title="${h(t.sys.save)}">${icon('save')}</span><i class="g-sep"></i>`,
  `<span class="g-sb" data-back title="${h(t.sys.back)}">${icon('back')}</span>`,
  `<span class="g-sb" data-back title="${h(t.sys.exit)}">${icon('exit')}</span>`,
  `<span class="g-sb" data-back title="${h(t.sys.cancel)}">${icon('cancel')}</span><i class="g-sep"></i>`,
  `<span class="g-sb g-dim" title="${h(t.sys.print)}">${icon('print')}</span>`,
  `<span class="g-sb g-dim" title="${h(t.sys.find)}">${icon('find')}</span><i class="g-sep"></i>`,
  `<span class="g-sb g-dim">${icon('page')}</span><span class="g-sb g-dim">${icon('page')}</span><i class="g-sep"></i>`,
  `<span class="g-sb">${icon('session')}</span><i class="g-sep"></i>`,
  `<span class="g-sb" title="${h(t.sys.help)}">${icon('help')}</span><span class="g-sb">${icon('layout')}</span>`,
].join('');

function messageHtml(m) {
  if (!m) return '<span class="g-msg"></span>';
  const name = { S: 'enter', W: 'warning', E: 'error', I: 'info' }[m.type];
  return `<span class="g-msg">${icon(name)}${h(m.text)}</span>`;
}

function windowHtml(s, idx, doc, t) {
  const notes = makeNotes(idx);
  const app = [];
  if (s.kind === 'selection') {
    const attrs = s.next ? `data-go="${h(s.next)}"` : `data-say="${h(`${t.execute} — ${t.noAction}`)}"`;
    app.push(`<button type="button" class="g-btn" title="${h(`${t.execute} (F8)`)}" data-key="F8" ${attrs}>${icon('execute')}</button>`);
  }
  app.push(...(s.toolbar ?? []).map((b) => buttonHtml(b, t, notes)));
  const header = s.header && s.header.length
    ? `<div class="g-hdr">${s.header.map((l) => `<div>${h(l)}</div>`).join('')}</div>` : '';
  const hint = s.hint ? `<div class="g-hint">${lines(s.hint)}</div>` : '';
  const body = `${header}${hint}${blocksHtml(s.blocks, t, notes, GEO.win, doc)}${gridHtml(s.grid, t, notes, doc)}`;
  const menu = (s.menu ?? t.menu[s.kind]).map((m) => `<span>${h(m)}</span>`).join('');
  const sysinfo = doc.system ? `▷ ${h(doc.system)} ▾ <i>|</i> INS` : 'INS';
  // The window's own "back" target is data-up, never data-back: the click handler
  // looks for the nearest [data-back], and every click inside the window would find it.
  const html = `<div class="g-win" data-id="${h(s.id)}"${s.back ? ` data-up="${h(s.back)}"` : ''}${idx ? ' hidden' : ''}>`
    + `<div class="g-menu"><span class="g-mi">${icon('page')}</span>${menu}<span class="g-ctl"><i>—</i><i>▢</i><i>✕</i></span></div>`
    + `<div class="g-sys">${SYS_ICONS(t)}</div>`
    + `<div class="g-ttl">${h(s.title ?? doc.title)}${s.tag ? tagChip(doc, s.tag) : ''}</div>`
    + `<div class="g-app">${app.join('')}</div>`
    + `<div class="g-body">${body}</div>`
    + `<div class="g-st">${messageHtml(s.message)}<span class="g-logo">SAP</span><span class="g-sys2">${sysinfo}</span></div>`
    + '</div>';
  return { html, notes: notes.list };
}

function popupHtml(s, idx, doc, t) {
  const notes = makeNotes(idx);
  const text = s.text && s.text.length
    ? `<div class="g-ptx">${s.icon ? icon(s.icon, 'g-i g-pic') : ''}<div>${s.text.map((l) => `<p>${lines(l)}</p>`).join('')}</div></div>` : '';
  const hint = s.hint ? `<div class="g-hint">${lines(s.hint)}</div>` : '';
  const body = `${text}${hint}${blocksHtml(s.blocks, t, notes, GEO.pop, doc)}${gridHtml(s.grid, t, notes, doc)}`;
  const buttons = (s.buttons && s.buttons.length ? s.buttons : [{ text: t.ok, icon: 'enter' }]).map((b) => {
    const [host, badge] = notes.mark(b.text ?? b.icon, b.note);
    const act = b.to ? `data-go="${h(b.to)}"` : 'data-close';
    const say = b.does ? ` data-say="${h(b.does)}"` : '';
    return `<button type="button" class="g-pbtn g-host"${host} ${act}${say}>${b.icon ? icon(b.icon) : ''}${b.text ? `<span>${h(b.text)}</span>` : ''}${badge}</button>`;
  }).join('');
  const html = `<div class="g-veil" data-id="${h(s.id)}"${s.over ? ` data-over="${h(s.over)}"` : ''} hidden>`
    + `<div class="g-pop" role="dialog" aria-label="${h(s.title ?? s.name)}">`
    + `<div class="g-pt"><span>${h(s.title ?? s.name)}${s.tag ? tagChip(doc, s.tag) : ''}</span><i data-close>✕</i></div>`
    + `<div class="g-pb2">${body}</div><div class="g-pop-f">${buttons}</div></div></div>`;
  return { html, notes: notes.list };
}

/**
 * The screen list. Without any `group` it is the flat list it always was. With groups, each run of
 * screens sharing a group becomes one branch: a header that opens the group's first screen, and the
 * screens indented under it. Only the branch holding the current screen is open (the page script).
 */
function tagChip(doc, text) {
  if (text === undefined) return '';
  const g = doc.tags.find((x) => x.text === text);
  return `<span class="sp-tag c-${g.color}"${g.about ? ` title="${h(g.about)}"` : ''}>${h(text)}</span>`;
}

function rosterHtml(doc, t) {
  if (!doc.roster) return '';
  const byId = new Map(doc.screens.map((s) => [s.id, s]));
  // Highlight key = the first screen of the target's group, so the chip stays lit on every screen of that program.
  const hl = (id) => {
    const g = byId.get(id).group;
    return g === undefined ? id : doc.screens.find((s) => s.group === g).id;
  };
  const chip = (it) => {
    const inner = `<b>${h(it.text)}</b>${it.sub ? `<small>${h(it.sub)}</small>` : ''}`;
    return it.go
      ? `<button type="button" class="sp-ri st-${it.state}" data-go="${h(it.go)}" data-jump data-hl="${h(hl(it.go))}">${inner}</button>`
      : `<span class="sp-ri st-${it.state}">${inner}</span>`;
  };
  const rows = [''];
  for (const sec of doc.roster) {
    if (sec.newLine && rows[0]) rows.push('');
    rows[rows.length - 1] += `<div class="sp-rs"><span class="sp-rl">${h(sec.label)}</span>${sec.items.map(chip).join('')}</div>`;
  }
  return `<nav class="sp-roster${doc.edition ? ` ed-${doc.edition.color}` : ''}" aria-label="${h(t.roster)}">`
    + (rows.length === 1 ? rows[0] : rows.map((row) => `<div class="sp-rline">${row}</div>`).join('')) + '</nav>';
}

function tocHtml(doc, t) {
  // A screen inside a group repeats its chip only when it differs from the group's (first screen's) tag.
  const item = (s, i, sub, groupTag) => `<button type="button" class="sp-scr${sub ? ' sub' : ''}${i ? '' : ' cur'}" data-go="${h(s.id)}" data-jump>`
    + `<span class="k">${h(t.kinds[s.kind])}</span><span>${i + 1}. ${h(s.name)}${s.tag !== groupTag ? tagChip(doc, s.tag) : ''}</span></button>`;
  if (!doc.screens.some((s) => s.group !== undefined)) return doc.screens.map((s, i) => item(s, i, false)).join('');
  let out = '';
  for (let i = 0; i < doc.screens.length;) {
    const g = doc.screens[i].group;
    if (g === undefined) { out += item(doc.screens[i], i, false); i += 1; continue; }
    let kids = '';
    const first = doc.screens[i];
    for (; i < doc.screens.length && doc.screens[i].group === g; i += 1) kids += item(doc.screens[i], i, true, first.tag);
    out += `<div class="sp-grp"><button type="button" class="sp-gh" data-go="${h(first.id)}" data-jump aria-expanded="false">`
      + `<span class="tw" aria-hidden="true">▸</span><span class="gt">${h(g)}</span>${tagChip(doc, first.tag)}</button><div class="sp-gk">${kids}</div></div>`;
  }
  return out;
}

function legendHtml(doc) {
  if (!doc.tags || !doc.tags.some((g) => g.about)) return '';
  return `<div class="sp-legend">${doc.tags.map((g) => `<span>${tagChip(doc, g.text)}${g.about ? `<small>${h(g.about)}</small>` : ''}</span>`).join('')}</div>`;
}

function panelHtml(doc, s, idx, notes, t) {
  const items = notes.map((n) => `<li data-mk="${n.key}"><span class="nb">${n.n}</span><span><b>${h(n.label)}</b> ${lines(n.note)}</span></li>`).join('');
  return `<div class="sp-desc" data-for="${h(s.id)}"${idx ? ' hidden' : ''}>`
    + `${s.group !== undefined ? `<p class="sp-gn">${h(s.group)}</p>` : ''}<h3>${h(s.name)}</h3><p class="sp-sub">${h(t.kinds[s.kind])}${s.title ? ` · ${h(s.title)}` : ''}</p>`
    + `${s.about ? `<p>${lines(s.about)}</p>` : ''}${items ? `<ol class="sp-notes">${items}</ol>` : ''}</div>`;
}

const CSS = `
[hidden]{display:none!important}
html,body{height:100%}
body{display:flex;flex-direction:column;background:#eef1f4;color:#1f2933;font:14px/1.5 "Malgun Gothic","맑은 고딕","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;word-break:keep-all;overflow-wrap:anywhere}
button{font:inherit}
.sp-defs{position:absolute;width:0;height:0;overflow:hidden}
.sp-bar{display:flex;align-items:center;justify-content:space-between;gap:8px 16px;flex-wrap:wrap;background:#1f2d3a;color:#eef3f8;padding:8px 16px}
.sp-brand{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;min-width:0}
.sp-brand b{font-size:15.5px}
.sp-brand span{font-size:12px;color:#b5c3d1}
.sp-ed+span{font-size:15px;font-weight:700;color:#fff}
.sp-brand .sp-ed{align-self:center;font:700 14px/1.6 system-ui,sans-serif;color:#fff;padding:1px 12px;border-radius:5px}
.sp-ed.c-gray{background:#5f6b78}.sp-ed.c-blue{background:#2f6db5}.sp-ed.c-green{background:#216d3d}.sp-ed.c-orange{background:#934900}.sp-ed.c-purple{background:#7445a6}
.sp-bar.ed-gray{border-bottom:4px solid #5f6b78}.sp-bar.ed-blue{border-bottom:4px solid #2f6db5}.sp-bar.ed-green{border-bottom:4px solid #216d3d}.sp-bar.ed-orange{border-bottom:4px solid #934900}.sp-bar.ed-purple{border-bottom:4px solid #7445a6}
.sp-tools{display:flex;align-items:center;gap:12px;font-size:12.5px}
.sp-draft{background:#f4c52a;color:#3a2c00;font-weight:700;border-radius:4px;padding:1px 8px}
.sp-tools label{display:inline-flex;gap:5px;align-items:center;cursor:pointer;color:#c9d5e0}
.sp-roster{flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:6px 22px;padding:7px 16px;background:#f7f9fb;border-bottom:1px solid #d6dde4;--ed:#2f6db5}
.sp-roster.ed-gray{--ed:#5f6b78}.sp-roster.ed-green{--ed:#216d3d}.sp-roster.ed-orange{--ed:#934900}.sp-roster.ed-purple{--ed:#7445a6}
.sp-rline{display:flex;flex:1 0 100%;min-width:0;flex-wrap:wrap;align-items:center;gap:inherit}
.sp-rs{display:flex;flex-wrap:wrap;align-items:center;gap:5px}
.sp-rl{font-size:12px;font-weight:700;color:#52606d;margin-right:3px}
.sp-ri{display:inline-flex;align-items:baseline;gap:6px;padding:2px 9px;border-radius:6px;border:1.5px solid transparent;background:#fff;color:#1f2933;font:inherit;font-size:13px;line-height:1.5}
.sp-ri b{font-weight:600}
.sp-ri small{font-size:11.5px;color:#66737f}
.sp-ri.st-use{border-color:var(--ed)}
.sp-ri.st-opt{border-color:var(--ed);border-style:dashed}
.sp-ri.st-ext{background:#e9edf1;border-color:#9aa5b1}
.sp-ri.st-off{background:transparent;border:1.5px dotted #94a1af;color:#5f6b78}
.sp-ri.st-off b{text-decoration:line-through;font-weight:400}
.sp-ri.st-off small{color:#5f6b78}
button.sp-ri{cursor:pointer}
button.sp-ri:hover{box-shadow:0 0 0 1px var(--ed)}
.sp-ri.on{background:var(--ed);color:#fff}
.sp-ri.on::before{content:"▶";font-size:10px}
.sp-ri.on small{color:#fff}
.sp-ri.st-opt.on{border-color:#fff;outline:1px solid var(--ed)}
.sp-wrap{flex:1;min-height:0;display:grid;grid-template-columns:320px minmax(0,1fr)}
.sp-panel{min-height:0;overflow:hidden;background:#fff;border-right:1px solid #d6dde4;display:flex;flex-direction:column}
/* The screen list scrolls on its own so a long list never pushes the explanation below the fold. */
.sp-toc{position:relative;flex:0 1 auto;max-height:34vh;overflow:auto;padding:10px 10px 6px;border-bottom:1px solid #e3e8ed}
.sp-toc h2,.sp-now h2{font-size:11.5px;letter-spacing:.06em;color:#66737f;margin:2px 8px 6px}
.sp-scr{all:unset;box-sizing:border-box;display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;align-items:center;width:100%;padding:4px 8px;border-radius:6px;cursor:pointer;font-size:13px;line-height:1.35}
.sp-scr:hover{background:#eef3f8}
.sp-gh{all:unset;box-sizing:border-box;display:flex;gap:6px;align-items:center;width:100%;padding:5px 8px;border-radius:6px;cursor:pointer;font-size:13px;font-weight:700;color:#1f3b57}
.sp-gh:hover{background:#eef3f8}
.sp-gh .tw{display:inline-block;width:12px;color:#66737f;transition:transform .12s}
.sp-grp.open>.sp-gh .tw{transform:rotate(90deg)}
.sp-grp:not(.open)>.sp-gk{display:none}
.sp-scr.sub{padding-left:26px}
.sp-gh .gt{flex:1 1 auto;min-width:0}
.sp-tag{display:inline-block;flex:none;margin-left:6px;padding:0 6px;border-radius:4px;font:600 11px/1.7 system-ui,sans-serif;vertical-align:1px;white-space:nowrap}
.g-ttl .sp-tag,.g-pt .sp-tag{margin-left:10px;font-size:11.5px;font-style:normal;vertical-align:2px}
/* On the SAP title bar a pale chip disappears: fill it, and keep the neutral one as an outline. */
.g-ttl .sp-tag.c-blue,.g-pt .sp-tag.c-blue{background:#2f6db5;color:#fff}
.g-ttl .sp-tag.c-green,.g-pt .sp-tag.c-green{background:#216d3d;color:#fff}
.g-ttl .sp-tag.c-orange,.g-pt .sp-tag.c-orange{background:#934900;color:#fff}
.g-ttl .sp-tag.c-purple,.g-pt .sp-tag.c-purple{background:#7445a6;color:#fff}
.g-ttl .sp-tag.c-gray,.g-pt .sp-tag.c-gray{background:#fff;color:#4a5663;box-shadow:inset 0 0 0 1px #9aa5b1}
.sp-hint{margin-left:6px;font:italic 11.5px/1.5 system-ui,sans-serif;color:#4f6275;white-space:nowrap}
.g-ann{position:absolute;top:0;display:flex;align-items:center;height:100%;white-space:nowrap}
.g-ann .sp-tag:first-child{margin-left:0}
.g-hint{margin:0 0 8px;padding:4px 10px;border-left:3px solid #8aa4c0;background:#f3f6fa;font:12.5px/1.5 system-ui,sans-serif;color:#2f4357;width:fit-content;max-width:100%}
.sp-tag.c-gray{background:#e6e9ed;color:#3d4852}
.sp-tag.c-blue{background:#dbe8fb;color:#1d4f91}
.sp-tag.c-green{background:#d9f0e0;color:#1d6b38}
.sp-tag.c-orange{background:#fde5cc;color:#8a4a0b}
.sp-tag.c-purple{background:#ece1f7;color:#5b2d8a}
.sp-legend{display:grid;gap:3px;margin-bottom:8px;color:#3d4852}
.sp-legend span{display:flex;align-items:baseline;gap:6px}
.sp-legend .sp-tag{margin:0}
.sp-gh:focus-visible{outline:2px solid #2f6db5;outline-offset:2px}
.sp-gn{margin:0 0 1px;font-size:12px;font-weight:700;color:#24507f}
.sp-scr.cur{background:#dce8f5;font-weight:700}
.sp-scr .k{font:11px/1.7 Consolas,monospace;background:#e4ecf5;color:#24507f;border-radius:4px;padding:0 6px;font-weight:400}
.sp-scr:focus-visible,.sp-tools input:focus-visible{outline:2px solid #2f6db5;outline-offset:2px}
.sp-now{padding:12px 18px 14px;flex:1 1 0;min-height:0;overflow:auto}
.sp-desc h3{font-size:17px;margin:0 0 2px}
.sp-sub{margin:0 0 8px;font-size:12px;color:#66737f}
.sp-desc p{margin:0 0 8px;font-size:13.5px}
.sp-notes{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:3px}
.sp-notes li{display:grid;grid-template-columns:22px minmax(0,1fr);gap:7px;padding:5px 6px;border-radius:6px;font-size:13.5px;line-height:1.5}
.sp-notes li:hover{background:#fff5c4}
.sp-notes .nb{width:20px;height:20px;border-radius:50%;background:#c62828;color:#fff;font:700 11.5px/20px system-ui,sans-serif;text-align:center;margin-top:1px}
.sp-keys{padding:10px 18px 14px;border-top:1px solid #e3e8ed;font-size:12px;color:#66737f}
.sp-stage{position:relative;min-width:0;min-height:0;background:#c5cfd9;padding:12px;display:flex}
.sp-toast{position:absolute;left:50%;top:18px;transform:translateX(-50%);background:rgba(25,35,45,.92);color:#fff;padding:7px 15px;border-radius:999px;font-size:13px;z-index:9;max-width:90%}
.sp-nonums .g-mk{display:none}
.sk-footer{margin:0;background:#fff}
.sp-roster~.sk-footer{display:flex;align-items:center;flex-wrap:wrap;gap:0 22px;padding-block:5px}
.sp-roster+.sp-wrap .sp-toc{max-height:40vh}
.sp-roster+.sp-wrap .sp-gh{gap:4px;padding:3px 4px}
.sp-roster+.sp-wrap .sp-gh .sp-tag{margin-left:0}
.sp-roster+.sp-wrap .sp-scr,.sp-roster+.sp-wrap .sp-notes li{padding-block:3px}
.sp-roster+.sp-wrap .sp-keys{padding-block:7px}
/* ---- SAP GUI (Blue Crystal, default blue) */
.g-win{--gf:"Malgun Gothic","맑은 고딕",Tahoma,Arial,sans-serif;flex:1;min-width:0;display:flex;flex-direction:column;background:#e9f0f7;border:1px solid #7f9bbb;box-shadow:0 2px 14px rgba(20,40,70,.25);font:12.5px/1.4 var(--gf);color:#151515;overflow:hidden}
.g-i{width:16px;height:16px;flex:none;vertical-align:middle}
.g-menu{position:relative;display:flex;align-items:center;gap:16px;height:26px;padding:0 10px;background:linear-gradient(#fbfdff,#eef4fa);border-bottom:1px solid #d3dfeb}
.g-menu span{white-space:nowrap}
.g-mi .g-i{width:14px;height:14px}
.g-ctl{position:absolute;right:6px;top:0;display:flex;gap:2px;background:linear-gradient(#3d78bd,#245b9b);border-radius:0 0 6px 6px;padding:2px 8px;color:#fff;font-size:10px}
.g-ctl i{font-style:normal;width:16px;text-align:center}
.g-sys{display:flex;align-items:center;gap:3px;height:32px;padding:0 8px;background:linear-gradient(#f6f9fc,#e9f0f7);border-bottom:1px solid #c9d7e5}
.g-sb{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:3px;cursor:default;color:#5d6b79}
.g-sb[data-back]{cursor:pointer}
.g-sb[data-back]:hover{background:#d8e6f4}
.g-dim{opacity:.45}
.g-cmd{position:relative;display:inline-block;width:134px;height:20px;background:#fff;border:1px solid #9fb3c8;margin:0 2px}
.g-cmd b{position:absolute;right:3px;top:1px;font-size:10px;color:#556;font-weight:400}
.g-sep{display:inline-block;width:1px;height:18px;background:#c3d1df;margin:0 4px}
.g-ttl{padding:6px 16px 4px;background:linear-gradient(#e4edf6,#d7e4f1);font:italic 700 16px/1.4 var(--gf);color:#14324f}
.g-app{display:flex;align-items:center;gap:4px;min-height:32px;padding:3px 10px 4px;background:#d7e4f1;border-bottom:1px solid #b8cadd}
.g-btn{position:relative;display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 6px;background:transparent;border:1px solid transparent;border-radius:3px;cursor:pointer;color:#151515;font:12.5px var(--gf)}
.g-btn:hover{background:#eaf2fa;border-color:#9fb6ce}
.g-body{flex:1;min-height:0;overflow:auto;padding:8px 6px 16px;background:linear-gradient(170deg,#eef4fa 0%,#e6eef7 60%,#dde8f3 100%)}
.g-hdr{margin:4px 10px 8px;font-size:12.5px;color:#14324f}
.g-blk{position:relative;box-sizing:border-box;width:880px;max-width:none;margin:6px 10px 10px;padding:8px 0 6px;border:1px solid #a5bbd2;background:rgba(255,255,255,.35)}
.g-pop .g-blk{width:auto}
.g-blk.nf{border-color:transparent;background:transparent}
.g-blk h4{margin:-8px 0 6px;padding:2px 8px;font:12px/18px var(--gf);color:#14324f;background:#d4e1ee;border-bottom:1px solid #a5bbd2}
.g-row{position:relative;height:22px;margin:0 16px 0 26px}
.g-stack .g-row{margin:0}
.g-stack{position:relative;margin:0 16px 0 26px}
.g-skip{height:12px}
.g-lab{position:absolute;left:0;top:2px;height:18px;line-height:18px;border-bottom:1px solid #c5d4e3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g-in{position:absolute;top:1px;height:19px;line-height:17px;padding:0 3px;background:#fff;border:1px solid #87a2bf;white-space:nowrap;overflow:hidden;font-family:Consolas,"Malgun Gothic",monospace;font-size:12px}
.g-in.g-ro{background:#eef3f8;border-color:#c3d2e1;color:#333}
.g-req{width:10px;height:10px;vertical-align:-1px}
.g-dd b{position:absolute;right:3px;top:0;font-weight:400;color:#556}
.g-to{position:absolute;top:2px;line-height:18px}
.g-mb{position:absolute;top:1px;display:inline-grid;place-items:center;width:22px;height:20px;background:linear-gradient(#fbf3d4,#f1dc8a);border:1px solid #b8901d;border-radius:2px}
.g-opts{position:absolute;top:2px;display:flex;gap:26px}
.g-opt{display:inline-flex;align-items:center;gap:6px;height:20px;white-space:nowrap}
.g-opt.muted{color:#697989}
.g-opt.muted .g-rb{opacity:.45}
.g-opt.muted .sp-hint{color:#26496c;font-style:normal;font-weight:600}
.g-row>.g-opt{position:absolute;left:0;top:1px}
.g-rb{width:13px;height:13px;border-radius:50%;background:#fff;border:1px solid #5d7ea3;display:inline-block;position:relative}
.g-rb.on::after{content:"";position:absolute;inset:3px;border-radius:50%;background:#1f4f86}
.g-cb{width:13px;height:13px;background:#fff;border:1px solid #5d7ea3;display:inline-block;position:relative;vertical-align:middle}
.g-cb.on::after{content:"✓";position:absolute;left:1px;top:-3px;font:700 12px/1 Arial,sans-serif;color:#1f4f86}
.g-cm{position:absolute;left:0;top:2px;line-height:18px;white-space:nowrap}
.g-pb{position:absolute;left:0;top:0;height:21px;display:inline-flex;align-items:center;gap:5px;padding:0 10px;background:linear-gradient(#fdfeff,#e2ebf5);border:1px solid #8ea8c3;border-radius:3px;cursor:pointer;font:12.5px var(--gf)}
.g-pb:hover{border-color:#4f7bab}
.g-grid{margin:4px 10px 10px;display:inline-block;max-width:calc(100% - 20px);vertical-align:top}
.g-split+.g-split{border-top:4px solid #b8cadd;padding-top:4px}
.g-gcap{padding:3px 8px;background:#d4e1ee;border:1px solid #b5c7da;border-bottom:0;font-weight:700;color:#14324f}
.g-gtb{display:flex;align-items:center;flex-wrap:wrap;gap:2px;padding:3px 4px;background:linear-gradient(#f7fafd,#e3ecf5);border:1px solid #b5c7da;border-bottom:0}
.g-tb{display:inline-flex;align-items:center;height:22px;padding:0 3px;border-radius:3px}
.g-tb b{font-size:9px;font-weight:400;color:#556;margin-left:1px}
.g-tbb{height:22px}
.g-gsc{overflow:auto;border:1px solid #b5c7da;background:#fff}
.g-grid table{border-collapse:collapse;font:12px/1.3 var(--gf)}
.g-grid th{position:relative;height:20px;padding:1px 6px;background:linear-gradient(#f3f7fb,#dde7f1);border:1px solid #b9cadb;font-weight:400;text-align:left;white-space:nowrap;color:#152a40}
.g-grid th.n{text-align:right}
.g-grid td{height:19px;padding:0 6px;border:1px solid #d3dee9;white-space:nowrap;background:#fff}
.pin-last :is(th,td):last-child{position:sticky;right:0;z-index:1;box-shadow:-2px 0 #9cbbd7}
.pin-last td:last-child{white-space:normal;min-width:164px;max-width:240px;padding:2px 4px}
.pin-last td.m:has(.sp-hint){text-align:left}
.pin-last .sp-hint{font-style:normal;margin-left:4px}
@media(max-width:1490px){.pin-last :is(th,td):not(:last-child){padding-inline:2px}}
.g-grid tr.z td{background:#f2f7fc}
.g-grid td.k{background:#cfe0f2}
.g-grid tr.z td.k{background:#c4d8ee}
.g-grid td.n{text-align:right;font-family:Consolas,"Malgun Gothic",monospace}
.g-grid td.m{text-align:center}
.g-grid td.e{background:#fff;box-shadow:inset 0 0 0 1px #87a2bf}
.g-grid td.c-red{background:#f7a8a0}.g-grid td.c-green{background:#b8e2b4}.g-grid td.c-yellow{background:#fff4a8}.g-grid td.c-orange{background:#fbd3a3}.g-grid td.c-blue{background:#cfe0f2}
.g-grid td.hs{color:#1a4f8b;text-decoration:underline;cursor:pointer}
.g-grid .g-sel{width:14px;padding:0;background:#e3ebf3!important;border-color:#c3d2e1}
.g-si{width:12px;height:12px;opacity:.6}
.g-grid tr.g-tot td{background:#fff36b!important;font-weight:700}
.g-grid tr.g-tot td em{font-style:normal;color:#7a6a00}
.g-st{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;height:26px;padding:0 10px;background:linear-gradient(#eef4fa,#dfe9f3);border-top:1px solid #b8cadd;font-size:12px}
.g-msg{display:inline-flex;align-items:center;gap:6px;min-width:0;white-space:nowrap;overflow:hidden}
.g-logo{font:italic 900 12px/16px Arial,sans-serif;color:#fff;background:linear-gradient(135deg,#1f73c6,#0b4f9c);padding:0 7px;clip-path:polygon(0 0,100% 0,82% 100%,0 100%)}
.g-sys2{justify-self:end;color:#30475e;white-space:nowrap}
.g-sys2 i{font-style:normal;color:#9fb3c8;margin:0 4px}
.g-host{position:relative}
.g-mk{position:absolute;left:-23px;top:1px;z-index:2;width:18px;height:18px;border-radius:50%;background:#c62828;color:#fff;font:700 10.5px/18px system-ui,sans-serif;font-style:normal;text-align:center;box-shadow:0 0 0 2px #fff}
.g-btn .g-mk,.g-pbtn .g-mk{left:auto;right:-11px;top:-12px;width:16px;height:16px;font-size:10px;line-height:16px}
.g-btn[data-mk-host],.g-pbtn[data-mk-host]{margin-right:9px}
.g-win.under .g-mk{visibility:hidden}
.g-grid th .g-mk{position:static;display:inline-block;margin-right:4px;vertical-align:1px;box-shadow:none}
.g-host.hot{outline:3px solid #e3262f;outline-offset:1px;border-radius:2px}
.g-veil{position:absolute;inset:12px;display:grid;place-items:center;background:rgba(20,45,75,.16);z-index:5}
.g-pop{min-width:340px;max-width:min(860px,94%);max-height:90%;display:flex;flex-direction:column;background:#eef4fa;border:1px solid #5d7ea3;box-shadow:0 10px 30px rgba(10,30,60,.35);font:12.5px/1.4 "Malgun Gothic","맑은 고딕",Tahoma,Arial,sans-serif}
.g-pt{display:flex;justify-content:space-between;align-items:center;padding:5px 10px;background:linear-gradient(#3d78bd,#245b9b);color:#fff;font-weight:700}
.g-pt i{font-style:normal;cursor:pointer;padding:0 4px}
.g-pb2{padding:12px 6px 8px;overflow:auto}
.g-ptx{display:flex;gap:12px;align-items:flex-start;padding:4px 14px 8px}
.g-ptx p{margin:0 0 4px}
.g-pic{width:30px;height:30px}
.g-pop-f{display:flex;justify-content:flex-end;gap:6px;padding:8px 10px;border-top:1px solid #c3d2e1;background:#e2ebf4}
.g-pbtn{position:relative;display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 10px;background:linear-gradient(#fdfeff,#e2ebf5);border:1px solid #8ea8c3;border-radius:3px;cursor:pointer;font:12.5px "Malgun Gothic",Tahoma,Arial,sans-serif}
.g-pbtn:hover{border-color:#4f7bab}
@media (max-width:980px){
  body{height:auto}
  .sp-wrap{grid-template-columns:minmax(0,1fr)}
  .sp-panel{border-right:0;border-bottom:1px solid #d6dde4;overflow:visible}
  .sp-now{overflow:visible}
  .sp-stage{min-height:620px}
}
@media print{.sp-stage{background:#fff}.g-win{box-shadow:none}}
`;

const SCRIPT = `(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const wins=$$('.g-win'),veils=$$('.g-veil'),toast=$('.sp-toast');
const veilOf=id=>veils.find(v=>v.dataset.id===id);
let cur=wins.length?wins[0].dataset.id:null,pop=null,hist=[],tt=0;
function paint(){
 wins.forEach(w=>{w.hidden=w.dataset.id!==cur;w.classList.toggle('under',!!pop);});
 veils.forEach(v=>{v.hidden=v.dataset.id!==pop;});
 const on=pop||cur;
 $$('.sp-grp').forEach(g=>{const o=!!g.querySelector('.sp-scr[data-go="'+on+'"]');g.classList.toggle('open',o);g.firstElementChild.setAttribute('aria-expanded',String(o));});
 $$('.sp-scr').forEach(b=>{const c=b.dataset.go===on;b.classList.toggle('cur',c);if(c){const t=b.closest('.sp-toc');if(b.offsetTop<t.scrollTop||b.offsetTop+b.offsetHeight>t.scrollTop+t.clientHeight)t.scrollTop=b.offsetTop-t.clientHeight/3;}});
 $$('.sp-desc').forEach(d=>{d.hidden=d.dataset.for!==on;});
 const gs=$('.sp-scr[data-go="'+on+'"]'),gh=gs&&gs.closest('.sp-grp'),key=gh?gh.firstElementChild.dataset.go:on;
 $$('.sp-ri[data-hl]').forEach(r=>r.classList.toggle('on',r.dataset.hl===key));
}
function go(id,jump){
 if(!id)return;
 const v=veilOf(id);
 if(v){if(jump&&v.dataset.over&&v.dataset.over!==cur){hist=[];cur=v.dataset.over;}pop=id;}
 else{if(jump)hist=[];else if(cur&&cur!==id)hist.push(cur);cur=id;pop=null;}
 paint();
}
function back(){
 if(pop){pop=null;paint();return;}
 const w=wins.find(x=>x.dataset.id===cur);
 if(hist.length)cur=hist.pop();else if(w&&w.dataset.up)cur=w.dataset.up;
 paint();
}
function say(t){if(!toast||!t)return;toast.textContent=t;toast.hidden=false;clearTimeout(tt);tt=setTimeout(()=>{toast.hidden=true;},2800);}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-go],[data-back],[data-close],[data-say]');if(!el)return;
 if(el.hasAttribute('data-go'))go(el.dataset.go,el.hasAttribute('data-jump'));
 else if(el.hasAttribute('data-back'))back();
 else if(el.hasAttribute('data-close')){pop=null;paint();}
 if(el.hasAttribute('data-say'))say(el.dataset.say);
});
document.addEventListener('keydown',e=>{
 if(e.key==='F8'){const b=pop?null:$('.g-win:not([hidden]) [data-key="F8"]');if(b){e.preventDefault();b.click();}}
 else if(e.key==='F3'){e.preventDefault();back();}
 else if(e.key==='Escape'){if(pop){pop=null;paint();}else back();}
 else if(e.key==='Enter'&&pop){const b=$('.g-veil:not([hidden]) .g-pop-f button');if(b){e.preventDefault();b.click();}}
});
const nums=$('#spNums');if(nums)nums.addEventListener('change',()=>document.body.classList.toggle('sp-nonums',!nums.checked));
document.addEventListener('mouseover',e=>{
 const li=e.target.closest('[data-mk]');
 $$('.g-host.hot').forEach(x=>x.classList.remove('hot'));
 if(li){const x=$('[data-mk-host="'+li.dataset.mk+'"]');if(x)x.classList.add('hot');}
});
let start='';try{start=decodeURIComponent(location.hash.slice(1));}catch(_){}
if(start&&(wins.some(w=>w.dataset.id===start)||veilOf(start)))go(start,true);else paint();
})();`;

/** Read, validate and render. Throws on unreadable or invalid input. */
export function renderScreensHtml({ file, lang = 'en', draft = false, now = new Date() }) {
  let doc;
  try {
    doc = JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error(`${file}: not valid JSON (${error.message})`);
    throw new Error(`cannot read ${file}: ${error.code || error.message}`);
  }
  validateScreens(doc);
  const code = normalizeLang(lang);
  const t = UI[code];
  const parts = doc.screens.map((s, i) => (s.kind === 'popup' ? popupHtml(s, i, doc, t) : windowHtml(s, i, doc, t)));
  const toc = tocHtml(doc, t);
  const panels = doc.screens.map((s, i) => panelHtml(doc, s, i, parts[i].notes, t)).join('');
  // The page is meant to be mailed: show only the file name, never a folder path.
  const srcName = doc.source ? doc.source.split(/[\\/]/).filter(Boolean).pop() ?? '' : '';
  const sub = [doc.title, doc.tcode ? `T-code ${doc.tcode}` : '', srcName ? t.basis(srcName) : ''].filter(Boolean).join(' · ');
  const bodyHtml = `${symbolSheet()}`
    + `<header class="sp-bar${doc.edition ? ` ed-${doc.edition.color}` : ''}"><div class="sp-brand">`
    + (doc.edition ? `<span class="sp-ed c-${doc.edition.color}">${h(doc.edition.text)}</span>` : `<b>${h(doc.program)} ${h(t.preview)}</b>`)
    + `<span>${h(sub)}</span></div>`
    + `<div class="sp-tools">${draft ? `<span class="sp-draft" role="note">${h(t.draft)}</span>` : ''}`
    + `<label><input type="checkbox" id="spNums" checked> ${h(t.nums)}</label></div></header>`
    + rosterHtml(doc, t)
    + '<main class="sp-wrap"><aside class="sp-panel">'
    + `<nav class="sp-toc" aria-label="${h(t.screens)}"><h2>${h(t.screens)}</h2>${toc}</nav>`
    + `<section class="sp-now" aria-live="polite">${panels}</section>`
    + `<div class="sp-keys">${legendHtml(doc)}${h(t.keys)}<br>${h(t.approx)}</div></aside>`
    + `<section class="sp-stage">${parts.filter((p, i) => doc.screens[i].kind !== 'popup').map((p) => p.html).join('')}`
    + `${parts.filter((p, i) => doc.screens[i].kind === 'popup').map((p) => p.html).join('')}`
    + '<div class="sp-toast" role="status" hidden></div></section></main>';
  return renderPage({
    lang: code,
    title: doc.edition ? `${doc.edition.text} · ${doc.title} · ${doc.program}` : `${doc.program} — ${t.preview}`,
    css: CSS,
    bodyHtml,
    script: SCRIPT,
    sources: [file],
    now,
  });
}

// =============================================================
// CLI
// =============================================================

const USAGE = 'usage: node screens-to-html.mjs <screens.json> <out.html> [--lang <ko|en|ja>] [--draft] [--open]';

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await runCli({
    tool: 'screens-to-html',
    usage: USAGE,
    argv: process.argv.slice(2),
    accepts: ['draft'],
    render: (args) => renderScreensHtml({ file: args.input, lang: args.lang, draft: args.draft }),
  });
}
