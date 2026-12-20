# CLAUDE.md — sapkit

## 프로젝트 정체성

SAP ABAP 개발을 돕는 AI 플러그인 **SAPKIT**. 단일 레포에 두 트랙이 있고, **제품은 `interactive/`
플러그인 하나**다. 나머지(`sapkit-engine/`·`sapkit-cli/`)는 공방 — 개발 도구·소스 정본·증거다(D-040).
철학: 차용 후 완전 소유 · 가볍지만 강력하게(무게의 척도는 세션 토큰·설치 부담이지 레포 바이트가
아니다) · 3사 하네스 중립. 어디까지 자작으로 바꿀 것인가의 계획 정본은 `docs/BLUEPRINT.md`.

| 자리 | 무엇 | 정본·절차 |
|---|---|---|
| `interactive/` | **제품(트랙 B)** — 하네스 중립 코어(`interactive/core/` = 지식 정본) + MCP 서버 번들 + 오프라인 검사기 번들(`interactive/checker/`) + 어댑터 3사(Claude/Codex/Antigravity) | 설계 `interactive/DESIGN.md` · 계수 `interactive/plugin-metadata.json` |
| `sapkit-engine/` | 제품 MCP 서버의 소스. `interactive/server/server.bundle.cjs`가 그 산출물 | 번들 갱신은 `interactive/server/UPDATE-RUNBOOK.md`로만 |
| `sapkit-cli/` | 오프라인 ABAP 검사기의 소스(SAP 접속·MCP 모드 없음). 번들이 제품에 동봉돼 설치가 완전 오프라인 | 재번들은 `interactive/checker/UPDATE-RUNBOOK.md`로만 |
| `AGENTS.md` | 트랙 A — 남은 것은 라우팅 규약(Direct/Guided × P0~P4)뿐. 실행 설비는 R1에서 걷어냈고, 재개하려면 실수요 트리거 + 새 D-결정이 필요하다 | 이 파일 끝에서 import |

**`sapkit-engine/`·`sapkit-cli/`(와 `interactive/server/`·`interactive/checker/`)의 작업 규칙과 자체
게이트는 `.claude/rules/`에 있다** — 그 폴더의 파일을 열면 자동으로 읽힌다(D-186).

- **제품 원칙 = attended-only.** unattended는 비약속 휴면 옵션이다(U-gate 안전조건은 D-034에 보존 · 배선 우선순위는 D-040).
- **품질 모델**: 1명 작업 + 1명 새-컨텍스트 리뷰(read-only) + SAP 기계 확인.
  **안전 모델**: 3층 방어(도구 단위 권한 allowlist · PreToolUse 훅 · 엔진 tier 게이트) +
  실데이터 2종(GetTableContents/GetSqlQuery) 상시 게이트.
- ⚠ 끝그림 ④(브랜드 단일)는 「도달」로 공표됐지만 완전하지 않다 — 개명된 적 없는
  `ZCL_MCP_RFC_HTTP_HANDLER`·SICF `zmcp_rfc`가 제품 번들에 실려 나간다(`HANDOFF.md` 부채 ⑺).

**어휘**(정의 정본은 괄호의 문서): **끝그림 ①~④**(= 포크 0 · `docs/BLUEPRINT.md` §1.1 — ① 몸통 전부
자작 ② 외부는 정식 의존성만 ③ 계보성 고지 정합 ④ 브랜드 단일) · **교체 사다리 ⑴~⑷**(§2 — 엔진 · 검사기
· 지식·템플릿 재저작 · 고지 범위 정합. 완주) · **판** = ready→go 1사이클의 작업 단위로, dryforge 플러그인의
`/dryforge:ready` → `/dryforge:go`로 돈다(`docs/RUN-PLAN.md`). 판 이름은 시대마다 달라서 **순서는 이름이
아니라 큐 표와 날짜가 정한다** · **renew(R1~R5)** = 판 이전 세대의 구조 정리 사이클
(`docs/reference/handoff-archive/`).

## 세션 시작 (필수)

1. **`HANDOFF.md`를 먼저 읽는다** — 프로젝트 전체 상태·재개 지침·백로그의 정본.
2. 트랙 A를 판단·언급하는 작업이면 착수 전에 `docs/DESIGN.md` §2(구조)·§3(백엔드 결정)을 읽는다 —
   HANDOFF 요약만으로 판단하면 틀린다(vsp-custom을 「선택적 도구」로 오판한 적이 있다). 단 이 문서는
   R1 이전에 쓰여서 실행 설비를 전제한 서술은 현행이 아니다 — 구조·백엔드 판단 근거로만 읽는다.
