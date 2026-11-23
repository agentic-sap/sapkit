# Claude Code 어댑터 (기준 구현)

레포 루트가 곧 플러그인 루트다 — 플러그인 캐시에 core/·server/가 포함되어야 하므로
매니페스트(.claude-plugin/)·스킬 래퍼(skills/)·리뷰 에이전트(agents/)·MCP 등록(.mcp.json)은
루트에 있고, 이 디렉토리는 **패키지 밖 설치물**(안전훅·권한 템플릿)을 담는다.

## 설치

```
/plugin marketplace add D:\claude for SAP\sap-agentic-harness
/plugin install sapkit@agentic-sap
```

배포본은 로컬 경로 대신 `/plugin marketplace add agentic-sap/sapkit`.

재시작 후 확인: `/sapkit:troubleshooting` 스킬 존재 + `sap` MCP 서버 연결
(프로파일 없으면 inspection-only 모드로 뜸 — 정상).

## 빠른 시작 — `/sapkit:setup` (권장)

설치·재시작 후 `/sapkit:setup`을 실행하면 아래 수동 단계 대부분(SAP 연결 프로파일·
`.sapkit/` 파일 2개·권한 템플릿 병합·안전훅 스위치 안내)을 대화형
마법사가 대신하고 층별 자가 점검으로 끝난다. 훅 설치는 기본 단계가 아니라 마법사가
안내만 하고 명시 요청 시에만 실행한다(아래 "안전훅 6종" 참고). 아래 절들은 수동 경로
정본이자 마법사 폴백이다. 정본 절차 = `core/procedures/setup.md`.

## SAP 연결 (connected 프로필)

1. `~/.sapkit/profiles/<alias>/sap.env` 작성(`$SAPKIT_HOME_DIR` 설정 시 그 하위) — 키 목록은
   [core/project-context.md](../../core/project-context.md) · **SAP_TIER 필수**
2. 프로젝트에 `.sapkit/active-profile.txt`(별칭 1줄) + `.sapkit/config.json`
   (sapVersion·abapRelease·activeModules·industry·country)

## 로컬 오프라인 검증 — SAPKIT 검사기 (동봉)

SAP 반영 전 `.abap`을 로컬에서 미리 점검하는 **SAPKIT 검사기**는 플러그인에 함께
온다 — 내려받을 것도 설치할 것도 없다. SAP에 접속하지 않고 MCP 모드도 없다.

```
node "PLUGIN_ROOT/checker/sapkit-checker.bundle.cjs" lint <파일>
node "PLUGIN_ROOT/checker/sapkit-checker.bundle.cjs" analyze <파일> --format json
```

