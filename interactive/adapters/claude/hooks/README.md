# 안전훅 6종 (선택 기능)

기본 설치 경로에는 훅이 **없다**(설계 v2 §7-4, 2026-08-02). 필수 안전(QA/PRD write·실행
차단, 테이블 blocklist)의 정본은 이제 MCP 서버 번들 자신이다 — 훅이 배선되지 않아도 이
바닥선은 그대로 작동한다. 이 문서가 다루는 6종 훅은 **삭제되지 않았다**: "설정으로 껐다
다시 켤 수 있다"는 전제를 지키기 위해 파일과 설치기가 기한 없이 보존되는 선택
스위치다(R-SWITCH). 배선하지 않은 훅 파일은 세션 토큰·설치 부담이 0이다 — 이 문서가
설명하는 기능은 전부 **훅을 켠 경우에만** 적용된다.

정본 절차는 [core/procedures/setup.md](../../../core/procedures/setup.md) Step 4c(설치
안내·기존 배선 마이그레이션)·Step 6(배선 검증)이다. 이 문서는 그 절차가 가리키는
참고 자료다.

## 훅 6종 — 본질과 켰을 때 복원되는 것

| 훅 (marker) | 이벤트 | 본질 | 실패 모드 | 켰을 때 복원되는 것 |
|---|---|---|---|---|
| `block-forbidden-tables.mjs` | PreToolUse (`GetTableContents`\|`GetSqlQuery`) | 서버 blocklist의 상위 호환 — 활성 프로파일별(`.sapkit/config.json`의 `blocklistProfile`: `minimal`\|`standard`\|`strict`\|`custom`\|`off`) 테이블 차단을 **호출 전에** 판정 | fail CLOSED(빈 페이로드·파싱 실패·blocklist 로드 실패·빌트인 0건 시 deny) | `blocklistProfile` 미설정 시 **strict** 기본값(서버는 standard) · `.sapkit/config.json`의 `blocklistProfile`(5종, `custom`은 서버엔 없는 값 · `off`는 `sap.env`의 `MCP_BLOCKLIST_PROFILE=off`로도 — DEV/QA만) · `blocklist-extend.txt`/`blocklist-custom.txt` 파일 · deny/ask 확인창 |
| `tier-readonly-guard.mjs` | PreToolUse (Create/Update/Delete/Activate/Patch/Release/Write*, RunUnitTest, Runtime\*Profiling, ReloadProfile) | 서버 tier 게이트와 같은 판정(QA/PRD write·실행 차단)을 클라이언트에서 한 번 더 | fail CLOSED(tier 미해석 시 deny) | 서버와 같은 차단을 클라이언트 레벨에서 이중화 — 훅이 없어도 서버가 이미 담당(아래 표) |
| `prefer-sqlquery-explicit-fields.mjs` | PreToolUse (`GetTableContents`\|`GetSqlQuery`) | 비용/UX 조언(잔소리) — 전체 컬럼 조회·`SELECT *` 시 확인 요구, COUNT 등 집계는 예외 | fail OPEN | 확인창(Claude 권한 모드와 무관하게 뜬다 — 정상 모드든 bypass/자동수락 모드든 훅의 ask/deny는 별도 경로) · 활성 프로파일 `config.json`의 `wideReadGuard: "off"`로 DEV/QA에서만 끌 수 있다(PRD는 항상 ask — 아래 소절) |
| `offline-code-analysis.mjs` | PostToolUse (Edit/Write/MultiEdit의 `.abap` · MCP Create/Update) | 로컬 품질 조언(D-049) — **플러그인에 동봉된 검사기 번들**(`checker/sapkit-checker.bundle.cjs`)을 `analyze --stdin --format json`으로 띄워 13룰 판정을 모델에 되먹임, 절대 차단하지 않음 | fail OPEN(번들 부재·기동 실패·시간초과·파싱 실패 시 무음 통과) | 해당 없음 — 번들이 플러그인과 함께 오므로 내려받거나 설치할 것이 없는 순수 부가 기능 |
| `syntax-checker.mjs` | PostToolUseFailure (MCP ABAP Create/Update 실패) | 실패 직후 `CheckSyntax` 실행을 제안하는 조언 | 해당 없음(advisory, 차단하지 않음) | 해당 없음 |
| `transport-validator.mjs` | PreToolUse (MCP ABAP Create/Update, 비-`$TMP`) | 이송 요청 누락 시 상기시키는 조언(non-blocking) | 해당 없음(advisory, 차단하지 않음) | 해당 없음 |

