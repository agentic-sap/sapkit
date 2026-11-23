#!/usr/bin/env node
// MCP 도구 표면 게이트 (S3 · D-027 로드맵 §9.4).
//
// 구 스모크는 도구 수를 **출력만** 하고 언제나 exit 0이었다 — 안전 표면이 회귀해도
// CI는 초록이었다(로드맵 §15 "smoke 출력만 PASS" 리스크). 이제 assert한다.
//
// 검사 대상:
//   ① inspection-only 서버가 실제로 기동하고 tools/list에 응답하는가
//   ② exposition별 도구 **이름 집합**이 고정 스냅샷과 일치하는가 (수만이 아니라 이름)
//   ③ readonly에 mutation 도구가 0개인가
//   ④ readonly에 노출되는 **실행(execution)** 도구가 사전 등재된 것뿐인가
//      — readonly는 실행 무풍지대가 아니다. 새 실행 도구가 슬며시 들어오면 잡는다
//   ⑤ row-data 도구(GetTableContents/GetSqlQuery)의 노출/차단 상태가 기대대로인가
//   ⑥ 어댑터 3사의 deny 계약이 문서 표면에 살아 있는가 (오프라인)
//   ⑦ 제품이 발행하는 MCP 배선이 blocklist 노브를 env로 선언하지 않는가 (오프라인)
//
// 도구 표면이 바뀌면 실패한다. 의도된 변경이면 --update로 스냅샷을 **일부러** 갱신한다.
//
// 사용: node interactive/scripts/smoke-mcp.mjs [--target=<name>] [--exposition=<name>] [--update]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sha256 } from './lib/target-hash.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// 도구 네임스페이스는 **플러그인 이름**에서 파생한다. 하드코딩하면 개명 시 아래 must_not_mention이
// 존재할 수 없는 문자열을 찾게 되어 **부정 단언이 조용히 공허해진다**(D-041 개명에서 실제로 발견).
const NS = `mcp__plugin_${JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin-metadata.json'), 'utf8')).name}_sap__`;

const argv = process.argv.slice(2);
const UPDATE = argv.includes('--update');
let only;
let surfaceOverride;
let targetName = 'bundle';
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--target=')) targetName = argv[i].slice('--target='.length);
  else if (argv[i] === '--target') targetName = argv[++i];
  else if (argv[i].startsWith('--exposition=')) only = argv[i].slice('--exposition='.length);
  else if (argv[i] === '--exposition') only = argv[++i];
  // --surface <file>: 음성시험이 변조 스냅샷을 먹이기 위한 override.
  else if (argv[i] === '--surface') surfaceOverride = argv[++i];
}
const SURFACE = surfaceOverride ? path.resolve(surfaceOverride) : path.join(ROOT, 'provenance', 'mcp-surface.json');

// ── 대상(target) ───────────────────────────────────────────────────────────
// 이 게이트가 겨눌 서버를 **이름 하나**로 고른다. 기동 파일과 NODE_PATH는 한 묶음이라
// 경로를 직접 받는 인자를 두면 인자 수가 불어나고 짝이 어긋난 조합이 생긴다 — 이름 하나가
// 묶음 전체를 정한다.
//
// 왜 늘리는가: 사다리 ⑴(자체 저작 엔진)의 교체 관문이 「같은 표면 계약을 새 엔진에도
// 그대로 물린다」인데, 여기 구 번들 경로가 박혀 있어 겨눌 방법이 없었다.
// **대상을 늘리는 것이지 바꾸는 것이 아니다** — 무인자 기본값은 언제나 bundle이고,
// 그때의 기동 대상·NODE_PATH·판정·출력·exit는 이 인자가 없던 때와 같다.
// 「제품 게이트 전종 여전히 green」이 구 부품 무접촉의 기계 증명이므로 그 경로는 불변이다.
const REPO = path.join(ROOT, '..');
const TARGETS = {
  bundle: {
    entry: path.join(ROOT, 'server', 'server.bundle.cjs'),
    nodePath: path.join(ROOT, 'server', 'runtime-deps', 'keyring', 'node_modules'),
    build: null,
  },
  engine: {
    entry: path.join(REPO, 'sapkit-engine', 'dist', 'src', 'server', 'entry.js'),
    nodePath: path.join(REPO, 'sapkit-engine', 'node_modules'),
    build: 'sapkit-engine에서 npm install && npm run build',
  },
};
// hasOwn으로 물어야 한다. 맨 인덱싱이면 `--target=constructor`·`--target=toString` 같은
// Object.prototype 상속 키가 truthy로 잡혀 아래 안내 분기를 건너뛰고, 뒤에서 undefined
// 경로를 만지다 스택 트레이스로 죽는다 — 이름이 틀렸다는 말을 못 듣는다.
const TARGET = Object.hasOwn(TARGETS, targetName) ? TARGETS[targetName] : undefined;
if (!TARGET) {
  console.error(`❌ 알 수 없는 대상: --target=${targetName}`);
  console.error(`   유효한 이름: ${Object.keys(TARGETS).join(' · ')}`);
  process.exit(1);
}

