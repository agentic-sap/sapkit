#!/usr/bin/env node
// test-hook-decisions.mjs — 안전 훅 4종의 **stdin→판정** 채록 시험.
//
// ───────────────────────────── 무엇을 지키는가 ──────────────────────────────
// 이 레포에는 훅의 **판정 로직**을 재는 시험이 없었다 — `test-hook-switch.mjs`는
// 설치·제거 메커니즘만 재고, 「어떤 페이로드에 어떤 판정이 나오는가」는 아무도 재지
// 않았다. 이 러너가 그 공백을 메꾼다: 훅을 자식 프로세스로 띄워 stdin에 PreToolUse
// JSON을 넣고 stdout 판정(JSON, 또는 무출력 = 허용)을 단언한다.
//
// 기대값은 **현행 훅의 실측 판정을 채록한 것**이고 러너 안에 하드코딩된다(외부 픽스처
// 파일 없음). 그래서 훅을 재구현해도 같은 러너가 그대로 회귀 기준이 된다 — 기대값이
// 깨지면 재구현이 판정을 옮긴 것이므로, 의도한 변경이면 여기서 함께 고쳐야 한다.
//
// 대상 4종 (PreToolUse에서 판정을 내는 훅):
//   block-forbidden-tables.mjs           fail CLOSED — deny / warn은 ask
//   tier-readonly-guard.mjs              fail CLOSED — tier 미해석도 deny
//   prefer-sqlquery-explicit-fields.mjs  fail OPEN   — 파싱 실패는 통과(비대칭이 설계) ·
//                                        ask 직전에만 wideReadGuard 스위치·tier를 읽는다(PRD·미해석은 항상 ask)
//   transport-validator.mjs              advisory    — additionalContext, 차단 없음
// 범위 밖: `offline-code-analysis.mjs`(PostToolUse · 검사기 번들 기동) ·
//          `syntax-checker.mjs`(PostToolUseFailure) · `install-hooks.mjs`(설치기).
//
// ─────────────────────────────── 격리 ──────────────────────────────────────
// 훅이 읽는 런타임 상태를 전부 임시 세계로 고정해 머신 상태와 무관하게 만든다.
//  · cwd = 임시 프로젝트 fixture. 두 fail-closed 훅은 cwd에서 위로 걸어 `.sapkit`을
//    찾으므로 **cwd가 곧 정책 입력**이다(fields 훅도 ask 직전에 같은 walk로 스위치를 읽는다). 모든 fixture의 `.sapkit`은 profile state를
//    최소 하나 갖는다(config.json ‖ sap.env ‖ active-profile.txt) — profile-resolve의
//    walk가 "state 있는 첫 후보"를 고르므로, state가 없으면 상위 조상(예: 실 사용자
//    홈)의 `.sapkit`을 집어 시험이 머신 의존이 된다.
//  · SAPKIT_HOME_DIR = 임시 프로파일 홈(tier-readonly-guard의 sap.env 출처).
//    HOME/USERPROFILE도 임시 홈으로 덮어 homedir() 폴백까지 막는다.
//  · stdin은 Node `child_process`로 직접 write한다 — PowerShell 파이프는 BOM을 붙여
//    모든 훅을 파싱 실패 경로로만 떨어뜨린다(= fail-closed만 측정되는 함정).
//
// 사용: node interactive/scripts/test-hook-decisions.mjs [--verbose]
// exit 0 통과 / 1 실패

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const INTERACTIVE = path.resolve(HERE, '..');
const HOOKS_DIR = path.join(INTERACTIVE, 'adapters', 'claude', 'hooks');

const HOOK = {
  tables: 'block-forbidden-tables.mjs',
  tier: 'tier-readonly-guard.mjs',
  fields: 'prefer-sqlquery-explicit-fields.mjs',
  transport: 'transport-validator.mjs',
};

const VERBOSE = process.argv.includes('--verbose');

for (const file of Object.values(HOOK)) {
  if (!fs.existsSync(path.join(HOOKS_DIR, file))) {
    console.error(`❌ 훅 부재: ${path.join(HOOKS_DIR, file)}`);
    process.exit(1);
  }
}

// ── 임시 세계 ───────────────────────────────────────────────────────────────
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'sapkit-hookdec-'));
process.on('exit', () => {
  try {
    fs.rmSync(ROOT, { recursive: true, force: true });
  } catch {
    /* OS에 맡긴다 */
  }
});

const mk = (p) => {
  fs.mkdirSync(p, { recursive: true });
  return p;
};

const FAKE_HOME = mk(path.join(ROOT, 'home'));
const PROFILE_HOME = mk(path.join(ROOT, 'sapkit-home'));
const MISSING_HOME = path.join(ROOT, 'sapkit-home-does-not-exist');

// 프로젝트 fixture: `<ROOT>/proj/<name>/.sapkit/<파일들>`.
// 파일 목록이 비면 안 된다 — profile state 없는 `.sapkit`은 상위 조상으로 새어나간다.
function project(name, files) {
  const dir = mk(path.join(ROOT, 'proj', name));
  const runtime = mk(path.join(dir, '.sapkit'));
  for (const [rel, text] of Object.entries(files)) fs.writeFileSync(path.join(runtime, rel), text, 'utf8');
  return dir;
}

const cfg = (profile) => `${JSON.stringify({ blocklistProfile: profile }, null, 2)}\n`;
const wideCfg = (value) => `${JSON.stringify({ wideReadGuard: value }, null, 2)}\n`;
const wideEnv = (...lines) => `# fixture — 접속 정보 아님\nSAP_URL=https://example.invalid\n${lines.join('\n')}\n`;
const sapEnv = (tier) => `# fixture — 접속 정보 아님\nSAP_URL=https://example.invalid\nSAP_TIER=${tier}\n`;