### `prefer-sqlquery-explicit-fields` 끄기 — `wideReadGuard`

전체 컬럼 조회 확인창이 DEV/QA에서 번거로우면 활성 프로파일의 `config.json`에 적는다
(`~/.sapkit/profiles/<별칭>/config.json`, 단일 프로파일 프로젝트는 `.sapkit/config.json`):

```json
{
  "wideReadGuard": "off"
}
```

- 값이 문자열 `"off"`(대소문자·공백 무시) 또는 불리언 `false`일 때만 꺼진다. 오타·부재·읽기 실패는 모두 **켜짐**.
- 셋업에서 「전부 바로 조회」를 골랐다면(`sap.env`의 `MCP_BLOCKLIST_PROFILE=off` — 아래 절) 이 값을 적지 않아도 꺼진다(D-184). tier 규칙은 같다.
- **`sap.env`의 `SAP_TIER`가 정확히 `DEV` 또는 `QA`일 때만** 먹는다. **PRD는 설정과 무관하게 항상 ask.**
- tier를 못 읽으면(`sap.env` 없음 · `SAPKIT_HOME_DIR`가 없는 경로 · 비정규값) 확인창이 남는다 — PRD가 아님을 확인하지 못한 채 풀지 않는다.
- tier는 프로파일의 `sap.env`를 **서버가 읽는 방식 그대로** 읽는다(`export ` 접두 인정). `SAP_TIER` 줄들이 서로 다르거나 별칭의 프로파일에 `sap.env`가 없으면 확인창이 남는다. 서버를 `MCP_ENV_PATH`/`--env-path`로 다른 파일에 붙였다면 훅은 그것을 보지 못한다(`tier-readonly-guard`와 같은 사각).
- 이 훅은 비용 조언이라 안전 게이트가 아니다 — 행 추출 승인·blocklist(`block-forbidden-tables`)는 이 설정과 무관하다.

### `block-forbidden-tables` 프로필 — 누적이다 · 「전부 바로 조회」는 `sap.env`의 `off` 한 줄

- **「전부 바로 조회」는 한 줄이다(D-184).** 셋업이 묻는 「민감 테이블은 매번 승인 / 전부 바로 조회」의
  답은 활성 프로파일 `sap.env`의 `MCP_BLOCKLIST_PROFILE`(`standard` / `off`)로 적힌다. 서버가 읽는 그 줄을
  이 훅과 `prefer-sqlquery-explicit-fields`도 읽어서, `off`면 서버와 훅 둘이 함께 열린다 — `wideReadGuard`나
  `blocklistProfile`을 따로 적을 필요가 없다. 단 **같은 `sap.env`의 `SAP_TIER`가 정확히 DEV/QA일 때만**이다
  (PRD · 못 읽음 · 줄끼리 다름 → 훅은 열지 않는다). `blocklist-extend.txt`는 그래도 거부한다.
  하네스 자체의 권한 확인창은 별개다 — 행 데이터 두 도구는 플러그인이 까는 권한 목록에 없으므로, 사용자가 자기 설정에서
  허용하지 않는 한 하네스는 호출마다 물을 수 있다.
  ⚠ 서버는 tier와 무관하게 `off`를 따른다 — PRD 프로파일에 이 줄이 들어가지 않게 막는 것은 셋업(`setup-state.mjs` —
  쓰고 난 파일의 tier를 본다)이고, 손으로 고친 `sap.env`는 아무것도 검사하지 않는다.
  `config.json`의 `blocklistProfile: "off"`도 훅에서 같은 뜻이다(DEV/QA가 아니면 strict로 떨어진다).