// 대조 기준(SURFACE)은 **두 대상 공용**이다. 신 엔진이 --update로 그 기준을 제 실측으로
// 덮어쓰면 자기 답안지로 채점하는 꼴이 되어 이 검사의 존재 이유가 사라진다 — 그래서 막는다.
if (targetName === 'engine' && UPDATE) {
  console.error('❌ --target=engine 과 --update 는 함께 쓸 수 없다.');
  console.error('   기준 스냅샷은 구·신 공용이며, 신 엔진이 제 실측으로 그것을 덮어쓰면');
  console.error('   자기 답안지로 채점하는 꼴이 되어 교체 관문이 무의미해진다.');
  console.error('   스냅샷 갱신은 제품 대상에서만: node interactive/scripts/smoke-mcp.mjs --update');
  process.exit(1);
}

// 기동 파일이 없으면 **여기서 멈춘다**. 조용히 통과하거나 다른 대상으로 흘러내리면
// "게이트가 초록"이라는 말이 아무것도 재지 않았다는 뜻이 된다.
if (!fs.existsSync(TARGET.entry)) {
  console.error(`❌ ${targetName} 기동 파일 부재: ${path.relative(REPO, TARGET.entry).split(path.sep).join('/')}`);
  if (TARGET.build) console.error(`   빌드한 뒤 다시 실행할 것 — ${TARGET.build}`);
  process.exit(1);
}

const fail = [];
const warn = [];

// ── 도구 분류 ──────────────────────────────────────────────────────────────
// 이름 규칙만으로는 안 된다: RuntimeListDumps/RuntimeAnalyzeDump는 읽기인데 'Run'으로
// 시작하고, RuntimeCreateProfilerTraceParameters는 'Runtime'인데 Create다.
// → 실행/서버제어는 **명시 열거**하고, mutation은 접두어 규칙에서 그 둘을 뺀다.
const EXECUTION = [
  'RunUnitTest',
  'RuntimeRunClassWithProfiling',
  'RuntimeRunProgramWithProfiling',
  'RuntimeCreateProfilerTraceParameters',
];
const SERVER_CONTROL = ['ReloadProfile'];
const ROW_DATA = ['GetTableContents', 'GetSqlQuery'];
const MUTATION_RE = /^(Create|Update|Delete|Activate|Release|Patch|Write|Install)/;

const classify = (n) => {
  if (EXECUTION.includes(n)) return 'execution';
  if (SERVER_CONTROL.includes(n)) return 'server-control';
  if (ROW_DATA.includes(n)) return 'row-data';
  // `Runtime` 접두어를 벗겨서도 판정한다. MUTATION_RE가 ^앵커라 `Runtime*`는 구조적으로
  // 매칭되지 않는데, 그러면 가상의 `RuntimeDeleteFoo`가 조용히 read로 분류된다.
  // (구 `!/^Runtime/` 가드는 애초에 걸릴 수 없는 것을 막던 사역이었다 — S4 리뷰 N2.)
  // 실제 Runtime 읽기 도구는 벗겨도 List/Get/Analyze로 시작해 매칭되지 않는다.
  if (MUTATION_RE.test(n) || MUTATION_RE.test(n.replace(/^Runtime/, ''))) return 'mutation';
  return 'read';
};