3. 과거 결정의 '왜'는 `docs/reference/DECISIONS.md`(append-only 결정 로그, D-001~). **D-번호를
   인용·재해석하기 전에 원문을 확인한다.** 주제별 입구는 `docs/reference/wiki/INDEX.md`(재생성 가능한
   파생물이다 — 정본은 여전히 로그다).

⚠ superpowers 플러그인은 사용자가 **의도적으로 비활성화**했다. 재활성화를 제안하지 말 것. (환경 사실이라
안전 규칙 밖에 두되, 판마다 재작성되는 `HANDOFF.md`에 두면 소실되므로 여기 둔다.)

## 판 실행 규약 — 멈추는 자리는 아래 셋뿐이다

판은 여러 시간짜리라 중간에 멈추면 사용자가 붙어 있어야 하고, 그 시간이 이 프로젝트의 희소 자원이다.
**메인 오케스트레이터가 근거로 정할 수 있는 것은 정하고 실행한 뒤 판단과 근거를 보고한다 — 질문으로
바꾸지 않는다.**

- **묻는 자리 ① 밖으로 나가는 것** — `git push` · PR 생성 · `main` 병합.
- **묻는 자리 ② 안전 정본이 사람 승인을 요구하는 것**(아래 「안전 규칙」이 정본이고 이 규약이 그것을
  완화하지 않는다) — P2 실데이터 추출 건별 승인 · 사용자 소유 SAP 객체의 되돌릴 수 없는 변경·삭제 · P4 이송.
- **묻는 자리 ③ 사용자만 답을 가진 사실** — 외부 계정 개설(BTP)처럼 비용·계약이 걸린 것 · 제품 방향의 선택.

그 밖은 **전부 정하고 간다.** 특히 자주 틀리는 자리:

- **판 사이의 전환은 묻지 않는다.** `docs/RUN-PLAN.md` 판 큐에서 다음 판이 `다음`으로 서 있고 전제가
  충족돼 있으면 바로 착수한다. 「이제 ○○ 할까요?」는 큐가 이미 답한 질문이다.
- **설계 선택·기대값 구조·판 범위 판단**은 메인이 정한다. 대안을 기각한 굵직한 것이면 `DECISIONS.md`에
  append하고, 기각 근거와 정직 유보를 함께 적는다.
- **리뷰 회수**는 판정하고 반영한다. 리뷰어가 낸 차단은 고치고, 권고는 채택 여부를 근거와 함께 기록한다.
- **양자택일에 내 권장안이 있으면** 그건 이미 답을 아는 것이다 — 정하고 근거를 적는다.

**디스패치할 때 규칙을 동봉한다** — 서브에이전트는 이 파일을 읽고 오지 않는다. 그 작업에 적용되는
안전·행동 규칙 슬라이스(작업 관련분만 · 상한 수십 줄)를 프롬프트에 넣는다. 넣지 않은 규칙은 그 작업에
없는 규칙이다.

**phase 경계에서 재개점을 미니 갱신한다** — phase가 닫힐 때마다 `HANDOFF.md` 재개점을 2~3줄 갱신하고
간다(판이 끝날 때 한 번이 아니다). 중간에 끊기면 그때까지가 통째로 사라진다.

**보고는 분모를 붙인다** — 「다음 한 걸음」만 말하면 다 끝난 것으로 읽힌다. 진척은 전체 대비로, 미뤄 둔
것과 함께 낸다. 엔진 도구의 「증거 대기」는 완료가 아니고, 「증거 있음」 중 요구 급 인하분은 실 SAP
미검증이다 — 진척 보고에서 둘을 섞지 않는다(D-082 · D-092 ⓐ).

**모델** — 메인 오케스트레이터는 최상위 모델(Opus 계열)로 돌린다. 판 전체의 판단이 여기에 걸려 있어서,
여기서 아끼면 멈추거나 잘못 정한다. 서브에이전트(구현자·리뷰어)는 `general-purpose`.

## 문서 계약 — 갱신까지가 작업의 일부 (커밋 전 확인)