- **프로필은 누적이다.** `standard`는 `minimal` 규칙을 전부 품고, `strict`는 `standard`를 전부 품는다.
  그래서 `minimal` 등급 규칙(개인정보·인증 테이블, `custom-patterns.md`의 구체 패턴)은 프로필을
  `standard`로 바꿔도 꺼지지 않는다. 등급별 범위는 [table_exception.md](../../../core/policies/data-protection/table_exception.md) 「Scope Profiles」.
- **Z/Y 테이블은 이름만으로는 걸리지 않는다**(D-183 · 0.16.1부터 — 그 전에는 예시 설명 행이 규칙으로
  읽혀 모든 Z 테이블에 확인창이 떴다). 걸리는 것은 `custom-patterns.md`의 구체 패턴(`ZHR_*` 등 — 확인창)과
  프로젝트가 직접 적은 이름뿐이다. **개인정보가 든 Z 테이블은 직접 적는다**:
  - 훅: `.sapkit/blocklist-extend.txt`에 한 줄에 하나(`*` 와일드카드 가능) — 모든 프로필에서 deny.
  - 서버 바닥선(훅을 꺼도 막히게): 활성 프로파일 `sap.env`의 `MCP_BLOCKLIST_EXTEND`(쉼표·공백 구분) — 아래 표의 서버 blocklist 칸.
- **내장 목록을 통째로 끄는 것은 `custom`이다.** 내장 규칙을 전부 버리고 `.sapkit/blocklist-custom.txt`를
  그 자리에 쓴다 — `blocklist-extend.txt`는 여전히 얹히고, 이름을 읽어 낼 수 없는 동적 참조(`FROM (lv_tab)`)는
  여전히 묻는다. 두 목록 파일이 다 없으면 이름이 읽히는 테이블은 이 훅을 그냥 지난다. ⚠ **훅 층의 이야기다**: 서버
  blocklist는 `custom`을 모르고 기본 `standard`로 그대로 작동한다(예: `USR02`는 훅이 통과시켜도 서버가 거부한다).
  서버까지 열려면 `sap.env`에 `custom`이 아니라 `off`를 쓴다(맨 위 항목).
- `wideReadGuard`(위 절)는 이 훅과 무관하다 — 그것을 꺼도 이 확인창은 그대로다.

## 훅 없는 기본 상태의 보호 (정직 표)

훅을 하나도 설치하지 않아도 다음 층은 그대로 작동한다 — 무방비 상태가 아니다. 다만
각 층의 한계를 정직하게 적는다:

| 층 | 담당 | 한계 |
|---|---|---|
| 서버 blocklist | 보호 테이블 거부(deny/ask) · ask층은 `acknowledge_risk` 자기신고 + stderr 감사 | 기본값 `standard`(훅 기본 strict보다 한 단계 낮음). 서버가 실제 받는 `MCP_BLOCKLIST_PROFILE` 값은 **`minimal`·`standard`(기본)·`strict`·`off` 4종뿐**이며 그 밖의 값은 조용히 `standard`로 폴백한다(실측, `sapkit-engine/src/safety/blocklist.ts`) — 훅의 `custom`은 서버엔 없는 값이다. **노브 3종(`MCP_BLOCKLIST_PROFILE`·`MCP_BLOCKLIST_EXTEND`·`MCP_ALLOW_TABLE`)의 통로는 둘이다** — 활성 프로파일의 `sap.env`, 그리고 **서버 프로세스 env**(MCP 서버 등록의 `env` 블록·셸 export). **그러나 프로세스 env는 조일 수는 있어도 풀 수는 없다**(D-096): `MCP_ALLOW_TABLE`은 **프로파일 파일에서만** 읽고, 층 이름은 프로파일보다 **더 조일 때만** 먹으며, `MCP_BLOCKLIST_EXTEND`는 두 통로의 **합집합**이다. ⚠ 2026-08-19 엔진 교체(D-095) 전에는 프로파일 `sap.env` 하나뿐이었다 — 구 엔진이 기동 시 프로세스 env의 이 3종을 지웠기 때문이다. ask는 자기신고이지 하드 게이트가 아니다(D-043 ⓑ). |
| 서버 tier 게이트 | QA/PRD write·실행 차단, tier 미해석 시 write fail-closed | stdio 경로 배선은 이 릴리스의 엔진 수리로 확보됐다 — `conformance-server-gates.mjs`가 매 CI에서 검증한다 |
| Claude 권한창 | permissions-template의 실데이터 2종 제외 → 정상 권한 모드에서 호출별 승인 | bypass/자동수락 모드에서는 이 승인창 자체가 뜨지 않는다 |
| Codex `disabled_tools` | row-data 2종(`GetTableContents`/`GetSqlQuery`) 하드 차단 | 사용자가 `~/.codex/config.toml`에 직접 설정(자동 배선 여부는 실측 진행 중) — [adapters/codex/README.md](../../codex/README.md) 참고 |