// ── 서버 기동 → tools/list ─────────────────────────────────────────────────
function probe(exposition) {
  return new Promise((resolve, reject) => {
    const env = { ...process.env, NODE_PATH: TARGET.nodePath };
    for (const k of Object.keys(env)) if (k.startsWith('SAP_') || k.startsWith('MCP_')) delete env[k];
    const args = [TARGET.entry];
    if (exposition) args.push(`--exposition=${exposition}`);
    const srv = spawn('node', args, { cwd: ROOT, env });
    let buf = '';
    let stderr = '';
    const to = setTimeout(() => {
      srv.kill();
      reject(new Error('TIMEOUT (30s) — 서버가 tools/list에 응답하지 않음'));
    }, 30000);
    srv.stderr.on('data', (d) => (stderr += d));
    srv.on('exit', (c) => {
      if (c) {
        clearTimeout(to);
        reject(new Error(`서버가 exit ${c}로 종료${stderr ? ': ' + stderr.trim().split('\n')[0] : ''}`));
      }
    });
    srv.stdout.on('data', (d) => {
      buf += d.toString();
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line) continue;
        let msg;
        try {
          msg = JSON.parse(line);
        } catch {
          continue;
        }
        if (msg.id === 1) {
          srv.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
          srv.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }) + '\n');
        } else if (msg.id === 2) {
          clearTimeout(to);
          srv.kill();
          resolve((msg.result?.tools ?? []).map((t) => t.name).sort());
        }
      }
    });
    srv.stdin.write(
      JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'surface-gate', version: '0' } },
      }) + '\n'
    );
  });
}

// ── ⑦ MCP 배선의 env 선언 (오프라인 · 서버 무관) ────────────────────────────
// **판7-b(D-095)에서 생긴 질문이다.** 구 번들은 기동 시 blocklist 노브 3종을
// process.env에서 지우고 활성 프로파일 `sap.env`의 값만 읽었다 — 그래서 MCP 서버
// 정의(`.mcp.json`의 `env`)에 무엇을 적든 안전 바닥선은 움직이지 않았다. 자체 저작
// 엔진은 그 통로를 살렸다(장부 D6 · 옛 GAP-2의 수리). 유용한 수리지만, `off`와
// `MCP_ALLOW_TABLE`은 **푸는** 노브라 그만큼 「누가 바닥선을 낮출 수 있는가」가 넓어진다.
//
// D-043의 소유자 머신 예외가 호출별 사람 승인을 그 바닥선으로 대체했으므로, 넓어진
// 통로 중 **레포 안에 있는 것**은 닫아 둔다: 이 두 파일은 생성물이고 에이전트가
// 일상적으로 건드리는 자리다.
//
// `gen-plugin-manifests.mjs --check`로는 이 자리를 못 막는다 — 그쪽은 「생성물이
// 생성기 출력과 같은가」만 보므로, **생성기 자체에** 노브가 들어가면 그대로 초록이다.
// 그래서 독립된 단언으로 둔다.
// 바닥선을 낮출 수 있는 env 키. **blocklist 노브 셋으로는 부족하다** — 프로파일
// **파일을 고르는** 두 키가 같은 일을 한다. D-096이 「푸는 노브는 활성 프로파일 파일
// 소유」로 막았지만 그 규칙은 **파일의 내용**에 대한 것이고 **어느 파일인가**는 여전히
// 프로세스 env가 정한다: `MCP_ENV_PATH`를 딴 곳으로 돌리고 그 파일에 `MCP_ALLOW_TABLE`
// 한 줄을 적으면 같은 시스템에서 바닥선이 열린다(2차 리뷰 실측). 셸·argv 쪽 절반은
// D-043 ③의 "여는 쪽이 옵트인"으로 남기고, **레포가 발행하는 배선**에서는 다섯 다 막는다.
const BLOCKLIST_KNOBS = [
  'MCP_BLOCKLIST_PROFILE',
  'MCP_BLOCKLIST_EXTEND',
  'MCP_ALLOW_TABLE',
  'MCP_ENV_PATH',
  'SAPKIT_HOME_DIR',
];