const FIX = {
  // block-forbidden-tables — 프로파일별
  minimal: project('bft-minimal', { 'config.json': cfg('minimal') }),
  standard: project('bft-standard', { 'config.json': cfg('standard') }),
  strict: project('bft-strict', { 'config.json': cfg('strict') }),
  custom: project('bft-custom', {
    'config.json': cfg('custom'),
    'blocklist-custom.txt': '# 사용자 전용 목록\nZMYSECRET\nZWILD_*\n',
  }),
  extend: project('bft-extend', {
    'config.json': cfg('minimal'),
    'blocklist-extend.txt': '# 사용자 추가\nMARA\nZPAYEE_PII\n',
  }),
  // config.json 없음 → 기본값 strict. sap.env는 walk를 level 0에 고정하기 위한 state.
  noconfig: project('bft-noconfig', { 'sap.env': sapEnv('dev') }),

  // 전부 조회 (D-184) — 셋업이 쓰는 sap.env 한 줄 `MCP_BLOCKLIST_PROFILE=off` · DEV/QA에서만.
  openDev: project('open-dev', { 'sap.env': wideEnv('SAP_TIER=DEV', 'MCP_BLOCKLIST_PROFILE=off'), 'config.json': cfg('standard') }),
  openPrd: project('open-prd', { 'sap.env': wideEnv('SAP_TIER=PRD', 'MCP_BLOCKLIST_PROFILE=off'), 'config.json': cfg('standard') }),
  openDisagree: project('open-disagree', { 'sap.env': wideEnv('SAP_TIER=DEV', 'MCP_BLOCKLIST_PROFILE=off', 'MCP_BLOCKLIST_PROFILE=standard'), 'config.json': cfg('standard') }),
  // 역순 — 서버의 「마지막이 이긴다」로 읽으면 off가 되므로, 훅이 그 규칙으로 바뀌면 여기서 갈린다.
  openDisagreeRev: project('open-disagree-rev', { 'sap.env': wideEnv('SAP_TIER=DEV', 'MCP_BLOCKLIST_PROFILE=standard', 'MCP_BLOCKLIST_PROFILE=off'), 'config.json': cfg('standard') }),
  openOddTier: project('open-odd-tier', { 'sap.env': wideEnv('SAP_TIER=SANDBOX', 'MCP_BLOCKLIST_PROFILE=off'), 'config.json': cfg('standard') }),
  openNoTier: project('open-no-tier', { 'sap.env': wideEnv('MCP_BLOCKLIST_PROFILE=off'), 'config.json': cfg('standard') }),
  // 서버는 `export ` (공백 하나)만 접두로 안다 — 탭이면 그 줄은 이 키가 아니다.
  openExportTab: project('open-export-tab', { 'sap.env': wideEnv('SAP_TIER=DEV', 'export\tMCP_BLOCKLIST_PROFILE=off'), 'config.json': cfg('standard') }),
  // 별칭 포인터인데 그 프로파일이 홈에 없음 → 로컬 sap.env(off · DEV)로 폴백하지 않는다.
  openGhost: project('open-ghost', { 'active-profile.txt': 'ghostopen\n', 'sap.env': wideEnv('SAP_TIER=DEV', 'MCP_BLOCKLIST_PROFILE=off'), 'config.json': cfg('standard') }),
  openExtend: project('open-extend', {
    'sap.env': wideEnv('SAP_TIER=QA', 'export MCP_BLOCKLIST_PROFILE="off"'),
    'blocklist-extend.txt': '# 사용자 추가\nZSECRET_*\n',
  }),
  // config.json의 `off` — tier가 DEV/QA일 때만. 그 밖에서는 strict로 떨어진다.
  cfgOffDev: project('cfg-off-dev', { 'sap.env': sapEnv('dev'), 'config.json': cfg('off') }),
  cfgOffPrd: project('cfg-off-prd', { 'sap.env': sapEnv('prd'), 'config.json': cfg('off') }),
  cfgOffNoTier: project('cfg-off-notier', { 'config.json': cfg('off') }),
  // 별칭 프로파일: 홈의 profiles/devopen/sap.env가 off · DEV (아래에서 홈에 만든다).
  openAlias: project('open-alias', { 'active-profile.txt': 'devopen\n' }),

  // tier-readonly-guard — alias 포인터별
  dev: project('tier-dev', { 'active-profile.txt': 'dev\n' }),
  qa: project('tier-qa', { 'active-profile.txt': 'qa\n' }),
  prd: project('tier-prd', { 'active-profile.txt': 'prd\n' }),
  weird: project('tier-weird', { 'active-profile.txt': 'weird\n' }),
  // 포인터도 sap.env도 없음 → tier 미해석. config.json은 level 0 고정용.
  notier: project('tier-notier', { 'config.json': cfg('strict') }),
  // 단일 프로파일(구 레이아웃) 폴백 — `<runtime>/sap.env`를 직접 읽는다.
  legacy: project('tier-legacy', { 'sap.env': sapEnv('dev') }),

  // prefer-sqlquery-explicit-fields — wideReadGuard 스위치 (config.json ‖ sap.env 조합)
  // 상태는 있으나 스위치 없음(가드 ON). config.json 없이 sap.env만.
  wideOn: project('wide-on', { 'sap.env': sapEnv('dev') }),
  // 단일 프로파일: sap.env + config.json이 둘 다 `.sapkit/`에 있다.
  wideDev: project('wide-dev', { 'sap.env': sapEnv('dev'), 'config.json': wideCfg('off') }),
  widePrd: project('wide-prd', { 'sap.env': sapEnv('prd'), 'config.json': wideCfg('off') }),
  wideBool: project('wide-bool', { 'sap.env': sapEnv('dev'), 'config.json': wideCfg(false) }),
  wideTypo: project('wide-typo', { 'sap.env': sapEnv('dev'), 'config.json': wideCfg('of') }),
  wideBroken: project('wide-broken', { 'sap.env': sapEnv('dev'), 'config.json': '{ not json' }),
  // 별칭 포인터: tier는 프로파일 홈의 sap.env, config.json은 런타임 디렉터리 쪽(프로파일에 없으면 폴백).
  wideAliasDev: project('wide-alias-dev', { 'active-profile.txt': 'dev\n', 'config.json': wideCfg('off') }),
  wideAliasQa: project('wide-alias-qa', { 'active-profile.txt': 'qa\n', 'config.json': wideCfg('off') }),
  wideAliasWeird: project('wide-alias-weird', { 'active-profile.txt': 'weird\n', 'config.json': wideCfg('off') }),
  // tier 줄 읽기 — 서버가 읽는 방식(export 접두 허용 · 중복 불일치는 미해석 · 인용부호 한 쌍만 벗김).
  wideExportPrd: project('wide-export-prd', { 'sap.env': wideEnv('SAP_TIER=DEV', 'export SAP_TIER=PRD'), 'config.json': wideCfg('off') }),
  wideExportPrdOnly: project('wide-export-prd-only', { 'sap.env': wideEnv('export SAP_TIER=PRD'), 'config.json': wideCfg('off') }),
  wideExportDevOnly: project('wide-export-dev-only', { 'sap.env': wideEnv('export SAP_TIER=DEV'), 'config.json': wideCfg('off') }),
  wideDoubleQuote: project('wide-double-quote', { 'sap.env': wideEnv('SAP_TIER="\'DEV\'"'), 'config.json': wideCfg('off') }),
  wideDisagree: project('wide-disagree', { 'sap.env': wideEnv('SAP_TIER=DEV', 'SAP_TIER=QA'), 'config.json': wideCfg('off') }),
  // 별칭 포인터인데 그 프로파일이 홈에 없음 → 로컬 sap.env(DEV)로 폴백하지 않는다.
  wideGhost: project('wide-ghost', { 'active-profile.txt': 'ghost\n', 'sap.env': sapEnv('dev'), 'config.json': wideCfg('off') }),
  // 별칭 dev + 로컬 sap.env DEV — 깨진 홈 처리가 빠지면 이 로컬 파일로 새어 allow가 된다.
  wideAliasDevLocal: project('wide-alias-dev-local', { 'active-profile.txt': 'dev\n', 'sap.env': sapEnv('dev'), 'config.json': wideCfg('off') }),
  // tier 출처 없음: config.json만(포인터도 sap.env도 없다).
  wideNoTier: project('wide-notier', { 'config.json': wideCfg('off') }),

  // 런타임 상태를 읽지 않는 경로용 중립 cwd (transport-validator · fields의 stdin 실패 2건)
  neutral: mk(path.join(ROOT, 'neutral')),
};