> **⚠ 바닥선을 누가 낮출 수 있는가** (D-095 ⓒ → **정정 D-096**)
>
> 위 두 통로 중 **프로세스 env는 교체로 새로 열린 것**이다. 교체 직후 한때는 `off`와
> `MCP_ALLOW_TABLE`까지 그 통로로 들어와 「누가 서버측 바닥선을 낮출 수 있는가」가
> 실제로 넓어져 있었고, **실측에서 보호 테이블이 새 나갔다.** D-043의 소유자 머신
> 예외가 실데이터 호출별 사람 승인을 **이 바닥선**으로 대체했으니 가벼운 자리가 아니다.
> **D-096이 그 방향을 되돌렸다** — 프로세스 env는 이제 조일 수만 있다. 세 가지가 그
> 자리를 지킨다:
>
> 1. **기본값은 잠긴 채다.** 노브가 하나도 없으면 `standard`이고, 알 수 없는 값은
>    `standard`로 폴백한다. ⚠ 「오타는 조일 수만 있다」는 **부정확**하다 — `off`·`minimal`
>    오타는 조이지만 **`strict` 오타는 `standard`로 내려온다.** 정확한 문장은 「오타가
>    기본값 **아래로** 파고들지는 못한다」다.
> 2. **푸는 쪽은 프로파일 파일 소유다.** `MCP_ALLOW_TABLE`은 프로세스 env에서 아예 읽지
>    않고, 층 이름은 프로파일보다 조일 때만 먹는다 — **프로파일이 그 키에 침묵해도**
>    그렇다. `conformance-server-gates.mjs`의 **B2p·B2p3**이 매 CI에서 실호출로 단언한다.
>    (교체 직후에는 단순 병합이라 「프로파일이 그 키를 적었을 때만」 이겼고, 제품 마법사가
>    셋 중 하나만 쓰므로 실측에서 보호 테이블이 나갔다 — D-096이 그 자리를 닫았다.)
> 3. **제품이 발행하는 MCP 배선에는 그런 키가 0개다.** `.mcp.json`(Claude)과
>    `adapters/codex/.mcp.json`은 `NODE_PATH` 하나만 선언하며, `smoke-mcp.mjs`의 ⑦번
>    검사가 **다섯 키**(blocklist 노브 3종 + `MCP_ENV_PATH`·`SAPKIT_HOME_DIR`)에 대해
>    그 사실을 단언한다 — 레포 안에서 바닥선을 낮출 수 있는 자리를 닫아 둔 것이다.
>    (매니페스트 드리프트 검사로는 못 막는다: 생성기 자체에 노브가 들어가면 생성물과
>    생성기는 여전히 일치한다.)
>
> ⚠ **이 규칙은 파일의 「내용」에 대한 것이지 「어느 파일인가」에 대한 것이 아니다.**
> `MCP_ENV_PATH`(또는 `SAPKIT_HOME_DIR`)를 프로세스 env로 돌려 **다른 `sap.env`를
> 고르게** 만들고 그 파일에 `MCP_ALLOW_TABLE` 한 줄을 적으면 바닥선은 열린다. 그러니
> 「프로파일 파일에만」을 절대문으로 읽지 말 것 — 정확히는 **여는 값을 적을 수 있는
> 곳이 프로파일 파일뿐**이라는 뜻이다. 그래서 위 3번의 금지 목록에는 blocklist 노브
> 3종뿐 아니라 **`MCP_ENV_PATH`·`SAPKIT_HOME_DIR`도 들어 있다**(레포가 발행하는 배선
> 한정). 셸·argv 쪽 절반은 D-043 ③의 "여는 쪽이 옵트인" 그대로다.
>
> 모든 `MCP_ALLOW_TABLE` 우회는 이름과 함께 stderr 감사줄로 남는다.