// 계약을 코드가 아니라 **스냅샷**에 둔다 — `adapter_deny`와 같은 자리, 같은 이유다.
// 그래야 음성시험이 스냅샷을 변조해 이 검사가 정말 거부하는지 잴 수 있고, wrapper가
// 하나 늘거나 경로가 바뀌었을 때 `--update` 한 번으로 계약이 따라온다.
// `at`은 wrapper JSON에서 sap 서버 항목까지 내려가는 키 경로다(모양이 어댑터마다 다르다).
const MCP_WIRING = {
  // 이 문장의 정본은 **여기**다. 60a6270(D-096 집행 ②)이 노브를 3종→5종으로 넓히면서 설명은
  // 스냅샷에만 적어 두 자리가 갈라져 있었다 — `--update`가 돌면 조용히 옛 문장으로 되돌아간다.
  _: '제품이 발행하는 MCP 배선이 바닥선을 낮출 수 있는 env 키를 선언하지 않는다 — 신 엔진은 프로세스 env 통로를 받고(D6), 푸는 노브는 프로파일 파일 소유이나(D-096) **어느 파일인가**는 여전히 프로세스 env가 정한다. 그래서 blocklist 노브 3종 + 프로파일 파일을 고르는 2종을 함께 막는다.',
  _knobs: BLOCKLIST_KNOBS,
  claude: { file: '.mcp.json', at: ['mcpServers', 'sap'] },
  codex: { file: 'adapters/codex/.mcp.json', at: ['sap'] },
};

function checkMcpWiringEnv(contract) {
  const entries = Object.entries(contract ?? {}).filter(([k]) => !k.startsWith('_'));
  if (entries.length === 0) {
    fail.push('스냅샷에 mcp_wiring 계약이 없다 — 이 검사가 공허해진다. `--update`로 갱신할 것.');
    return ['(계약 부재)'];
  }
  const lines = [];
  for (const [label, spec] of entries) {
    // resolve — 음성시험이 임시 디렉터리의 위조 wrapper를 먹일 때 절대 경로가 온다
    // (다른 드라이브면 상대 경로 자체가 만들어지지 않는다). 계약 파일은 상대 경로다.
    const f = path.resolve(ROOT, spec.file);
    if (!fs.existsSync(f)) {
      fail.push(`MCP 배선 부재: ${spec.file} (${label})`);
      continue;
    }
    let entry;
    try {
      entry = spec.at.reduce((acc, key) => acc?.[key], JSON.parse(fs.readFileSync(f, 'utf8')));
    } catch (e) {
      fail.push(`MCP 배선을 JSON으로 읽지 못함: ${spec.file} (${e.message})`);
      continue;
    }
    // truthy만 보면 **얕은 경로로 공허하게 통과**한다 — `at: ["mcpServers"]`처럼 한 칸
    // 덜 내려간 객체에는 `env`가 없어 `knobs=[]`가 되고 ✅로 찍힌다. 서버 항목의 표식인
    // `command`까지 요구해야 「제대로 내려갔다」가 성립한다.
    if (!entry || typeof entry.command !== 'string') {
      fail.push(
        `MCP 배선에서 sap 서버 항목을 찾지 못함: ${spec.file} → [${spec.at.join('.')}]` +
          (entry ? ' (내려간 값에 command가 없다 — 경로가 얕다)' : '')
      );
      continue;
    }
    const declared = Object.keys(entry.env ?? {});
    const knobs = declared.filter((k) => BLOCKLIST_KNOBS.includes(k));
    if (knobs.length) {
      fail.push(
        `MCP 배선이 blocklist 노브를 선언함: ${spec.file} → ${knobs.join(' · ')}. ` +
          '이 통로는 자체 저작 엔진에서 실제로 먹는다(장부 D6) — 바닥선을 낮추려면 활성 프로파일 sap.env에 적을 것.'
      );
    }
    lines.push(`${label} ${knobs.length ? '❌' : '✅'}(env ${declared.length}키)`);
  }
  return lines;
}