for (const [alias, tier] of [['dev', 'dev'], ['qa', 'QA'], ['prd', 'prd'], ['weird', 'SANDBOX']]) {
  const dir = mk(path.join(PROFILE_HOME, 'profiles', alias));
  fs.writeFileSync(path.join(dir, 'sap.env'), sapEnv(tier), 'utf8');
}
fs.writeFileSync(
  path.join(mk(path.join(PROFILE_HOME, 'profiles', 'devopen')), 'sap.env'),
  wideEnv('SAP_TIER=DEV', 'MCP_BLOCKLIST_PROFILE=off'),
  'utf8',
);

// ── 실행 ────────────────────────────────────────────────────────────────────
const T = (name) => `mcp__plugin_sapkit_sap__${name}`;

function payload(tool, input) {
  return JSON.stringify({
    session_id: 'hook-decisions-test',
    hook_event_name: 'PreToolUse',
    tool_name: tool,
    tool_input: input ?? {},
  });
}

function runHook(hookFile, { cwd, raw, env }) {
  const childEnv = {
    ...process.env,
    HOME: FAKE_HOME,
    USERPROFILE: FAKE_HOME,
    SAPKIT_HOME_DIR: PROFILE_HOME,
    ...(env ?? {}),
  };
  const r = spawnSync(process.execPath, [path.join(HOOKS_DIR, hookFile)], {
    cwd,
    input: raw,
    encoding: 'utf8',
    env: childEnv,
    timeout: 30000,
  });
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

// 판정 어휘: allow(무출력) · deny · ask · advise(additionalContext) ·
// silent(continue+suppressOutput) · unparseable/other(계약 위반).
function decisionOf(stdout) {
  const text = stdout.trim();
  if (text === '') return { decision: 'allow', reason: '', event: null };
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    return { decision: 'unparseable', reason: text.slice(0, 200), event: null };
  }
  const h = obj.hookSpecificOutput ?? {};
  const event = h.hookEventName ?? null;
  if (typeof h.permissionDecision === 'string') {
    return { decision: h.permissionDecision, reason: String(h.permissionDecisionReason ?? ''), event };
  }
  if (typeof h.additionalContext === 'string') {
    return { decision: 'advise', reason: h.additionalContext, event };
  }
  if (obj.continue === true && obj.suppressOutput === true) return { decision: 'silent', reason: '', event };
  return { decision: 'other', reason: text.slice(0, 200), event };
}