**훅을 켜면 복원되는 것**: strict 기본값 · `.sapkit/config.json`의 `blocklistProfile`(`custom`·`off`
포함 5종) · `blocklist-extend.txt`/`blocklist-custom.txt` 파일 · 권한 모드와 무관한 ask
확인창. 위 표의 항목들은 훅 없이도 이미 작동하는 바닥선이고, 이 문단의 항목들은 **훅을
켠 경우에만** 추가로 적용된다.

## 설치

```
node "<PLUGIN_ROOT>/adapters/claude/hooks/install-hooks.mjs"              # 사용자 설정 (~/.claude/settings.json)
node "<PLUGIN_ROOT>/adapters/claude/hooks/install-hooks.mjs" --project .  # 프로젝트 설정 (<프로젝트>/.claude/settings.json)
```

- 6종을 한 번에 등록한다: `block-forbidden-tables`·`tier-readonly-guard`·
  `prefer-sqlquery-explicit-fields`·`offline-code-analysis`·`syntax-checker`
  (PostToolUseFailure)·`transport-validator`.
- **멱등**: marker(스크립트 파일명) 기준으로 upsert — 재실행해도 같은 내용이면 파일
  diff가 0이다. 이미 설치된 다른 훅(SAPKIT 소유가 아닌 것)이나 `hooks` 밖의 키
  (`permissions`·`env` 등)는 절대 건드리지 않는다.
- 각 훅의 command는 버전 무관 marketplace 고정 경로
  (`~/.claude/plugins/marketplaces/agentic-sap/interactive/adapters/claude/hooks/<script>`)를
  우선 사용하고, 없으면 이 설치기와 같은 폴더의 경로로 폴백한다 — 플러그인 업데이트
  뒤에도 command 경로가 죽지 않는다.
- 설치 직후 콘솔에 훅별 matcher·command·테스트 방법(`testHint`)이 출력된다 — 그대로
  사용자에게 보여줄 것.

## 제거

```
node "<PLUGIN_ROOT>/adapters/claude/hooks/install-hooks.mjs" --uninstall             # 사용자 설정에서 제거
node "<PLUGIN_ROOT>/adapters/claude/hooks/install-hooks.mjs" --project . --uninstall # 프로젝트 설정에서 제거
```

marker 기준으로 SAPKIT 훅만 제거하고 다른 훅·설정 키는 그대로 둔다. 아무것도 설치돼
있지 않으면 "nothing to remove"로 무변화 no-op이다.

## 검증

세 가지 방법이 있고 커버리지가 다르다 — 하나만으로 전부를 확인했다고 가정하지 말 것.

1. **재설치 자체가 상태 조회를 겸한다** — 옵션 없이 위 설치 명령을 다시 실행하면 콘솔에
   현재 등록된 6종 각각의 `installed`/`updated`, matcher, command, `testHint`가 그대로
   출력된다(이미 같은 내용이면 파일은 건드리지 않는다).