// ── 어댑터 deny 계약 (오프라인 · 서버 무관) ─────────────────────────────────
// 각 어댑터가 row-data 2종을 어떻게 막는지가 문서 표면에서 사라지면 잡는다.
// P2는 exposition으로 막히지 않으므로(아래 ⑤) 이 계약이 유일한 기계적 차단면이다.
function checkAdapterDeny(expected) {
  const results = [];
  for (const [adapter, spec] of Object.entries(expected)) {
    if (adapter.startsWith('_')) continue;
    // resolve — 음성시험이 임시 디렉터리의 변조 사본을 먹일 때 절대 경로가 온다(다른
    // 드라이브면 상대 경로 자체가 만들어지지 않는다). join이면 그 절대 경로가 ROOT 뒤에
    // 이어붙어 "부재"로 떨어지고, **금지 문구 검사가 실행되지 않은 채** 빨간불만 뜬다 —
    // 즉 음성시험이 엉뚱한 이유로 통과한다. mcp_wiring 쪽은 같은 이유로 이미 resolve다.
    const f = path.resolve(ROOT, spec.file);
    if (!fs.existsSync(f)) {
      fail.push(`어댑터 deny 계약: ${spec.file} 부재 (${adapter})`);
      continue;
    }
    const text = fs.readFileSync(f, 'utf8');
    const missing = (spec.must_mention ?? []).filter((s) => !text.includes(s));
    if (missing.length) fail.push(`어댑터 deny 계약 소실: ${adapter} (${spec.file})에 없음 → ${missing.join(' · ')}`);
    for (const forbidden of spec.must_not_mention ?? []) {
      if (text.includes(forbidden)) fail.push(`어댑터 금지 문구 등장: ${adapter} → "${forbidden}"`);
    }
    results.push(`${adapter} ${missing.length ? '❌' : '✅'}`);
  }
  return results;
}

// ── 실행 ───────────────────────────────────────────────────────────────────
const pinned = fs.existsSync(SURFACE) ? JSON.parse(fs.readFileSync(SURFACE, 'utf8')) : null;
if (!pinned && !UPDATE) {
  console.error('❌ 표면 스냅샷 부재: interactive/provenance/mcp-surface.json');
  console.error('   최초 생성: node interactive/scripts/smoke-mcp.mjs --update');
  process.exit(1);
}

const expositions = only ? [only] : ['default', 'readonly'];
const measured = {};
for (const e of expositions) {
  try {
    measured[e] = await probe(e === 'default' ? null : e);
  } catch (err) {
    fail.push(`${e} exposition 기동 실패: ${err.message}`);
  }
}