| 문서 | 갱신 시점 |
|---|---|
| `HANDOFF.md` | 상태가 바뀔 때마다 (설치·검증·백로그 증감·머신 환경) |
| `docs/reference/DECISIONS.md` | 대안을 기각한 굵직한 결정 시 **append** — 수정·삭제 금지, 정정도 새 항목. 재작성되는 `HANDOFF.md`에서 결정의 '왜'가 소실되지 않게 하는 장치다 |
| `docs/reference/wiki/` | 판이 끝날 때, 그리고 판 밖 세션이 D-항목·콜드 문서를 추가할 때 새 결정·완료 판을 페이지·색인에 부기 — 인용·고아는 게이트가 잰다 (D-137) |
| `docs/DESIGN.md` · `interactive/DESIGN.md` | 해당 트랙의 설계가 변경될 때만 (상태 변화로는 갱신하지 않음) |
| `docs/BLUEPRINT.md` | 재구성 계획(사다리 단계·끝그림·도구 실사)이 바뀔 때만 |
| `CLAUDE.md`(이 문서) · `.claude/rules/` | 정체성·안전 규칙·게이트 목록·문서 계약·하위 프로젝트 작업 규칙이 바뀔 때. ⚠ **상태 수치(버전·바이트·계수)를 복제하지 않는다** — 정본을 가리킨다. 복제하면 갱신 누락이 곧 거짓말이 된다. 이 문서는 **200줄 이하**로 둔다(D-186) |
| `docs/RUN-PLAN.md` | 판이 끝나거나 판 순서가 바뀔 때 — 판 큐의 단일 정본 (D-084) |
| `docs/reference/engine-backlog.md` | 엔진 결함이 등재·수리·해소·기각으로 상태를 바꿀 때 (콜드 정본 · D-147) |
| `interactive/plugin-metadata.json` | 버전·자산 계수의 단일 정본. 고친 뒤 반드시 `gen-plugin-manifests.mjs`로 생성물 재생성 |

갱신하지 않는 문서: `interactive/MIGRATION-MANIFEST.md`와 `interactive/provenance/`의 이식 스냅샷은
은퇴한 역사(이식 완료 기록)다. 콘텐츠 무결성의 소유자는 git 이력이다.

## 안전 규칙 (작업 전 필독 — 위반이면 중단하고 보고)

이 레포의 안전 규칙은 이 목록 한 벌뿐이다. SAP 정책 등급(P0~P4)의 정의는 `AGENTS.md`.

- **SAP write는 DEV tier에서만** — QA/PRD tier 시스템에 write(`Create*`·`Update*`·`Delete*`·활성화·실행)를
  실행하지 않는다. MCP 도구든 로컬 CLI든 사람이 올리는 abapGit이든 경로를 가리지 않는다 — 금지는 행위에
  걸리지 도구 이름에 걸리지 않는다. (R-003)
- **실데이터 추출은 건별 사람 승인** — `GetTableContents`·`GetSqlQuery`를 비롯해 SAP 행 데이터를 끌어오는
  모든 경로(로컬 CLI·스크립트·직접 질의) 실행 **전에** 범위·필드·행 상한을 제시하고 승인을 받는다.
  배치·서브에이전트·자동승인 금지. 소유자 머신 예외(D-043)는 이 건별 승인을 서버측 table blocklist(기본 층
  `standard` — 보호 테이블만 거부한다) 하한으로 대체할 뿐이며, 배치·서브에이전트 금지는 그대로다.
  배포 기본값은 어떤 하네스에서도 자동 승인 금지이고(권한 템플릿 2종 제외 · Codex 하드차단) 잠긴 채 둔다.
  훅은 D-062부터 선택 기능이다(기본 미설치 · 스위치 보존) — 안전 정본은 서버 자체 게이트 +
  `conformance-server-gates`의 CI 박제이므로 **훅 0개 기본을 「결함」으로 보고 되돌리지 말 것.**
  통로 규칙(D-096): 노브 3종은 프로파일 `sap.env`와 서버 프로세스 env 두 통로로 들되 **프로세스 env는
  조일 수는 있어도 풀 수는 없다** — `MCP_ALLOW_TABLE`은 프로파일 파일만, 층 이름은 프로파일보다 더 조일
  때만, `MCP_BLOCKLIST_EXTEND`는 합집합이다. 여는 쪽은 프로파일 파일 소유다.