2. **`/sapkit:setup` Step 6**이 프로젝트 `.claude/settings.json`(및 Step 4c가 찾은 범위 —
   사용자 `~/.claude/settings.json`)을 직접 읽어, 등록된 각 훅의 command가 가리키는
   스크립트 경로가 실제로 존재하는지 확인한다 — 플러그인 캐시 이동·마켓명 변경 등으로
   끊긴 죽은 경로를 FAIL로 보고한다.
3. **`node interactive/scripts/doctor.mjs`**의 "⑧ SAPKIT 훅 배선" 검사 — 사용자
   `~/.claude/settings.json`과 프로젝트 `.claude/settings.json`·`settings.local.json`
   **세 곳 모두**를 스캔한다(설계 v2 §9-2 항목 8). `PROJECT_DIR = process.cwd()` 기준이라
   사용자의 실제 SAP 프로젝트 디렉터리에서 실행하면 그 프로젝트가 대상이 된다 — 이 문서
   초안 시점엔 플러그인/레포 자신의 디렉터리만 보던 좁은 범위였으나, 그 갭은 이미
   메워졌다. v2부터 훅 미배선이 기본값이므로 **미배선은 INFO**(정상 — 결함 아님)로
   보고하고, **죽은 경로만 WARN**한다.

## 기존 사용자 마이그레이션

과거 setup이 훅을 자동 설치하던 시절부터 이어온 배선이 있다면(사용자
`~/.claude/settings.json`·프로젝트 `.claude/settings.json` 어느 쪽이든), `/sapkit:setup`을
다시 실행할 때 Step 4c가 그 배선을 보고하고 제거 여부를 **한 번만** 묻는다. 유지를
선택해도 정상 상태다 — 이제는 삭제 대상이 아니라 선택 기능이기 때문이다. 제거를
승인하면 위 "제거" 절의 `--uninstall`을 실행한다.

## 출력 표기 규약 (고칠 때 지킬 것)

훅 출력의 브랜드 표기는 **세 갈래**이고, 갈래마다 형태가 정해져 있다. 갈래를 섞으면
같은 세션에 서버측 거부와 훅측 거부가 나란히 뜰 때 두 층이 다른 제품처럼 보인다.

| 갈래 | 형태 | 쓰는 훅 |
|---|---|---|
| **관문 판정** (엔진측 게이트의 클라이언트 거울) | `sapkit <관문> — <판정>` — **소문자** | `block-forbidden-tables` · `prefer-sqlquery-explicit-fields` · `tier-readonly-guard` |
| **조언 태그** (`additionalContext` 주입) | `[SAPKIT <라벨>]` — 대괄호 안 **전부 대문자** | `syntax-checker` · `transport-validator` · `offline-code-analysis` |
| **운영자 콘솔** | `[sapkit] …` — **소문자** | `install-hooks` |

규칙은 하나다: **`sapkit`은 기계 토큰이라 소문자**(엔진이 내는 `sapkit blocklist (profile: …) —`·
`[sapkit] profile: …`, 런타임 디렉터리 `.sapkit`, CLI `sapkit analyze`와 같은 자리)이고,
**전부 대문자인 태그 안에서만 `SAPKIT`**으로 쓴다. 산문 안의 브랜드도 소문자다.
`SAPKIT_HOME_DIR`처럼 환경변수 이름은 이 규약 밖이다.

⚠ **엔진 문면과 짝을 이룬다** — `sapkit blocklist —`는 엔진의 같은 거부 메시지를 그대로
비추는 자리다. 훅만 바꾸면 두 층이 갈라지므로, 갈래 ①의 표기를 바꾸려면
`sapkit-engine/`의 대응 문면과 **함께** 움직여야 한다.

⚠ **라벨은 시험이 잰다** — `test-hook-decisions.mjs`가 판정 이유의 부분 문자열을
대소문자 그대로 대조한다(예: `TRANSPORT CHECK`). 라벨을 고치면 그 케이스도 함께 고칠 것.

## 연속성 스위치 — 안전훅이 아니다 (별개 편의 기능)

