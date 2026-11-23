# Antigravity 어댑터

설계(§4-2)의 "Claude 어댑터 import + 보정" 예상보다 좋은 결과 — **직설치가 그대로 동작**한다
(agy 1.0.7 실측, 2026-07-10). 루트 `plugin.json`(agy용 매니페스트) 하나만 추가하면
같은 레포가 Antigravity 플러그인이다.

## 설치 (실측 통과)

```
agy plugin validate "D:\claude for SAP\sap-agentic-harness"   # skills 14 + agents 1 processed
agy plugin install  "D:\claude for SAP\sap-agentic-harness"
```

임포트 위치: `~/.gemini/config/plugins/sapkit/`(**D-041 개명에서 파생한 예상값** — agy 재설치
미수행) — **core/·server/ 포함 전체 복사**라
스킬 래퍼의 PLUGIN_ROOT 상대 해석이 유지된다. 갱신 시 재설치 필요(레포 수정이 자동 반영되지
않음 — doctor 점검 대상).

어댑터-코어 동기화 점검: `node interactive/scripts/doctor.mjs` (3사 동기화 점검)

빠른 시작: 설치 후 `setup` 스킬을 실행하면 SAP 연결 파일(프로파일·`.sapkit/` 2개)
생성과 자가 점검을 대화형으로 대신한다 — 단 권한·훅 자동 단계는 Claude Code 전용이라,
Antigravity에서는 마법사가 이 README의 해당 절(MCP 수동 등록)로 안내한다.
정본 절차 = `core/procedures/setup.md`.

## MCP 서버 등록 (전역 — agy 1.0.7 플러그인 번들 미지원 실측)

`plugin.json`의 mcpServers 포인터/인라인/`mcp.json` 모두 "skipped" — MCP는 Antigravity
전역 설정에 수동 등록한다. **파일이 둘이며 용도가 다름 (2026-07-10 L6 실측)**:

| 파일 | 읽는 주체 |
|---|---|
| `~/.gemini/config/mcp_config.json` | **agy CLI** (`--print` 포함) — CLI 테스트는 이 파일이 정본 |
| `~/.gemini/antigravity/mcp_config.json` | Antigravity IDE(Agent Manager) |

둘 다(또는 필요한 쪽에) 다음을 등록:

```json
{
  "mcpServers": {
    "sap": {
      "command": "node",
      "args": ["D:\\claude for SAP\\sap-agentic-harness\\interactive\\server\\launch.cjs", "--exposition=readonly"],
      "env": { "NODE_PATH": "D:\\claude for SAP\\sap-agentic-harness\\interactive\\server\\runtime-deps\\keyring\\node_modules" }
    }
  }
}
```

(write 세션은 프로젝트 `.sapkit/config.json`의 `"toolSurface": "development"` 권장 — 활성
프로파일이 `SAP_TIER=DEV`일 때만 열린다. 명시 `--exposition=readonly,high` 인자도 계속
동작하며 config보다 우선한다 — Codex 어댑터 README의 도구면 절과 동일)

주의 2가지 (2026-07-10 L3 E2E 반영):
- **경로에 `interactive\\` 포함** — 레포 통합 후 서버 위치가 바뀜 (구 경로는 파일 없음).
- **`launch.cjs`(shim)를 가리킬 것** — `server.bundle.cjs` 직접 호출은 항상 mock 연결.
  shim이 `<cwd>/.sapkit/active-profile.txt`를 읽어 연결을 배선하므로, 연결은
  Antigravity가 서버를 띄운 작업 폴더 기준 — 없으면 inspection-only(정상 폴백).

## Rules (상시 주입 안전 규칙)

워크스페이스 `.agents/rules/sap-standards.md`에
[core/policies/sap-standards.md](../../core/policies/sap-standards.md)의 Always-on
summary 섹션만 복사한다 (파일당 12,000자 한도 — 요약만, 상세는 경로 참조).

## 세션 간 연속성 (HANDOFF.md · RUN-PLAN.md)