- **write 성공 보고를 그대로 믿지 않는다** — SAP write 뒤에는 소스를 되읽어 실제 반영을 확인한다. write
  성공만으로는 `PROVISIONAL_WRITE`이고 완료가 아니다. 완료는 **기계 확인**(반영 소스 되읽기 대조 + 구문·
  활성 확인 — 절차 정본 `interactive/core/procedures/verify-applied.md`) **+ 독립 새-컨텍스트 리뷰**(R-PASS)
  둘 다일 때 성립한다. 근거는 CLAS 거짓 성공 실증이다. 도장을 찍는 옛 완료 의식(전용 러너·전용 도구·
  `.sapkit/` 하위 판정 기록 파일·그 이름의 스킬)은 renew 1차에서 폐지됐다 — 되살리지 말 것. (R-006)
- **동결 원본 무접촉 · private 금독** — 지식 정본은 `interactive/core/`다. 동결 레포(sc4sap-custom·
  sc4sap-lite)는 수정하지 않으며, sc4sap-custom의 `private/` 하위는 **영구 denylist**다 — 읽지도, 어떤
  산출물에도 포함하지도 않는다. (R-004)
- **비밀정보 커밋 금지** — SAP 접속 정보(호스트·자격증명·`.env` 내용)를 레포에 커밋하지 않는다. 런타임
  프로파일 홈은 `SAPKIT_HOME_DIR`(기본 `~/.sapkit` — 레포 밖)이고 `.gitignore`가 레포 내 잔재(`.sapkit/`·
  `.env`)를 차단한다. (R-005)
- **제품 번들은 보호된 바이너리다** — `interactive/server/server.bundle.cjs`의 `.gitattributes` `-text`
  보호를 유지한다(**EOL 변환 = 파손**). 갱신은 `interactive/server/UPDATE-RUNBOOK.md` 절차로만 하며,
  갱신할 때는 capability diff + `gen-permissions` 재생성이 함께 간다.
- **SAP 접점을 이원화하지 않는다** — 같은 ADT 표면을 두 서버·도구가 나눠 갖게 만들지 않는다. SAP에 닿는
  경로를 하나 더 열면 tier 게이트·테이블 blocklist가 한쪽만 지키게 되어 권한 정책이 갈라진다. 그러므로
  로컬 검사는 SAP에 접속하지 않는 도구로만 한다 — 그 자리는 동봉 검사기(`interactive/checker/`, 소스 정본
  `sapkit-cli/`)이고 접속·MCP 모드가 코드에 없다. 로컬 전용(SAP 무접속) 실행은 이 금지 밖이다. (R-002)
- **재개 전 원격 대조** — 재개 세션은 `git fetch` + `main..origin/main` 확인 뒤에 시작한다. 로컬 문서만
  믿으면 다른 머신의 병렬 줄기를 놓친다(두 머신 6일 분기 실증). 분기를 발견하면 작업 전에 사용자에게 보고한다. (R-008)

**규칙을 기계로 올리는 기준** — 같은 행동 사고가 2회면 훅 후보 등재 · 3회면 기계화가 의무 · 파괴적 사고는
1회로 즉시다. 다만 기계화안은 오탐 비용 · 마찰 예산 · 비상 우회 · fail 정책(fail-closed인가 fail-open인가)
넷을 갖춰야 승격된다 — 하나라도 비면 아직 규범이지 훅이 아니다. 발생 횟수의 후보 대장은 auto-memory의
사고 목록이다(별도 대장 파일을 만들지 않는다).

## 게이트 (구조 변경 시 항상 통과 상태 유지)