**이 훅은 위 6종에 속하지 않는다.** 안전 판정을 하지 않고, 무엇도 막지 못하며, 설치기도
따로다. 6종은 `install-hooks.mjs`가, 이 하나는 `continuity/install-continuity-hook.mjs`가
각각 **자기 것만** upsert·제거한다 — 이 스위치를 켜거나 끄는 일이 안전훅 6종의 배선을
건드리지 않고, 그 반대도 마찬가지다. 6종 번들과 그 시험 계약은 이 절과 무관하다.

- **자리**: `adapters/claude/hooks/continuity/session-continuity.mjs`
- **이벤트**: `SessionStart` (matcher `startup`\|`resume`\|`clear`\|`compact`)
- **본질**: 세션 시작 시 **짧은 포인터 한 줄**을 주입한다 — "이 프로젝트에 재개점이 있다".
  **파일의 내용은 싣지 않는다.** 읽고 갱신하는 것은 `handoff` 스킬(`/sapkit:handoff`)의
  몫이다 — 정본 절차 [core/procedures/handoff.md](../../../core/procedures/handoff.md).
- **말하는 자리는 하나뿐**: 프로젝트 루트에 1행 마커 `<!-- sapkit:continuity -->`를 가진
  `HANDOFF.md`가 있을 때(탐지는 앞 20줄 스캔). 파일이 없거나, 동명 파일에 그 마커가
  없거나, 읽지 못하면 — **나머지 상태는 전부 침묵**이다. 마커 없는 동명 파일은 범위
  밖이라 sapkit이 만들지도 갱신하지도 않는다.
- **실패 모드**: fail OPEN. 조언(advisory)이라 **차단 능력 자체가 없다** — 이 훅의 오작동이
  도구 호출을 막는 경로는 존재하지 않는다.
- **출력 표기**: 위 [출력 표기 규약](#출력-표기-규약-고칠-때-지킬-것)의 **갈래 ② 조언
  태그** — `[SAPKIT CONTINUITY]`. 규약 본문은 그 절이 정본이다.

6종과 마찬가지로 **기본은 미배선**이다. 어떤 설치 경로도 이 스위치를 알아서 켜지 않으며,
켜는 것은 사용자가 아래 명령을 실행했을 때뿐이다.

### 설치 · 제거 · 검증

```
node "<PLUGIN_ROOT>/adapters/claude/hooks/continuity/install-continuity-hook.mjs"              # 사용자 설정 (~/.claude/settings.json)
node "<PLUGIN_ROOT>/adapters/claude/hooks/continuity/install-continuity-hook.mjs" --project .  # 프로젝트 설정
```

제거는 둘 중 어느 쪽이든 `--uninstall`을 덧붙인다:

```
node "<PLUGIN_ROOT>/adapters/claude/hooks/continuity/install-continuity-hook.mjs" --uninstall
node "<PLUGIN_ROOT>/adapters/claude/hooks/continuity/install-continuity-hook.mjs" --project . --uninstall
```

검증: `node interactive/scripts/doctor.mjs`의 "⑧ SAPKIT 훅 배선" 검사가 이 스위치도 함께
본다(6종과 같은 세 설정 파일 스캔). 판정 규칙도 같다 — **미배선은 INFO**(정상 · 결함
아님)이고, 배선돼 있는데 command 경로가 죽었을 때만 WARN이다.

## 관련 문서

- [core/procedures/setup.md](../../../core/procedures/setup.md) — Step 4c(설치 안내)·
  Step 6(배선 검증)
- [core/policies/data-protection/](../../../core/policies/data-protection/) —
  `block-forbidden-tables.mjs`가 읽는 blocklist 원본
- [adapters/codex/README.md](../../codex/README.md) — Codex의 등가 방어선(`disabled_tools`
  하드 차단, 훅 없음)
- [checker/UPDATE-RUNBOOK.md](../../../checker/UPDATE-RUNBOOK.md) —
  `offline-code-analysis.mjs`가 띄우는 동봉 검사기 번들의 정체·재번들 절차