사용자 SAP 프로젝트 루트의 재개점 2종 — `HANDOFF.md`(어디까지 갔는가)와
`RUN-PLAN.md`(다음 큐) — 은 `handoff` 스킬이 관리한다. **Antigravity에는 훅 등가물이
없다** — 세션 시작 훅은 Claude Code에만 있는 기제이므로, 그 자리를 대신하는 것은 위
Rules 절의 **정적 안내**다. 같은 rules 파일에 한 줄을 함께 적어 둔다: "세션 시작 시 마커
있는 `HANDOFF.md`를 읽고, 마감할 때 `handoff` 스킬로 `RUN-PLAN.md`까지 갱신한다."

대상은 sapkit이 세운 재개점뿐이다 — 1행에 마커 `<!-- sapkit:continuity -->`가 없는 동명
파일은 범위 밖이라 만들지도 갱신하지도 않는다. 소유권 판정·승인 관문·줄 수 상한
(`HANDOFF.md` 500 · `RUN-PLAN.md` 300, 초과 시 `archive/`로 이관 — 삭제 아님)의 정본은
[core/procedures/handoff.md](../../core/procedures/handoff.md).

## 로컬 오프라인 검증 — SAPKIT 검사기 (동봉)

SAP 반영 전 `.abap`을 로컬에서 미리 점검하는 **SAPKIT 검사기**는 플러그인에 함께
온다 — 내려받을 것도 설치할 것도 없다. SAP에 접속하지 않고 MCP 모드도 없다.

```
node "PLUGIN_ROOT/checker/sapkit-checker.bundle.cjs" lint <파일>
node "PLUGIN_ROOT/checker/sapkit-checker.bundle.cjs" analyze <파일> --format json
```