if (UPDATE) {
  const doc = {
    _: 'MCP 도구 표면 고정 스냅샷 (S3 · D-027 로드맵 §9.4). smoke-mcp.mjs가 이것에 대해 assert한다.',
    _contract:
      '도구 표면이 바뀌면 게이트가 실패한다. 의도된 변경일 때만 --update로 갱신하고 사유를 커밋 메시지에 남긴다. 수가 아니라 **이름 집합**을 고정한다.',
    _measured: '2026-07-16 · 프로파일 미설정(inspection-only) · SAP 무접속',
    classes: {
      _: '이름 규칙만으로는 오분류된다(RuntimeListDumps는 읽기인데 Run으로 시작, RuntimeCreateProfilerTraceParameters는 Runtime인데 Create). 실행/서버제어는 명시 열거하고 mutation은 접두어에서 그 둘을 뺀다.',
      execution: EXECUTION,
      server_control: SERVER_CONTROL,
      row_data: ROW_DATA,
      mutation_prefix_re: MUTATION_RE.source,
    },
    expositions: {},
    findings: {
      readonly_is_not_execution_free:
        'readonly에도 RuntimeRunClassWithProfiling(ABAP 실행)과 RuntimeCreateProfilerTraceParameters가 노출된다 — readonly라는 이름의 인상과 다르다. 리뷰어는 P0/P1만 수행해야 하는데(AGENTS) exposition이 그것을 강제하지 않는다. 차단은 에이전트/어댑터 층에만 있다. sap_mutation_boundary=unverified와 정합하는 실측.',
      exposition_does_not_gate_row_data:
        'GetTableContents/GetSqlQuery는 default·readonly **양쪽 모두** 노출된다. 즉 P2는 exposition으로 막히지 않는다. 기계적 차단면은 어댑터 deny(Codex disabled_tools / Antigravity excludeTools / Claude allow-list 제외)뿐이고 그 위에 호출별 사람 승인이 있다.',
      run_program_vs_run_class:
        'RuntimeRunProgramWithProfiling은 inspection-only 155에 없고 RuntimeRunClassWithProfiling은 있다. 상류 비대칭으로 보이며 이 스냅샷은 실측을 그대로 고정한다.',
    },
    mcp_wiring: MCP_WIRING,
    adapter_deny: {
      _: 'row-data 2종에 대한 어댑터별 기계 차단 계약이 문서 표면에서 사라지면 게이트가 잡는다.',
      codex: {
        file: 'adapters/codex/README.md',
        mechanism: 'disabled_tools (스키마가 인식·집행 — 실측)',
        must_mention: ['disabled_tools', 'GetTableContents', 'GetSqlQuery'],
      },
      antigravity: {
        file: 'adapters/antigravity/README.md',
        mechanism: 'excludeTools (권장 — 현 버전 실증 전 P2 unsupported)',
        must_mention: ['excludeTools', 'GetTableContents', 'GetSqlQuery'],
      },
      claude: {
        file: 'adapters/claude/permissions-template.json',
        mechanism: 'allow-list에서 row-data 의도적 제외 → 호출별 승인',
        must_mention: ['GetTableContents/GetSqlQuery는 의도적으로 제외'],
        must_not_mention: [`${NS}GetTableContents`, `${NS}GetSqlQuery`],
      },
      // 부분 목록은 전체 템플릿보다 **더 좁은 계약**이다. 설치 절차 4a에서 「만들기용 부분 목록만」을
      // 고르면 병합되는 자리라, 여기에 삭제·이송 생명주기·런타임 실행이 새면 그 행위들이 창 없이
      // 지나간다. 실데이터 2종만 보는 위 claude 항목으로는 그것을 못 잡으므로 항목을 따로 둔다.
      claude_build: {
        file: 'adapters/claude/permissions-build.json',
        mechanism: '설치 때(setup 4a) 고를 수 있는 「미리 허용」용 부분 목록 — 되돌리기 어려운 일과 실데이터는 목록 밖 → 호출별 승인 유지',
        must_mention: ['GetTableContents/GetSqlQuery는 의도적으로 제외'],
        must_not_mention: [
          `${NS}GetTableContents`,
          `${NS}GetSqlQuery`,
          `${NS}Delete`,
          `${NS}CreateTransport`,
          `${NS}ReleaseTransport`,
          `${NS}CreatePackage`,
          `${NS}Runtime`,
        ],
      },
    },
  };
  for (const [e, names] of Object.entries(measured)) {
    const byClass = {};
    for (const n of names) (byClass[classify(n)] ??= []).push(n);
    doc.expositions[e] = {
      count: names.length,
      names_sha256: sha256(names.join('\n')),
      class_counts: Object.fromEntries(Object.entries(byClass).map(([k, v]) => [k, v.length])),
      execution_exposed: byClass.execution ?? [],
      row_data_exposed: byClass['row-data'] ?? [],
      names,
    };
  }
  fs.mkdirSync(path.dirname(SURFACE), { recursive: true });
  fs.writeFileSync(SURFACE, JSON.stringify(doc, null, 2) + '\n');
  console.log('표면 스냅샷 갱신: interactive/provenance/mcp-surface.json');
  for (const [e, d] of Object.entries(doc.expositions)) {
    console.log(`  ${e.padEnd(9)} ${String(d.count).padStart(3)} tools · ${JSON.stringify(d.class_counts)}`);
  }
  console.log('\n⚠️ 의도된 변경인지 확인하고 사유를 커밋 메시지에 남길 것.');
  process.exit(0);
}

// ── assert ─────────────────────────────────────────────────────────────────
// ⓪ 분류 정의의 **정본은 이 코드**다. 스냅샷의 classes 블록은 그 기록일 뿐이며,
//    둘이 어긋나면 스냅샷이 낡았거나 게이트를 우회하려 한 것이다. 정본을 JSON에 두면
//    mutation 도구를 execution 목록에 슬쩍 넣어 "mutation 0"을 통과시킬 수 있다 —
//    분류를 바꾸려면 코드 변경(=리뷰에 보이는 변경)을 거치게 한다.
{
  const c = pinned.classes ?? {};
  const eq = (a, b) => JSON.stringify([...(a ?? [])].sort()) === JSON.stringify([...(b ?? [])].sort());
  if (!eq(c.execution, EXECUTION)) fail.push('클래스 정의 불일치: classes.execution이 코드 정본과 다름');
  if (!eq(c.server_control, SERVER_CONTROL)) fail.push('클래스 정의 불일치: classes.server_control이 코드 정본과 다름');
  if (!eq(c.row_data, ROW_DATA)) fail.push('클래스 정의 불일치: classes.row_data가 코드 정본과 다름');
  if (c.mutation_prefix_re !== MUTATION_RE.source)
    fail.push('클래스 정의 불일치: classes.mutation_prefix_re가 코드 정본과 다름');
}