// ── 채록 = 기대값 (현행 훅 실측) ────────────────────────────────────────────
// c(hook, 이름, cwd, tool, input, expect, includes) — includes는 판정 이유에
// 반드시 들어 있어야 하는 문자열. raw/env는 특수 케이스용 덮어쓰기.
const CASES = [
  // ══ block-forbidden-tables — 직격 테이블 ══
  { hook: 'tables', name: '직격 BNKA (minimal) → deny', cwd: FIX.minimal, tool: T('GetTableContents'), input: { table_name: 'BNKA' }, expect: 'deny', includes: ['BNKA', 'profile: minimal', 'row extraction denied'] },
  { hook: 'tables', name: '직격 PA0008 급여 (minimal) → deny', cwd: FIX.minimal, tool: T('GetTableContents'), input: { table_name: 'PA0008' }, expect: 'deny', includes: ['PA0008'] },
  { hook: 'tables', name: '직격 USR02 암호해시 (minimal) → deny', cwd: FIX.minimal, tool: T('GetTableContents'), input: { table_name: 'USR02' }, expect: 'deny', includes: ['USR02'] },
  { hook: 'tables', name: '소문자 입력도 정규화되어 deny (usr02)', cwd: FIX.minimal, tool: T('GetTableContents'), input: { table_name: 'usr02' }, expect: 'deny', includes: ['USR02'] },
  { hook: 'tables', name: '패턴 A### 매치 (A123) → deny', cwd: FIX.minimal, tool: T('GetTableContents'), input: { table_name: 'A123' }, expect: 'deny', includes: ['A123'] },
  { hook: 'tables', name: '패턴 경계 (A12 — 자릿수 부족) → allow', cwd: FIX.minimal, tool: T('GetTableContents'), input: { table_name: 'A12' }, expect: 'allow' },
  { hook: 'tables', name: '비등재 MARA → allow', cwd: FIX.strict, tool: T('GetTableContents'), input: { table_name: 'MARA' }, expect: 'allow' },

  // ══ block-forbidden-tables — SQL 추출 ══
  { hook: 'tables', name: 'SQL FROM 추출 (BNKA) → deny', cwd: FIX.strict, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT bankl, banka FROM BNKA UP TO 10 ROWS' }, expect: 'deny', includes: ['BNKA'] },
  { hook: 'tables', name: 'SQL JOIN 추출 (MARA JOIN USR02) → deny', cwd: FIX.strict, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT a~matnr FROM MARA AS a JOIN USR02 AS u ON u~bname = a~ernam' }, expect: 'deny', includes: ['USR02'] },
  { hook: 'tables', name: 'SQL 콤마 다중 FROM (MARA, BNKA) → deny', cwd: FIX.strict, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA, BNKA' }, expect: 'deny', includes: ['BNKA'] },
  { hook: 'tables', name: 'SQL 주석 은닉 (FROM /* c */ BNKA) → deny', cwd: FIX.strict, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT bankl FROM /* 위장 */ BNKA' }, expect: 'deny', includes: ['BNKA'] },
  { hook: 'tables', name: '집계도 예외 없음 (COUNT(*) FROM PA0008) → deny', cwd: FIX.strict, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT COUNT(*) FROM PA0008' }, expect: 'deny', includes: ['PA0008'] },
  { hook: 'tables', name: '동적 테이블 참조 (FROM (lv_tab)) → ask', cwd: FIX.strict, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT carrid FROM (lv_tabname) WHERE mandt = @sy-mandt' }, expect: 'ask', includes: ['could not identify the target table'] },

  // ══ block-forbidden-tables — 프로파일 경계 ══
  { hook: 'tables', name: '경계: VBRK(standard 등급)은 minimal에서 allow', cwd: FIX.minimal, tool: T('GetTableContents'), input: { table_name: 'VBRK' }, expect: 'allow' },
  { hook: 'tables', name: '경계: VBRK는 standard에서 warn → ask', cwd: FIX.standard, tool: T('GetTableContents'), input: { table_name: 'VBRK' }, expect: 'ask', includes: ['VBRK', 'Protected Business Data', 'profile: standard'] },
  { hook: 'tables', name: '경계: BALDAT(strict 등급)은 minimal에서 allow', cwd: FIX.minimal, tool: T('GetTableContents'), input: { table_name: 'BALDAT' }, expect: 'allow' },
  { hook: 'tables', name: '경계: BALDAT는 strict에서 deny', cwd: FIX.strict, tool: T('GetTableContents'), input: { table_name: 'BALDAT' }, expect: 'deny', includes: ['BALDAT', 'profile: strict'] },
  { hook: 'tables', name: 'config.json 없음 → 기본값 strict (BALDAT deny)', cwd: FIX.noconfig, tool: T('GetTableContents'), input: { table_name: 'BALDAT' }, expect: 'deny', includes: ['profile: strict'] },
  { hook: 'tables', name: 'custom은 빌트인을 무시한다 (BNKA allow)', cwd: FIX.custom, tool: T('GetTableContents'), input: { table_name: 'BNKA' }, expect: 'allow' },
  { hook: 'tables', name: 'custom 목록 직격 (ZMYSECRET) → deny', cwd: FIX.custom, tool: T('GetTableContents'), input: { table_name: 'ZMYSECRET' }, expect: 'deny', includes: ['ZMYSECRET', 'profile: custom', 'User Custom'] },
  { hook: 'tables', name: 'custom 목록 와일드카드 (ZWILD_ABC) → deny', cwd: FIX.custom, tool: T('GetTableContents'), input: { table_name: 'ZWILD_ABC' }, expect: 'deny', includes: ['ZWILD_ABC'] },
  { hook: 'tables', name: 'extend 목록이 minimal에 얹힌다 (MARA) → deny', cwd: FIX.extend, tool: T('GetTableContents'), input: { table_name: 'MARA' }, expect: 'deny', includes: ['MARA', 'User Extended'] },

  // ══ block-forbidden-tables — 고객 네임스페이스 (D-183) ══
  // custom-patterns.md의 예시 설명 행(`Z*` / `Y*` with PII content)이 첫 토큰 규칙으로
  // `^Z…$`에 컴파일되어 모든 Z 테이블이 모든 프로파일에서 ask였다. 그 행을 걷은 뒤의
  // 기준: 이름만 Z/Y인 테이블은 내장 목록에 걸리지 않는다(strict = 내장 등급 전부).
  // 개인정보 Z 테이블은 구체 패턴 행이나 extend 목록으로만 걸린다.
  { hook: 'tables', name: 'Z 네임스페이스만으로는 걸리지 않는다 (ZFOO · standard) → allow', cwd: FIX.standard, tool: T('GetTableContents'), input: { table_name: 'ZFOO' }, expect: 'allow' },
  { hook: 'tables', name: 'Z 네임스페이스 — 내장 등급 전부에서도 (ZFOO · strict) → allow', cwd: FIX.strict, tool: T('GetTableContents'), input: { table_name: 'ZFOO' }, expect: 'allow' },
  { hook: 'tables', name: 'Y 네임스페이스 (YFOO · strict) → allow', cwd: FIX.strict, tool: T('GetTableContents'), input: { table_name: 'YFOO' }, expect: 'allow' },
  { hook: 'tables', name: 'SQL 소문자 Z 테이블 (FROM zfoo_hdr · standard) → allow', cwd: FIX.standard, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT belnr, gjahr FROM zfoo_hdr UP TO 10 ROWS' }, expect: 'allow' },
  { hook: 'tables', name: '구체 패턴 행은 그대로 (ZHR_X · standard) → ask', cwd: FIX.standard, tool: T('GetTableContents'), input: { table_name: 'ZHR_X' }, expect: 'ask', includes: ['ZHR_X', 'Customer-Specific PII Patterns'] },
  // 파서는 와일드카드 칸의 첫 토큰만 등록한다. `ZHR_*, ZPA_*` 한 칸이던 시절 둘째 패턴은
  // 포괄 행이 우연히 덮고 있었다 — 행을 나눈 뒤 셋째 칸까지 제 행으로 걸리는지 잰다.
  { hook: 'tables', name: '한 칸 둘째 패턴이던 것 (ZPA_X · standard) → ask', cwd: FIX.standard, tool: T('GetTableContents'), input: { table_name: 'ZPA_X' }, expect: 'ask', includes: ['ZPA_X', 'Customer-Specific PII Patterns'] },
  { hook: 'tables', name: '한 칸 둘째 패턴이던 것 (ZKNA_X · standard) → ask', cwd: FIX.standard, tool: T('GetTableContents'), input: { table_name: 'ZKNA_X' }, expect: 'ask', includes: ['ZKNA_X', 'Customer-Specific PII Patterns'] },
  { hook: 'tables', name: '한 칸 둘째 패턴이던 것 (ZVEND_X · standard) → ask', cwd: FIX.standard, tool: T('GetTableContents'), input: { table_name: 'ZVEND_X' }, expect: 'ask', includes: ['ZVEND_X', 'Customer-Specific PII Patterns'] },
  { hook: 'tables', name: '개인정보 Z 테이블은 extend 목록으로 막는다 (ZPAYEE_PII) → deny', cwd: FIX.extend, tool: T('GetTableContents'), input: { table_name: 'ZPAYEE_PII' }, expect: 'deny', includes: ['ZPAYEE_PII', 'User Extended'] },

  // ══ block-forbidden-tables — 전부 조회 (D-184) ══
  // 셋업의 「전부 바로 조회」가 쓰는 sap.env `MCP_BLOCKLIST_PROFILE=off`(서버가 읽는 그 줄)를
  // 훅도 따른다 — 단 같은 sap.env의 SAP_TIER가 DEV/QA일 때만. extend 목록은 그래도 거부한다.
  { hook: 'tables', name: '전부 조회 DEV: 인증 테이블도 통과 (USR02) → allow', cwd: FIX.openDev, tool: T('GetTableContents'), input: { table_name: 'USR02' }, expect: 'allow' },
  { hook: 'tables', name: '전부 조회 DEV: SQL 업무 테이블 (FROM bkpf) → allow', cwd: FIX.openDev, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT bukrs, belnr FROM bkpf UP TO 5 ROWS' }, expect: 'allow' },
  { hook: 'tables', name: '전부 조회 PRD: off 무시 — config standard 그대로 (BKPF) → ask', cwd: FIX.openPrd, tool: T('GetTableContents'), input: { table_name: 'BKPF' }, expect: 'ask', includes: ['BKPF', 'profile: standard'] },
  { hook: 'tables', name: '전부 조회 PRD: off 무시 (USR02) → deny', cwd: FIX.openPrd, tool: T('GetTableContents'), input: { table_name: 'USR02' }, expect: 'deny', includes: ['USR02', 'profile: standard'] },
  { hook: 'tables', name: '전부 조회 줄이 서로 다르면 못 읽은 것 (USR02) → deny', cwd: FIX.openDisagree, tool: T('GetTableContents'), input: { table_name: 'USR02' }, expect: 'deny', includes: ['USR02'] },
  { hook: 'tables', name: '전부 조회 줄이 서로 다름 · 역순(마지막이 off) (USR02) → deny', cwd: FIX.openDisagreeRev, tool: T('GetTableContents'), input: { table_name: 'USR02' }, expect: 'deny', includes: ['USR02', 'profile: standard'] },
  { hook: 'tables', name: '전부 조회 tier가 낯선 값 (SANDBOX · USR02) → deny', cwd: FIX.openOddTier, tool: T('GetTableContents'), input: { table_name: 'USR02' }, expect: 'deny', includes: ['USR02', 'profile: standard'] },
  { hook: 'tables', name: '전부 조회 tier 없음 (USR02) → deny', cwd: FIX.openNoTier, tool: T('GetTableContents'), input: { table_name: 'USR02' }, expect: 'deny', includes: ['USR02', 'profile: standard'] },
  { hook: 'tables', name: '전부 조회 줄이 export+탭 — 서버도 못 읽음 (USR02) → deny', cwd: FIX.openExportTab, tool: T('GetTableContents'), input: { table_name: 'USR02' }, expect: 'deny', includes: ['USR02', 'profile: standard'] },
  { hook: 'tables', name: '전부 조회 별칭 부재 + 로컬 sap.env off·DEV → 폴백 안 함 (USR02) → deny', cwd: FIX.openGhost, tool: T('GetTableContents'), input: { table_name: 'USR02' }, expect: 'deny', includes: ['USR02'] },
  { hook: 'tables', name: '전부 조회 QA(export·따옴표): extend 목록은 그래도 거부 (ZSECRET_A) → deny', cwd: FIX.openExtend, tool: T('GetTableContents'), input: { table_name: 'ZSECRET_A' }, expect: 'deny', includes: ['ZSECRET_A', 'profile: off', 'User Extended'] },
  { hook: 'tables', name: '전부 조회 QA: 목록 밖은 통과 (LFA1) → allow', cwd: FIX.openExtend, tool: T('GetTableContents'), input: { table_name: 'LFA1' }, expect: 'allow' },
  { hook: 'tables', name: '전부 조회 별칭 프로파일 DEV (USR02) → allow', cwd: FIX.openAlias, tool: T('GetTableContents'), input: { table_name: 'USR02' }, expect: 'allow' },
  { hook: 'tables', name: 'config.json off · DEV (USR02) → allow', cwd: FIX.cfgOffDev, tool: T('GetTableContents'), input: { table_name: 'USR02' }, expect: 'allow' },
  { hook: 'tables', name: 'config.json off · PRD → strict로 (BALDAT) → deny', cwd: FIX.cfgOffPrd, tool: T('GetTableContents'), input: { table_name: 'BALDAT' }, expect: 'deny', includes: ['BALDAT', 'honored only on DEV/QA'] },
  { hook: 'tables', name: 'config.json off · tier 없음 → strict로 (USR02) → deny', cwd: FIX.cfgOffNoTier, tool: T('GetTableContents'), input: { table_name: 'USR02' }, expect: 'deny', includes: ['USR02', 'honored only on DEV/QA'] },

  // ══ block-forbidden-tables — 실패 모드 · 범위 ══
  { hook: 'tables', name: '빈 stdin → fail-closed deny', cwd: FIX.strict, raw: '', expect: 'deny', includes: ['empty hook payload', 'fails closed'] },
  { hook: 'tables', name: '파싱 실패 → fail-closed deny', cwd: FIX.strict, raw: '{ "tool_name": ', expect: 'deny', includes: ['could not parse hook payload', 'fails closed'] },
  { hook: 'tables', name: '범위 밖 도구(GetObjectInfo)는 판정하지 않는다', cwd: FIX.strict, tool: T('GetObjectInfo'), input: { table_name: 'BNKA' }, expect: 'allow' },

  // ══ tier-readonly-guard — DEV 통과 ══
  { hook: 'tier', name: 'DEV: CreateClass → allow', cwd: FIX.dev, tool: T('CreateClass'), input: { name: 'ZCL_X' }, expect: 'allow' },
  { hook: 'tier', name: 'DEV: ActivateObjects → allow', cwd: FIX.dev, tool: T('ActivateObjects'), input: {}, expect: 'allow' },
  { hook: 'tier', name: 'DEV: RunUnitTest → allow', cwd: FIX.dev, tool: T('RunUnitTest'), input: {}, expect: 'allow' },
  { hook: 'tier', name: 'DEV: RuntimeRunProgramWithProfiling → allow', cwd: FIX.dev, tool: T('RuntimeRunProgramWithProfiling'), input: {}, expect: 'allow' },
  { hook: 'tier', name: '구 단일 프로파일(.sapkit/sap.env=dev): CreateClass → allow', cwd: FIX.legacy, tool: T('CreateClass'), input: {}, expect: 'allow' },

  // ══ tier-readonly-guard — QA: mutation prefix 7계열 ══
  { hook: 'tier', name: 'QA: Create* → deny', cwd: FIX.qa, tool: T('CreateClass'), input: {}, expect: 'deny', includes: ['CreateClass mutates SAP objects', 'only DEV profiles may mutate'] },
  { hook: 'tier', name: 'QA: Update* → deny', cwd: FIX.qa, tool: T('UpdateProgram'), input: {}, expect: 'deny', includes: ['UpdateProgram mutates SAP objects'] },
  { hook: 'tier', name: 'QA: Delete* → deny', cwd: FIX.qa, tool: T('DeleteInclude'), input: {}, expect: 'deny', includes: ['DeleteInclude mutates SAP objects'] },
  { hook: 'tier', name: 'QA: Activate* → deny', cwd: FIX.qa, tool: T('ActivateObjects'), input: {}, expect: 'deny', includes: ['ActivateObjects mutates SAP objects'] },
  { hook: 'tier', name: 'QA: Patch* → deny', cwd: FIX.qa, tool: T('PatchGuiStatus'), input: {}, expect: 'deny', includes: ['PatchGuiStatus mutates SAP objects'] },
  { hook: 'tier', name: 'QA: Release* → deny', cwd: FIX.qa, tool: T('ReleaseTransport'), input: {}, expect: 'deny', includes: ['ReleaseTransport mutates SAP objects'] },
  { hook: 'tier', name: 'QA: Write* → deny', cwd: FIX.qa, tool: T('WriteTextElementsBulk'), input: {}, expect: 'deny', includes: ['WriteTextElementsBulk mutates SAP objects'] },

  // ══ tier-readonly-guard — 실행 4종 · QA 예외 ══
  { hook: 'tier', name: 'QA: RunUnitTest는 예외 → allow', cwd: FIX.qa, tool: T('RunUnitTest'), input: {}, expect: 'allow' },
  { hook: 'tier', name: 'QA: RuntimeRunProgramWithProfiling → deny', cwd: FIX.qa, tool: T('RuntimeRunProgramWithProfiling'), input: {}, expect: 'deny', includes: ['executes ABAP code on the server and is blocked on QA'] },
  { hook: 'tier', name: 'QA: RuntimeRunClassWithProfiling → deny', cwd: FIX.qa, tool: T('RuntimeRunClassWithProfiling'), input: {}, expect: 'deny', includes: ['executes ABAP code on the server and is blocked on QA'] },
  { hook: 'tier', name: 'QA: RuntimeCreateProfilerTraceParameters → deny', cwd: FIX.qa, tool: T('RuntimeCreateProfilerTraceParameters'), input: {}, expect: 'deny', includes: ['executes ABAP code on the server and is blocked on QA'] },

  // ══ tier-readonly-guard — PRD 전부 차단 ══
  { hook: 'tier', name: 'PRD: CreateClass → deny', cwd: FIX.prd, tool: T('CreateClass'), input: {}, expect: 'deny', includes: ['only DEV profiles may mutate'] },
  { hook: 'tier', name: 'PRD: RunUnitTest도 deny (QA 예외는 PRD에 없다)', cwd: FIX.prd, tool: T('RunUnitTest'), input: {}, expect: 'deny', includes: ['blocked on PRD'] },
  { hook: 'tier', name: 'PRD: RuntimeRunClassWithProfiling → deny', cwd: FIX.prd, tool: T('RuntimeRunClassWithProfiling'), input: {}, expect: 'deny', includes: ['blocked on PRD'] },

  // ══ tier-readonly-guard — 예외 · 미해석 · 실패 모드 ══
  { hook: 'tier', name: 'ReloadProfile은 PRD에서도 예외 → allow', cwd: FIX.prd, tool: T('ReloadProfile'), input: {}, expect: 'allow' },
  { hook: 'tier', name: 'ReloadProfile은 QA에서도 예외 → allow', cwd: FIX.qa, tool: T('ReloadProfile'), input: {}, expect: 'allow' },
  { hook: 'tier', name: 'tier 미해석(포인터·sap.env 없음) → deny', cwd: FIX.notier, tool: T('CreateClass'), input: {}, expect: 'deny', includes: ['requires a resolved SAP tier', 'Profile not configured'] },
  { hook: 'tier', name: 'SAP_TIER 비정규값(SANDBOX) → 미해석 deny', cwd: FIX.weird, tool: T('CreateClass'), input: {}, expect: 'deny', includes: ['requires a resolved SAP tier'] },
  { hook: 'tier', name: 'SAPKIT_HOME_DIR가 없는 경로 → ENV_INVALID deny', cwd: FIX.dev, tool: T('CreateClass'), input: {}, env: { SAPKIT_HOME_DIR: MISSING_HOME }, expect: 'deny', includes: ['ENV_INVALID', 'requires a resolved SAP tier'] },
  { hook: 'tier', name: 'mcp 접두 없는 짧은 이름도 판정한다 (CreateClass)', cwd: FIX.qa, tool: 'CreateClass', input: {}, expect: 'deny', includes: ['CreateClass mutates SAP objects'] },
  { hook: 'tier', name: '범위 밖 도구(ReadClass)는 판정하지 않는다', cwd: FIX.qa, tool: T('ReadClass'), input: {}, expect: 'allow' },
  { hook: 'tier', name: '빈 stdin → fail-closed deny', cwd: FIX.qa, raw: '', expect: 'deny', includes: ['empty hook payload', 'fails closed'] },
  { hook: 'tier', name: '파싱 실패 → fail-closed deny', cwd: FIX.qa, raw: '{ "tool_name": ', expect: 'deny', includes: ['could not parse hook payload', 'fails closed'] },

  // ══ prefer-sqlquery-explicit-fields ══
  { hook: 'fields', name: 'GetTableContents → ask (전 컬럼 조회)', cwd: FIX.wideOn, tool: T('GetTableContents'), input: { table_name: 'MARA' }, expect: 'ask', includes: ['credit-saving guard', 'GetTableContents(MARA)'] },
  { hook: 'fields', name: 'SELECT * → ask', cwd: FIX.wideOn, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA UP TO 10 ROWS' }, expect: 'ask', includes: ['Query uses SELECT *'] },
  { hook: 'fields', name: 'SELECT DISTINCT * → ask (수식어 통과)', cwd: FIX.wideOn, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT DISTINCT * FROM MARA' }, expect: 'ask', includes: ['Query uses SELECT *'] },
  { hook: 'fields', name: 'SELECT mara.* → ask (테이블 접두 별표)', cwd: FIX.wideOn, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT mara.* FROM MARA' }, expect: 'ask', includes: ['Query uses SELECT *'] },
  { hook: 'fields', name: 'SELECT *, mandt → ask (콤마 분기)', cwd: FIX.wideOn, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT *, mandt FROM MARA' }, expect: 'ask', includes: ['Query uses SELECT *'] },
  { hook: 'fields', name: '집계 전용 COUNT(*) → allow', cwd: FIX.wideOn, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT COUNT(*) FROM MARA' }, expect: 'allow' },
  { hook: 'fields', name: '집계 전용 SUM(...) AS 별칭 → allow', cwd: FIX.wideOn, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT SUM(netwr) AS total FROM VBAK' }, expect: 'allow' },
  { hook: 'fields', name: '명시 필드 SELECT → allow', cwd: FIX.wideOn, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT matnr, mtart FROM MARA UP TO 10 ROWS' }, expect: 'allow' },
  // 채록된 공백: ABAP 별칭 표기 `t~*`는 별표 탐지 정규식(점 표기만 본다)에 걸리지 않는다.
  // 재구현이 이 구멍을 메우면 이 기대값을 의도적으로 갱신해야 한다.
  { hook: 'fields', name: '채록된 공백: ABAP `t~*`는 탐지되지 않아 allow', cwd: FIX.wideOn, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT t~* FROM MARA AS t' }, expect: 'allow' },
  { hook: 'fields', name: '범위 밖 도구(ReadTable) → allow', cwd: FIX.wideOn, tool: T('ReadTable'), input: { table_name: 'MARA' }, expect: 'allow' },
  { hook: 'fields', name: '빈 stdin → fail-OPEN allow (비대칭)', cwd: FIX.neutral, raw: '', expect: 'allow' },
  { hook: 'fields', name: '파싱 실패 → fail-OPEN allow (비대칭)', cwd: FIX.neutral, raw: '{ "tool_name": ', expect: 'allow' },

  // wideReadGuard 스위치 — 활성 config.json의 "off"는 tier가 정확히 DEV·QA일 때만 먹는다.
  // 그 밖(PRD · 미해석 · 비정규값)은 스위치와 무관하게 ask가 남는다.
  { hook: 'fields', name: '스위치: DEV + wideReadGuard off → SELECT * allow', cwd: FIX.wideAliasDev, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'allow' },
  { hook: 'fields', name: '스위치: QA + off → SELECT * allow', cwd: FIX.wideAliasQa, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'allow' },
  { hook: 'fields', name: '스위치: PRD + off → ask (PRD 바닥선)', cwd: FIX.widePrd, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'ask', includes: ['Query uses SELECT *', 'PRD'] },
  { hook: 'fields', name: '스위치: DEV + off → GetTableContents allow', cwd: FIX.wideDev, tool: T('GetTableContents'), input: { table_name: 'MARA' }, expect: 'allow' },
  { hook: 'fields', name: '스위치: PRD + off → GetTableContents ask', cwd: FIX.widePrd, tool: T('GetTableContents'), input: { table_name: 'MARA' }, expect: 'ask', includes: ['GetTableContents(MARA)', 'PRD'] },
  { hook: 'fields', name: '스위치 없음: DEV → ask + 끄는 법 안내', cwd: FIX.wideOn, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'ask', includes: ['Query uses SELECT *', 'wideReadGuard'] },
  { hook: 'fields', name: '스위치: off + tier 출처 없음 → ask', cwd: FIX.wideNoTier, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'ask', includes: ['could not be read as DEV or QA'] },
  { hook: 'fields', name: '스위치: off + tier SANDBOX(비정규값) → ask', cwd: FIX.wideAliasWeird, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'ask', includes: ['could not be read as DEV or QA'] },
  { hook: 'fields', name: '스위치: boolean false → allow', cwd: FIX.wideBool, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'allow' },
  { hook: 'fields', name: '스위치: 오타("of")는 off가 아니다 → ask', cwd: FIX.wideTypo, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'ask', includes: ['Query uses SELECT *'] },
  { hook: 'fields', name: '스위치: SAPKIT_HOME_DIR가 없는 경로 → tier 미해석이라 ask', cwd: FIX.wideAliasDevLocal, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, env: { SAPKIT_HOME_DIR: MISSING_HOME }, expect: 'ask', includes: ['could not be read as DEV or QA'] },
  { hook: 'fields', name: '스위치: 깨진 config.json → 읽히지 않으니 ask', cwd: FIX.wideBroken, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'ask', includes: ['Query uses SELECT *'] },
  { hook: 'fields', name: '스위치: SAP_TIER=DEV 뒤에 export SAP_TIER=PRD → 불일치라 ask', cwd: FIX.wideExportPrd, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'ask', includes: ['could not be read as DEV or QA'] },
  { hook: 'fields', name: '스위치: export SAP_TIER=PRD 단독 + off → ask', cwd: FIX.wideExportPrdOnly, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'ask', includes: ['PRD'] },
  { hook: 'fields', name: '스위치(대조): export SAP_TIER=DEV 단독 + off → allow', cwd: FIX.wideExportDevOnly, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'allow' },
  { hook: 'fields', name: `스위치: SAP_TIER="'DEV'" (인용 이중) → 서버와 같이 미해석 ask`, cwd: FIX.wideDoubleQuote, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'ask', includes: ['could not be read as DEV or QA'] },
  { hook: 'fields', name: '스위치: SAP_TIER=DEV와 SAP_TIER=QA 불일치 → ask', cwd: FIX.wideDisagree, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'ask', includes: ['could not be read as DEV or QA'] },
  { hook: 'fields', name: '스위치: 별칭(ghost) 프로파일 부재 + 로컬 sap.env DEV → 폴백 안 함 ask', cwd: FIX.wideGhost, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'ask', includes: ['could not be read as DEV or QA'] },
  { hook: 'fields', name: '스위치: off여도 명시 필드 SELECT는 그대로 allow', cwd: FIX.wideDev, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT matnr FROM MARA' }, expect: 'allow' },
  // 전부 조회 (D-184): wideReadGuard를 따로 적지 않아도 sap.env의 off가 이 확인창도 끈다 — DEV/QA만.
  { hook: 'fields', name: '전부 조회 DEV: SELECT * → allow', cwd: FIX.openDev, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'allow' },
  { hook: 'fields', name: '전부 조회 별칭 DEV: GetTableContents → allow', cwd: FIX.openAlias, tool: T('GetTableContents'), input: { table_name: 'MARA' }, expect: 'allow' },
  { hook: 'fields', name: '전부 조회 PRD: SELECT * → ask (PRD는 항상)', cwd: FIX.openPrd, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'ask', includes: ['Query uses SELECT *', 'PRD'] },
  { hook: 'fields', name: '전부 조회 줄 불일치: SELECT * → ask', cwd: FIX.openDisagree, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'ask', includes: ['Query uses SELECT *'] },
  { hook: 'fields', name: '전부 조회 줄 불일치 · 역순: SELECT * → ask', cwd: FIX.openDisagreeRev, tool: T('GetSqlQuery'), input: { sql_query: 'SELECT * FROM MARA' }, expect: 'ask', includes: ['Query uses SELECT *'] },

  // ══ transport-validator (advisory — 차단하지 않는다) ══
  { hook: 'transport', name: 'CreateClass에 transport 없음 → advise', cwd: FIX.neutral, tool: T('CreateClass'), input: { name: 'ZCL_TEST', package_name: 'ZTEST' }, expect: 'advise', includes: ['TRANSPORT CHECK', 'creating', 'ZCL_TEST'] },
  { hook: 'transport', name: 'UpdateProgram에 transport 없음 → advise(updating)', cwd: FIX.neutral, tool: T('UpdateProgram'), input: { name: 'ZPROG', package_name: 'ZTEST' }, expect: 'advise', includes: ['updating', 'ZPROG'] },
  { hook: 'transport', name: 'transport 지정 → silent', cwd: FIX.neutral, tool: T('CreateClass'), input: { name: 'ZCL_TEST', package_name: 'ZTEST', transport: 'DEVK900123' }, expect: 'silent' },
  { hook: 'transport', name: '$TMP 로컬 패키지 → silent', cwd: FIX.neutral, tool: T('CreateClass'), input: { name: 'ZCL_TEST', package_name: '$TMP' }, expect: 'silent' },
  { hook: 'transport', name: '남의 MCP 서버 동명 도구 → silent (namespace 가드)', cwd: FIX.neutral, tool: 'mcp__other_server__CreateClass', input: { name: 'X' }, expect: 'silent' },
  { hook: 'transport', name: 'mcp 접두 없는 짧은 이름 → silent (채록)', cwd: FIX.neutral, tool: 'CreateClass', input: { name: 'X' }, expect: 'silent' },
  { hook: 'transport', name: '범위 밖 도구(ReadClass) → silent', cwd: FIX.neutral, tool: T('ReadClass'), input: {}, expect: 'silent' },
  { hook: 'transport', name: '빈 stdin → silent', cwd: FIX.neutral, raw: '', expect: 'silent' },
  { hook: 'transport', name: '파싱 실패 → silent (advisory는 차단하지 않는다)', cwd: FIX.neutral, raw: '{ "tool_name": ', expect: 'silent' },
];

// ── 채점 ────────────────────────────────────────────────────────────────────
const SECTIONS = [
  ['tables', 'block-forbidden-tables.mjs — fail CLOSED (프로파일별 테이블 차단)'],
  ['tier', 'tier-readonly-guard.mjs — fail CLOSED (DEV 외 mutation·실행 차단)'],
  ['fields', 'prefer-sqlquery-explicit-fields.mjs — fail OPEN (비용 조언)'],
  ['transport', 'transport-validator.mjs — advisory (이송 누락 상기)'],
];

const firstLine = (s) => String(s).split('\n').find((l) => l.trim() !== '') ?? '';
const tally = new Map(SECTIONS.map(([k]) => [k, { total: 0, pass: 0 }]));
let pass = 0;
let fail = 0;

console.log('훅 판정 채록 시험 — 안전 훅 4종의 stdin→판정\n');
console.log(`격리: cwd=임시 fixture · SAPKIT_HOME_DIR=${path.basename(PROFILE_HOME)} (임시) · stdin=직접 write\n`);

for (const [key, title] of SECTIONS) {
  const cases = CASES.filter((c) => c.hook === key);
  console.log(`${title}  (${cases.length}건)`);
  for (const c of cases) {
    const raw = c.raw !== undefined ? c.raw : payload(c.tool, c.input);
    const run = runHook(HOOK[key], { cwd: c.cwd, raw, env: c.env });
    const got = decisionOf(run.stdout);
    const missing = (c.includes ?? []).filter((needle) => !got.reason.includes(needle));
    const eventOk = got.decision === 'allow' || got.decision === 'silent' || got.event === 'PreToolUse';
    const okStatus = run.status === 0;
    const good = okStatus && got.decision === c.expect && missing.length === 0 && eventOk;

    const t = tally.get(key);
    t.total += 1;
    if (good) {
      t.pass += 1;
      pass += 1;
      console.log(`  ✅ ${c.name}`);
      if (VERBOSE) console.log(`       ${got.decision} · ${firstLine(got.reason) || '(이유 없음)'}`);
    } else {
      fail += 1;
      console.log(`  ❌ ${c.name}`);
      console.log(`       기대: ${c.expect}${(c.includes ?? []).length ? ` / 포함 ${JSON.stringify(c.includes)}` : ''}`);
      console.log(`       실제: ${got.decision}${got.reason ? ` / ${firstLine(got.reason)}` : ' / (무출력)'}`);
      if (!okStatus) console.log(`       exit=${run.status} stderr=${firstLine(run.stderr)}`);
      if (missing.length) console.log(`       이유에 없는 문자열: ${JSON.stringify(missing)}`);
      if (!eventOk) console.log(`       hookEventName=${got.event} (PreToolUse 여야 한다)`);
      console.log(`       cwd=${path.basename(c.cwd)} payload=${raw.slice(0, 160)}`);
    }
  }
  console.log('');
}

// ── 보고 ────────────────────────────────────────────────────────────────────
const perHook = SECTIONS.map(([k]) => `${HOOK[k].replace('.mjs', '')} ${tally.get(k).pass}/${tally.get(k).total}`).join(' · ');
console.log(`훅별: ${perHook}`);
console.log(`총 ${pass + fail}건 · PASS ${pass} · FAIL ${fail}`);
if (fail) {
  console.log('\n❌ 훅 판정이 채록과 다르다 — 훅 판정 로직이 옮겨졌거나(회귀) 기대값 갱신이 빠졌다.');
  process.exit(1);
}
console.log('✅ 훅 판정 채록 일치 — fail-closed 2종 · fail-open 1종 · advisory 1종');