Antigravity에는 훅이 없으므로 필요할 때 위 명령을 직접 부른다. 명령 4종
(`lint`·`parse`·`analyze`·`check`)·exit 계약·두 품질 표면의 차이:
[core/procedures/troubleshooting.md §7](../../core/procedures/troubleshooting.md#7-sapkit-checker--local-offline-analysis-bundled).

## 질문 형식 · 권한 안내

말투 정본은 [`core/policies/plain-language.md`](../../core/policies/plain-language.md)다. 그
정책은 **호스트가 선택 창을 주면 선택 창, 없으면 같은 내용을 번호 붙은 글로** 묻게 한다.
**이 어댑터에는 선택 창이 없다고 가정한다** — 그러므로 질문은 항상 **번호 붙은 글**로 간다
(한 번에 묻는 항목 ≤4, 항목당 선택지 ≤4, 추천안을 첫 번째에 「(추천)」과 함께). 후보가 4를
넘는 칸은 추천 3 + 열린 칸으로 접고 나머지는 본문에 한 줄로 나열한다.

**권한**: Claude Code 어댑터에는 설치 절차의 권한 단계에서 「미리 허용」을 고르게 하는 **전체
템플릿과 부분 목록**이 있다. **이 어댑터에는 그 기제가 없다** — 아래 「안전 모델 주의」가 적듯
**도구 호출별 승인이 현재 유일한 실효 방어선**이고, 그것을 플러그인이 대신 풀어 주는 것은 이
호스트에서 안전 모델을 깨는 일이다. 그래서 이 호스트에서 설치 절차는 그 단계를 묻지 않고 이
절을 가리킨다. 요지는 이렇다:

> 이 하네스에서는 도구 호출마다 허용 창이 뜹니다 — 그 설정은 호스트 쪽 사용자 설정이고
> sapkit이 바꾸지 않습니다. 실데이터 조회 2종은 어디서든 매번 묻습니다.

⚠ 실데이터 2종의 하드 차단 시도는 이 호스트에서 **미작동으로 실측됐다**(아래 절) — 그래서
호출별 승인 창을 끄지 말 것. `--dangerously-skip-permissions`는 SAP 작업에서 금지다.

## 안전 모델 주의

Claude 훅 같은 사전 차단이 없다. 방어선: ① rules 요약+core/policies ② 서버 내장
가드(SAP_TIER·blocklist) ③ exposition 프리셋 ④ **`excludeTools` 하드 차단 시도(아래
— 실측 결과 미작동, 의존 금지)** ⑤ Antigravity 자체 도구 권한 설정
(`--dangerously-skip-permissions`는 SAP 작업에서 금지 — 도구 호출별 승인이 현재
유일한 실효 방어).

### 실데이터 2종 하드 차단 시도 — 실측 결과 미작동 (2026-07-19)

gemini-CLI MCP 설정은 서버별 도구 필터를 지원한다(공식 문서 기준):
`excludeTools`(차단 목록) · `includeTools`(허용 목록) · `trust`(true면 해당 서버 승인
전면 우회 — **sap엔 절대 금지**). **`excludeTools`가 `includeTools`에 우선**한다는
것도 공식 문서 기준. agy는 `~/.gemini/config/` 레이어를 공유하므로 같은 키가
파싱될 가능성은 있었으나:

**실측 미작동(2026-07-19, agy 1.0.16·1.1.4)**: 아래 예시대로 sap 블록에
`excludeTools`를 넣어도 `GetTableContents`·`GetSqlQuery`가 노출 목록에 그대로
나타남 — 대조군(sap 서버 미등록 시 노출 0건 확인으로 측정 방식 자체를 검증) ·
서버 직결 교차검증(`smoke-mcp.mjs`로 두 도구가 agy 없이도 서버 기본 카탈로그에
실재함 확인) · 노출 순서가 서버 선언 순서와 일치(암기·환각이 아니라 실제
tools/list 반영이라는 방증) 3갈래로 확인됐다. **이 설정에 의존하지 말 것.**
`includeTools`는 이번에 별도로 실측하지 않았으나 같은 필터 메커니즘을 공유할
가능성이 높아 **미실측·신뢰 금지**로 함께 취급한다.

재실측 트리거: agy가 새 버전을 내면(2026-07-19 기준 1.1.4) 1회 재실측 — 작동이
확인되면 이 경고를 걷어내고 이 절을 "실증"으로 승격할 것. 아래 예시는 그때까지
참고용으로만 남긴다(현재는 적용해도 효과 없음):

```json
{
  "mcpServers": {
    "sap": {
      "command": "node",
      "args": ["<repo>\\interactive\\server\\launch.cjs", "--exposition=readonly"],
      "env": { "NODE_PATH": "<repo>\\interactive\\server\\runtime-deps\\keyring\\node_modules" },
      "excludeTools": ["GetTableContents", "GetSqlQuery"]
    }
  }
}
```

`trust`는 넣지 말 것(기본 false 유지 — 도구 호출별 승인이 **현재 유일한 실효
방어**). 실측으로 확인된 사실: 실데이터 2종 게이트가 없는 상태이고, 잔여 위험은
Claude보다 한 겹 약함(호출 시점 승인 프롬프트 하나가 최후 방어선).

## 리뷰 패스

Agent Manager에서 별도 에이전트를 띄워 review-checklist를 수행시키거나:

```
agy --print --sandbox "…/core/procedures/review-checklist.md를 읽고 <review-request 경로>를 판정하라"
```

## 구현 위임 (execution_owner = delegated)

AG에도 플러그인이 정의하는 서브에이전트는 없다 — Agent Manager에서 별도 에이전트를
띄우거나 새 세션을 쓴다. 워커 기동이 이렇게 수동이므로 **create-program(Full)의 기본
소유자는 `main`으로 유지된다** — 위임은 사용자가 명시적으로 요청할 때만이며, 그 명시
요청은 침묵 폴백되지 않는다(기동 불가면 중단·설명).

```
agy --print "…/agents/sap-worker.md의 계약을 그대로 따라 <슬라이스>를 구현하라. 스펙: <경로> · 이송: <TRKORR> · 범위 밖 객체 금지"
```

**경고 — 여기가 3사 중 가장 약한 자리다**: 위 §실데이터 2종 하드 차단 시도가 이
하네스에서 **미작동으로 실측**됐으므로(2026-07-19), 위임 워커의 P2 차단도 기계적으로는
없다. P4·컨트롤 아티팩트·자기 리뷰 금지도 마찬가지로 절차 규범뿐이다. AG에서 위임을
쓸 거면 실데이터가 필요 없는 슬라이스로 한정하고, 나머지는 `main`으로 두는 편이 맞다.

## 활성 스코프 (2026-07-10 실측)

agy 1.0.7의 enable/disable은 전역 스위치뿐 — 프로젝트 스코프 없음. 운용:
`agy plugin enable sapkit` (SAP 작업 시) / `agy plugin disable ...` (종료).
현재 기본 상태: disabled.