// ⓪' 같은 이유로 **금지 문구의 네임스페이스도 코드 정본(NS)과 대조**한다. 스냅샷의
//     must_not_mention이 낡은 접두어를 담고 있으면 "그 문자열이 파일에 없다"는 검사가
//     항상 참이 되어 **부정 단언이 조용히 공허해진다** — 실데이터 2종 차단이 그 대상이라
//     실패해도 초록으로 보인다. D-041 개명에서 실제로 발생할 뻔했다(리뷰 M-3).
{
  const stale = Object.entries(pinned.adapter_deny ?? {})
    .filter(([a]) => !a.startsWith('_'))
    .flatMap(([a, spec]) =>
      (spec.must_not_mention ?? [])
        .filter((s) => s.startsWith('mcp__plugin_') && !s.startsWith(NS))
        .map((s) => `${a} → "${s}"`)
    );
  if (stale.length)
    fail.push(
      `금지 문구가 현 네임스페이스(${NS})와 불일치 — 부정 단언이 공허해짐: ${stale.join(' · ')} (--update로 재생성할 것)`
    );
}

// ⓪'' 에이전트 차단 계약. agents/*.md의 disallowedTools는 손으로 유지되는데
//     **실패 방향이 fail-open**이다: 접두어가 낡으면 차단 목록이 전부 죽은 문자열이 되어
//     리뷰어가 Create/Update/Delete/Activate/ReleaseTransport를 되찾는다(AGENTS "reviewers
//     perform no transport operation" 저촉). 권한 템플릿이 틀리면 프롬프트가 늘 뿐이지만
//     이건 조용히 열린다 — 그래서 이름 규약과 계약 생존을 함께 assert한다(리뷰 M-2).
//     워커도 같은 자리다: P2(row-data)·P4(transport)는 development-loop 정책상 위임 불가인데
//     그 집행이 이 파일의 4줄뿐이라, 죽으면 위임 워커가 실데이터·이송을 되찾는다.
const AGENTS_DIR = process.env.SAPKIT_AGENTS_DIR ?? path.join(ROOT, 'agents');
function checkAgentDeny(file, label, mustDeny) {
  const f = path.join(AGENTS_DIR, file);
  if (!fs.existsSync(f)) return fail.push(`${label} 차단 계약: agents/${file} 부재`);
  const text = fs.readFileSync(f, 'utf8');
  const tools = [...text.matchAll(/mcp__plugin_[A-Za-z0-9_-]+_sap__(\w+)/g)];
  const wrongNs = [...new Set(tools.filter((m) => !m[0].startsWith(NS)).map((m) => m[0]))];
  if (wrongNs.length)
    fail.push(
      `${label} 차단 계약이 낡은 네임스페이스 사용 — 차단이 무효(fail-open): ${wrongNs.slice(0, 3).join(' · ')}${wrongNs.length > 3 ? ` 외 ${wrongNs.length - 3}건` : ''}`
    );
  const denied = new Set(tools.map((m) => m[1]));
  const missing = mustDeny.filter((t) => !denied.has(t));
  if (missing.length) fail.push(`${label} 차단 계약 소실: ${missing.join(' · ')} 가 disallowedTools에 없음`);
}
checkAgentDeny('sap-reviewer.md', '리뷰어', [
  'ReleaseTransport',
  'CreateTransport',
  'ActivateObjects',
  'UpdateClass',
  'DeleteClass',
]);
// 워커는 리뷰어와 달리 write 도구를 **가진 채** 위임된다(P3 구현이 일). 따라서 차단 대상은
// 정책이 위임 금지로 못 박은 두 축뿐이다 — 이 목록을 넓히면 워커가 일을 못하고, 좁히면
// development-loop의 P2/P4 조항이 문서에만 남는다.
checkAgentDeny('sap-worker.md', '워커', [
  'GetTableContents',
  'GetSqlQuery',
  'CreateTransport',
  'ReleaseTransport',
]);