```bash
node interactive/scripts/check-links.mjs interactive     # 상대 링크 깨짐 0
node interactive/server/verify-engine.mjs                # 번들 무결성 OK (버전·바이트·핀의 정본은 HANDOFF 📌표)
node interactive/scripts/check-engine-provenance.mjs     # 엔진 소스 커밋 ↔ 번들 (--rebuild면 재현 빌드까지 — npm 불요)
node interactive/scripts/smoke-mcp.mjs                   # 도구 표면 계약 assert
node interactive/scripts/conformance-server-gates.mjs    # 서버 안전 게이트 (tier·blocklist·ask — 훅 0개 기본의 정본)
node interactive/scripts/gen-plugin-manifests.mjs --check # 생성물 7종(매니페스트 5+MCP wrapper 2) ↔ 단일 정본
node interactive/scripts/check-runtime-path-rename.mjs   # 구 세대 경로 토큰 재등장 금지 + 안전 앵커 7종
node interactive/scripts/conformance-runtime-dir.mjs     # 경로 해석 적합성 (fixture 26 · assert 138 · 안전 회귀 5종)
node interactive/scripts/verify-checker.mjs              # 동봉 검사기 번들 무결성·출처 (번들 바이트·버전 3자·소스 커밋·소스 해시)
node interactive/scripts/check-doc-size.mjs --file HANDOFF.md:500:docs/reference/handoff-archive/ --file docs/RUN-PLAN.md:300:docs/reference/run-archive/  # 웜 레이어 줄 수 상한 (대상=인자 · 부재=위반 · 무인자면 exit 2)
node interactive/scripts/check-conventions-note.mjs      # 작법 쪽지 정본 ↔ 지시서 사본 4 바이트 동일 · 출처 실재 · 크기 상한 (--canonical-only = 정본만)
node interactive/scripts/doctor.mjs                      # 3사 동기화 OK (로컬 전용 — 설치 상태를 읽는다)
```

- **PowerShell로 실행할 것** — Bash로 돌리면 자식 프로세스 수거에서 블록된다.
- 게이트 자체의 음성시험(게이트가 정말 거부하는지)은 `interactive/scripts/test-*.mjs`다. 통과 계수는 각
  시험이 스스로 출력한다 — 여기에 적지 않는다.
- `smoke-mcp.mjs`·`conformance-server-gates.mjs`는 `--target=bundle|engine`을 받는다 — `bundle`(기본)은
  제품이 싣는 번들 파일, `engine`은 그 소스의 tsc 산출물 `sapkit-engine/dist`다(로컬에서는
  `sapkit-engine`에서 `npm ci && npm run build` 선행). 같은 엔진이므로 판정이 갈리면 번들러를 의심한다.
- `check-doc-size.mjs`의 임계값은 상한(500·300)뿐이다 — 수술의 목표치(300·200)를 게이트에 넣지 말 것(정상 갱신마다
  red가 된다). 측정 정의(물리 줄 수 = 개행 개수)의 정본은 그 스크립트의 구현이다.
- **공방 층**(제품에 동봉되지 않음 · 이 레포의 개발 세션을 지킨다): 훅 음성시험
  `python .claude/hooks/test-block-dangerous-bash.py` · `python .claude/hooks/test-session-start-context.py`,
  콜드 층 위키 게이트 `node scripts/check-wiki.mjs`와 그 음성시험 `node scripts/test-check-wiki.mjs`
  (무엇을 왜 재는지는 스크립트 머리 주석 · D-137).
- **게이트를 고치는 것은 제품 계약을 바꾸는 일이다** — 무엇을·왜 바꿨는지 커밋에 남긴다. 게이트 수를 다른
  문서에 숫자로 복제하지 말 것 — 이 목록이 정본이다. `sapkit-engine/`·`sapkit-cli/`는 자기 게이트를 그
  안에서 따로 돌린다(`.claude/rules/`). ⚠ `sapkit-engine/harness/record-attended.mjs`는 게이트가 아니다 —
  실 SAP에 붙어 P3 write가 일어나는 attended 전용 도구이므로 게이트 목록·CI에 넣지 않는다.
- CI(`.github/workflows/offline-gates.yml`)는 위 게이트에서 `doctor.mjs` 본체만 빼고 전부와 음성시험
  전부를 돌린다(잡 `node-gates` · `win-gates` · `sapkit-cli` · `sapkit-engine`). 트리거가 **main 푸시·PR**이라
  feature 브랜치 단독 푸시로는 안 돈다.
- **은퇴한 게이트·잡은 되살리지 않는다** — CI `engine-tests`(D-101) · `vsp-build` · 이식 장부 계열
  (`check-migration-snapshot`·`build-migration-snapshot`·`report-sc4sap-public-drift` — D-072) ·
  `check-migration-coverage`(D-029) · `migrate-runtime-dir`.

git push는 사용자 판단 — 커밋까지만 하고 push는 요청 시에만.

@AGENTS.md