명령 4종(`lint`·`parse`·`analyze`·`check`)·exit 계약·두 품질 표면의 차이:
[core/procedures/troubleshooting.md §7](../../core/procedures/troubleshooting.md#7-sapkit-checker--local-offline-analysis-bundled).

## 안전훅 6종 (기본 미설치, 선택 스위치)

2026-08-02 설계 v2부터 `/sapkit:setup`은 훅을 자동 설치하지 않는다 — 안전의 정본은
서버 번들 자체 게이트(QA/PRD write·실행 차단, 테이블 blocklist)이고, 훅은 그 위에
얹는 선택 이중화다. 6종(block-forbidden-tables·tier-readonly-guard·
prefer-sqlquery-explicit-fields·offline-code-analysis·syntax-checker·
transport-validator)의 본질·설치/제거/검증·기존 사용자 마이그레이션은
[hooks/README.md](hooks/README.md)가 정본이다. 최소 설치 명령:

```
node adapters/claude/hooks/install-hooks.mjs --project <프로젝트 경로>
```

## 권한 템플릿 (구 trust-session 대체)

`permissions-template.json`의 allow 목록을 프로젝트 `.claude/settings.local.json`에
병합하면 SAP 도구 승인 프롬프트가 사라진다. **GetTableContents/GetSqlQuery는 의도적으로
빠져 있다** — 매 호출 사람 승인 유지. 네임스페이스 접두어(`mcp__plugin_sapkit_sap__`)는
설치 후 실제 도구명과 대조해 다르면 `SAPKIT_TOOL_NS=<실측 접두어> node scripts/gen-permissions.mjs`로 재생성.

### 빌드 권한 부분 목록 — `permissions-build.json`

전체 템플릿보다 **좁은 목록**이다. `permissions-template.json`에서 **되돌리기 어려운
일**(삭제 `Delete*` · 이송 생명주기 `CreateTransport`·`ReleaseTransport` · **패키지 생성**
`CreatePackage` · 런타임 실행·프로파일링·덤프 조회 `Runtime*`)과
**실데이터**(`GetTableContents`·`GetSqlQuery`)를 빼고 남긴 것 — 즉 만들기·고치기·활성화·
구문검사·단위테스트·읽기 도구다. 뺀 것들은 계속 호출별 승인 창이 뜬다. **제외 목록의 세부는
조정할 수 있으나 원칙은 고정**이다.
`CreatePackage`가 제외인 이유는 `AGENTS.md`의 **P4** 정의가 「package/request create」이고,
도구 표면에 `DeletePackage`가 없어 **이 제품의 도구로는 되돌릴 수 없기** 때문이다.

⚠ **파생의 방향은 fail-open이다.** 「템플릿에서 제외 패턴에 걸리는 것만 뺀다」이므로, 어느
패턴에도 안 걸리는 **새 도구는 그대로 이 목록에 실린다**(= 설치 때 이 목록을 고르면 병합에 포함된다).
그러므로 **목록을 재생성할 때 새로 들어온 이름을 사람이 확인하는 것**이 이 기제의
안전장치다 — 생성물 `_comment`가 같은 말을 든다.

**제안 시점** — `/sapkit:setup`의 4a(권한 단계)에서 **한 질문 안에서** 고르게 한다: 전체
템플릿 / 이 부분 목록만 / 안 함. 어느 목록을 고르든 프로젝트 `.claude/settings.local.json`의
`permissions.allow`에 **추가 병합만** 한다(삭제·재정렬 금지, 병합 뒤 개수가 줄면 되돌림,
죽은 접두어는 보고만). 안 함이면 현행대로 창이 뜬다. create-program은 이 제안을 하지 않는다 —
설계 승인 뒤에는 묻지 않고 바로 만든다. 이미 설치를 끝낸 프로젝트는 이 제안을 다시 만나지
않는다 — 설치를 다시 돌리거나 허용 창의 「항상 허용」을 쓰면 된다(실데이터 2종은 예외 — 늘
호출별로 묻는다). Codex·Antigravity에는 sapkit이 병합할 허용 목록 기제가 없어 그 두
호스트에서는 4a를 건너뛰고 각 어댑터 README의 권한 절을 가리킨다.

**미실측 유보** — 병합이 **같은 세션에 즉시 먹는지는 실측하지 않았다**. 병합 뒤에도 창이
뜨면 한 번 허용해 주면 되고, 늦어도 다음 세션부터는 뜨지 않는다. 어느 쪽이든 안전한
방향이다(안 먹으면 창이 뜰 뿐, 열리지는 않는다).

**생성·검사** — 손으로 고치지 않는다. 파생은 `node scripts/gen-permissions.mjs --derive-build`
(템플릿을 걸러서 만들며 서버를 띄우지 않는다)이고, 템플릿을 재생성하면 같은 실행에서 부분
목록도 다시 쓴다 — 둘이 갈라지지 않게 하기 위해서다. 제외가 지켜지는지는
`smoke-mcp.mjs`의 어댑터 deny 계약 `claude_build` 항목이 상시로 잰다(음성시험 있음).

## 구현 위임 (execution_owner = delegated)

이 어댑터는 워커(`sapkit:sap-worker` 서브에이전트)를 사용자 개입 없이 호출할 수 있으므로
**create-program(Full)의 기본 소유자는 `delegated`다** — 해석 결과는 Phase 3.5의 **조용한
기록 단계**에서 `state.json`에 기록될 뿐 따로 묻지 않는다. 사용자가 이 대화가 직접 구현하라고
("main") 말해 두면 그대로 따른다(explicit로 기록).
메인 대화는 조율·리뷰 배정·검증 관찰을 유지하고, 워커는 배정된 슬라이스만 구현한 뒤 압축
결과(변경 객체·판단·실행한 검증·블로커)를 돌려준다. 계약 정본은 `agents/sap-worker.md`,
경계 정본은 `core/policies/development-loop.md`.

- **기계 차단**(`disallowedTools`): `GetTableContents`·`GetSqlQuery`(P2 실데이터) ·
  `CreateTransport`·`ReleaseTransport`(P4 이송). 정책이 위임 불가로 못 박은 두 축이고,
  이 4줄이 죽으면 `smoke-mcp.mjs`가 실패한다(음성시험 4건).
- **가진 채 위임되는 것**: 나머지 write 도구 — P3 구현이 워커의 일이다. 리뷰어와 달리
  워커는 Create/Update/Activate를 쓴다.
- **절차 차단**(기계 아님): 컨트롤 아티팩트(`state.json`·`approval.json`·
  `verification.json`·`review-*.json`) 쓰기 · 자기 리뷰 · 중첩 워커 스폰.
- 리뷰는 언제나 `sapkit:sap-reviewer`가 별도 컨텍스트에서 한다 — 워커가 자기 변경을
  리뷰하는 경로는 구조적으로 없다.

**미실측 유보**: 위임된 P3 write가 권한 프롬프트를 메인 UI로 올려 attended 요건
(D-025)을 유지하는지는 라이브 미확인이다. 훅·권한 층은 호출자와 무관하게 부모
프로세스에서 돌므로 유지될 것으로 보이지만, 실측 전에는 단정하지 않는다 — 종결
조건은 아래 E2E 체크리스트의 "위임 ③" 항목이다.

## E2E 체크리스트 (L3 완료 기준)

어댑터-코어 동기화 전반 점검: `node interactive/scripts/doctor.mjs` (3사 동기화 점검)

- [ ] 플러그인 설치 + MCP 연결 (inspection-only라도 tools 노출 확인)
- [ ] 네임스페이스 접두어 실측 → 권한 템플릿 재생성 여부 판정
- [ ] install-hooks 경로 재배선 확인 (플러그인 캐시 경로 기준)
- [ ] FI 상담 1건: `/sapkit:ask-consultant` → FI 페르소나 로드 → 프로젝트 컨텍스트 반영 답변
- [ ] `/sapkit:create-program` 1건: 스펙 승인 게이트 → 구현 → **sap-reviewer 새 컨텍스트 리뷰** → 기계 검증 체인
- [ ] 위임 ① owner 해석: Phase 3.5 조용한 기록 단계에서 execution_owner가 state.json에 기록되는가 (기본 delegated · selection_source 병기)
- [ ] 위임 ② worker spawn: Phase 4에서 sapkit:sap-worker가 실제로 기동되는가 (메인 대리 구현 0)
- [ ] 위임 ③ P3 권한 라우팅: 워커의 비허용 도구 호출 시 권한 프롬프트가 메인 UI에 뜨는가 (D-051 ⓐ — allowlist 병합 환경에선 비허용 호출이 실제 발생한 런에서만 종결 판정)
- [ ] 위임 ④ reviewer spawn: Phase 6에서 sapkit:sap-reviewer가 새 컨텍스트로 기동되는가 (메인 셀프 체크리스트 0 — 별도 결함으로 판정)
- [ ] 위임 ⑤ resume 호환: owner 없는 구버전 state.json 재개 시 1회 해석·기록되는가

## 활성 스코프 (2026-07-10 실측)

`claude plugin install ... --scope local`로 설치하면 이 프로젝트의
`.claude/settings.local.json`(git 미추적)에만 enabledPlugins가 기록된다 —
**나만 + 이 프로젝트만**. 다른 프로젝트 세션에는 로드되지 않는다.
전 프로젝트 공유가 필요하면 `--scope user`, 팀 공유는 `--scope project`.