for (const [e, names] of Object.entries(measured)) {
  const pin = pinned.expositions?.[e];
  if (!pin) {
    fail.push(`스냅샷에 exposition '${e}' 없음 — --update로 등재할 것`);
    continue;
  }
  // ①' 스냅샷 자체의 내부 정합: names와 names_sha256이 어긋나면 실패 진단이 거짓말을 한다
  //     (해시는 맞는데 names만 조작돼 있으면 아래 added/removed 목록이 허구가 된다).
  if (sha256((pin.names ?? []).join('\n')) !== pin.names_sha256)
    fail.push(`${e} 스냅샷 내부 불일치: names와 names_sha256이 어긋남 — --update로 재생성할 것`);
  if ((pin.names ?? []).length !== pin.count)
    fail.push(`${e} 스냅샷 내부 불일치: count(${pin.count})와 names 길이(${(pin.names ?? []).length})가 어긋남`);

  // ② 이름 집합 고정 (수가 아니라 이름)
  if (sha256(names.join('\n')) !== pin.names_sha256) {
    const added = names.filter((n) => !pin.names.includes(n));
    const removed = pin.names.filter((n) => !names.includes(n));
    fail.push(
      `${e} 도구 표면 변경 (${pin.count} → ${names.length})` +
        (added.length ? `\n      추가: ${added.join(', ')}` : '') +
        (removed.length ? `\n      삭제: ${removed.join(', ')}` : '') +
        '\n      의도된 변경이면: node interactive/scripts/smoke-mcp.mjs --update'
    );
  }

  const byClass = {};
  for (const n of names) (byClass[classify(n)] ??= []).push(n);

  if (e === 'readonly') {
    // ③ readonly mutation 0
    const mut = byClass.mutation ?? [];
    if (mut.length) fail.push(`readonly에 mutation 도구 ${mut.length}개 노출: ${mut.slice(0, 5).join(', ')}`);

    // ④ readonly 실행 도구는 사전 등재분과 정확히 일치
    const exec = (byClass.execution ?? []).slice().sort();
    const allowed = (pin.execution_exposed ?? []).slice().sort();
    const unexpected = exec.filter((n) => !allowed.includes(n));
    const gone = allowed.filter((n) => !exec.includes(n));
    if (unexpected.length) fail.push(`readonly에 미등재 실행 도구 유입: ${unexpected.join(', ')}`);
    if (gone.length) warn.push(`readonly 실행 도구가 사라짐(개선일 수 있음 — 확인 후 --update): ${gone.join(', ')}`);
  }

  // ⑤ row-data 노출 상태가 기대대로
  const row = (byClass['row-data'] ?? []).slice().sort();
  const rowPin = (pin.row_data_exposed ?? []).slice().sort();
  if (JSON.stringify(row) !== JSON.stringify(rowPin))
    fail.push(`${e} row-data 노출 상태 변경: 기대 [${rowPin}] · 실제 [${row}]`);
}

// ⑥ 어댑터 deny 계약
const denyLines = checkAdapterDeny(pinned.adapter_deny ?? {});

// ⑦ MCP 배선의 env 선언
const wiringLines = checkMcpWiringEnv(pinned.mcp_wiring);

// ── 보고 ───────────────────────────────────────────────────────────────────
for (const [e, names] of Object.entries(measured)) {
  const byClass = {};
  for (const n of names) (byClass[classify(n)] ??= []).push(n);
  const c = (k) => (byClass[k] ?? []).length;
  console.log(
    `${e.padEnd(9)} ${String(names.length).padStart(3)} tools · read ${c('read')} · mutation ${c('mutation')} · 실행 ${c(
      'execution'
    )} · row-data ${c('row-data')}`
  );
}
console.log(`어댑터 deny : ${denyLines.join(' · ')}`);
console.log(`MCP 배선 env: ${wiringLines.join(' · ')} (blocklist 노브 선언 0)`);
if (measured.readonly) {
  const exec = measured.readonly.filter((n) => EXECUTION.includes(n));
  console.log(`\nℹ readonly는 실행 무풍지대가 아니다 — 등재된 실행 도구 ${exec.length}개 노출: ${exec.join(', ')}`);
  console.log('ℹ row-data는 양쪽 exposition 모두 노출 — P2 차단은 어댑터 deny + 호출별 사람 승인이 담당');
}
for (const w of warn) console.log(`\n⚠ ${w}`);

if (fail.length) {
  console.log(`\n❌ 표면 계약 위반 ${fail.length}건:`);
  for (const f of fail) console.log('  - ' + f);
  process.exit(1);
}
console.log('\n✅ 도구 표면 계약 통과 — 이름 집합 고정 · readonly mutation 0 · 실행/row-data 등재분 일치 · 어댑터 deny 유지 · MCP 배선에 blocklist 노브 0');
