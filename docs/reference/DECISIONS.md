# DECISIONS — 결정 로그 (append-only)

> **규칙**: 굵직한 결정 1건 = 항목 1개. `날짜 / 결정 / 검토한 대안 / 기각 사유 / 영향` 형식.
> **추가만 하고 수정·삭제하지 않는다** (정정도 새 항목으로). HANDOFF는 살아있는 문서라
> 갱신 시 과거가 압축되므로, 결정의 '왜'는 여기에 영구 보존한다.
>
> **역할 한정**: 이 로그는 트랙 A 부트스트랩 **전**의 결정 보존소다. 부트스트랩 후에는
> final-harness의 harness-docs(Mode B — 결정을 대안과 함께 스펙에 흡수)가 그 프로젝트
> 결정의 정본이 되고, 이 파일은 레포 수준 결정만 계속 받는다.

---

## D-001 · 2026-07-09 · 트랙 A 백엔드 = vsp CLI 확정
- **결정**: 하네스 트랙의 SAP 검증/배포 백엔드는 vsp-custom **CLI 전용**.
- **대안**: abap-mcp-adt-powerup(MCP) / vsp MCP 모드.
- **기각 사유**: final-harness 무인 step이 `--strict-mcp-config`로 MCP 서버 0개 기동 —
  MCP 전용 백엔드는 구조적으로 불가. vsp MCP 모드도 같은 이유로 미사용.
- **영향**: DESIGN.md §3·§15-F1. MCP는 사람 소유 대화형 세션에서만.

## D-002 · 2026-07-10 · 3사 통일 라이트 (Claude도 갈아탐)
- **결정**: sc4sap-custom을 Claude/Codex/Antigravity 공통 라이트 플러그인으로 재편.
  Claude+Codex 필수, Antigravity는 가능한 선까지. 전 자산 이식.
- **대안**: Claude는 풀버전 유지 + 2사만 라이트.
- **기각 사유**: 이중 유지보수 비용. 버리는 것은 멀티에이전트 자동 디스패치 + team 협업뿐.
- **영향**: 품질 모델 = 1명 작업 + 1명 새-컨텍스트 리뷰(read-only) + SAP 기계 검증.
  sc4sap-custom·sc4sap-lite 동결.

## D-003 · 2026-07-10 · 레포 통합 (sc4sap-lite → interactive/)
- **결정**: 별도 레포 sc4sap-lite를 폐기하고 git subtree로 본 레포 `interactive/`에 병합,
  플러그인명 `sap-agentic-harness`로 개명.
- **대안**: 별도 레포 유지 (트랙 분리).
- **기각 사유**: 사용자 결정 "하나의 레포가 목적". 같은 레포면 커밋 이력이 곧 provenance
  (트랙 A packs가 core/knowledge에서 선별 이식할 때).
- **영향**: 마켓플레이스 = 레포 루트, 13커밋 히스토리 보존 (038085c+8959b73).

## D-004 · 2026-07-10 · 머신 홈 `~/.sah` 개명 (프로젝트 폴더 `.sc4sap/`은 유지)
- **결정**: 머신 레벨 프로파일 홈을 `SC4SAP_HOME_DIR=~/.sah`로 영구 등록, 프로파일 2개
  (KR-DEV, IDEA-JNC) 마이그레이션. 구 `~/.sc4sap`은 백업 보존.
- **대안**: 프로젝트 레벨 `.sc4sap/`까지 개명.
- **기각 사유**: 프로젝트 폴더명은 번들에 하드코딩 — 엔진 소스 configurable화가 선행돼야
  함 (엔진 백로그, tier 이슈와 같은 사이클).
- **영향**: env는 새 프로세스부터 유효. 동결된 sc4sap-custom을 켜면 구 경로를 읽어
  갈라질 수 있음 — 정본은 새 경로.

## D-005 · 2026-07-10 · 플러그인 활성 스코프 = local (이 프로젝트만)
- **결정**: `claude plugin install --scope local` — 본 레포의 `.claude/settings.local.json`
  에만 enabledPlugins 기록.
- **대안**: `--scope user`(전 프로젝트) / `--scope project`(팀 공유).
- **기각 사유**: 사용자 결정 "이 프로젝트만". 다른 프로젝트 세션 오염 방지.
- **영향**: 다른 폴더에서는 스킬/MCP 미노출이 정상.

## D-006 · 2026-07-10 · keyring 바이너리를 git으로 추적 (E2E 발견 수리)
- **결정**: `interactive/server/runtime-deps/keyring/node_modules/`를 .gitignore
  네거이션(`!/server/runtime-deps/keyring/node_modules/`)으로 추적, 4플랫폼 바이너리 커밋.
- **대안**: 설치 시 populate 스크립트 / 문서로 수동 npm install 안내.
- **기각 사유**: Claude 플러그인 인스톨러는 npm install을 돌리지 않음 — git clone만으로
  동작해야 fresh install이 성립. blanket `node_modules/` ignore가 바이너리를 삼켜
  "설치했는데 연결 불가"가 재발함 (L3 E2E가 발굴).
- **영향**: bundle-keyring.mjs ROOT 교정 + server/package.json 신설 동반. 커밋 bd36084.

## D-007 · 2026-07-10 · 연결 배선 = launch.cjs shim (엔진 무수정)
- **결정**: 어댑터 런처 shim(`interactive/server/launch.cjs`)이
  `.sc4sap/active-profile.txt` → 프로파일 sap.env 경로를 `MCP_ENV_PATH`로 주입한 뒤
  번들을 require. `.mcp.json`은 shim을 호출.
- **대안**: 엔진(abap-mcp-adt-powerup)에서 activateProfile의 sourcePath를 connection
  브로커에 직접 공급하는 근본 수리.
- **기각 사유**: 엔진 수리는 별도 사이클(§6 tier 이슈와 함께) — E2E 세션에서 번들
  무수정 원칙(.gitattributes 보호) 유지가 우선. shim은 프로파일 없으면 기존
  inspection-only 그대로라 무해.
- **영향**: 4.13 번들의 "activateProfile ≠ 연결" 회귀는 엔진 백로그. 커밋 58179b8.

## D-008 · 2026-07-10 · 권한 병합 189 allow — 단 실데이터 2종은 영구 제외
- **결정**: `settings.local.json`에 SAP 도구 184종 자동 승인 병합(파일op 5종 포함 189).
  `GetTableContents`/`GetSqlQuery`는 **의도적 제외** — 매 호출 사람 승인 유지.
- **대안**: 병합 없이 write마다 수동 승인 (서브에이전트 포기).
- **기각 사유**: 서브에이전트 executor는 실행 중 승인 프롬프트에 답할 수 없음 —
  "구현은 서브에이전트로" 지시와 양립 불가. 진짜 통제점(스펙 승인 게이트·리뷰)은
  권한과 무관하게 유지.
- **영향**: 자기-권한 확대는 auto-mode가 차단하므로 **사용자가 직접 실행**(!node
  merge-perms)으로 적용 — 이 절차 자체가 올바른 패턴.

## D-009 · 2026-07-10 · 권한 템플릿은 연결 상태(186 tools) 기준으로 생성
- **결정**: permissions-template.json을 연결 상태 tools/list(186) 기준 184 allow로 재생성.
- **대안**: 기존 inspection-only(155) 기준 유지.
- **기각 사유**: 도구가 프로파일 활성 시 155→186으로 **동적 노출**됨을 실측 —
  inspection-only 기준으로는 프로그램/화면 계열 write가 통째로 빠져 create-program이
  프롬프트 폭탄을 맞음. (tool-catalog "미노출 27종" 보류도 이것으로 해소)
- **영향**: gen-permissions.mjs의 연결 상태 기동 수리는 백로그. 커밋 9727dc7.

## D-010 · 2026-07-10 · ZR_FI_GL_LIST LCL_ALV 배치 편차 수용 (리뷰 MINOR)
- **결정**: LCL_ALV를 전용 `{PROG}A` include가 아닌 `ZR_FI_GL_LISTC`(c-include)에 유지.
- **대안**: oop-pattern.md 원칙대로 ZR_FI_GL_LISTA 분리.
- **기각 사유**: 승인 스펙 §4 오브젝트 목록이 통합 배치를 명시(사람 승인 범위 내) +
  LISTA 이름은 DeleteInclude enqueue 누수 사고 전력 — 분리 시 결함 재발 위험만 큼.
  리뷰어도 "문서화된 편차, MINOR·비차단" 판정.
- **영향**: 엔진 enqueue 결함 수리 후 선택 과제로 이동 (report.md §8).

## D-011 · 2026-07-10 · 트랙 A는 무인 전용이 아님 — 라벨 교정 + v0.16 델타 주
- **결정**: HANDOFF의 "무인 하네스 트랙" 라벨을 "하네스 트랙(무인 step + 대화형 레인
  겸용)"으로 교정. final-harness v0.12.1→v0.16.0 델타(라우팅 4갈래·인터뷰 루프)는
  설계에 유리 — 구조 변경 없이 DESIGN.md §1 델타 주로 기록.
- **대안**: DESIGN.md를 v0.16 기준으로 전면 개정.
- **기각 사유**: 설계는 원래부터 대화형(Phase 0a/0b·CONSULT)+무인 겸용 — 라벨 문제였지
  구조 문제가 아님. 전면 개정은 §15 실측 근거(파일:라인)를 통째로 재작성하는 비용 대비
  이득 없음. 대신 **§15-F1~F7은 부트스트랩 시 v0.16.0으로 재검증** 조건 명시.
- **영향**: 커밋 50d9206. 문서 3종(ADR/ARCHITECTURE/PRD) 신설은 기각 — 기존 문서와
  중복(드리프트 위험), 결정 로그 갭만 본 파일로 해소 (D-012).

## D-012 · 2026-07-10 · 표준 문서 3종 대신 DECISIONS.md 1종
- **결정**: ADR.md·ARCHITECTURE.md·PRD.md를 만들지 않고 append-only 결정 로그
  (본 파일) 1종만 신설.
- **대안**: 표준 3종 세트 신설.
- **기각 사유**: ARCHITECTURE는 HANDOFF §1/§7 + DESIGN.md 2벌과 3중 중복(드리프트 위험),
  PRD는 설계 확정·반구현된 내부 도구에 사후 요식. ADR 역할만 진짜 갭 — HANDOFF가
  살아있는 문서라 갱신 시 결정의 '왜'가 압축·소실됨. 또한 트랙 A 부트스트랩 후에는
  harness-docs가 자체 ADR 흡수 체계를 제공하므로 별도 ADR.md는 이중 체계가 됨.
- **영향**: HANDOFF §7 파일 지도 + §8 불변 규칙에 본 파일 등록.

## D-013 · 2026-07-10 · L6 리뷰 인계는 컨텍스트 동봉이 필요 (관찰 → 백로그)
- **결정**: 교차 리뷰(다른 하네스의 리뷰어) 시 review-request에 환경 컨텍스트(백엔드
  장애, 문서화된 편차, 스펙이 승인한 예외)를 동봉하는 스키마 확장을 백로그로 채택.
- **근거 관찰**: 동일 대상(ZR_FI_GL_LIST)에 Claude 리뷰어 PASS vs Codex 리뷰어
  FAIL(MAJOR 7) — 대부분 컨텍스트 미전달(Textpool 장애를 코드 결함으로 계상, 스펙 승인
  편차를 위반으로 계상)과 심각도 캘리브레이션 차이. 단 **실질 신규 발견 1건**
  (G/L 마스터 조회 전 AUTHORITY-CHECK 부재)은 교차 리뷰의 순가치 입증.
- **대안**: 리뷰어 프롬프트에만 컨텍스트 기입(스키마 무변경).
- **기각 사유**: 프롬프트는 하네스마다 다르게 작성됨 — 스키마 필드면 어느 하네스든 동일
  계약으로 소비. (당장은 프롬프트 기입으로 운용, 스키마 확장은 백로그)
- **영향**: AUTHORITY-CHECK는 ZR_FI_GL_LIST 후속 개선 후보로 기록.

## D-014 · 2026-07-10 · migration-coverage는 원본의 node_modules를 계상하지 않는다
- **결정**: `check-migration-coverage.mjs`의 원본 walk에서 `node_modules`를 `.git`과
  동일하게 스킵 (보조 머신에서 원본 사본에 npm 산출물 7,425파일이 생겨 게이트가 깨진 것을 수리).
- **대안**: ① MIGRATION-MANIFEST에 `node_modules/**` 분류 규칙 추가 ② 원본 사본에서
  node_modules 삭제.
- **기각 사유**: ①은 npm 산출물을 이식 분류 체계에 편입시켜 매니페스트의 의미(원본
  **자산** 5분류)를 오염. ②는 동결 원칙(원본 수정 금지) 위반이고 다른 머신에서 재발.
- **영향**: 커밋 2570205. `.omc/**` 매칭 0 경고는 머신별 사본 차이로 남음(정보성·비차단).

## D-015 · 2026-07-11 · RunUnitTest 404는 백엔드 장애가 아니라 엔진 결함 유력 (판정 정정)
- **결정**: HANDOFF §4-(e)의 "ABAP Unit ADT 실행 404 = 사용자 DEV 박스 서비스 다운
  (엔진 무관)" 판정을 정정 — **엔진 결함 유력**으로 재분류, 엔진 백로그 이관.
- **근거 관찰**: 표준 S/4HANA 2021 IDES(S4H/100)에서 실존 표준 테스트
  (SABP_UNIT_SAMPLE의 CL_AU_SAMPLE_TEST_SEAMS — TC_AUTHORIZATION·TC_PROPOSE,
  GetLocalTestClass로 소스 확인)를 대상으로 하네스 경유 RunUnitTest 호출 →
  KR-DEV와 **동일한 404**. 표준 릴리스에 ADT ABAP Unit이 부재할 수 없으므로
  2시스템 동일 재현은 엔진 호출(경로/페이로드) 측 결함을 가리킴.
  번들 실측 경로: `/sap/bc/adt/abapunit/{runs,testruns,results}`.
- **대안**: KR-DEV 복구 대기 후 재실행(기존 계획 유지).
- **기각 사유**: 두 번째 시스템 재현으로 "박스 장애" 단독 가설 기각 — 복구를
  기다려도 해소되지 않을 가능성이 높음. (완전 확정에는 ADT discovery 교차 프로브가
  필요하나 자격증명 직접 접근이라 중단 — 사용자 판단 영역)
- **영향**: E2E 잔여 "RunUnitTest 재실행"은 백엔드 복구 대기 → 엔진 수리 후로 이동.
  WriteTextElementsBulk(ZMCP_ADT_SRV 500)는 서비스 실재 + 장애 응답이므로 기존 판정
  유지(KR-DEV 복구 대기). 같은 세션에서 엔진 이슈 3건 추가 발견(§6 엔진 백로그 3).

## D-016 · 2026-07-11 · MCP 표면 경량화는 엔진 트리밍이 아니라 하네스별 노출 정책으로
- **결정**: "가볍지만 강력하게" 대비 MCP 도구 수(연결 시 186) 우려에 대한 답은
  ① Claude Code = full 유지(deferred 로딩이라 세션 시작 비용 ~0 — 본 세션 실증)
  ② Codex/AG = 태스크별 프리셋(상담·리뷰 `readonly` 65 기본, 개발은 `high` 95 검증 후
  부족 시에만 full 승격) ③ raw `compact`(22~27)는 기본값 **기각**, `compact-readonly`
  검증 스파이크만 후보로 남김 ④ 엔진에서 도구 삭제는 하지 않음.
- **근거 실측**: 프리셋별 도구 수 full 155/186 · readonly 65 · high 95 · low 110 ·
  compact 22~27. 절차 문서 참조 도구 ~96종(상한). compact의 Handler* 라우터명은
  Claude tier 훅 정규식과 미매칭(L3 우회)이나 엔진 L2가 4.12.0부터 fail-closed
  allowlist로 compact까지 커버. 행데이터 2종은 compact에 아예 미노출.
- **대안**: ① 엔진 도구 패밀리 삭제(RAP/CDS/프로파일러 등 미사용분) ② raw compact 기본화.
- **기각 사유**: ①은 Claude에서 이득 0(deferred) + 포크 수술·업스트림 드리프트 영구 비용 +
  미래 절차의 강력함 훼손. ②는 안전 모델(도구명 단위 훅·권한·감사)의 최소 단위 과대화 +
  코어 vocabulary의 bare capability name 계약과 비호환 + union 스키마가 실제로 더 가볍다는
  보장 없음(토큰 실측 필요).
- **교차 검증**: Fable 분석과 Codex exec read-only 설계 리뷰가 독립적으로 동일 결론(A+B 조합).
  Codex 신규 기여: L3 훅 matcher 공백 4종(즉시 수리 — HANDOFF §6), Codex config의
  enabled_tools/per-tool approval 존재(실증 백로그), 절차별 required_capabilities 선언 제안.
- **영향**: 실행 항목은 HANDOFF §5-8. 훅 L3는 Activate·Patch·Release·Write 확장 완료.

## D-017 · 2026-07-11 · 엔진 소스를 sah 레포 engine/으로 편입 (차용 후 완전 소유)
- **결정**: `hjaewon/abap-mcp-adt-powerup`(업스트림 계보: mario-andreschak → fr0ster →
  babamba2 → hjaewon)의 소스를 `git subtree add --prefix=engine --squash`로 본 레포에
  편입. 엔진 소스 정본 = `engine/`. GitHub 포크·로컬 클론은 히스토리 아카이브로 보존.
- **근거**: ① 사용자 의도 — "차용해온 것도 내거화, 별도 연결보다 레포 안에" (sc4sap-lite
  병합 때의 "하나의 레포가 목적" 원칙과 동일) ② 오늘 실증된 마찰 — 엔진 수리 1건이
  포크 3커밋 + 라이트 1커밋으로 분산 ③ 실측 — 워킹트리 26MB·히스토리 24MB로 편입 부담
  없음 ④ 편입 직후 재현 빌드가 배포 번들과 **바이트 일치**(sha256 698b3b28e2c6…) 검증.
- **대안**: ① 별도 레포 유지(명의는 이미 hjaewon — 4.12.0에서 identity 이관 완료)
  ② 신규 레포로 재탄생(포크 링크 절단) ③ 풀 히스토리(793커밋) subtree.
- **기각 사유**: ①②는 2-레포 커밋 분산이 지속. ③은 대부분 업스트림 타인 커밋으로
  sah 로그가 오염 — 스쿼시+아카이브가 보존과 청결을 양립.
- **영향**: UPDATE-RUNBOOK 1단계가 "포크 클론" → "레포 내 engine/"로 단순화, 엔진
  백로그(§6)를 어느 머신에서든 수리 가능. VERSION source 표기 in-repo화(imported at
  fork commit 1964959). engine/은 플러그인 표면(interactive/) 밖이라 3사 패키징 무영향.
  LICENSE(업스트림 계보)는 engine/LICENSE로 동반 보존.

## D-018 · 2026-07-11 · vsp-custom·final-harness는 편입하지 않는다 — 분리 유지 + 버전 lock 계약 (5-9 종결)
- **결정**: vsp-custom은 별도 레포로 유지한다. sah는 트랙 A 부트스트랩 시 ① `adapters/vsp/`에
  검증 버전 lock(레포 URL·커밋 sha·바이너리 sha256·`vsp version` 출력·사용 명령 계약)
  ② 부트스트랩 체크(바이너리 실재+버전 일치) ③ 업스트림 동기 절차(반기 fetch→분기 검토→
  리베이스 판단)만 둔다. final-harness도 분리 유지 — 자체 제작 독립 제품(sah 밖 사용처
  가능)이라 "차용 후 소유" 철학의 적용 대상 자체가 아니며, 부트스트랩 시 현행 버전
  (2026-07-11 실측 v0.17.0)으로 §15-F1~F7을 재검증한 뒤 lock한다.
- **근거** (Fable 5 + Codex 0.144.1 read-only 독립 이중 검토가 동일 결론으로 수렴):
  ① **소비 형태** — 트랙 B는 엔진 *번들을 플러그인에 동봉*하므로 수리→재번들→반영 루프가
  레포 내부 계약이지만, 트랙 A가 소비하는 vsp는 *CLI 바이너리*뿐이다. verify는 PATH의
  exe를 호출하고(DESIGN.md §5 — vsp 바이너리는 감사 범위 밖), sah의 어떤 게이트도 vsp
  소스를 읽지 않는다. 편입의 마찰 해소 이득이 0에 가깝다.
  ② **업스트림 생존성** — oisee/vibing-steampunk는 활발(별 411·오픈 이슈 51·2026-06-15
  push 실측). 편입=사실상 결별의 기회비용이 크다. engine 업스트림(babamba2, 별 5,
  2026-04-29 이후 정체 실측)과 정량적으로 다른 조건.
  ③ **마찰 실증 부재** — D-017의 결정 근거 ②는 "실증된 커밋 분산 마찰"이었으나 vsp는
  트랙 A 미착수로 수리 이력 0건. 문제가 생기기 전에 103k LOC Go(286파일 실측)의 무게부터
  지는 순서 역전이다.
- **대안**: ① subtree 편입(D-017 준용) — 기각: 위 ①②③ + SAP 연결 필요 릴리스 타겟
  (Makefile sync-embedded/refresh-deps)·debugger 등 트랙 A 계약 밖 실험 영역까지 소유하게
  됨. engine/CLAUDE.md의 외부 Notion 지시 잔재가 실증했듯 편입은 업스트림 governance까지
  들여온다. ② git submodule — 기각: clone/update 마찰이 1인 프로젝트에서도 반복.
  ③ 바이너리만 보관 — 기각: 소스 재현성·라이선스 provenance 약화.
- **재론 트리거**: 트랙 A 착수 후 vsp 수리의 2-레포 분산 마찰이 3회 실증되면 그때 D-017
  논리로 재론한다.
- **영향**: DESIGN.md §2의 분리 근거를 "스택 상이"(D-017이 이미 반박한 배치 논거)에서
  "소비 계약=바이너리 + 업스트림 생존"으로 갱신, §16에 lock 절차 추가. vsp의 go.mod
  identity(현재 oisee 명의)는 vsp-custom 레포의 별도 정리 작업(편입 여부와 무관).
  HANDOFF 백로그 5-9 종결.

## D-019 · 2026-07-11 · 완료의 최소 기계 증거 확정 + 리뷰어 기계 격리 (품질 계약 봉인)
- **결정**: ① `verification.json`의 check_syntax·activate는 SKIPPED 불허(PASS/FAIL만) —
  unit_test·atc만 사유 있는 SKIPPED 허용. Phase 6 진입과 Phase 8 완료 게이트에 행렬 검사
  (check_syntax=PASS ∧ activate=PASS ∧ unit/atc∈{PASS,SKIPPED}) 편입. 리뷰 후 수정은 전
  기계검증 체인 재실행(verification-policy 재실행 규칙과 정합). ② sap-reviewer는
  Write/Edit에 더해 Bash·NotebookEdit·SAP mutation MCP 전체를 disallowedTools로 기계
  차단하고, 판정은 응답 JSON으로 반환하며 파일 기록은 워커가 스키마 검증 후 수행한다.
- **근거 관찰** (Codex 교차검토 신규 발견 → Fable 실물 재검증으로 확정): 기존 계약은
  "4단계 전부 SKIPPED → 리뷰어 N/A(outage) → PASS → 완료 보고"가 스키마·절차상 유효 —
  기계 검증 0으로 완료가 성립하는 우회 경로였다. 리뷰어 read-only는 Write/Edit만 기계
  차단이라 allowlist(D-008) 상속 하에 MCP write를 무프롬프트 호출 가능했고, 정작 자기
  산출물 기록은 막혀 Bash 우회를 유도하는 모순이 있었다.
- **대안**: 현행 유지(프롬프트 규율 신뢰) — 기각: 품질 모델의 두 다리(기계 검증·리뷰
  독립성)가 규율 의존이면 "기계 검증" 주장이 과장이 된다. environment_context로
  syntax/activate까지 면제 — 기각: 백엔드 장애 시 올바른 종착 상태는 완료가 아니라
  차단(BLOCKED)이다.
- **영향**: verification.schema.json·create-program.md·review-checklist.md·
  sap-reviewer.md·UPDATE-RUNBOOK(capability diff 시 disallowedTools 동기화 스텝). 기존
  E2E 산출물은 git-ignored 로컬 상태 파일이라 소급 무영향.

## D-020 · 2026-07-13 · docs/PRD.md·ARCHITECTURE.md 신설 (D-012 PRD·ARCHITECTURE 기각분 갱신, ADR.md 미신설 유지)
- **결정**: D-012가 기각했던 표준 문서 3종 중 **PRD.md·ARCHITECTURE.md 2종만 신설**한다
  (docs/, 한국어, thin+pointer). **ADR.md는 계속 만들지 않는다** — ADR 역할은 이 파일
  (DECISIONS.md)이 겸하며 이중 체계를 금한다(D-012 유지).
- **근거 (D-012 이후 바뀐 조건)**:
  ① **엔진 주입 수요 발생** — 트랙 A 무인 엔진(final-harness scripts/execute.py)이
     top-level docs/*.md 전량을 매 스텝 프롬프트에 주입한다(비재귀 glob "*.md",
     48KB 경고·64KB 기동 거부 — lock 커밋 8f7f13b 실측). 이 두 문서가 무인 세션의
     **유일한 상시 컨텍스트**가 되므로, D-012 당시엔 없던 구체적 소비자가 생겼다.
     (docs/superpowers/ 등 하위 디렉토리는 glob 밖이라 미주입.)
  ② **리뷰 게이트가 부재를 지적** — Phase 1 새-컨텍스트 리뷰(phases/1-workdays-util/
     review.md)가 리뷰 체크리스트의 docs/ARCHITECTURE.md·docs/ADR.md 참조를 부재로
     판정 불가 처리하며 "harness-docs로 생성하는 것이 정합적"이라 명시했고, Phase 2
     리뷰(phases/2-duedate-reuse/review.md)도 동일 부재를 확인하고 DESIGN.md/HANDOFF
     §7로 대체 판정했다.
  ③ **사용자 선택** — 사용자가 다음 착수로 ② 트랙 A 지식 문서 갱신(harness-docs)을
     지정(HANDOFF 머리말, "알림 3회째").
- **대안**: (a) D-012 그대로 유지(3종 미신설) — 기각: 무인 주입 수요가 실재하고 리뷰가
  부재를 반복 지적. (b) ADR.md까지 3종 전부 신설 — 기각: DECISIONS.md와 이중 체계
  (D-012 ADR 논거 유효). (c) HANDOFF/DESIGN을 그대로 주입 — 기각: HANDOFF는 단독
  ~68KB로 64KB 상한 초과, DESIGN도 ~40KB로 기존 주입분과 합산 시 초과이며, 둘 다
  상태 변동 문서라 매 스텝 노이즈.
- **D-012 기각 사유의 해소**: D-012가 ARCHITECTURE를 기각한 근거 "HANDOFF §1/§7 + DESIGN
  2벌과 3중 중복(드리프트 위험)"은 **thin+pointer 구조로 해소** — 신설 2종은 의도/계약/
  불변식/파일 지도만 얇게 담고(합계 ~9.7KB) 상세는 전부 정본으로 포인터. 사실을 복제하지
  않으므로 드리프트 표면이 최소. PRD의 "사후 요식" 기각 근거도, 무인 주입이라는 실사용
  소비자가 생겨 요식이 아닌 가드레일이 됐다.
- **영향**: docs/PRD.md·docs/ARCHITECTURE.md 신설. HANDOFF §7 파일 지도에 두 파일 등록
  + 헤더 ② 완료 반영(후속). 부트스트랩 후 트랙 A 프로젝트 결정은 harness-docs가 스펙에
  흡수하고, 이 파일(DECISIONS.md)은 레포 수준 결정 + ADR 역할을 계속 맡는다(머리말 유지).

## D-021 · 2026-07-13 · 무인 gated write 리뷰 게이트 = plan-레벨 리뷰 스텝(자기-verify 게이트) + 필수 3조항 (백로그 5-11 해소)
- **결정**: Phase 3 무인 gated write 체인의 새-컨텍스트 리뷰 게이트를 **(b′) plan-레벨
  리뷰 스텝**으로 편입한다 — impl 스텝 뒤에 독립 세션 리뷰 스텝을 두고, **리뷰 스텝
  자신의 verify**가 verdict 파일을 기계 검사(FAIL→exit 1→체인 정지, write 스텝 미시작).
  필수 3조항: ① 등식형 변경 검사(bookkeeping 제외 dirty == 정확히 {verdict}) ② 검사
  로직 verify 명령 인라인 또는 sha256 핀 ③ verdict에 reviewed_head(HEAD sha) 바인딩
  (선제 위조를 예측 불가능성으로 원천 차단). 에스코트 조항: 씨앗 시맨틱 결함을 게이트가
  라이브에서 실제 차단함을 1회 실증하기 전까지 gated write는 사람 셰퍼딩 유지.
  상세 스펙 = docs/reference/designs/2026-07-13-unattended-review-gate.md.
- **근거**: 트랙 B E2E 실증 — 문법·ATC·활성화 전부 통과한 시맨틱 결함(INNER vs LEFT
  JOIN)은 기계 verify가 못 잡고 새-컨텍스트 리뷰만 잡음(§4.1, D-013 관찰과 동근).
  엔진 실측(lock 8f7f13b): 기존 `_run_review`는 완료 마킹 *후* 실행되고 verdict를
  되읽는 코드가 없어 **비게이트**(execute.py:2989-2992) — 체인을 멈추는 유일한 것은
  verify exit code(:2632). 스텝·리뷰 세션은 독립 OS 프로세스라 새-컨텍스트 격리는
  이미 기계적. 분석·독립 검증·정정 재검증 3회의 서브에이전트 왕복으로 확정, 택1은
  사용자(2026-07-13).
- **대안과 기각/이연 사유**:
  (a) 리뷰 프롬프트 강화 단독 — 기각: 차단력 0(잡아도 못 막음). 단 체크리스트
  이식(트랙 B 12항목→vsp CLI 치환+시맨틱 항목 추가)은 (b′)의 구성 요소로 흡수.
  (b) 원안(다음-스텝-verify가 verdict 검사) — 기각: 다음 스텝 세션이 verify 전에
  실행되어 verdict 위조 창 실재(독립 검증 BLOCKER). 일반 step 세션은 full-write에
  원복 없음(_revert_unexpected_changes는 advisory 전용 :2915).
  (A) 엔진 승격(_run_review를 게이트로) — **이연**: 보안은 엄격히 우세(메모리 채널·
  사전 read-only)하나, 초과분의 실질 = 이탈 writer 1건(엔진 전역이 이미 수용 중인
  잔여와 동급)이고 대가 = 당일 최종 완료 선언된 자체 제품 재개봉 + F1~F7 재검증 +
  lock 갱신. D-018이 vsp 편입을 기각한 논리(마찰 실증 전 선제 무게)와 동일. **재론
  트리거 = (b′) 잔여(이탈 writer·정직 실패 소음)의 실전 실증**.
  (c) 사람 셰퍼딩 영구 유지 — 기각: 트랙 A 자동화 목표 무기한 유예. 단 에스코트
  조항으로 첫 실증까지 한시 유지.
- **잔존 표면 (정직 기록)**: ① 이탈(detached) 프로세스 writer — 엔진 전역 수용
  잔여("격리는 컨테이너 몫")와 동급 ② 리뷰어 판단 자체 — 어느 구성(A 포함)에서도
  환원 불가.
- **영향**: DESIGN.md §8.3(리뷰 게이트 문단)·§13 Phase 3(선결 3건 전부 해소 — 0b
  마커·§14-2 drift 기완료 + 본 설계, 완료 기준에 씨앗 결함 차단 1회 실증 추가) 갱신.
  HANDOFF §5-11 종결. Phase 3 착수 가능 상태로 전환.

## D-022 · 2026-07-14 · Phase 4는 현행 lock(v0.17.3)으로 완주 — 완주 후 대화형(Guided) 중심 재기준을 정식 결정으로 (무인=특수 모드 방향)

- **결정**: 상류 final-harness가 lock(v0.17.3, 8f7f13b) 이후 **v0.18.0(대화형 마찰
  축소)·v0.19.0/1(Direct 기본값 + Guided run-계약 중간층 + Engine 격리, 무인 headless는
  container/VM attestation 필수)**로 이동한 것을 실측 확인. 그럼에도 **Phase 4(Domain
  Packs)는 현행 lock v0.17.3으로 완주**하고, 재lock·트랙 A 실행 모드 재기준(대화형
  Guided 중심, 무인은 배치·기계-강제-실증용 특수 모드로 강등)은 **Phase 4 완주 후
  별도 정식 결정**으로 다룬다. 방향 합의는 사용자 택1(2026-07-14), 확정은 후속 D.
- **근거**: ① Phase 4는 v0.17.3 기준으로 계획·커밋 완료 — 잔여 = 엔진 실행 2회
  (4a/4b)+정리뿐이고, 완료 기준 ②(FI-002 씨앗 차단→R-007 승격)는 "팩 지식의 기계
  강제"라는 트랙 A의 마지막 미실증 증거. ② v0.19 재기준은 델타 확인이 아니라 전면
  재검증 — GOAL/STATE 폐기·run 계약·router 훅 근본 재설계 → §15-F 재검증 +
  `.harness/`·AGENTS.md·리뷰 게이트 템플릿·SAFETY-PROFILES·docs(D-020이 lock 커밋
  절차문을 직접 소비) 연쇄 갱신 = 별도 Phase급. ③ 상류가 당일에도 릴리스 중
  (v0.19.1, 07-14 HEAD 088bcb6) — 지금 lock하면 당일 부패 재연 위험(07-11 실증 패턴).
  ④ 무인 실사용 평가: 배포는 에스코트(사람 동반)이고 1인 운영에서 야간/병렬 수요
  실증 0건 + RV4 갭(리뷰 스텝 SAP-write 차단 비기계적) 존속 + v0.19 스스로 무인에
  격리를 필수화 — Windows 직결 무인의 천장은 이미 도달. 무인의 실증된 고유 가치는
  리뷰 게이트 기계 강제(3a)와 배치 규모 작업 둘뿐.
- **대안과 기각 사유**: (a) 지금 바로 대화형 전환(4a/4b 엔진 실행 생략) — 기각:
  준비물 폐기 + 완료 기준 ② 미실증 + 이동 표적에 재lock. (b) 보류(안정화 대기,
  방향 미정) — 기각: Phase 4 잔여가 실행 2회뿐이라 완주가 보류보다 싸고 증거를 남김.
- **영향**: HANDOFF 재개점에 Phase 4 이후 최우선 후보로 "대화형 재기준 정식 결정"
  등재 + §1 표 final-harness 행의 "최종 완료 선언(07-13)" 낡음 정정.
  `adapters/final-harness.lock.json` 무변경(v0.17.3 유지). DESIGN.md 무변경(설계는
  재기준 확정 시 갱신). 후속 결정 트리거 = Phase 4 완료 + 상류 안정화 확인.

## D-023 · 2026-07-14 · 트랙 A 실행 모델 재기준 확정 — v0.19 3축(Direct/Guided/Engine) 채택 + 재lock 대상 v0.19.2 (D-022 후속 정식 결정)

- **결정**: ① 트랙 A 실행 모델을 상류 final-harness **v0.19 3축**으로 재정렬 —
  일상 작업=**Direct**(하네스 흔적 0), 구조 필요 작업(모호한 성공 기준·중단재개·
  강화 리뷰)=**Guided**(작업별 `.harness/runs/<run-id>/` 계약: contract+manifest),
  씨앗 주입 규칙-승격 실험·배치 규모=**Engine attended**(신규 phase는 run 계약+
  권한 봉투 필수, unattended는 container/VM 격리 없인 기동 거부라 사실상 봉인).
  ② AGENTS.md의 "모든 실질 작업 루프 강제"를 v0.19 라우팅으로 재작성(사용자 확정,
  2026-07-14) — RULES 하드 제약(CONSULT)은 유지, GOAL/STATE 싱글톤은 legacy 봉인.
  ③ 재lock 대상 = **v0.19.2(929685a**, 2026-07-14 스탬프, HEAD=origin 클린**)** —
  F1~F7은 재검증이 아니라 **재정의**(v0.17.3 좌표 전면 무효 + 신규 불변식 후보:
  계약 SHA 동결·권한 봉투 authority-gate·router fail-closed). ④ 대화형 MCP 병용은
  **신규 결정 없음** — DESIGN §3 기존 원칙(대화형 세션=사람 소유, MCP 보완 허용,
  verify·write 도장은 vsp CLI) 유지, 문구만 트랙 B 플러그인(sap-agentic-harness)
  기준으로 갱신(원문의 sc4sap-custom은 대체됨).
- **근거**: D-022 선결(상류 안정화) 해소 — 저자 확인 "거의 완성본" + v0.19.2 스탬프
  실측 + 상류가 공식 마이그레이션 표 제공(docs/reference/architecture-v0.19-direct-
  guided-engine.md — 우리 자산 구성과 1:1 대응: GOAL/STATE→legacy 보존, RULES/
  LESSONS→보존+scope 선택, installer 소유 훅→router 교체, run_id 없는 기존 phase→
  legacy 호환, AGENTS 루프 절→사용자 선택 마이그레이션). 부수 관찰: v0.19
  authority-gate(권한 봉투 deploy=false→실행 전 deny)가 RV4 갭(리뷰 스텝 SAP-write
  차단 비기계적)을 기계 봉합할 가능성 — 단 vsp는 "새 CLI"라 advisory 분류 가능성이
  있어 단계 1 재lock 때 실측 확인.
- **실행 5단계**: 1) 재lock v0.19.2 + F-불변식 재정의 2) 주 머신 final-harness
  플러그인 설치(현재 보조 머신만 — Guided/harness-loop의 선결) 3) Engine 업그레이드
  (install_engine.py --target, owned 파일만 교체 계약 — **트랙 B MCP 훅 3개 보존
  검증 필수**, phases/ 히스토리 보존) 4) 문서 연쇄 갱신(AGENTS.md 라우팅 재작성 ·
  DESIGN §8 실행 모드·§13 Phase 5 재편 · SAFETY-PROFILES §⑦에 v0.19 격리 필수 조건
  · D-020 docs 재유도 — lock 커밋 절차문 직접 소비 구조) 5) 파일럿 2건 = 완료 기준
  (① Guided 실작업 1건: contract→구현→새-컨텍스트 리뷰→에스코트 ② Engine 신형
  계약 phase 1건: 권한 봉투 하 4b급 재현).
- **Phase 5(Hardening) 관계**: 원래 4항목을 본 재기준이 흡수·재편 — 반복 실패
  RULES 승격(모드 무관 존속+scope 문법 도입), verify 품질 감사(단계 5 파일럿),
  write 안전성 리뷰(SAFETY-PROFILES 개정), 대화형 MCP 허용 범위(④로 종결). 본
  재기준 완료 = 원 로드맵 Phase 5의 신판 완료.
- **불변(재확인)**: vsp CLI=유일 SAP 접점·verify 백엔드(D-001·R-002) · 품질 모델
  (1워커+1새-컨텍스트 리뷰+기계 검증, D-019) · R-003 DEV-only write·에스코트
  기본값·실데이터 게이트 · packs/ 학습 루프 · 트랙 B 무접촉.
- **영향**: DESIGN.md·lock 파일은 단계 진행 중 갱신(지금 무변경). HANDOFF 재개점
  갱신. 다음 액션 = 단계 1 착수.

## D-024 · 2026-07-14 · D-023 정정 — Codex 교차검토 실측 반영: v0.19.2는 "후보 pin", RV4 미봉합, "Direct 기본" 명칭 (재기준 방향은 유지)

- **정정 배경**: D-023 방향을 Codex(0.144.3, read-only)가 독립 교차검토 →
  **방향(대화형 중심·무인 강등)은 조건부 동의로 수렴**하되, D-023 기록의 앞서간
  표현 4건을 코드 실측으로 반박. 반박분을 Fable/메인이 재검증(authority-gate·
  install_engine 직접 grep)해 확정. D-018·D-019와 같은 Fable+Codex 이중검토 관례.
- **정정 1 — 명칭**: "Guided(대화형) 중심 기본"은 부정확 → 상류 정확 모델은
  **"Direct 기본(흔적 0) + Guided 명시적 승격 + Engine 별도"**. 상류가 "Guided
  always-on"을 명시적으로 기각(architecture-v0.19…md §Rejected). 재기준 문구는
  "Direct 기본, 필요 시 Guided 승격, Engine attended 특수 모드"로 통일한다.
- **정정 2 — 재lock 시점**: v0.19.2(929685a)는 **"검증 완료 lock"이 아니라 "후보
  pin"**. 근거: ① v0.19.0/.1/.2 전부 당일(2026-07-14) 릴리스 + 상류 CI가
  workflow_dispatch 수동 전용이라 스탬프는 재현성 증거지 안정성(soak) 증거 아님
  ② 통합검증 전 재lock은 역순. `verified_commit` 선언과 "Phase 5 완료"는 **staging
  마이그레이션 + 파일럿 2건 + 기술 게이트 통과 후에만**. 그 전까지 lock 파일은
  후보 pin으로만 취급(929685a를 moving master 아닌 정확 SHA로 고정, 이후 상류
  추가 커밋 반영 정책 별도 결정).
- **정정 3 — RV4 미봉합 (안전 관련·확정)**: D-023의 "authority-gate가 RV4 봉합
  가능성"은 **현 v0.19.2에서 성립하지 않음**. authority-gate.py의 deploy 분류
  목록(terraform/pulumi/kubectl/vercel/netlify/firebase/flyctl/wrangler/serverless/
  railway)에 **vsp 부재**(grep 0건 실측) → `permissions.deploy=false`에서도 정확한
  `vsp deploy`는 deploy로 분류되지 않아 차단 안 됨. 상류 README도 "새 CLI·간접
  스크립트는 advisory"라 명시. **결론: RV4(자격증명 있는 리뷰 세션이 vsp deploy
  실행 가능, SAFETY-PROFILES §⑥ RV4)는 열린 채 존속. "닫혔다" 기록 금지, unattended
  SAP write 계속 금지.** 봉합하려면 vsp 인식 upstream 패치 후 새 SHA 재lock 또는
  리뷰/write 자격증명 분리 같은 별도 기계 경계 필요.
- **정정 4 — 트랙 B "무접촉" → "소스 무변경이나 무영향은 검증 전 미성립"**:
  `.claude/settings.json`을 트랙 B MCP 훅 3개와 Engine 훅이 공유. install_engine.py가
  그 파일을 재작성(custom hook 보존 의도이나 실제 파일 재작성) → 훅 3개 matcher·
  command 불변은 **설치 후 검증 대상**이지 자동 보장 아님. 부수: 상류가 Engine
  bridge worker에 write MCP 연결 금지를 명시(README) — 트랙 B MCP 세션을 worker로
  쓰지 않는다.
- **실행 5단계 개정 (D-023 대체)**: 1) **후보 SHA 동결 + 기준선·롤백 확보** —
  929685a 정확 고정(moving master 금지)·현 settings/manifest/phases/트랙 B 훅 해시
  보존·rollback commit 확보·상류 전체 테스트 Windows Py3.9/3.12 실행·F-불변식 후보
  코드 좌표 검증. 2) **주 머신 플러그인 설치 + 격리 smoke**(정확 SHA snapshot,
  빈 레포에서 Direct=diff 0·Guided=해당 run 파일만). 3) **복제본(disposable clone)
  마이그레이션 후 실제 Engine 업그레이드** — 합격: skipped_modified=[]·
  skipped_user_owned=[]·트랙 B MCP 훅 3개 불변·phases/ byte 불변·예상된 retired
  Engine test(test_execute.py·test_hooks.py) 제거만·Direct/Guided router no-op·
  interactive/ diff 0. 4) **문서·Policy·legacy 연쇄 갱신** — 모드 문구 통일 +
  SAP 안전규칙=모드독립 Policy 명시 + 품질모델 적용범위(SAP 코드/write는 새-컨텍스트
  리뷰, 사소한 문서는 비강제) + GOAL/STATE·run_id 없는 phase는 legacy catalog 봉인
  (완료·씨앗봉인·예제·재실행금지 명시, 기본 비활성). 문서 범위는 AGENTS.md만이
  아니라 **CLAUDE.md·docs/PRD·docs/ARCHITECTURE·DESIGN §2/§3/§5/§8/§13/§15/§16**.
  5) **파일럿 2건(Guided 1 + Engine attended 1) + 기술 합격 게이트 후 최종 lock** —
  게이트: Direct 무개입·계약/manifest 변조 시 Engine 중단·범위밖 파일 차단·
  **deploy=false에서 정확한 vsp deploy 음성시험(현 v0.19.2에선 실패 예상 → 실패 시
  RV4 존속·attended-only 명시 또는 upstream 패치 후 재pin)**·트랙 B MCP 훅 3개 smoke.
  이 판정+파일럿 후에만 verified_commit·"신판 Phase 5 완료" 선언.
- **불변(재확인)**: 재기준 방향 자체(대화형 중심·무인 강등)는 D-023 유지 — 본 항목은
  방향이 아니라 표현·시점·안전기록·범위의 정정. vsp=유일 SAP 접점(D-001·R-002),
  품질모델(D-019), R-003 DEV-only, 에스코트 기본값, 트랙 B 소스 무변경은 불변.
- **영향**: HANDOFF 재개점을 "후보 pin·RV4 존속·개정 5단계"로 갱신. lock 파일·
  DESIGN 무변경(단계 진행 중 갱신). 다음 액션 = 개정 단계 1.

## D-025 · 2026-07-15 · 트랙 A 재기준 v2 확정 — O1 현행 정직 기록 + P4 transport 실계약 + Guided MCP 파일럿

- **결정**:
  ① **O1=(가) 현행 정직 기록 채택** — 사용자는 메인 세션의 추천 (나)(배포 불능 reviewer
     principal + write secret 부재)를 기각하고 비용 0을 우선했다. reviewer mutation
     경계에 새 기계 장치를 만들지 않으며, 등식형 repo guard + 리뷰 관례 + 사람
     에스코트로 운용한다. 그 결과 reviewer가 같은 Windows 사용자에서 write credential을
     얻을 수 있고 **D-019의 SAP reviewer 기계 격리는 약화된 상태**다. 지원 모드는
     attended-only, unattended는 §7 U-gate 전까지 sealed, 기록값은
     `historical_rv4_classifier=open` / `reviewer_mutation_boundary=unverified`다.
     reviewer는 조회를 포함해 어떤 transport 동작도 하지 않는다.
  ② **O2=P4 transport를 지금 설계** — 종전 “수요가 생길 때까지 P4 BLOCKED” 추천을
     기각하고, DEV transportable package/request의 create·assign·release·import 책임을
     설계서 §4.2로 확정한다. Guided 사람은 package/target/request를 소유하고 attended
     worker는 승인된 DEV pre-release create/assign/read만 bounded 실행할 수 있다. Engine
     worker는 사전 생성·승인된 package/request에 vsp `deploy --transport`로 할당·검증만
     한다. release는 exact task/request를 재확인한 사람만, QA/PRD import는 사람/Basis가
     STMS로만 수행한다. reviewer·unattended release/import는 금지한다.
  ③ **O3=Guided 파일럿 A의 비-vsp 적용 경로는 트랙 B MCP write** — 사람 소유 대화형
     write에서 transport-validator·tier-readonly guard·서버 tier gate가 함께 동작하는지
     관찰하기 위해 채택한다. 적용 성공 응답은 완료 증거가 아니며, 어느 경로로 적용했든
     완료 도장은 vsp CLI source read·syntax/activation·unit/ATC 증거로만 찍는다.
  ④ v2 설계서가 `2026-07-14-track-a-v019-rebase.md` 초안을 대체한다. candidate pin은
     `6de63bac860723ff1bfd50a940a75e46c6e87d99`(커밋 blob v0.19.3)이며, 상류 워킹트리의
     미커밋 0.19.4(20 modified)는 재현 가능한 SHA가 없어 제외한다. candidate는 staging·
     파일럿·기술/P4 gate 전까지 verified lock이 아니다.
- **근거**: ① O1은 기계 격리보다 1인 attended 운용 비용 0을 우선한 사용자의 명시적
  trade-off다. 위험이 사라졌다는 판단이 아니라 참관 하 수용이며 D-024의 “RV4 닫힘 기록
  금지”와 정합한다. ② 고정 vsp v2.38.1-91 help/lock 실측상 transport 표면은
  list/get + `deploy --transport`이고 create/release/import는 없다. 트랙 B tool catalog와
  소스에는 CreateTransport/ListTransports/GetTransport/ReleaseTransport,
  CreatePackage·object `transport_request`, QA/PRD fail-closed tier guard가 있다. 단 대상
  SAP의 ADT release endpoint 지원은 라이브 미확인이고 404/405면 `supported:false`다.
  abapGit 공식 계약은 transportable package pull/import 때 request를 prompt하지만 이
  레포에서는 라이브 미실측이므로 사람 DEV 경로로만 한정했다. ③ 기존 파일럿은 전부
  `$TMP`/LOCAL이고 `--transport` 사용 0건이라, transportable package부터 package layer·
  change recording·request/task inventory·release/import 증거가 새로 필요하다. ④
  6de63ba는 `929685a..6de63ba` 허용 델타에서 확인된 최신 불변 커밋이고 보이는 0.19.4는
  미커밋이라 D-024의 moving-target 금지를 만족하지 못한다.
- **기각·후속 후보 및 재론 트리거**:
  O1의 (나)·(다)·(라)는 삭제하지 않고 후속 후보로 보존한다. unattended 재요구,
  reviewer credential near-miss/실행 1건, 에스코트 병목 연속 3회면 (나)를 재론한다.
  같은 OS에서 write secret 부재 음성시험이 실패하면 (다), upstream vsp classifier가
  커밋 SHA/test로 제공되거나 fake-vsp 방어심도가 필요하면 (라)를 재론한다. (라) 단독은
  unattended 해제 근거가 아니다. O2는 고정 vsp에 create/release/import 표면이 생기거나,
  대상 SAP live 결과·Basis route가 계약과 다르거나 P4 T-gate가 모순을 찾을 때 재론한다.
  O3의 abapGit 대안은 MCP가 대상 object write/transport field를 노출하지 않거나 안전훅+
  tier gate 동시 관찰이 재현 불가할 때만 사용자 새 결정 후 재론한다.
- **불변(재확인)**: D-018(상류 분리+pin), R-002(vsp CLI 전용), R-003(DEV tier만 vsp
  write), R-005(비밀 비커밋), D-019의 1 worker+1 fresh reviewer+기계검증 행렬 및
  syntax/activate SKIPPED 금지는 유지한다. 단 O1에 따라 D-019의 SAP reviewer 기계
  격리만 약화됐음을 숨기지 않는다. GetTableContents/GetSqlQuery 호출별 사람 승인,
  트랙 B 소스 무변경, QA/PRD ad-hoc write 금지·DEV CTS→사람/Basis STMS import,
  D-024의 RV4 닫힘 기록 금지를 유지한다.
- **영향**: `docs/reference/designs/2026-07-15-track-a-rebase-v2.md`는 사용자 택일 3건이
  반영된 확정판이며 §14는 “확정된 결정 + 재론 트리거” 정본이다. §4 P4 칸은 BLOCKED에서
  역할·경로·자동화 한계가 있는 실계약으로 바뀌고 §12 G14·P4 T1~T7·파일럿 A MCP 계약,
  §15 완료 판정이 이를 소비한다. HANDOFF 헤더는 이 재개점으로 갱신한다. 실제 migration·
  lock 승격·SAP transport 실행은 아직 시작하지 않았으며 다음 액션은 §11 연쇄 변경과
  §12 staging/파일럿/gate 집행이다.

## D-026 · 2026-07-15 · 이 결정 로그를 `docs/` 밖(`docs/reference/`)으로 이전 — 엔진 주입 예산 회수 (D-020 조건 변화에 따른 후속, 내용·규약 무변경)

- **결정**: 이 파일을 **`docs/DECISIONS.md` → `docs/reference/DECISIONS.md`로 이전**한다.
  파일 내용은 **한 줄도 바꾸지 않는다**(`git mv` — append-only 규약 무손상). 살아있는
  포인터 12곳(CLAUDE·AGENTS·HANDOFF·docs/PRD·docs/ARCHITECTURE·.harness/GOAL·
  .harness/PROTOCOL·engine/CLAUDE·lock 2종·check-review-verdict.ps1·재기준 v2 §11)의
  경로만 갱신한다. **`docs/ADR.md`는 여전히 만들지 않는다** — D-012·D-020의 "이중 체계
  금지"는 그대로 유효하다(본 결정은 위치 변경일 뿐 체계 변경이 아니다).
- **근거 (D-020 이후 바뀐 조건)**:
  ① **주입 예산 초과 실측** — 엔진은 top-level `docs/*.md` 전량을 매 스텝·매 재시도
     프롬프트에 전문 주입한다(비재귀 glob, `scripts/execute.py:2321-2323` @6de63ba;
     WARN 48KB `:2294` · **기동 거부 64KB** `:2289`). 2026-07-15 실측 합계 **57,747
     bytes = 거부선의 88%**, 그중 이 파일이 **44,676 bytes(77%)**. D-020 시점 합계는
     ~32.7KB(이 파일 ~23KB)로 예산 내였으나 **이틀 만에 2배**가 됐다(D-021~D-025).
     append-only라 감소는 구조적으로 불가능하다.
  ② **주입은 용량이 아니라 품질 문제** — 엔진 저자 주석이 명시한다(`:2290-2294`):
     "상한 아래라도 주입이 길수록 step 세션의 지시 준수가 떨어진다(context rot —
     약한 모델일수록 심함)". 즉 예산 잔여는 써도 되는 여유가 아니다.
  ③ **D-020이 이미 워커 맥락의 담지체를 지정했다** — D-020 원문: "이 두 문서(PRD·
     ARCHITECTURE)가 무인 세션의 **유일한 상시 컨텍스트**가 되므로". 이 로그의 주입은
     설계가 아니라 **디렉토리 동거로 인한 부수 효과**였다. D-020은 "하위 디렉토리는
     glob 밖이라 미주입"도 이미 인지하고 있었다.
  ④ **상류가 지시한 패턴 그대로** — `harness-docs` SKILL.md(@6de63ba): `:52` "Details
     go to `docs/reference/` subdirectories — the engine injects only TOP-LEVEL
     `docs/*.md`, so reference material there costs no prompt tokens" · `:37` "moves to
     `docs/reference/` (kept but not injected)".
  ⑤ **소비자별 영향 분리** — 대화형 세션은 이 로그를 자동 주입이 아니라 CLAUDE.md
     포인터로 **필요할 때 읽는다**(경로 무관, 이번 갱신으로 계속 작동). Engine step
     워커만 원문을 잃는데, 워커용 결정 요약은 §11 덩어리 2가 `docs/PRD.md`에 이미 넣었다
     (3구조×5프로필·D-019 완료 matrix·차단 범위·P2 승인·`sap_mutation_boundary`).
- **대안·기각**: (a) **현행 유지** — 기각: 잔여 7,789 bytes로 결정 2~3개면 기동 거부.
  근본 해결 아님. (b) **활성+아카이브 분리**(얇은 활성 인덱스만 `docs/`에 잔류) —
  기각: "활성" 판정 규칙·앵커 변경·append-only 의미를 새로 정해야 하고, 활성분도 결국
  자란다. 사용자 초기 선호였으나 ⑤(대화형은 경로 무관, 워커 요약은 이미 PRD에 존재)
  확인 후 철회. (c) **얇은 `docs/ADR.md` 신설 + 전문은 reference** — 기각: D-012·D-020의
  이중 체계 금지에 정면 저촉, 요약↔원문 드리프트 표면 신설. (d) **엔진 glob 수정**
  (allowlist·`docs/.inject`) — 기각: D-018 분리 유지 위반이자 `skipped_modified=[]`
  (D-024 단계 3 합격기준) 파괴. 상류 기여로 별건 처리(§ 아래).
- **상류 설계 결함 보고 (별건)**: 이 문제의 뿌리는 우리 것이 아니라 **엔진 설계**다 —
  `harness-docs`가 `docs/ADR.md`에 ① 결정마다 영구 append(`SKILL.md:77-78` "Never
  rewrite or renumber") ② ~300줄 상한(`:52`)을 **동시에** 요구하는데, 초과 시 처분이
  **없다**(전문 134줄에 archive/split/prune/supersede 0건). 항목당 5~10줄 기준이면
  결정 30~60개가 한계다. 상류가 미검출인 이유는 **자기 엔진을 도그푸딩하지 않기 때문**
  (@6de63ba: `.harness/`·`scripts/execute.py`·`engine-manifest.json` 부재, `docs/`엔
  `INSTALL.md` 10.8KB뿐). 우리 항목 밀도가 30~60줄로 의도의 6~10배라 벽에 **일찍**
  도착했을 뿐, 밀도는 "언제"를 바꿀 뿐 "여부"를 바꾸지 않는다. 자립형 보고서 =
  `adapters/final-harness/UPSTREAM-DOCS-LIFECYCLE-GAP.md`(사용자가 상류에서 확인 예정).
  상류가 다른 정식 패턴을 채택하면 재정렬한다.
- **미변경 (의도)**: `phases/**` 3건·`interactive/**` 2건·2026-07-15 리뷰 기록 2건의
  구 경로 인용은 **갱신하지 않는다** — 재기준 v2 §11이 `phases/**`·`interactive/**`
  diff 0을 요구하고, 리뷰 기록은 작성 시점 사실의 증거다. 트랙 B의 2건은 설치 대상
  머신에 이 레포가 없으므로 원래부터 레포-내부 경로 누수였다(별건 관찰).
- **불변(재확인)**: append-only(수정·삭제 금지, 정정도 새 항목) · D-012·D-020의 ADR
  이중 체계 금지 · D-018 상류 분리 유지 · 대화형 세션의 "D-번호 인용 전 원문 확인"
  (CLAUDE.md, 경로만 갱신) · `phases/**`·`interactive/**` diff 0.
- **영향**: 주입 합계 57,747 → **약 13,071 bytes**(거부선의 20%, WARN선 아래로 복귀).
  `docs/` 최상위는 PRD·ARCHITECTURE 2종만 남는다. CLAUDE.md 문서 계약 표의 경로 갱신.
  재기준 v2 §11의 `docs/DECISIONS.md` 행 경로 갱신(내용 계약은 무변경). 이 항목 이후
  모든 결정은 새 경로에 append한다.

## D-027 · 2026-07-16 · 통합 보강 순서 재배치 — Track B 안전 봉인 → clean v0.20.x candidate → Track A Phase 5

- **결정**: D-025의 실행 구조×SAP Policy, P4 소유권과 아래 안전 상태는 변경하지 않는다.
  `attended-only`, `unattended=sealed`, `historical_rv4_classifier=open`,
  `sap_mutation_boundary=unverified`(scope: reviewer + all attended children). 대신 기존
  `candidate=6de63ba`와 “§11 덩어리 3→4→5부터 진행” 순서를 중단하고 다음 순서로
  재배치한다. ① Track B의 create-program/create-object/release/reviewer 절차에 남은
  auto/unattended 및 범용 기계경계 표현을 현재 Policy에 맞게 먼저 봉인한다. ② dirty
  ownership 확인과 전체 release check를 통과한 clean final-harness v0.20.x exact SHA를
  새 candidate로 선정한다. ③ 그 candidate 계약에 맞춰 lock v2, 리뷰 계약·검사기,
  `scripts/run-track-a.ps1`, legacy deny와 단방향 `.sc4sap`→`.harness` bridge를 구현한다.
  ④ sc4sap provenance·migration checker·CI assertion·vsp 테스트 이식성을 보강한다.
  ⑤ 새-컨텍스트 독립 리뷰와 disposable staging을 통과한 뒤에만 attended connected
  gate와 파일럿을 수행하고, 마지막에 기능·Domain Pack을 확장한다. 단계별 파일·명령·
  합격·중단 조건의 정본은
  `docs/reference/designs/2026-07-16-integration-hardening-roadmap.md`다.
- **근거**: ① upstream v0.20 계열은 Direct zero-footprint와 전역 hook no-op 등 이
  프로젝트가 별도로 보강하려던 표면을 이미 진전시켰으므로 v0.19.3에 새 코드를 쌓기 전
  clean 후보 재선정이 필요하다. ② Track B의 과거 auto/unattended write·release 절차는
  현재 P3/P4 사람 승인·DEV-only·소유권 계약과 충돌한다. ③ Track A와 Track B가 각각
  `.harness`와 `.sc4sap` 상태·승인·리뷰 체계를 가지므로, 동기화 없이 기능부터 늘리면
  동일 작업에 두 개의 완료 판정이 생긴다. ④ 현 migration coverage는 source commit을
  고정하지 않고 private 경로를 순회하며, 일부 CI는 안전 계약을 출력만 하고 assert하지
  않는다. 이 상태에서 connected pilot은 결함을 증폭한다.
- **기각**: (a) 기존 6de63ba 덩어리 3부터 곧바로 계속 — 최신 상류 계약을 다시 덮어쓸
  위험 때문에 기각. 6de63ba는 “당시 검토된 candidate, 미-staged·미-verified”라는 역사
  사실만 보존한다. (b) 기능·팩부터 확장 — 완료 계약과 SAP 안전경계가 먼저다. (c)
  `.sc4sap`↔`.harness` 양방향 동기화 — 충돌·재개 불일치 표면이 늘어나므로 기각하고
  `.sc4sap` 기록을 입력 증거로 소비하는 단방향 bridge만 허용한다. (d) 두 트랙을 단순히
  계속 분리 — 사용자에게 두 개의 승인·상태·완료 의미를 노출하므로 통합 목표에 맞지 않는다.
- **영향**: HANDOFF의 2026-07-15 “다음 액션”은 역사 기록으로만 남고 실행 권위가 없다.
  DESIGN v2.4는 기존 Phase 5·§16에 supersede 경고를 둔다. 당장 허용되는 첫 구현은
  Direct/P0의 S0뿐이며 SAP 연결·쓰기·release/import와 `.harness/runs/**` 생성은 없다.
  S0~S4의 오프라인 게이트가 모두 PASS하기 전 S5 connected 작업을 시작하지 않는다.

## D-028 · 2026-07-16 · S1 — clean final-harness v0.20.x candidate 확정: `d4a0aeb` (6de63ba 폐기, verified는 v0.17.3 유지)

- **결정**: 트랙 A의 새 candidate를 **`d4a0aeb0bdbcea008dbe2926006ee2e06eac2fc3`**
  (final-harness, plugin v0.20.0, "fix: harden engine git and installer boundaries")로
  확정한다. 상태는 **`selected`**이며 staged도 verified도 아니다.
  `adapters/final-harness.lock.json`의 **verified는 v0.17.3(8f7f13b) 그대로 유지**한다 —
  이 결정은 lock 파일을 바꾸지 않는다(lock v2는 S2-C 소관). 이전 candidate `6de63ba`는
  D-027대로 "당시 검토된 candidate, 미-staged·미-verified" 역사 사실로만 남는다.
  재기준 v2 §7.5가 명시를 요구한 "현재 dirty Git/install trust fixes 포함 여부"는
  **포함**으로 확정한다.
- **근거 (전부 실측)**:
  ① **§7.3 선결 해소** — 상류 워킹트리의 미커밋 ~20파일을 사용자가 직접 커밋·푸시
     (2026-07-16). 실측: HEAD=d4a0aeb, `git status --porcelain` 0줄,
     `master...origin/master` 동기. D-024의 moving-target/dirty-pin 금지를 위반하지 않고
     clean SHA를 고정할 수 있게 됐다.
  ② **authoritative release check success=true** — `scripts/release_check.py`를
     `--allow-missing-codex` 없이 기본 실행. 리포트: `authoritative:true`,
     `codex_required:true`(실제 codex-cli **0.144.4** 탐지 → 플러그인 수명주기 E2E가
     조용히 skip 불가), `python_versions:[3.9,3.12]`, `bridge_repeat:3`,
     **`success:true`**, 9/9 run exit 0(`git-diff-check` 포함 = §7.4 7단계 동시 충족).
     증거 sha256 = `85cda0a606d6ae7402acc3be8e7c29cd4cc3eb9c8d795548689dd95eb4efbfe8`.
  ③ **clean detached 재현(§7.6)** — 별도 클론에서 `--detach d4a0aeb`(dirty 0)로 재실행 →
     동일하게 `success:true`, 784 passed/3 skipped. **`secret.env` 부재 상태에서 통과** =
     릴리스 게이트가 로컬 secret에 의존하지 않음이 실증됐다.
  ④ **§7.5 구성 요건 기계 확인** — `git merge-base --is-ancestor`로 `5cd63ec`
     (v0.20.0 Engine hook lifecycle)·`1209553`(bounded docs lifecycle) **둘 다 조상 YES**.
  ⑤ **버전·changelog 정합(§7.4 3단계)** — plugin.json blob `e2bb26f2…` =
     `"version":"0.20.0"`, CHANGELOG v0.20.0 항목 1~7이 이 트리를 서술(항목 7 =
     d4a0aeb가 추가한 "Engine Git·설치 신뢰 경계 후속 봉합").
  ⑥ **F1 실질 생존 확인** — DESIGN §3 백엔드 결정의 근거인 F1(headless child의 MCP
     차단)이 candidate에서도 성립: Claude `--strict-mcp-config`(`execute.py:3008`·`:3566`),
     Codex `mcp_servers.{key}.enabled=false`(`:3526`), 열거 실패 시 fail-closed
     (`:760`·`:784`). v0.17.3 기준 좌표(2332-2333 등)는 무효이나 **실질은 유지** →
     "Engine=vsp CLI만"의 근거가 흔들리지 않는다.
- **정직 기록 (미검증·열린 항목 — 숨기지 않는다)**:
  ① **RV4는 이 candidate에서도 열려 있다** — `authority-gate.py`(@d4a0aeb)에 **"vsp"
     언급 0건**, `_deploy()`의 `deploy_actions`(`:371-376`)는 helm/vercel/netlify/
     firebase/flyctl/wrangler/serverless/railway만 커버하고 vsp 부재. `:390`의
     `head=="deploy" or action in deploy_actions.get(head,…)` 판정상 `vsp deploy`
     (head=`vsp`)는 걸리지 않는다 → `deploy=false`여도 vsp deploy 미차단.
     **v0.20 업그레이드는 RV4를 닫지 않는다.** 안전 문자열 4종(`attended-only`·
     `unattended=sealed`·`historical_rv4_classifier=open`·`sap_mutation_boundary=unverified`,
     scope: reviewer + all attended children)을 그대로 유지한다.
  ② **symlink 탈출 차단은 이 머신에서 미검증** — 두 파이썬 모두 3건 skip, 전부
     WinError 1314(심볼릭링크 권한 부족): `test_run_contract.py:223`·
     `test_install_engine.py:454`·`:466`. 하필 installer/run_contract의 **symlink 탈출
     거부** 테스트다(release_check는 환경 skip으로 판정해 success=true). S4 staging의
     installer 경계 검사에서 재확인 대상.
  ③ **Track B hook 보존·Direct zero router process는 계약 수준만 확인** — CHANGELOG
     v0.20.0 항목 1·2가 선언하고 상류 자체 테스트가 커버하나, **우리 트랙 B 훅 3종에
     대한 실증은 S4 disposable staging**이 소유한다. S1은 이를 판정하지 않았다.
  ④ **F1~F7/N1~N8 전량 재측정은 아직** — F1만 실질 확인했다. lock `_comment`("엔진
     갱신 시 F1~F7 재검증 후에만 lock을 올린다")대로 **lock 승격 전 전량 재측정 +
     좌표 갱신**이 선결이다(S2-C lock v2 / S4).
- **기각**: (a) **`1209553`으로 되감아 dirty 수정 제외** — 기각: d4a0aeb는 clean tip이고
  강화 대상이 하필 **engine git + installer 경계**인데, 이는 S4 staging이 검사할 표면
  그 자체다. 구 installer를 검증하는 것은 무의미하고 재작업을 부른다. (b) **`6de63ba`
  유지** — D-027에서 이미 기각(최신 상류 계약 덮어쓰기 위험). (c) **`--allow-missing-codex`
  로 통과** — 기각: 리포트가 `authoritative:false`가 되어 §7.7 중단 조건("비권위 또는
  일부 lane SKIP")에 정면 저촉. (d) **candidate를 곧바로 staged/verified로 승격** —
  기각: §7.6·§10.6대로 staged는 S4(독립 리뷰 + disposable staging) 통과 후, verified는
  S5 파일럿·게이트 후 PROMOTE에서만.
- **영향**: S2는 이 SHA 계약에 맞춰 lock v2·`scripts/run-track-a.ps1` wrapper·run-scoped
  리뷰 계약·bridge를 구현한다. lock의 candidate/safety_state 필드 도입도 S2-C 소관이다.
  주 머신에 새 Engine 설치는 **S4 전까지 금지**(로드맵 §5). SAP 연결은 S5 전까지 금지 —
  이 결정 과정에서 **SAP 접속·write 0건**, 상류 레포 **수정 0건**(검사만; 리포트는
  스크래치패드에 기록).

## D-029 — S3: 이식 provenance를 live walk에서 pinned snapshot으로, 게이트를 관찰에서 assertion으로 (2026-07-16)

- **맥락**: D-027 로드맵 §9. S3는 기능 추가가 아니라 **부품 사이 계약**을 닫는 단계다.
  실측한 결함 넷: ① `check-migration-coverage`가 동결 원본 전체를 파일시스템 재귀
  순회하며 `private/` 엔트리 이름을 열거(R-004 정신 저촉) + 러너엔 절대경로가 없어 CI
  실행 불가(이식 검증이 CI 사각지대) ② `integrity.json.sourceCommit`이 상류 fork 약식
  SHA `1964959`를 **우리 엔진 소스 커밋인 양** 기록 + VERSION이 "working tree,
  uncommitted"로 끝남(재현 불가 선언) ③ `smoke-mcp`가 도구 수를 출력만 하고 **언제나
  exit 0** — 안전 표면이 회귀해도 CI는 초록 ④ plugin version이 매니페스트 5곳에 복제.

- **결정**:
  ① **이식 검증 = pinned snapshot**. 원본 커밋 `a95eb0f`(이식일 2026-07-10 시점 원본
     HEAD, `git rev-list -1 --until=... HEAD`로 재현) + 명시 public root allowlist 36 +
     tracked public 인벤토리 487 + 목적지 내용 해시를 `interactive/provenance/`에 고정.
     게이트는 **원본에 접근하지 않는다** → CI에서 실행된다. 구 게이트의 실질(미분류 0·
     죽은 규칙 0·목적지 실재)은 pinned inventory에 대해 오프라인 재현하고, **목적지
     내용 해시 드리프트**를 새로 추가했다. 원본 접근은 생성기/드리프트 리포터 2종에만
     격리하고 둘 다 allowlist pathspec만 써서 `private/`를 **질의조차 하지 않는다**.
  ② **분류 정의의 정본은 코드**, 스냅샷은 그 기록. 게이트가 둘의 일치를 assert한다.
     정본을 JSON에 두면 mutation 도구를 execution 목록에 숨겨 "readonly mutation 0"을
     통과시킬 수 있다 — 분류 변경은 리뷰에 보이는 코드 변경을 거치게 한다.
  ③ **게이트마다 음성시험을 동반**한다(17/17 · 16/16). 통과만 하는 게이트는 없느니만
     못하다(로드맵 §15).
  ④ **핀은 재검증한 뒤에만 올린다**(compatibility). 설치 버전을 확인한 것만으로 핀을
     따라 올리면 근거 없이 동작을 주장하게 된다. 잰 것과 재지 않은 것을 함께 적는다.

- **기각**: (a) **구 게이트 유지 + private 예외 처리** — 기각: 순회 자체가 private 이름을
  열거하므로 사후 필터는 무의미하고, CI 사각지대도 남는다. (b) **원본 현재 HEAD를 핀으로**
  — 기각: 이식은 2026-07-10에 했고 원본 public 영역은 그 뒤 45건 변경됐다. 현재 HEAD를
  핀하면 이식하지 않은 지점에서 이식했다고 주장하게 된다. (c) **드리프트 45건을 S3에서
  판정** — 기각: S3 범위는 기계를 만드는 것이다. 판정 없이 전부 `pending`으로 두는 쪽이
  정직하다(`pending` = 아직 안 봤다, ≠ 이식 불필요). (d) **자산 수를 순진하게 계수** —
  기각: 실측 결과 순진한 계수가 **틀렸다**(industry/country의 README.md, modules/common은
  팩이 아님). 구 설명의 "14+BC · 14 industries · 16 countries"가 오히려 정확했고 실제
  오류는 "11 procedures" 하나(절차 16 중 11만 스킬 노출)였다. → 기계로 세되 **무엇을
  세는지는 사람이 정한다**. (e) **deferred 목적지도 해시** — 기각: 게이트가 건너뛰는
  해시라 churn만 낳고, 하필 `scripts/`(게이트 도구 자신의 디렉터리)를 가리켜 스크립트
  한 줄 고칠 때마다 동결 원본 있는 머신에서만 재생성 가능해진다(자기참조).

- **실측 정직 기록**:
  ① **번들은 재현된다** — `0b304de7`에서 재빌드 시 sha256 `53ac1ac5…`·8275580 bytes로
     배포본과 바이트 동일, tracked `dist/` 변경 0. §9.3의 "재현 불가 시 build env를 별도
     lock에 기록"은 **불발동**.
  ② **readonly는 실행 무풍지대가 아니다** — `RuntimeRunClassWithProfiling`(ABAP 실행)과
     `RuntimeCreateProfilerTraceParameters`가 readonly exposition에 노출된다. 리뷰어는
     P0/P1만 해야 하는데(AGENTS) exposition이 그것을 강제하지 않으며 차단은 에이전트/
     어댑터 층에만 있다. `sap_mutation_boundary=unverified`와 정합. 게이트는 이 2종을
     등재 고정해 **새 실행 도구의 유입만** 잡는다(현 상태를 고친 것이 아니다).
  ③ **row-data는 default·readonly 양쪽 모두 노출** → P2는 exposition으로 막히지 않는다.
     기계 차단면은 어댑터 deny(Codex `disabled_tools` / AG `excludeTools` / Claude
     allow-list 제외)뿐이고 그 위에 호출별 사람 승인이 있다.
  ④ **파일 수 508/494/487은 서로 다른 계약**(walk+untracked / 원본 변동 후 walk / pin의
     tracked public). 487만 재현 가능하다.
  ⑤ **EOL이 게이트를 깨뜨릴 뻔했다** — 이 레포엔 `.gitattributes`가 없고
     `core.autocrlf=true`라 Windows는 CRLF·Linux(CI)는 LF로 체크아웃된다. 원시 바이트를
     해시하면 같은 내용이 러너에서 다른 해시가 된다(실측 `8d2abc86…` vs `98ce9943…`).
     → 해시 계약을 `lib/target-hash.mjs` 한 곳에 두고 **바이트 수준** CRLF→LF 정규화
     (`toString('utf8')` 왕복은 잘못된 UTF-8을 U+FFFD로 바꿔 해시가 거짓말을 한다).
  ⑥ **vsp**: HEAD `0b03ef2`·binary sha256·크기 전부 lock과 일치. `go test ./...`는 4개
     패키지 FAIL이나 전부 캐시/레코딩/jseval 영역이라 lock의 command_contract 밖이다
     (로드맵 §3.5가 예고한 3원인과 정확히 일치). 계약의 오프라인 명령 2종은 lock
     binary로 **직접 실측**해 PASS(lint→Warning/exit 0 · parse→exit 0 · execute→gated).
     나머지는 SAP 접속 필요라 S5 전까지 미판정. 분리 기록은 `vsp.lock.json.test_status`.
  ⑦ **RV4는 여전히 열림**, `unattended=sealed` 유지. 안전 문자열 4종 무변경.

- **영향**: CI가 3게이트 → 3잡(node-gates 9단계 · engine-tests 599 · ps-gate 3스위트)로.
  `check-migration-coverage` 폐기. 엔진 provenance/매니페스트/표면 스냅샷은 이제 **의도된
  변경일 때만** 각자의 `--update`/`--refresh`/재생성으로 갱신하며 사유를 커밋에 남긴다.
  **vsp-custom 수리 착수는 사용자 결정 사항**이라 S3에서 하지 않았다(§9.6 — /tmp→t.TempDir·
  recording ID·CGO0 SQLite·Windows lane). 이 단계에서 SAP 접속·write **0건**, 동결 원본
  **수정 0건**(읽기만), private 경로 열거 **0건**.

## D-030 · 2026-07-19 · vsp-custom 편입 확정 — 분리 유지(D-018) supersede, 분기 통합 직후 편입

- **결정**: vsp-custom을 sah 레포로 편입한다(engine/ 편입 D-017에 준하는 "차용 후 완전 소유"). D-018의 "분리 유지 + 버전 lock 계약"을 supersede한다. 편입 방식(subtree 등)·경로·lock 재바인딩은 편입 실행 단계의 별도 소규모 설계로 확정한다.
- **타이밍**: **분기 통합 완료 직후** 별도 단계로 실행한다(이 통합 세션은 결정 기록까지). subtree 편입은 레포 구조 변경이라 48개 충돌 파일 병합이 끝난 뒤에 수행해야 이력이 깨끗하다.
- **근거 (D-018 이후 바뀐 조건)**: D-018이 분리 유지를 정당화한 두 기둥 중 **"업스트림 결별 비용"**(oisee/vibing-steampunk와의 결별 기회비용) 논거가 붕괴했다 — vsp는 이미 로컬 하드포크로 상당히 diverged 한 상태이고(계보 v2.38.1-91-g0b03ef2에 로컬 write 게이트·재검증을 얹어 v2.38.1-94), 업스트림과의 실질 동기 경로가 이미 끊겨 "편입=결별"이 성립하지 않는다. 사용자가 "다 녹이려던 것"이라는 편입 의사를 재확인했다(2026-07-19). 남은 기둥("소비 형태=바이너리 CLI")은 편입의 마찰 해소 이득을 낮출 뿐 편입을 막지 못하며, engine/이 같은 논리로 이미 편입된 선례(D-017)가 있다. 정본 근거 = 통합 평가 문서 `docs/reference/audits/2026-07-19-branch-divergence-assessment.md` §5-4·§4(vsp lock·write 게이트 로컬 우월분).
- **대안·기각**: (a) 분리 유지 현상 지속(D-018 그대로) — 기각: 업스트림 결별 비용 논거 붕괴 + 사용자 편입 의사 재확인. (b) 통합 보강 로드맵 S5 선행 후 편입 — 기각: subtree는 레포 구조 작업이라 통합 직후가 가장 깨끗하고 S5에 종속되지 않는다. (c) 미니 설계서부터 착수 — 기각: 편입 여부 자체는 확정이므로 설계는 편입 실행 단계에 흡수한다.
- **불변(재확인)**: R-002(vsp CLI 전용 SAP 접점)·R-003(DEV tier write)·실데이터 2종 호출별 승인은 편입과 무관하게 유지. 편입은 소스 소유 위치만 바꾼다.
- **영향**: 편입 실행 단계에서 `adapters/vsp/`의 lock·write 게이트·SAFETY-PROFILES를 레포-내부 경로로 재정합하고 DESIGN.md §2 분리 근거·§16 lock 절차를 갱신한다(이 세션 무변경). D-018의 재론 트리거("2-레포 분산 마찰 3회 실증")는 불발동 상태로 supersede — 근거가 마찰 실증이 아니라 하드포크 기정사실 + 사용자 의사이기 때문이다.

## D-031 · 2026-07-17 · 트랙 A 수행 레벨 문서 3종 신설 (보조 머신 D-020 재번호)

- **재번호 경위**: 보조(로컬) 머신 줄기에서 `D-020`으로 기록됐던 결정이다. 주(원격) 머신이 같은 번호 D-020을 다른 결정(docs 2종 신설·ADR 미신설)에 이미 사용해 D-020~023 4중 번호 충돌이 생겼고, 통합 정본이 원격 구조를 채택(D-035·⑶)하므로 로컬 4건을 **D-031~034로 재기술**하고 원 로컬 D-020은 이 항목으로 supersede한다(원격 D-020은 무변경). append-only 규약의 "정정도 새 항목" 원칙에 따른 재번호다.
- **원 결정 전문 (보조 머신 D-020, 무수정 인용)**:
> ## D-020 · 2026-07-17 · 트랙 A 수행 레벨 문서 3종 신설 (D-012 부분 갱신)
> - **결정**: docs/PRD.md·ARCHITECTURE.md·ADR.md를 "하네스로 수행하는 SAP 개발
>   작업"(수행 레벨) 스코프로 신설. DECISIONS.md는 하네스 자체(메타 레벨) 결정
>   로그로 존속.
> - **근거**: D-012(2026-07-10)는 부트스트랩 전 결정 — 메타/수행 레벨 구분이
>   드러나기 전이라 "중복"으로 판단했다. 부트스트랩 후 실측: 스텝 프롬프트에
>   주입되는 최상위 docs가 메타 결정 로그(21KB)뿐이고, 수행 작업장 지도·검증
>   계약·수행 결정(PLANNING.md에 산개)이 스텝에 전달되지 않는 빈틈 확인.
>   두 레벨은 주제가 달라 D-012가 우려한 중복이 아니다 (사용자 판단 2026-07-17).
> - **대안 기각**: ① 현상 유지 — 빈틈 지속. ② 얇은 ARCHITECTURE 1종만 — 수행
>   결정(ADR)의 집이 없어 산개 지속.
> - **영향**: 3종은 수행 레벨만 담고 메타는 포인터로 위임 (각 300줄 이하, 최상위
>   docs 합산 48KB 이하 유지 — 신설 후 합산 약 34KB). D-012의 "DECISIONS.md
>   1종" 조항은 메타 레벨에 한해 유지.
- **통합 반영**: 로컬이 신설한 3종 중 PRD·ARCHITECTURE는 원격 재기준본과 손실 0으로 통합해 `docs/` 최상위 정본으로 유지한다. **ADR.md는 원격 D-020·D-026의 "이중 체계 금지" 논거와의 긴장 때문에 top-level 활성 로그가 아니라 `docs/reference/ADR.md`로 이동해 보조 줄기 산출물의 이력으로 보존한다**(폐기 아님 — D-035·⑶). 로컬이 도입한 "메타 레벨(하네스 자체) vs 수행 레벨(SAP 작업)" 구분은 원격의 단일 로그 구조(`docs/reference/DECISIONS.md` 1종 = 레포 수준 결정 + ADR 역할 겸)로 흡수되며, 수행-레벨 ADR 항목(ADR-001~003)은 위 이력본에 남는다.

## D-032 · 2026-07-17 · Phase 3 리뷰 게이트 = 별도 리뷰 스텝(캡슐 해시 바인딩) (보조 머신 D-021 재번호)

- **재번호 경위**: 보조(로컬) 머신 줄기의 `D-021`. 원격이 같은 번호 D-021을 다른 결정(plan-레벨 리뷰 스텝)에 사용한 충돌을 D-035·⑶의 원격 구조 채택으로 해소 — 로컬 D-021을 이 항목으로 재번호한다(원격 D-021은 무변경).
- **원 결정 전문 (보조 머신 D-021, 무수정 인용)**:
> ## D-021 · 2026-07-17 · Phase 3 리뷰 게이트 = 별도 리뷰 스텝 (엔진 무수정) — 캡슐 해시 바인딩 + fail-closed (5-11 설계 종결)
> - **결정**: 무인 SAP write 직전마다 새-컨텍스트 read-only AI 리뷰어 게이트를 별도
>   리뷰 스텝(verify=래퍼 exit code)으로 편입. 판정 = MAJOR 이상 1개 FAIL · MINOR만
>   PASS+기록 · 수정 revision 3회 BLOCKED(런 종료+보고서, 산출물 보존). PASS는 리뷰
>   캡슐(소스+manifest+스펙+기계검증 결과+정책·모델·스키마 버전+대상 시스템) 해시에
>   바인딩하고 배포는 캡슐본에서(TOCTOU 제거). 수정 루프는 엔진 표준 스텝 재시도로
>   실현(리뷰 스텝 재시도 예산 ≥ 5). 워커 스텝 vsp 프로파일 = read-only tier, write
>   프로파일은 배포 래퍼 경로만. 스펙 정본 =
>   `docs/reference/designs/2026-07-17-phase3-review-gate.md` (Codex B15 반영 v2).
> - **근거**: 기계 검증(문법·ATC·활성화) 전부 통과한 시맨틱 결함은 리뷰만
>   차단(INNER vs LEFT JOIN — HANDOFF §4.1 실증). 무인 체인의 완료 판정이 기계
>   verify뿐이라는 5-11 공백 해소. Fable+Codex 독립 수렴 + 사용자 확정(엄격도·
>   BLOCKED) + Codex 교차 리뷰 B15(MAJOR 11·MINOR 4) 반영.
> - **대안 기각**: ① 엔진 포크 수정(내장 _run_review 게이트화) — D-018 lock 위반·
>   상태머신 재설계 부담 ② 사람 셰퍼딩 유지 — 무인 가치 반감 ③ MINOR도 FAIL —
>   BLOCKED 빈발로 무인 가치 반감 ④ 재시도 5회 — 3회 초과 반복 실패는 구조 문제
>   ⑤ 능동 알림·대기-질의 — 장치 과잉·엔진 수정 필요 ⑥ vsp 서버측 조건부
>   write(CAS) — 현 위협 모델 대비 과잉(스펙 Deferred).
> - **영향**: DESIGN §13 Phase 3 완료 기준에 "리뷰 게이트가 실제 결함을 차단한
>   실증 1회" 추가(반영 완료). 구현은 harness-plan 계획 후 — 구현·실증 전까지
>   무인 write 금지(5-11)는 그대로 유효. OS 수준 위조 방지는 스코프 밖(절차+감사
>   등급) — 다중 사용자·QA 이상 tier 확장 시 재론.
- **통합 반영(⑵ 역할 분담)**: 로컬의 캡슐 해시 방식과 원격의 run-scoped verdict 방식은 같은 문제를 다른 아키텍처로 각자 완주한 이중 구현이다. 통합은 **원격 run-scoped 골격을 공통 베이스**로 두고 **무인 경로의 SAP write에만 이 캡슐 밀봉을 관문 부품으로 편입**한다(무인 시 배포물 봉인 보증 — ⑴ 절충과 정합, D-035 ③). 양쪽 phase 산출물은 이력 보존(폐기 없음), 배선 설계는 통합 직후 소규모 설계로 반영한다.

## D-033 · 2026-07-19 · drift 실증기의 비-vsp MCP 채널 사용 정당화 (보조 머신 D-022 재번호)

- **재번호 경위**: 보조(로컬) 머신 줄기의 `D-022`. 원격이 같은 번호 D-022를 다른 결정(Phase 4 완주 + 대화형 재기준)에 사용한 충돌을 D-035·⑶으로 해소 — 로컬 D-022를 이 항목으로 재번호한다(원격 D-022는 무변경). 이 결정의 내용(vsp 단일 접점 원칙의 적용 범위 고정)은 통합으로 바뀌지 않는다.
- **원 결정 전문 (보조 머신 D-022, 무수정 인용)**:
> ## D-022 · 2026-07-19 · drift 실증기의 비-vsp MCP 채널 사용 정당화 (vsp 단일 접점 원칙과의 긴장 고정)
> - **결정**: drift 실증기(하네스 밖 서버 변경을 모사하는 도구)는 비-vsp 채널(MCP
>   `UpdateProgram`+`ActivateObjects`)을 정당하게 쓴다. PRD 비목표("MCP 서버 백엔드
>   사용 안 함 — SAP 접점은 vsp CLI 단독", D-001·R-002)와의 긴장은 그 원칙이 **하네스
>   자신의 작업·검증 경로**에 한정된다는 점으로 고정한다 — out-of-band 모사는 정의상
>   그 경로 밖이어야 실증이 성립하므로 자기모순이 아니다.
> - **근거**: Phase 3 완주(merge eca4d717)의 drift 실증(phases/4-gated-deploy step 5)이
>   이 채널로 $TMP 서버 `ZSAH4_GL_LIST`에 마커 변경을 만들고 drift check가 검출·게이트
>   경유로 원복함을 실증(state/drift-evidence.json) + 스프린트 독립 리뷰의 비차단 후속
>   권고(phases/4-gated-deploy/review.md ②) + HANDOFF「잔여 소진 스프린트」블록 W5
>   마감 항목 2 기록(HANDOFF.md:328-332).
> - **대안 기각**: vsp 채널로 실증 — drift 실증은 "하네스 밖" 변경을 모사해야 하는데
>   vsp는 하네스 자신의 경로이므로 그 경로로 만든 변경은 out-of-band가 성립하지 않는다
>   (자기모순).
> - **영향**: DESIGN.md §13 Phase 3 완료 기준에 한 줄 명시(위 결정 취지). PRD.md 비목표
>   문구는 무수정 유지(원칙 자체는 그대로, 적용 범위 해석만 고정).

## D-034 · 2026-07-19 · 무인(headless) SAP write = 대화형 재기준 틀 안의 U-gate 조건부 개방 (보조 머신 D-023 재번호 + ⑴ 절충으로 재기술)

- **재번호 경위**: 보조(로컬) 머신 줄기의 `D-023`("무인 상시 write 개방"). 원격이 같은 번호 D-023을 다른 결정(v0.19 3축 재기준)에 사용한 충돌을 D-035·⑶으로 해소하고, 나아가 **이 항목만은 번호뿐 아니라 내용 자체를 ⑴ 방향 절충으로 재기술**한다. 로컬 D-023은 원격 재기준(attended 중심·`unattended=sealed`)의 존재를 모르는 채 내려진 승인이었기 때문이다(통합 평가 §3-1).
- **원 결정(보조 머신 D-023) 전문, 무수정 인용**:
> ## D-023 · 2026-07-19 · 무인 상시(headless) SAP write 개방 — DEV tier·$TMP 한정 + 리뷰 게이트 경유 (5-11 종결)
> - **결정**: 무인(headless) 엔진 런의 SAP write를 상시 허용한다. 범위·조건 불변항:
>   DEV tier·$TMP 한정(R-003) · 리뷰 게이트 경유 필수(캡슐 해시 바인딩 PASS → 캡슐본
>   배포, D-021) · 계획 동결은 여전히 사람 승인(SAFETY-PROFILES §⑥ — 개방되는 것은
>   런 "실행 중" 감독 요건뿐) · 실데이터 2종 상시 게이트 유지. attended bridge 감독
>   요건(구 5-11 금지)은 해제.
> - **근거**: Phase 3 Gated Deploy 완주 실증(merge eca4d717) — AC-8(기계 4층 green인
>   시맨틱 결함을 게이트가 미통과 처리 → 수정본 통과)·AC-14·15·drift 검출·원복까지
>   기계 체커 확인 + 스프린트 종합 독립 리뷰 PASS. 사용자 승인 2026-07-19("연습
>   공간에만" — $TMP 한정 조건부).
> - **대안 기각**: attended 한정 유지 — 게이트 실증 완료로 안전 근거가 성립했고
>   사람 상주 요건은 무인 가치(사람 개입 없는 완주)를 반감시킴.
> - **영향**: HANDOFF 상시 문구 "무인 SAP write 금지(5-11)" 해제(이 결정으로 대체).
>   SAFETY-PROFILES.md는 모드 구조 기술이라 무수정(모드 정의는 개방 여부와 독립).
>   QA/PRD tier 금지(R-003)는 RULES 불변.
- **재기술(⑴ 절충 확정, 2026-07-19)**: 위 로컬 D-023의 "무인 상시(무조건) write 개방"을 supersede하고, **대화형(attended) 중심 틀(원격 재기준)을 정본으로 채택한 위에서, 무인은 그 틀 안의 관문(U-gate)을 통과할 때만 사용 가능한 조건부 개방**으로 재정의한다. 원격 로드맵이 `unattended=sealed`의 해제 조건으로 명문화한 "별도 U-gate + 사용자 D-결정"을 이 항목(+ D-035)이 충족한다.
- **관문(U-gate) 통과 재료**: ① 로컬 Phase 3 Gated Deploy 검토 게이트 실증(merge eca4d717) ② **AC-8** — 기계 4층(문법·ATC·활성화 등)이 green인 시맨틱 결함을 게이트가 **미통과 처리**하고 수정본이 통과함을 기계 체커로 실증 ③ drift 검출·원복 실증 ④ 스프린트 종합 독립 리뷰 PASS ⑤ 2026-07-19 사용자 승인("연습 공간에만" — $TMP 한정 조건부).
- **잔여 조건 (정직 기록)**: U-gate의 정확한 정의·기계 배선(어떤 관문 검사를 무인 write 경로에 어떻게 거는지)은 **후속 소규모 설계**다. 따라서 이 항목은 무인 조건부 개방을 **승인하는 결정**이며, U-gate가 정의·배선되기 전까지 무인 SAP write의 운영 개방은 그 배선 완료에 종속된다. 불변 조건: DEV tier·$TMP 한정(R-003) · 리뷰 게이트(캡슐 밀봉 부품, D-032) 경유 필수 · 계획 동결은 사람 승인 · 실데이터 2종 호출별 승인.
- **영향**: 로컬 D-023이 해제하려던 "attended bridge 상주 요건"은 U-gate 틀 안에서만 해제된다. SAFETY-PROFILES의 `unattended=sealed` 안전 문자열은 U-gate 배선·검증 후에 갱신한다(그 전까지 봉인 기록 유지). 배선 설계는 통합 직후 후속 단계.

## D-035 · 2026-07-19 · 주/보조 머신 6일 분기 통합 방식 확정 (사용자 5건 + 방향 절충)

- **맥락**: git push 거부로 발견된 6일 병렬 분기 — 공통 조상 `8d09e571`(2026-07-13), 로컬(보조) 67커밋·224경로 vs 원격(주) 65커밋·145경로, 공유 커밋 0, 실제 충돌 파일 48. 결정 로그가 두 벌로 갈라져 D-020~023이 양쪽에서 다른 결정을 가리키는 4중 충돌이 핵심이었다. 전수 조사·충돌 지도·대차대조표의 정본 = `docs/reference/audits/2026-07-19-branch-divergence-assessment.md`. 그 §5 선결 결정 4건 + §7 베이스 권고에 대한 사용자 답변을 여기 고정한다.
- **결정 (사용자 2026-07-19, 5건)**:
  ① **병합 베이스 = 원격(주) main** — 구조 개편(로그 이전 D-026·게이트 신형 D-029·CI·재기준)을 역방향으로 옮기는 비용이 커서 원격을 베이스로 삼고 로컬 우월 자산을 얹는다(평가 §7).
  ② **엔진 = 로컬 4.13.15 채택 후 4.13.16으로 재채번** — 원격 추가분 0(4.13.12는 양쪽 병렬 중복), 로컬이 strict superset(평가 §3-2·§4). CHANGELOG 통합·provenance 재바인딩 동반.
  ③ **검토 게이트 = 역할 분담(⑵)** — 원격 run-scoped 골격이 공통 베이스, 무인 경로 SAP write에만 로컬 캡슐 밀봉을 관문 부품으로 편입(D-032). 양쪽 phase 산출물 이력 보존.
  ④ **결정 로그 단일화(⑶)** — 정본 = `docs/reference/DECISIONS.md` 1종(원격 구조). top-level `docs/DECISIONS.md`는 원격 D-026 방식대로 완전 제거(포인터 스텁 없음), 로컬 단독 4건은 D-031~034로 재기술, 로컬 `docs/ADR.md`는 `docs/reference/ADR.md`로 이력 이동.
  ⑤ **vsp 편입 타이밍 = 통합 직후(⑷)** — subtree 편입은 레포 구조 작업이라 통합 완료 후 별도 단계(D-030).
- **방향 절충 (⑴, 상위 결정)**: 위 5건의 상위에 실행 모델 방향이 있다 — 대화형(attended) 중심 틀(원격 재기준)을 정본으로, 무인은 틀 안 U-gate 관문 경유 조건부 개방(D-034). 로컬 D-023의 "무조건 상시 개방"과 원격 `unattended=sealed`의 정면 상충을 이 절충이 해소한다.
- **대안·기각**: 로컬을 베이스로(구조 역이식 비용 큼) · 두 로그 병존(4중 번호 충돌 영속) · vsp를 통합 도중 편입(레포 구조 작업이 병합에 혼입). 정본 근거 = 통합 평가 문서 §1~§7.
- **영향**: 이 통합 세션이 48개 충돌 파일 병합·엔진 재채번·로그 단일화·PRD/ARCHITECTURE 통합을 집행한다. 잔여 후속 단계(통합 직후) = vsp 편입(D-030)·U-gate 정의/배선(D-034)·검토 게이트 캡슐 배선(⑵·D-032). git push는 사용자 판단.

---

## D-036 · 2026-07-19 · vsp 편입 범위 = 통째 편입 + 검증 중심 사용 계약 (D-030 실행 설계 1차 확정)

- **결정**: D-030이 실행 단계로 미뤘던 편입 **범위**를 확정한다 — vsp-custom 소스 **전체**를 편입하되(코드 분할 없음), 하네스가 보증·사용하는 표면은 **검증 중심**(파서·lint·check·test·source read)으로 문서화한다. write 계열(deploy/copy/execute)은 기존 안전 장치(write 프로파일 게이트·SAFETY-PROFILES·R-003)를 그대로 유지하고, 편입 후 실사용 없는 표면의 가지치기는 후속 후보로만 둔다.
- **배경**: 사용자 확인(2026-07-19) — 편입 동기는 "엔진(무인 verify 루프)을 돌리는 데 필요한 파서류 검증 기능의 자립"이지 전 기능 소유 자체가 아님. 원격 브리핑의 편입 논거(이 스택의 유일한 오프라인 ABAP 검증기 실측)와 동일 지점. 분기 통합 세션에서 외부 바이너리 의존의 실증 사례(품질 게이트가 머신별 vsp.exe 경로 부재로 fail-closed 정지) 직후 내려진 결정.
- **대안·기각**: 검사기(파서·lint)만 추출 편입 — 기각: 한 Go 모듈에 얽힌 코드의 분할 수술 비용 + 편입된 검사기와 외부 잔류 배포기가 두 정본이 되는 드리프트 위험 + lock 계약이 절반 잔존. 배포기(deploy/copy)는 트랙 A 배포 백엔드로 이미 실사용 중이라 제외 실익 없음.
- **잔여(편입 실행 세션으로)**: 방식(subtree 등)·레포 내 경로·in-repo 빌드·CI Go 잡·lock/게이트 경로 재정합(D-030 영향 조항)은 실행 세션의 소규모 설계로 확정.
- **불변(재확인)**: R-002(MCP 모드 금지)·R-003(DEV tier write)·실데이터 2종 호출별 승인·무인 write 봉인(D-034 관문 전) 유지 — 편입 범위와 무관.

## D-037 · 2026-07-19 · vsp 편입 실행 설계 — git archive 스냅샷 · 경로 vsp/ · 세션 기록류 제외 (D-030·D-036 실행 완결)

- **결정**: D-030·D-036이 실행 세션으로 미룬 편입 방식·경로·빌드·CI·lock 재정합을 확정·집행한다.
  ① **방식** = 원천(`hjaewon/vsp-custom`) HEAD `5a8bedb`(v2.38.1-94-g5a8bedb)의 **git archive 스냅샷**을 최상위 `vsp/`로 전개하고 **히스토리는 비이식**한다(tracked 파일만 편입, 커밋 이력 미이식).
  ② **경로** = 레포 최상위 `vsp/`. 소스 정본이 in-repo 서브트리로 이동한다(외부 레포 pin 종료).
  ③ **제외** = 세션 기록류 **178파일**(reports/ 155 · contexts/ 22 · 최상위 터미널 세션 로그 1). 제품 코드가 아니라 원 레포의 작업 일지·핸드오프·콘솔 캡처다. 편입 tracked 파일 = 745 중 **567**.
  ④ **빌드** = in-repo `CGO_ENABLED=0 go build -trimpath` + BuildDate를 원천 커밋 시각(`2026-07-18T11:53:07+09:00`, 커밋 committer date)으로 **고정** → 경로·벽시계 독립 **재현 빌드 실측**(동일 build_command 2회, sha256 = `fb5680a4052ae131c70d6a4cfcaf37a47b5486cc8c5e308fbc0b7919ee67f9d9` 동일, size 18115584). **바이너리·빌드 캐시는 비커밋**(HANDOFF 설계 제약 1 — `vsp/.gitignore`의 `/build/`·`*.exe`가 ignore, 빌드는 머신/CI 몫).
  ⑤ **오프라인 계약 스모크 3종 통과** (in-repo 빌드 산출물, SAP 미접속): `vsp lint --file <sample>` → "No issues found" exit 0 · `vsp parse --file <sample>` → 파스트리 exit 0 · `vsp execute --help` → "Requires write permissions" gated 문구 확인(sample = `vsp/embedded/abap/zadt_test_simple_report.prog.abap`).
  ⑥ **lock 성격 전환** = `adapters/vsp/vsp.lock.json`을 외부 버전 lock에서 **빌드·명령 계약·provenance 기록**으로 전환한다(`source_provenance` 신설 — imported_commit·method·excluded_paths·privacy_recheck; 머신별 binary 블록 제거; `binary`는 레포 상대 경로+비커밋; `in_repo_smoke` 기록). `scripts/quality-gate-sap.ps1`·`scripts/verify-sap.ps1`은 머신별 폴백 경로를 버리고 **레포 상대 단일 경로**(`$PSScriptRoot\..\vsp\build\vsp.exe`)만 본다.
  ⑦ **CI** = `.github/workflows/offline-gates.yml`에 `vsp-build` 잡(ubuntu) 신설 — `setup-go@v5`(go-version-file `vsp/go.mod`) → in-repo 빌드 → 오프라인 계약 스모크 3종 + 검증 중심 계약 핵심 패키지 테스트 `go test ./pkg/abaplint/...`(CGO0 green 로컬 실측 후 포함). 전체 `go test ./...`는 기지 실패 4패키지(캐시/레코딩/jseval — lock `unrelated_known_failures`)가 있어 CI 미포함.
- **근거**: 편입 전 실사에서 원 레포 세션 기록 영역에 비공개 접속 식별 정보 잔존을 실측(HEAD 평문 1건 + git 히스토리에 정리 전 기록 다수 — 과거 정리 커밋이 히스토리 재작성을 생략) → 히스토리 이식은 그 기록을 새 레포 이력으로 전파하므로 기각. 편입 트리(`vsp/`) 재점검 실측 = 잔존 실값 **0건**(전량 placeholder·문서 더미·테스트 픽스처). 세션 기록류 제외는 Go 코드 분할이 아니므로 D-036 "통째 편입(코드 분할 없음)"의 취지(파서류 검증 자립·두 정본 드리프트 방지) 훼손 없음. 재현 빌드 고정은 분기 통합 세션에서 실증된 외부 바이너리 의존 마찰(품질 게이트가 머신별 vsp.exe 부재로 fail-closed 정지)의 근본 해소.
- **대안·기각**: (a) **git subtree 히스토리 포함** — 위 잔존 세션 기록이 새 레포 이력으로 전파되어 기각. (b) **subtree --squash** — 스냅샷과 실질 등가이나 HEAD의 잔존 세션 기록이 그대로 들어오고 merge 구조만 추가돼 이득 없음. (c) **검사기만 추출** — D-036에서 기각 확정(코드 분할 수술 비용·두 정본 드리프트·lock 절반 잔존), 재확인. (d) **바이너리 커밋** — 18MB 산출물 + 재현 가능(-trimpath·BuildDate 고정)이라 커밋 불요, HANDOFF 설계 제약 1로 비커밋 확정.
- **불변(재확인)**: R-002(MCP 모드 금지)·R-003(DEV tier write)·실데이터 2종 호출별 승인·write_profile_gate·무인 write 봉인(D-034 관문 전) 유지 — 편입 방식과 무관. 원천 레포는 무수정 보존(처분은 사용자 몫).
- **영향**: 주 머신은 다음 pull 후 **in-repo 빌드 1회 필요**(quality-gate·verify가 in-repo 경로만 봄). D-018의 vsp 조항 **완전 종결**(final-harness 분리만 존속). DESIGN.md §1 좌표표·§2 소유 서술·§10 구조도, docs/ARCHITECTURE.md, CLAUDE.md, COMMANDS.md·SAFETY-PROFILES.md·review-step.md 경로를 편입 후 사실로 재정합(이 세션). 원천 레포의 origin 미푸시 1커밋(5a8bedb)은 원천 레포 사정으로 편입과 무관(스냅샷은 로컬 HEAD 기준) — 사용자 인지 항목.

## D-038 · 2026-07-20 · final-harness v0.20 승격 중단 — verified v0.17.3 동결·상류 공급선 휴면 (로드맵 S5·S6 불집행)

- **결정**: verified lock = **v0.17.3 유지·동결**한다. candidate `d4a0aeb`(final-harness plugin v0.20.0, `adapters/final-harness.lock.json`의 state=staged)는 **"검증됨·미승격"으로 봉인**한다 — S5(attended 파일럿)·S6(PROMOTE 이후 기능 확장)을 **불집행**한다. 상류 공급선(외부 final-harness repo·lock의 상류 좌표)은 **절단하지 않고 휴면**한다 — 보안 수정 등 필요가 생길 때만 재개하며, 재개 시 §16 승격 절차와 로드맵 S5~S6은 **그대로 유효**하다(supersede 아님 · 휴면일 뿐). lock 파일은 **무변경**한다(state=staged가 사실 그대로이며, 승격 진행 여부는 이 결정이 소유한다).
- **근거**: ① **사용자 판단(2026-07-20)** — v0.18 이후 상류 방향(실행 계약 중간층·무인 container/VM 필수화 등)이 프로젝트 모토 "가볍지만 강력하게" 대비 무게 증가다. ② **실전 실증 전부가 v0.17.3에서 성립** — Phase 2 무인 완주(verify 실패 0·채점 5/5), Phase 3·4 씨앗 결함 라이브 차단 각 3/3 + 정상 경로 배포·에스코트 완주가 모두 verified 버전에서 나왔다. v0.20은 입고 검사(S1~S4: release check·staging·독립 리뷰)만 통과했고 **파일럿(실전 루프) 0회**다. ③ **무인 관문은 자체 설계**(D-034 U-gate)라 상류의 무거운 무인 체계(container/VM 필수화)에 **비의존**이다 — 상류 승격이 무인 개방의 선결이 아니다.
- **대안·기각**: (b) **공급선 완전 절단**(외부 레포·상류 좌표 제거) — 외부 레포 방치 비용이 0이라 절단의 실익이 없고 비가역성만 추가하므로 기각. (c) **S5 파일럿 계속 진행** — 파일럿 비용 + 무거운 상류 방향 수용을 함께 지므로 사용자 기각.
- **영향**: 로드맵 S5·S6은 **불집행으로 종결**(역사 보존 — 로드맵 문서 무수정). S1~S4 산출물(증거 sha·독립 리뷰·disposable staging 결과)은 기록 보존되며, 훗날 공급선 재개 시에도 **§16 원칙(SHA가 다르면 evidence 상속 없이 전량 재실행)**이 적용되므로 재사용 여부는 그 시점 판단이다. staged candidate의 **매 호출 명시 `-Candidate` opt-in 요구는 불변**이다(오늘의 실행 경로는 verified v0.17.3). HANDOFF 다음 착수 후보에서 v0.20 파일럿 관련 항목을 내리고, vsp `transport list/get` read-only 실측은 **엔진 버전 무관 항목**(P4 계약이 출력 형상에 의존)으로 존치한다. `adapters/final-harness.lock.json` 무변경(state=staged는 사실 그대로 — run-track-a.ps1의 lock 변조 exit 67 게이트와 정합).

## D-039 · 2026-07-20 · 사용자 대기 항목 4건 정리 — 프로파일 동일 확정 · symlink/상류기여/원천처분 불추진

- **결정**: 장기 계류 중이던 "사용자 대기 항목"을 사용자 확정(2026-07-20)으로 종결한다.
  ① **SAP 프로파일 명** `IDEA-JNC`(주) · `IDES-DEV`(보조) = **같은 서버의 머신별 프로파일**로 확정한다(그간 SAFETY-PROFILES §⑦에 "추정" 병기 상태였던 것을 사실로 확정).
  ② **symlink 탈출 차단 3건 검증 = 불추진.** Windows 개발자 모드/관리자 셸 확보를 하지 않으며, lock의 `known_unverified`는 **열린 채 정직 유지**한다(검증됐다고 기록하지 않는다).
  ③ **상류(final-harness) 기여 2건 = 불추진.** raw execute 안내의 durable 제거(HANDOFF 대기 ③)와 `harness-docs` ADR 수명주기 결함(대기 ⑥) 모두 상류에 전달하지 않는다. `adapters/final-harness/UPSTREAM-DOCS-LIFECYCLE-GAP.md`는 **문서로 보존만** 한다.
  ④ **vsp 원천 레포 처분 = 하지 않음.** `D:\Claude for SAP\vsp-custom`을 현 위치에 무수정 보존하며 동결·삭제·git 이력 정리를 모두 하지 않는다.
- **근거**: ② 대상이 D-038로 봉인된 candidate(v0.20) 계열이라 검증의 실효 가치가 낮다 — 오늘의 실행 경로는 verified v0.17.3이다. ③ D-038이 상류 공급선을 **휴면**으로 둔 것과 정합한다: 받아먹지 않을 공급선에 기여만 하는 것은 비대칭이고, raw execute 재유입은 우리 쪽 차단(AGENTS.md 금지 + 래퍼 exit 64 deny)으로 이미 실효 봉쇄돼 있다. ④ 편입 트리(`vsp/`)의 비공개 정보 0건이 실측으로 확인돼 **하네스 레포 쪽 위험은 이미 0**이며, 원천 레포는 로컬 비공개 보관물이라 방치 비용이 0이다.
- **대안·기각**: ②의 "개발자 모드 켜고 3건 검증" — 봉인된 버전 대상이라 기각(재론 재료는 `test_install_engine.py:454/:466` · `test_run_contract.py:223`로 보존). ③의 "상류 PR/이슈 제출" — 공급선 휴면과 불정합이라 기각. ④의 "원천 레포 git 이력 재작성(filter-repo 등)으로 비공개 기록 제거" — 편입이 끝나 참조가 끊긴 로컬 보관물에 비가역 수술을 하는 비용이 이득을 넘어 기각.
- **정직 기록(유지되는 열린 사실)**: ⓐ symlink 탈출 차단 3건은 **미검증 상태 그대로**다. ⓑ 원천 vsp 레포의 **git 이력에 비공개 접속 식별 정보가 잔존**한다 — 그 레포를 외부 공유·푸시하는 시점에 ④는 자동으로 재론 대상이 된다. ⓒ 상류 `session-start-context.py`의 legacy phase 안내는 **계속 재유입**되며 운영상 무시로 대응한다.
- **영향**: HANDOFF "사용자 대기 항목" ②③⑥ 및 vsp 원천 처분 조항이 종결 표시된다. 잔여 사용자 판단은 상류 sc4sap public 드리프트(측정 시점마다 변동 — 2026-07-16 55건 → 2026-07-20 58건 실측)의 판정 방침 1건뿐이다. R-002·R-003·실데이터 2종 승인·무인 write 봉인은 무관·불변.

## D-040 · 2026-07-20 · 프로젝트 방향 확정 — 제품=interactive · 경량화 KPI 재정의 · 트랙 A ENGINE template-only · sc4sap 휴면형 미추종 (07-20 방향성 진단 검토 종결)

- **맥락**: 방향성 진단(`docs/reference/audits/2026-07-20-project-direction-assessment.md`, 커밋 `57757cc`)이 §12 질문 14건·§14 결정표 7행을 남겼다. 예정일(07-21)을 당겨 07-20 밤 보조 머신에서 검토를 수행했고, 결정 초안에 **Codex 교차 리뷰 1회**(read-only 독립 컨텍스트, verdict "수정 후 기록", BLOCKER 1·MAJOR 6·MINOR 1)를 받아 전 지적을 반영했다. 결정 재료 = 사용자 입력 3건: ⑴ 실전 과제 존재 — 주 머신 `D:\claude for SAP` 경로의 ZUNIWHT(원천세)·ZUNIVAT_MODI(공동 최우선)·ZUNIVAT_RAP(병행 가능) ⑵ 트랙 A ENGINE 판단 원문 — "SAP처럼 외부 시스템에다 개발하는 거엔 꼭 필요해 보이지 않는 게 커" ⑶ 경량화 고통의 정의 — sc4sap는 프로젝트마다 설치가 오래 걸리고 토큰 소모가 많아 전역 설치가 부담스러웠으나, 기능 자체는 발전시키고 싶은 모습이었다.
- **용어(이 항목 한정)**: **ENGINE** = 트랙 A의 final-harness 루프 실행기(D-038의 대상). **`engine/`** = 트랙 B MCP 서버의 TypeScript 소스(D-017의 대상). 서로 다른 물건이다.
- **결정 (진단 §14 결정표 7행 + ⑧)**:
  ① **제품 경계** = `interactive/` 단독이 설치 제품이다. `engine/`·`vsp/`·`scripts/`·`phases/`·`docs/`는 공방(개발 도구·소스 정본·증거·기록)이며 모노레포는 유지한다("차용 후 완전 소유"의 의도된 형태). 진단 §14의 "interactive-only vs monorepo"는 배포 단위와 저장소 단위를 혼동한 이분법으로 판정한다.
  ② **경량화 KPI** = 1순위 세션 토큰 비용 — **고정 시작 비용과 작업 1건 증분 비용을 분리 실측**(하네스·모델·프리셋 고정) · 2순위 설치 부담 — cold install/업데이트/프로젝트별 bootstrap의 시간과 수동 단계 수(Claude 안전훅은 전역이 아니라 프로젝트별 설치임을 반영) · 3순위 도구 노출 — 개수가 아니라 **tool-schema 토큰 실측**(개당 크기가 다르므로 개수는 proxy일 뿐). 레포 바이트는 주 KPI가 아니다(설치 원천이 로컬 모노레포인 동안 취득·업데이트 보조 지표로만 유지). **baseline·합격선이 생기기 전에는 "경량화 달성"을 선언하지 않는다** — 첫 실측 세션이 산출한다.
  ③ **첫 실전 워크플로** = ABAP/RAP 개발 루프 + FI·KR 상담 보조. 도그푸딩 = ZUNIWHT·ZUNIVAT_MODI 공동 최우선, ZUNIVAT_RAP 병행 가능(주 머신, Direct/Guided + 트랙 B MCP — ENGINE 불사용). 이로써 FI+KR은 "실전 검증 완료"가 아니라 **첫 실전 검증 대상을 확보**한 상태다.
  ④ **모듈 지원** = persona 유지 + 위임 실익 구간만 thin agent 신설. thin agent는 **P0/P1 한정**(교차 모듈 fan-out 2~3 상한·오프라인/읽기 조사·독립 리뷰), **P2 이상 금지**(실데이터 호출별 승인·subagent 금지 계약과 충돌 — AGENTS.md P2 조항). 상세 호출 계약(입력 캡슐·출력 스키마·토큰 예산·기존 sap-reviewer와의 역할 구분)은 구현 시 별도 확정한다. 검증 1순위 = FI + KR. 용어 정직화: persona를 "agent"라 부르지 않는다(진단 §11 P0 수용). **지식 provenance 기본값**: 출처·버전 메타데이터가 없는 모듈 지식은 `provenance=unknown`으로 취급하며 도그푸딩 성공만으로 정본 승격하지 않는다(94파일 일괄 보강은 이연).
  ⑤ **트랙 A ENGINE = template-only** — 계약·체크리스트·리뷰 스키마 자산은 보존하되 "실행 가능한 엔진" 표현을 제거하고, wrapper의 fail-closed(exit 65)를 **새 D-결정 전까지 기한 없는 지원 중단 상태**로 정의한다. 지원 소유자는 현재 없다. HANDOFF 07-20 재개점의 harness-worker 조달 질문(ㄱ 이식/ㄴ 전역 설치)은 보류한다. **재개 트리거 = 재검토 조건이지 자동 실행 권한이 아니다**: 반복 배치·bounded retry의 실수요가 확인되면 ㄱ/ㄴ 질문을 재개봉하되, 지원 재개 자체에 새 D-결정이 필요하다(배선 재료 = HANDOFF §5-14 조사·07-20 재개점). **제품 원칙 = attended-only**, unattended는 비약속 휴면 옵션이다(U-gate 조건은 안전조건으로 보존).
  ⑥ **vsp** = D-036/D-037 유지 재확인. 진단 §8.3의 외부 CLI/최소 추출 권고는 불채택 — 전일 사용자 확정을 번복할 새 근거가 진단에 없다. ENGINE 지원 중단 뒤에도 vsp는 Direct/Guided의 오프라인 검증·완료 증거(V-PASS) 백엔드로 소유 이유가 남는다.
  ⑦ **MCP source** = in-repo `engine/` 정본 추인(D-017 + 자체 수리 4.13.16으로 상류와 분기 — 외부 정본 복귀는 자체 수리 소실). 이중 번들 8MiB(engine/dist ↔ interactive/server 동일 sha256)는 소형 후속 후보로만 둔다.
  ⑧ **sc4sap 상류 = 휴면형 미추종** — 자동 동기화·정기 대조를 하지 않는다(지식 정본 = 본 레포). 드리프트 리포터(`interactive/scripts/report-sc4sap-public-drift.mjs`)는 보존하며, 필요가 생길 때만 개선분을 선별 이식하고 disposition을 기록한다. D-038의 final-harness 공급선 휴면과 동일 자세 — 이로써 원천 4개 전부 태도 통일(sc4sap 휴면형 미추종 · `engine/` in-repo 정본 · vsp in-repo 정본 · final-harness 휴면). HANDOFF 대기 ⑧(드리프트 58건 판정 방침) 종결 — transform 36건 대조 작업은 백로그에 올리지 않는다.
- **선행 결정과의 효력 관계 (Codex BLOCKER 반영)**: **D-025**의 Direct/Guided 라우팅과 P0~P4 안전 계약은 유지하되, Engine-P3/P4 지원 경로와 관련 후속 집행은 본 결정으로 **휴면**한다. **D-034**의 U-gate 조건은 재개 시 필요한 안전조건으로 **보존**하되, U-gate 배선·운영 개방의 현재 우선순위는 본 결정이 supersede한다. **D-038**의 verified v0.17.3 동결·candidate 봉인·공급선 휴면 사실은 유지하되, "오늘의 실행 경로는 verified v0.17.3"이 지원되는 ENGINE 실행 경로의 존재를 뜻한다는 효력은 supersede한다 — v0.17.3은 **재개 시 기준 버전**이다. D-017·D-030·D-036·D-037·D-039와는 충돌 없음(Codex 교차 확인).
- **근거**: ⑤는 "구조적 불가능"이 아니라 **현재 수요 대비 비용**이다 — SAP가 외부 시스템이라는 사실 자체가 자율 루프를 부적합하게 만들지는 않으며, 과거 Phase 2~4가 제한 범위에서 효용을 실증했다(Phase 2 무인 완주·Phase 3/4 씨앗 결함 라이브 차단 — D-038 근거 ②). 다만 현 과제 구성(맞춤 단건 개발)엔 반복 배치·bounded retry의 실수요가 확인되지 않았고, 실행 경로 복구·유지 비용(워커 계약 조달·래퍼 배선·E2E 3종·관측 보강)이 예상 한계효용을 넘는다. 완전 unattended는 P2 호출별 승인·P4 사람 전용 게이트 때문에 적용 범위가 원래 좁다. ②는 사용자 고통의 직접 정의를 채택했다. ⑧은 "기능 자체는 내가 발전시키고 싶은 모습"(사용자) — 정본은 본 레포이며, 상류를 정기 대조하는 비용을 제거하되 리포터 보존으로 문은 닫지 않는다.
- **대안·기각**: (a) 진단 §13.2의 15개 thin agent 전면 전환 — 단일 모듈 상담은 persona가 대화 연속성(후속 질문 왕복)에서 우위라 기각. (b) ENGINE 즉시 배선(ㄱ 이식, §5-14 기준 1~2세션) — 배선 지식이 신선한 지금이 가장 싸다는 반론은 인정하나, 수요 없는 배선은 후속 메타작업을 불러 진단 §11 P2 위험(검증 증거가 제품 코드보다 빠르게 성장)의 재생산이라 기각. (c) vsp 재분리/최소 추출 — D-036 기각 사유 유효. (d) 레포 분할(제품 레포 별도) — 프로비넌스 게이트 재설계 비용 대비 실익 없음. (e) sc4sap 선별 이식 즉시 착수 — 도그푸딩보다 먼저 할 백로그를 늘려 기각(리포터 보존으로 재개 가능). (f) sc4sap 현상 유지(방침 없음) — 측정 때마다 "판정 대기 N건"이 쌓여 보이는 상태의 지속이라 기각.
- **정직 기록**: ⓐ HANDOFF 07-20 상단의 "§5-5 fetch 스크립트 2종 = 미이식 깨진 표면"은 **사실 오류였다** — 두 파일은 `interactive/tools/fetch/`에 이식·실동작 검증 완료 상태다(MIGRATION-MANIFEST 5-5, Codex 리뷰가 검출·본 세션 실측 확인). 남는 것은 상류 delta의 disposition뿐이며 ⑧에 흡수된다(HANDOFF 정정 동반). ⓑ 경량화 KPI의 baseline·합격선은 아직 없다 — 첫 실측 전 "달성" 선언 금지. ⓒ 로컬 검사와 SAP 서버 검증의 권위 경계는 기존 계약 재확인이다: 완료 도장은 exact-subject R-PASS + vsp 기계 증거 V-PASS이며 서버측 CheckSyntax·활성화·ATC 권위는 불변.
- **영향**: HANDOFF 재개점 갱신(harness-worker 질문 보류 표시 · fetch 사실 오류 정정 · 새 착수 = 주 머신 도그푸딩 + 보조 머신 경량화 실측). 진단 문서는 무수정 보존(audit = 역사 기록, §14 표의 정본 답 = 본 결정). ENGINE 표현 수리·persona 용어 정직화는 후속 문서 작업. **불변 재확인**: unattended=sealed(제품 원칙 attended-only) · R-002 · R-003 · 실데이터 2종 호출별 승인 · R-PASS+V-PASS 완료 계약 — 유지.

## D-041 · 2026-07-21 · 제품명 개편 Phase 1 집행 — 플러그인 `sapkit` · 마켓플레이스 `agentic-sap` · GitHub 조직 이전 (DESIGN §8-5 일부 supersede)

- **맥락**: D-040 ①로 제품 경계가 `interactive/` 단독으로 확정되면서 `sap-agentic-harness`는 옛 정체성(하네스) 이름이 됐다. `interactive/DESIGN.md` §8-5가 Phase 1 확정안(플러그인·마켓플레이스·레포명 = `sapkit`)과 Phase 2 보류(`.sc4sap/`·`~/.sah/`·`SC4SAP_*`)를 남겼고, 본 세션에서 Phase 1을 집행했다. 집행 중 사용자 요구가 추가됐다 — **배포 계획이 있으므로 개인 계정이 아니라 조직 소유로 전환**한다.
- **결정**:
  ① **플러그인 이름 = `sapkit`.** 스킬 접두어(`/sapkit:*`)와 MCP 도구 네임스페이스(`mcp__plugin_sapkit_sap__*`)에 매 호출 등장하므로 짧게 유지한다 — 이름 길이가 도구 수(155~186)만큼 곱해져 세션 고정 토큰이 되며, 이는 D-040 ② KPI 3순위(tool-schema 토큰)에 직접 잡히는 항목이다.
  ② **마켓플레이스 이름 = `agentic-sap`** — §8-5의 "마켓플레이스명 = sapkit"을 **supersede**한다. 설치 명령이 `플러그인@마켓` 형태라 동명이면 §8-5가 문제로 지목한 `이름@이름` 중복이 그대로 남는다(`sapkit@sapkit`). 마켓 이름을 조직명과 맞춰 `sapkit@agentic-sap`으로 해소했다.
  ③ **GitHub 조직 `agentic-sap` 신설 + 레포 이전.** `hjaewon/sap-agentic-harness` → 개명(`sapkit`) → 조직 전송 = `agentic-sap/sapkit`. 옛 경로 2종 모두 301 리다이렉트 실측. 로컬 remote 갱신 완료.
  ④ **`owner`(마켓, 표시 전용) = `AgenticSAP` / `author`(플러그인) = `hjaewon`으로 분리.** 종전에는 정본의 `author` 하나가 양쪽에 복사돼 조직/개인을 구분할 수 없었다. `plugin-metadata.json`에 `marketplace` 블록을 신설하고 생성기를 그에 맞게 고쳤다.
  ⑤ **`renames` 배선** — `marketplace.json` 최상위에 `{"sap-agentic-harness": "sapkit"}`. 기존 설치가 세션 시작 시 자동 이관되며(Claude Code v2.1.193+, `enabledPlugins`·`pluginConfigs` 자동 재작성) **append-only**로 영구 보존한다(다음 개명 시 기존 항목 수정 금지 — 연쇄 추적).
  ⑥ **하드코딩 네임스페이스 2곳을 정본 파생으로 수리** — `gen-permissions.mjs`(권한 템플릿 생성)와 `smoke-mcp.mjs`(실데이터 2종 부정 단언). 후자는 안전 관련이다: 구 접두어를 그대로 뒀다면 **존재할 수 없는 문자열을 검사하게 되어 부정 단언이 조용히 공허해졌다**.
  ⑦ **로컬 폴더명·서버 npm 패키지명·`server/VERSION`은 미변경** 유지.
- **근거**: ②는 §8-5가 스스로 제기한 "설치 명령 중복" 문제를 §8-5의 해법(전부 동명)이 해소하지 못한다는 발견에 따른 정정이다 — 조직 도입으로 중복 없는 선택지가 생겼다. ④는 배포 시 브랜드(조직)와 저작자(개인)가 갈리는 통상 형태이며, `owner`는 문서상 **순수 표시 메타데이터**(기능·신뢰·해석에 영향 0)라 자유롭게 정할 수 있다. ⑦은 **기능 이득 0에 파손 위험만 있는 항목**들이다: 로컬 폴더명은 `.codex/hooks.json` 절대경로 3곳과 3사 README 설치 경로가 물려 있고, `server/package.json`은 npm devdeps 이름이라 플러그인 정체성이 아니며 lockfile 재생성을 부르고, `server/VERSION`은 `verify-engine`이 파싱하는 줄이다.
- **대안·기각**: (a) **마켓 이름도 `sapkit`**(§8-5 원안) — 중복이 남아 기각. (b) **조직명 `sapkit`** — GitHub 계정이 이미 선점됐고, 설사 가능해도 `sapkit@sapkit`으로 되돌아가 기각. (c) **조직명에 `agenticsap`(붙임)** — `agentic`과 `sap`이 시각적으로 안 갈린다는 사용자 지적으로 하이픈안 채택. (d) **`ag4sap`류 약자** — `ag`가 본 레포에서 이미 Antigravity를 가리켜(어댑터 3사) 혼동 위험으로 기각. (e) **레포를 개인 계정에 유지** — 배포 계획이 확인돼 기각(단 마켓 이름과 GitHub 경로는 독립이라 기술적으로는 가능했다). (f) **로컬 폴더까지 rename** — ⑦ 근거로 기각.
- **정직 기록**: ⓐ **마켓플레이스 `name` 변경에는 이관 경로가 없다** — `renames`는 플러그인 이름 전용이고 마켓 이름 개명의 마이그레이션 수단은 문서에 없다. 따라서 기존 로컬 등록(`source: directory`, 마켓명 `sap-agentic-harness`)은 **수동 재등록**이 필요하며, 이 결정으로 마켓 이름은 사실상 되돌리기 비싼 값이 됐다. ⓑ **MCP 도구 접두어가 플러그인 이름에서 오는지 마켓 이름에서 오는지 공식 문서에 명시가 없다** — 개명 전에는 두 값이 동일해 관측으로 구분할 수 없었다. 이제 값이 갈렸으므로 **재설치 시 실측으로 확정**된다(그 전까지 `mcp__plugin_sapkit_sap__*`는 예상값이다). ⓒ **Codex·Antigravity는 재설치·재실측하지 않았다** — 두 어댑터 README의 캐시/임포트 경로(`cache/agentic-sap/sapkit/`, `~/.gemini/config/plugins/sapkit/`)는 개명에서 파생한 **예상 경로**이며 실측 문구가 아니다. ⓓ `doctor` FAIL 1건(agy 설치 1.1.1 ≠ 핀 1.1.4)은 **개명과 무관한 선행 환경 드리프트**다(주 머신 CLI가 보조 머신 검증 시점보다 낮음 — agy 버전 핀은 본 세션에서 건드리지 않았다). ⓔ Phase 2(`.sc4sap/`·`~/.sah/`·`SC4SAP_*`)는 §8-5대로 **보류 유지** — 서버 번들이 `.sc4sap`을 읽어 엔진 소스 수정 + 재번들 + 이식 스냅샷 재생성이 걸리는 중수술이다. ⓕ `interactive/server/VERSION`·`engine/UPSTREAM-FIX-HANDOFF.md`·`adapters/final-harness.lock.json` 등에 남은 구 레포명은 **역사 서술 또는 리다이렉트로 유효한 URL**이며 의도적 미변경이다.
- **영향**: 게이트 전량 재실행 결과 — 코어 6종(snapshot·links 599/깨짐 0·verify-engine 4.13.16·engine-provenance·smoke-mcp·manifests --check) exit 0, 음성시험 2종 **16/16 · 17/17**, PS 3종 **23/16/17** 전부 PASS. 이식 스냅샷은 선례(`7664faf5`)대로 재생성했고 **diff 22/22가 전부 목적지 sha256 필드**이며 pin `a95eb0f`·public roots 36·inventory 487·private 열거 0은 불변이다. `doctor`만 위 ⓓ로 FAIL 1. **재설치 필요**: 로컬 마켓 재등록 + 3사 재설치는 후속 작업이며, 그 시점에 ⓑ가 확정되고 ⓒ가 해소된다. HANDOFF 재개점·`interactive/DESIGN.md` §8-5·`DESIGN.md` 원격 좌표 갱신 동반. **불변**: unattended=sealed · RV4 열림 · verified v0.17.3 동결 · 실데이터 2종 호출별 승인 · R-PASS+V-PASS 완료 계약 — 전부 무관·유지.

## D-042 · 2026-07-21 · D-041 독립 리뷰 수리 — 권한 템플릿 회귀 복구 · 계약 게이트 2종 신설 · D-041 정직 기록 정정

- **맥락**: D-041 커밋(`2684223`) 직후 프로젝트 품질 모델대로 **새-컨텍스트 read-only 독립 리뷰**를 붙였고 verdict **NEEDS-FIX**(BLOCKER 0 · MAJOR 4 · MINOR 5)를 받았다. 리뷰어는 게이트를 독립 재실행하고 스냅샷 diff·append-only 여부·세 이름의 배치를 직접 재구성했다. DECISIONS는 append-only이므로 D-041 본문은 수정하지 않고 본 항목이 정정·보완한다.
- **결정·수리**:
  ① **권한 템플릿 회귀 복구 (MAJOR-1 — 리뷰의 최대 수확)**. D-041에서 `gen-permissions.mjs`를 그대로 돌린 것이 **inspection-only 기동**이라 `189 → 158`로 줄며 **프로그램/화면 계열 write 31종**(CreateProgram·CreateInclude·CreateScreen·CreateTextElement 등)을 잃었다 — 과거 수리 `9727dc7`의 무고지 되돌림이고, 그 위험을 적어두었던 `_comment` 경고 줄까지 덮어썼다. 수리 = **개명 직전 189건을 오프라인 네임스페이스 치환으로 복원** + 경고 문구 복원. 방향이 fail-safe(허용 감소 → 프롬프트 증가)라 보안 사고는 아니나 주력 절차 `create-program`의 실사용 회귀였다.
  ② **축소 거부 가드 신설**(`gen-permissions.mjs`) — 기존 템플릿보다 도구가 적게 생성되면 **거부(exit 1)**하고 `--force`를 요구한다. 음성시험 실측: `184 → 153` 거부·파일 무변경.
  ③ **부정 단언 교차검사 신설**(`smoke-mcp.mjs`). D-041 ⑥의 "정본 파생으로 차단" 주장은 **과장이었다** — 파생값 `NS`가 `--update` 기록 경로에서만 쓰이고 실제 단언(`checkAdapterDeny`)은 고정 스냅샷을 그대로 신뢰했다. 이제 스냅샷의 `must_not_mention` 접두어를 코드 정본 `NS`와 대조해 어긋나면 실패시킨다(기존 `classes` 교차검사와 동일 원리). 음성시험: 낡은 접두어 주입 → exit 1.
  ④ **리뷰어 차단 계약 게이트 신설 (MAJOR-2)**. `agents/sap-reviewer.md`의 `disallowedTools` 84종은 손으로 유지되는데 **어떤 게이트도 보지 않았고 실패 방향이 fail-open**이다 — 접두어가 낡으면 차단이 전부 죽은 문자열이 되어 리뷰어가 Create/Update/Delete/Activate/**ReleaseTransport**를 되찾는다(AGENTS "reviewers perform no transport operation" 저촉). 권한 템플릿 오류가 프롬프트만 늘리는 것과 **비대칭**이다. 이제 접두어 일치 + 핵심 차단 5종 생존을 assert한다. 음성시험 2종(접두어 변조·ReleaseTransport 삭제) 각각 exit 1.
  ⑤ **`displayName` = `SAPKit`** (구 `SAP Agentic Harness`) — Codex·Antigravity UI의 사람이 읽는 이름이며 D-041 ⑦ "미변경" 목록에 없어 누락이었다.
  ⑥ **doctor Codex 오탐 수리** — `codex plugin list`는 등록 마켓의 플러그인을 **미설치까지 전부** 열거하므로 이름 substring만 보면 항상 "설치됨"이 된다. 실측(`sapkit@agentic-sap  not installed`)에서 OK로 보고하던 것을 줄 단위 미설치 표기 확인으로 교정 — 현재 정확히 "미설치"로 보고한다(Codex엔 실제로 미설치).
- **D-041 정직 기록 정정 (MAJOR-4)**: D-041 ⓐ·커밋 메시지의 **"재설치 미수행"은 그 뒤 무효가 됐다** — 같은 날 사용자 지시로 재설치를 실행했다. 그 과정에서 두 가지가 **실증**됐다: ⓐ **마켓 이름은 자동 이관되지 않아 수동 재등록이 실제로 필요했다**(문서상 "이관 경로 없음"의 실물 확인) ⓑ **플러그인 이름은 `renames`가 자동 이관했다** — 매니페스트 재생성만으로 Claude Code가 `enabledPlugins` 키를 스스로 고쳐 썼다. 또한 Claude 캐시가 `cache/<마켓>/<플러그인>/<버전>` 구조임을 실측했다(D-041 ⓒ가 Codex 경로를 "예상값"으로 둔 근거가 한 단계 보강됨 — 단 Codex 자체는 여전히 미실측). **D-041 ⓑ(MCP 접두어의 출처)는 여전히 열려 있다** — 재설치는 했으나 현 세션은 개명 전에 해석돼 옛 접두어를 노출하므로 **세션 재시작 후에 판정**된다.
- **대안·기각**: (a) **connected 상태에서 권한 템플릿 재생성**(근본 수리) — SAP 접속(P1)과 프로파일 활성이 필요해 오프라인 세션에서 불가. 오프라인 치환으로 **검증된 과거 상태를 정확히 복원**하는 편이 새 증거 없이 새 값을 만드는 것보다 안전하므로 채택하고, 근본 수리는 SAP 접속 작업으로 이연. (b) **MAJOR-2를 기록만 하고 게이트는 안 만듦**(리뷰어 권고의 최소안) — 유일한 fail-open 표면이고 대상이 transport 경계라 기록만으로는 불충분해 기각. (c) **Codex 고아 설정 즉시 정리** — 사용자 판단으로 보류(무해·Codex 재설치 시 일괄 정리).
- **정직 기록**: ⓐ **근본 결함 미해소** — `gen-permissions.mjs`는 여전히 inspection-only로 기동한다(구 HANDOFF 결함 (b)). ②의 가드는 **사고를 막을 뿐 결함을 고치지 않는다**. ⓑ `~/.codex/config.toml`에 개명 전 마켓·플러그인 항목이 **고아로 잔존**한다(`enabled=false`라 무해). Codex/Antigravity에는 `renames` 등가물이 없어 이 부류의 고아는 **구조적**이다. ⓒ 리뷰어는 PowerShell 3종(23/16/17)을 **실행하지 않았다**(Track A 무접촉 판단) — 그 수치는 작업자 실측만 있다. ⓓ `doctor` FAIL 1(agy 1.1.1 ≠ 핀 1.1.4)은 개명과 무관한 선행 환경 드리프트로 **리뷰어가 독립 확인**했다(compatibility.json diff가 `install:` 문자열 2줄뿐임을 대조). ⓔ 프로젝트 `.claude/settings.local.json`의 기존 allow 목록은 **구 네임스페이스라 재설치 후 매칭되지 않는다** — 접두어 확정 후 189건 템플릿 병합 필요.
- **영향**: 게이트 재실행 전량 통과(코어 6종 + 음성시험 2종) · 이식 스냅샷 재생성(diff **6/6 전부 목적지 sha256**, `sc4sap-public-source.json` 무변경, pin·roots 36·inventory 487 불변) · `doctor`만 ⓓ로 FAIL 1. 신설 게이트 2종은 **음성시험을 동반**한다(통과만 하는 게이트를 만들지 않는다는 §9 원칙). D-041의 결정 ①~⑦은 **전부 유효**하며 본 항목은 그 집행 품질과 기록 정확성만 정정한다. **불변**: unattended=sealed · RV4 열림 · 실데이터 2종 호출별 승인 · R-PASS+V-PASS — 무관·유지.

## D-043 · 2026-07-21 · 실데이터 접근 모델 전환(소유자 머신) — 호출별 승인 → 서버 바닥선(blocklist) · 배포 기본값은 잠금 유지

- **맥락**: ZUNIWHT 도그푸딩 준비 중 소유자가 두 가지를 요구했다 — ⑴ Codex도 Claude와 동일 작동(실데이터 2종 하드 차단 거부: "최소한 코덱스까지는 무조건 되야지") ⑵ 호출별 승인 자체를 원치 않음("읽는 게 뭔 승인이야"). 검토에서 서버 내장 테이블 blocklist(`engine/src/lib/policy/tableBlocklist.ts` — deny: 계좌·거래처/고객 마스터 PII·주소·인증정보·급여·세금ID / ask: BSEG·BKPF·ACDOCA 등 전표류, 기본 프로파일 standard)가 **하네스와 무관하게 서버 프로세스 안에서 집행되는 바닥선**임을 확인했다. Codex의 도구별 승인 fail-open(0.144.1 실측, adapters/codex/README.md)은 재확인 — 승인 층으로 신뢰 불가.
- **결정**:
  ① **소유자 머신 = 서버 바닥선 모델.** 실데이터 2종의 "묻는 층"(Claude 승인창 allowlist 제외 효과 · 훅 ask · Codex `disabled_tools`)을 소유자 머신에서 제거·비적용하고, 보호 책임을 서버 blocklist 단일층으로 이관한다. 3사(Claude/Codex/AG) 동일 작동이 이것으로 달성된다.
  ② **Codex `disabled_tools` = 이 머신에 원래부터 부재였음을 실측 추인** (`codex mcp get sap --json` → `disabled_tools: null`). 결함(§8-4 필수 미적용)이 아니라 의도된 상태로 재해석한다. README의 "실 SAP 사용 전 필수"는 배포 권장으로 존치.
  ③ **배포 기본값 = 잠금 유지.** permissions-template의 2종 제외 · README 하드차단 권장 · 훅 동작 · compatibility.json p2 서술은 전부 불변. 여는 쪽이 옵트인이다(향후 "프로파일 개방 선언" 정식 기능화는 백로그).
  ④ **원천세 작업 테이블은 프로파일 예외 등록으로 통과** — LFA1·LFB1(deny층)·BSEG·BKPF(ask층)는 ZUNIWHT 프로파일 sap.env에 `MCP_ALLOW_TABLE=LFA1,LFB1,BSEG,BKPF`(사용자가 도그푸딩 중 직접 작성, 3사 공통 적용·stderr 감사로그 동반). WITH_ITEM·T059* 등 원천세 핵심 테이블은 목록에 없어 원래 자유 통과.
- **대안·기각**: (a) **서버 OS 승인창 브로커**(호출 시 서버가 대화상자를 띄워 사람 승인) — 소유자가 승인 자체를 원치 않아 소유자 머신용으로는 기각. 배포용 P2 지원 기능 후보로만 백로그 보존. (b) **Codex 0.144.6 승인 재실측 후 승인 모드 복원** — 같은 이유로 목적 자체가 소멸해 기각. (c) **`MCP_BLOCKLIST_PROFILE=off` 전면 개방** — 비밀번호 해시(USR02)·급여(PA*)·주민번호류는 원천세 업무에 불필요하고 바닥선 유지 비용이 0이라 기각.
- **정직 기록**: ⓐ 서버 blocklist는 표준 테이블 명단이라 **고객 Z-테이블의 민감 데이터는 모른다** — 필요 시 `MCP_BLOCKLIST_EXTEND`로 사용자가 직접 등록한다. ⓑ ask층의 acknowledged 플래그는 AI 자기신고 + stderr 감사로그이지 **하드 게이트가 아니다**. ⓒ 개방된 테이블의 행 데이터는 그대로 AI 벤더 서버(Anthropic/OpenAI/Google)로 전송된다 — 반출 의미를 고지했고 소유자가 인지 후 결정했다. ⓓ Claude 쪽 "묻는 층" 해제는 아직 실행 전이다 — ZUNIWHT 프로젝트에서 첫 호출 시 사용자가 "항상 허용"을 누르거나 설정에 2종을 추가하는 시점에 완성된다.
- **영향**: HANDOFF §8-4 재정의(배포 기본값 원칙으로 한정) · HANDOFF 상단 재개점에 본 모델 반영 · AGENTS.md P2 조항에 소유자 머신 예외 부기. 실기계 변경 0건(Codex는 이미 열려 있었고 Claude는 사용자 실행 대기). **불변**: unattended=sealed · R-002 · R-003 · 트랜스포트/쓰기 게이트 · 리뷰어 차단 84종 — 전부 무관·유지.

## D-044 · 2026-07-21 · 제품 구성 변경 — vsp를 sapkit의 선택적 로컬 검증기로 동봉(②) · 릴리스 자산 배포 · MCP 병합(③) 기각

- **맥락**: 배포 제품(sapkit) 관점에서 로컬 검증기가 빠져 있었다 — 설치자는 지식+번들 MCP만 받고 "SAP에 던지기 전 로컬에서 잡는" 루프의 반쪽(vsp `lint`/`parse` 오프라인 검증)이 없었다. vsp는 이 스택의 유일한 오프라인 ABAP 검증기이며 D-030/D-037로 이미 레포 내 `vsp/`에 소스 정본이 편입돼 있으나(바이너리 비커밋), 그 바이너리를 설치자에게 전달하는 경로가 없었다. 형태 세 갈래 — ①(배선만·사용자 직접 다운로드) ②(동봉 = 릴리스 자산 자동 다운로드, ① 포함) ③(vsp를 제품 MCP 서버로 병합) — 중 사용자 확정(2026-07-21 "2로 가자").
- **결정**:
  ① **형태 ② 채택** — vsp를 sapkit의 **선택적 로컬 검증기**로 동봉한다. 설치 스크립트가 릴리스 자산을 다운로드하는 방식이며 형태 ①(배선만)을 포함한다. 선택 사항이므로 미설치 상태에서도 하네스는 정상 동작하고, 있으면 SAP 반영 전 오프라인 lint/parse를 붙인다.
  ② **형태 ③(MCP 병합) 기각** — vsp를 제품 MCP 서버로 편입하는 안은 기존 번들 MCP 서버 155도구와 파서·검증 표면이 정면 중복이라 기각한다. vsp는 CLI 검증기로 남고, MCP 서버는 SAP 실행 표면을 소유한다.
  ③ **배포 = GitHub 릴리스 자산** — D-037 "바이너리 비커밋"과 정합하게 git이 아니라 릴리스 자산으로 배포한다. 태그 `vsp-v2.38.1-94-g5a8bedb`(코드 태그와 구분되는 `vsp-` 접두어) @ `agentic-sap/sapkit`, 자산 7개(플랫폼 6 + SHA256SUMS.txt), latest는 미표시(--latest=false 지정했으나 유일 릴리스라 GitHub API상 latest로 해석됨, 기능 영향 0 — 설치는 태그 핀 고정).
  ④ **플랫폼별 sha256 정본 = 핀 파일** `interactive/provenance/vsp-release.lock.json`(신설) — version · source(repo·commit `3e3f7235`·path `vsp/`) · release(tag·asset_url_pattern) · install_dir `~/.sc4sap/bin` · 플랫폼 6종 sha256 실측. 설치 = `interactive/scripts/get-vsp.mjs`(OS/arch 감지 → 핀 URL 다운로드 → **sha256 일치 시에만** `~/.sc4sap/bin/` 설치, 불일치 = 임시파일 삭제 + exit 1 · idempotent), 음성시험 `test-get-vsp.mjs` 21어서션 동반.
  ⑤ **법적 근거 = MIT** — `vsp/LICENSE` + README 포크 고지(upstream `oisee/vibing-steampunk`)를 유지하고, 릴리스 노트에도 MIT 포크 고지를 병기한다.
- **집행 실측 (2026-07-21, 주 머신)**: 6플랫폼(win/darwin/linux × amd64/arm64) 재현 빌드(go1.26.4 · CGO 0 · `-trimpath` · `-buildvcs=false` · 고정 BuildDate) 동일 명령 2회 → sha256 6/6 동일 확증 · 버전 표기 `-X main.Version=v2.38.1-94-g5a8bedb+sapkit.3e3f7235`(07-20 vsp 수리를 정직 병기) · 릴리스 생성은 사용자 직접(gh CLI 이 머신 신규 설치 winget v2.96.0·인증 hjaewon) · E2E = 실다운로드 설치 sha 핀 일치·`--version` 일치·재실행 no-op · 배선 = `core/procedures/troubleshooting.md` §7 신설 + create-program·create-object 각 1줄 + 3사 어댑터 README.
- **대안·기각**: (a) **형태 ①만**(배선만·사용자가 직접 빌드/다운로드) — 설치 부담을 사용자에게 전가해 "동봉 제품" 취지에 미달, 기각(②가 ①을 포함하므로 손실 없음). (b) **형태 ③(MCP 병합)** — 위 결정 ②의 155도구 표면 중복으로 기각. (c) **바이너리 git 커밋** — D-037이 이미 기각(18MB×6 · 재현 빌드로 불요), 릴리스 자산으로 대체.
- **정직 기록**: ⓐ **vsp 파서 커버리지(구문 91종·린트 8룰)의 실전 실효는 미실측** — ZUNIWHT 도그푸딩이 관찰 자리다(troubleshooting §7에도 미실측으로 정직 표기). ⓑ **릴리스 자산 방식이라 완전 오프라인 설치는 불가** — 최초 1회 다운로드가 필요하다(설치 후에는 오프라인 검증). ⓒ **`adapters/vsp/vsp.lock.json`의 sha(`1fe843c8…`, 07-19 스냅샷 기준)와 릴리스 sha 불일치는 예상된 사실** — 릴리스 정본은 새 핀 파일 `vsp-release.lock.json`이고, 구 lock은 D-037의 빌드·명령 계약 정본으로 존속한다(두 파일의 역할이 다르다). ⓓ Codex·Antigravity 어댑터의 get-vsp 안내는 문서 배선이며 각사 재설치·재실측은 별도다.
- **영향**: 신설 = `interactive/provenance/vsp-release.lock.json` · `interactive/scripts/get-vsp.mjs` · `interactive/scripts/test-get-vsp.mjs`. 수정 = `core/procedures/troubleshooting.md`(§7) · `create-program.md` · `create-object.md` · 3사 어댑터 README. `interactive/` 파일 추가라 이식 스냅샷 재생성 필요. HANDOFF 재개점의 vsp 동봉 블록 완료 전환 · `interactive/DESIGN.md` §3 제품 구성 갱신 동반. **불변**: unattended=sealed · R-002 · R-003 · 실데이터 2종 호출별 승인(소유자 머신은 D-043 서버 바닥선) · R-PASS+V-PASS 완료 계약 · D-037 vsp in-repo 정본 — 전부 무관·유지.

## D-045 · 2026-07-22 · 백로그 5-15 보류 해제 — `/sapkit:setup` 대화형 설치 마법사 즉시 신설 (12번째 스킬 · 17번째 절차)

- **맥락**: 원본 sc4sap의 `/setup`(12단계 마법사)·`/sap-doctor` 대화형 온보딩이 이식 때 transform으로 해체돼(MIGRATION-MANIFEST 40~42행) 내용은 보존됐으나(troubleshooting 12문서 흡수·README 3벌·install 스크립트) "한 명령이 순서대로 물어보며 세팅해주는" 경험은 소실됐다. 5-15 등재(07-22 오전) 시점엔 "ZUNIWHT 도그푸딩 후 설계"로 보류했다.
- **결정**: ① **보류 해제·당일 집행** — 같은 날 소유자 실수요 발화 2회("원본은 setup으로 설치했는데 없나" · "배포용으론 너무 불편") = 실수요 트리거 충족 + JNC 설치가 첫 실전 검증장으로 즉시 가용(설치 자체가 도그푸딩이 됨). ② **방식 = 기존 11스킬 패턴** — `core/procedures/setup.md`(정본) + `skills/setup/SKILL.md`(래퍼), 신규 코드 0(기존 install-hooks.mjs·get-vsp.mjs·gen-plugin-manifests.mjs 재사용). `skills/`는 `.claude-plugin`·`.codex-plugin` 공유라 3사 자동 노출. ③ **비밀번호 = 뼈대 전용**(사용자 확정) — 마법사는 비밀을 묻지도 출력하지도 않는다(R-005), SAP_PASSWORD 빈칸 생성 + 직접 기입 안내. ④ **권한 병합 = 추가-전용 명문**(D-042 교훈 — 개수 보고·축소 시 중단·되돌림).
- **대안·기각**: (a) **도그푸딩 후 설계**(당초 5-15 원안) — 트리거가 이미 충족돼 대기 이득이 소멸했고, JNC 설치를 수동으로 하면 첫 실전 검증 기회도 소실, 기각. (b) **원커맨드 스크립트(setup.mjs)** — config.json 내용(SAP 버전·모듈·국가)이 문답 대상이라 비대화형으로는 원본 경험 재현 불가, 기각.
- **집행 실측 (2026-07-22, 주 머신)**: 설계 정본 = `docs/reference/designs/2026-07-22-sapkit-setup-skill.md`(2ade2a9). 신설 2파일 + 배선(매니페스트 5종 재생성 — 스킬 12·절차 17 자동 계수 · 루트 CLAUDE.md 헤드라인 · 어댑터 README 3벌 병기[권한·훅 자동은 Claude 전용 정직 표기·Codex "래퍼 11개"→12 동반 수리] · 스냅샷 재생성 roots 36·inventory 487 불변). 게이트 6종 green · check-links 612링크 깨짐 0. **새-컨텍스트 독립 리뷰 PASS(BLOCKER/MAJOR/MINOR 0 · INFO 3)** — 리뷰어가 계수·재핀·게이트를 독립 재현, INFO-1(캐시 미포함 시 안내형 강등 문구 미승계)은 당일 수리. 부수 재핀: 040cdd1(engine package-lock 버전 필드 동기화)이 provenance 게이트 ENGINE_SOURCE_PATHS에 걸림 → 재번들 실측(번들 바이트 불변 fa5698d351c7…) 후 VERSION·integrity sourceCommit 재핀(4877f36).
- **정직 유보**: ⓐ **JNC 실전 설치 E2E 미수행** — 5-15의 완료 판정은 그 후. ⓑ **배포 캐시에 adapters/·scripts/ 포함 여부는 로컬 Directory 마켓에서만 실측** — GitHub 마켓 설치본·Codex/AG 캐시는 미실측이며, 미포함 시 해당 단계는 안내형 강등(절차문에 명문). ⓒ Codex/AG에서의 스킬 실행은 미실측(3사 노출은 매니페스트 구조상 자동이나 실연결 검증은 각사 재설치 때).
- **영향**: 신설 = `interactive/core/procedures/setup.md` · `interactive/skills/setup/SKILL.md` · 설계 문서. 수정 = 매니페스트 5종(생성기) · 루트 CLAUDE.md · 어댑터 README 3벌 · migration-map.json(재생성) · interactive/server/VERSION·integrity.json(재핀). **불변**: 실데이터 2종 템플릿 제외(호출별 승인 유지) · MIGRATION-MANIFEST 분류 · interactive/DESIGN.md · unattended=sealed — 전부 무관·유지.

## D-046 · 2026-07-23 · setup 도그푸딩 발견 수리 — 프로필 홈 정본 = 코드 기본값(`SC4SAP_HOME_DIR || ~/.sc4sap`) · 훅 표기 5→3 정정 · `SAP_USERNAME` 정합

- **맥락**: `/sapkit:setup` 0.2.0 첫 실전 재실행(기존 프로젝트, 07-23)이 결함 6건을 노출. 최대는 프로필 홈 — 문서 7파일(setup.md·troubleshooting.md·install-sap-assets.md·project-context.md·credential-handling.md·adapters/claude/README.md·tier-readonly-guard 힌트)이 `~/.sah/profiles/`를 기본값처럼 표기했으나, 코드 리졸버 3곳(`engine/src/lib/profile.ts` · `adapters/claude/hooks/tier-readonly-guard.mjs` · `adapters/claude/lib/profile-resolve.mjs`)의 실제 기본값은 `SC4SAP_HOME_DIR || ~/.sc4sap`. `~/.sah`는 소유자 머신의 env var 값일 뿐이다. env var 미설정 신규 사용자는 마법사를 따를수록 코드가 안 읽는 곳에 프로필을 쓰고, tier 가드 fail-closed(쓰기 전면 차단)에 도달한다 — 마법사가 완주될수록 더 망가지는 구조.
- **결정**: ① **문서를 코드에 정렬**한다(코드를 문서에 정렬하는 개명이 아님) — 제품 트리(`interactive/`)에서 `.sah` 전면 제거, `$SC4SAP_HOME_DIR` 우선 + `~/.sc4sap` 기본으로 통일. tier-readonly-guard의 힌트 문자열 자기모순(58행 `.sah` vs 63행 `.sc4sap`)은 문자열만 수리(로직 무접촉). ② **훅 표기 정정 5→3** — install-hooks.mjs HOOKS 배열 실물 기준(block-forbidden-tables · tier-readonly-guard · prefer-sqlquery-explicit-fields). transport-validator(PreToolUse 자문형)·syntax-checker(PostToolUseFailure — 설치기가 다루지 않는 이벤트)는 동봉-미등록으로 명문, **등록 여부는 별도 결정으로 이연**. ③ **bare `SAP_USER`는 죽은 키** — 엔진 소스·번들 어디서도 읽지 않음(번들 grep = `SAP_USERNAME` 21회뿐), 문서 3곳(setup.md 키 목록 · project-context.md "exact list" · transport-client-rule.md `env()` 의사코드) `SAP_USERNAME`으로 정정. ④ 부수 3건 명문 — 재실행 분기(있으면 검증·없으면 생성) · 죽은 배선 감지(Step 3 죽은 네임스페이스 계수 + Step 6 훅 스크립트 경로 실재 검사) · troubleshooting §3 curl 프로브의 R-005 대체(MCP 도구 검증, 예: odata는 GetTextElement).
- **대안·기각**: (a) **코드를 `.sah`로 개명** — interactive/DESIGN.md Phase 2(보류)의 중수술(엔진 수정+재번들+스냅샷 재생성)이고 기능 이득 0, 기각(Phase 2 보류 그대로 유지 — 이 수리는 기능 버그 제거라 분리 가능). (b) **미등록 훅 2종 즉시 등록** — syntax-checker는 설치기에 PostToolUseFailure 지원 신설이 필요한 코드 변경이라 문서 수리 범위를 넘음, 이연.
- **집행 실측 (2026-07-23, 주 머신)**: 편집 = 서브에이전트 3(sonnet, 파일 분할) + 메인(README 잔재·P5). migration-map 목적지 재핀 2회(16+8건 — 전부 sha256만, 파일 수 11/21/18/6/16 불변). 게이트 6종 green(snapshot·links 612/0·engine-provenance·smoke-mcp·verify-engine·manifests). **새-컨텍스트 독립 리뷰 PASS(BLOCKER/MAJOR/MINOR 0 · INFO 2)** — 리뷰어가 리졸버 3곳·계수·재핀 토큰을 독립 재현, INFO-2(`SAP_USER`)는 당일 P5로 승격 수리, INFO-1(재실행 문단이 Step 0 본문과 분산 서술)은 문체 응집성이라 유보. doctor FAIL 1 = agy 1.1.1 ≠ 핀 1.1.4 — 선행 머신 드리프트(D-041 때부터 관측), 이번 변경 무관.
- **정직 유보**: ⓐ **신규 사용자 경로(env var 미설정 머신) E2E 미재검증** — JNC 설치가 검증장(D-045 ⓐ와 동일 창구). ⓑ 훅 2종 등록 여부 = 열린 결정. ⓒ INFO-1 문체 응집성 미수리(정확성 무영향).
- **영향**: 수정 = core 문서 6(setup·troubleshooting·install-sap-assets·project-context·credential-handling·transport-client-rule) + adapters 2(claude/README.md · tier-readonly-guard 문자열) + migration-map.json(재핀). **불변** = 코드 로직 전부 · 엔진 · 번들 · MIGRATION-MANIFEST 분류 · 실데이터 2종 템플릿 제외 · unattended=sealed.

## D-047 · 2026-07-23 · 개발방법론 최신화 — aegis v0.20 대화형 방법론(엔진 제외)을 sapkit에 보완 흡수 · 도그푸딩에 선행

- **맥락**: 트랙 B는 sc4sap 이식으로 지식·페르소나·절차와 함께 **개발방법론까지 sc4sap 세대의 것**을 승계했다(create-program 파이프라인 등). 상위 DESIGN.md §2의 원목표(계획→실행→검증→실패학습 루프 · LESSONS→RULES 축적)는 final-harness 계열이 담당할 예정이었으나 D-040 ENGINE template-only로 통로가 동면하며 방법론 최신화가 표류했다. 사용자 확인(07-23): "sc4sap 개발방법론 대신 최신화된 개발방법론을 만들고 싶었다 — 꼭 대체가 아니라 보완이라도, 엔진을 버린 만큼 다른 부분은 흡수됐으면 했다." 원천 실사: `D:\claude-practice\claude-fable-final`(aegis v0.20, "한 루프 세 강도") — Direct(`skills/direct`, 67줄)·Guided(`skills/loop`)·라우터(`skills/using-aegis`)·Memory(`skills/lesson`)가 순수 마크다운 절차 스킬로 존재하며 보증 등급은 절차적+감사가능(기계 강제는 Engine 전용). Direct 스킬·Guided 강화는 해당 레포에서 외부 독립 리뷰 게이트 통과·도그푸딩 완료 상태(README `9b23601` 참조).
- **결정**: ① **보완 흡수** — sc4sap 유산(소크라테스 인터뷰·스펙 승인 게이트·페르소나·도메인 지식)은 유지하고, sapkit에 없는 방법론 조각 6종을 흡수한다: ⑴ 강도 선택(같은 루프의 최경량 강도 원칙 — 소수정에 풀 파이프라인을 강제하지 않음) ⑵ run-scoped 증거+중단재개 ⑶ bounded 수정→재검증(최대 2회) ⑷ execution_owner(main/delegated) ⑸ LESSONS→RULES 환류(§2 목표 2의 미집행분) ⑹ 보증 등급 명문(절차적/감사가능 라벨). ② **형태 = 패턴 주입** — 기존 12스킬 명시 호출 모델을 유지하고 절차 본문에 조각을 녹인다(라우터 스킬 통이식 아님). ③ **순서 = 흡수 → ZUNIWHT 도그푸딩**(사용자 선택 — 도그푸딩이 새 방법론의 시험장이 되도록). ④ **공급선 구분**: 이 차용은 D-038이 동결한 ENGINE 공급선(verified v0.17.3)과 별개의 새 차용이다 — v0.20 절차 텍스트 차용은 ENGINE 재개가 아니며 D-040 template-only·D-018 소스 비혼합과 충돌하지 않는다(절차 텍스트만, 엔진 코드 무접촉).
- **대안·기각**: (a) **도그푸딩 먼저, 마찰 로그로 흡수 우선순위 결정**(직전 세션 권고) — 옛 방법론을 시험하는 셈이 되어 사용자 원목적과 어긋남, 기각(사용자 선택). (b) **핵심 조각(run 증거·bounded 2회)만 최소 이식 후 도그푸딩** — 동상, 기각(전체 흡수 선택). (c) **A안: using-aegis 라우터 포함 통이식** — 명시 호출 모델과 라우팅 이중화 + 세션 토큰 증가(D-040 무게 척도 저촉), 기각. (d) **ENGINE 재개** — 실수요 트리거 미충족, D-040 유지.
- **정직 유보 / 후속**: 설계·집행 미착수 — run 경로(`.sc4sap/runs/` 후보)·LESSONS/RULES 파일 위치·절차별 적용 범위·provenance 기록 방식(이식 스냅샷 게이트는 sc4sap-custom 전용이라 별도 방식 필요)·버전 범프는 설계 문서에서 확정한다. 흡수 후 완료 판정은 기존 계약(게이트 전종 green + 새-컨텍스트 독립 리뷰 + 버전 범프)대로.
- **영향**: 예정 수정 = `interactive/core/procedures/*`(주입) · `interactive/DESIGN.md`(설계 변경 시) · HANDOFF.md. **불변** = ENGINE template-only(D-040) · verified v0.17.3 동결(D-038) · unattended=sealed · 실데이터 게이트 · MIGRATION-MANIFEST 분류.

## D-048 · 2026-07-23 · D-047 집행 — aegis v0.21.0 방법론 흡수 완료 (v0.3.0 · 스킬 14 · 절차 19)

- **맥락**: D-047(보완 흡수·도그푸딩 선행) 집행. 설계 초안 v1 → Codex 독립 리뷰(`gpt-5.6-sol`+`reasoning=max`, read-only, verdict "수정 후 기록" — BLOCKER 0·MAJOR 9·MINOR 3) → 전건 반영 v2 확정(`047e9f1`). 핵심 정정: 원천 스냅샷 = **aegis v0.21.0 @ `33f61df`**(v0.20은 방법론 계보명) · 갭 재측정(최소 경로 = "부분 존재 — 포인터만 있고 절차·발견 표면 없음" · bounded 리뷰 = 현행이 aegis Guided와 이미 동일[초기 1+수리 ≤2=iteration ≤3] — "3 vs 2"는 단위 혼동의 거짓 선택지) · 강도 축(Minimal/Standard/Full)은 Track A 라우팅·P0~P4와 **직교** 명문.
- **집행 (설계 §3-6·§6)**: 신설 5 = `core/policies/development-loop.md`(강도 축·execution_owner·보증 매트릭스) · `core/procedures/modify-object.md`(Minimal 절차 — 이름은 Track A Direct 충돌 회피) · `core/procedures/lesson.md`(LESSONS→RULES, Triage 제외·기계 매칭 강등) · 스킬 래퍼 2. 주입 = create-program 6 hunk(인트로 완화·modify-object 안내·RULES CONSULT·Phase 4 execution_owner[P2 main-only·P4 비위임·control artifact main 전용·비밀 미전달]·lesson 제안 2) · create-object 4(안내·RULES·재진입 규칙·위임 참조) · approval-gates **Gate B 분리**(배포 기본 호출별 승인 vs 소유자 D-043 서버 바닥선 — 양층 모두 subagent/batch 금지 불변, 기존 D-043 문서 불정합의 뒤늦은 해소) · project-context(RULES/LESSONS 등록·로컬 전용) · plugin-metadata(0.2.1→**0.3.0**·single-agent 문구 조정) · 루트 CLAUDE.md 계수 · interactive/DESIGN.md §3-2/3-3 · codex README 12→14 · antigravity README 샘플 계수 11→14(선행 stale의 편승 수리).
- **집행 실측**: 메인 = 오케스트레이션 전용(사용자 지시), 편집 = 에이전트 3기(opus 1·sonnet 2, 파일 비중첩) + 후속 2건. 매니페스트 5종 재생성(자동 계수 14/19) · 스냅샷 재핀(절차 21→23·정책 18→19, pin·roots 36·inventory 487 불변). 게이트 6종 green · doctor OK4/FAIL1(기지 agy 1.1.1≠1.1.4, 무관) · 음성시험 smoke-mcp **16/16**(메인 실측)·snapshot **17/17**(최종 리뷰어 실측; 메인 완주 1회는 16/17 — 원인 = 재핀 후 1줄 편집이 기준선을 깬 순서 위반, 재핀으로 해소). fresh-context behavioral smoke **5/5 PASS**(발견 가능성·참조 체인·모순 검사). **최종 diff 새-컨텍스트 독립 리뷰 PASS**(MINOR 1 = antigravity 샘플 계수, 당일 수리 · INFO 3).
- **교훈 2건**: ⑴ **스냅샷 재핀은 언제나 마지막 편집 뒤** — 재핀 후 1줄이라도 편집하면 음성시험 기준선(무변조 통과)이 깨진다(이번 실측). ⑵ 이 머신 bash 경유 음성시험 러너는 spawn 수거 블록이 재현된다(07-21 완주는 예외였음) — **PowerShell 경유로 완주 가능**.
- **D-047 정정 부기 (append-only 원칙)**: D-047 맥락문의 "Direct·Guided … 보증 등급은 절차적+감사가능"은 원천 등급표보다 반 단계 높았다 — 원천 README는 **Direct = 절차적만**, Guided = 절차적+감사가능. 정본은 development-loop.md의 기능별 매트릭스다(강도 선택·RULES consult·Minimal = 절차적 / Full 상태·리뷰 파일 = 감사 가능 / 훅·blocklist·리뷰어 차단 = 해당 어댑터/서버 한정 기계 강제).
- **정직 유보**: ⓐ 실전 실효 미실측 — ZUNIWHT 도그푸딩이 관찰 자리(modify-object 발견·사용률, RULES CONSULT 실사용률, execution_owner 3사 격차). ⓑ 토큰 전후 실측 미수행 — 이 머신 plugin update+재시작 후 측정(D-040 합격선 전 "달성" 선언 금지). ⓒ INFO-1: create-object의 SearchObject 충돌 메시지가 raw `Update*` 안내로 잔존(스코프 밖 기존 텍스트) — 후속 정합 후보. ⓓ Codex/AG 실연결 검증 미실측(D-045 ⓒ 동일 유보). ⓔ 리뷰 후 코드 수정 재리뷰/reviewed-source 해시 결합은 백로그(설계 §3-5 — 도그푸딩 관찰 후 결정).
- **영향**: 신설 5파일 + 수정 = create-program·create-object·approval-gates·project-context·plugin-metadata·루트 CLAUDE.md·interactive/DESIGN.md·README 2벌·매니페스트 5종(재생성)·migration-map(재핀)·HANDOFF. **불변** = 엔진·번들·vsp·MIGRATION-MANIFEST 분류·실데이터 게이트(Gate B 분리는 D-043 기결정의 문서 정합)·unattended=sealed·ENGINE template-only.

## D-049 · 2026-07-26 · R-002 축소(온라인 MCP 한정) + vsp `--offline` 13종 분석기를 트랙 B에 훅 자동 배선

- **맥락**: 사용자 요청 "vsp의 정확한 기능을 직접 딥하게 파악하고 진짜 쓸모가 있는지 확인"의 실사 결과. **실측 3건**: ⑴ 절차가 지시하던 `vsp lint --file`(CLI)은 **6종 스타일 규칙만** 등록(`cmd/vsp/cli_extra.go:533`) — 하드코딩 자격증명·`SELECT *`·루프 내 `COMMIT WORK`·`CATCH cx_root`·동적 호출 TRY 누락이 든 probe 파일을 **"No issues found" exit 0**으로 통과시킴. ⑵ `vsp parse --file`은 문법 검증기가 아니라 토크나이저 수준 — 비ABAP 쓰레기 입력을 Move 문으로 분류하고 exit 0(period 누락도 미검출). ⑶ MCP 모드의 `AnalyzeABAPCode`는 **13종 규칙**(`pkg/adt/codeanalysis.go` allRules — security 2·performance 2·robustness 2·quality 7)을 돌리며 같은 probe에서 **10건 검출**(high 3: hardcoded_credentials ×2·commit_in_loop). 이 도구는 `--offline` 플래그로 **SAP 무접속·ADT 무접촉** 기동이 가능하고, `cmd/vsp/main.go:96`이 명시적으로 "for abapGit-based offline ABAP development" 용도로 문서화(로컬 도구 4종: ListStandards·GetStandard·CheckBoundaries·AnalyzeABAPCode). 즉 vsp 편입 논거 3종(D-030·HANDOFF) 중 ①Engine 백엔드는 D-040으로 휴면, ③V-PASS는 실행 배선 부재(문서만), **②오프라인 검증만 실체가 있는데 절차가 잘못된 경로(CLI 6종)를 보고 있었다**.
- **결정**: ① **R-002 축소** — "vsp MCP 서버 모드 금지"를 "**온라인(SAP 접속) MCP 서버 모드 금지**"로 좁힌다. 원 근거(같은 ADT에 MCP 2개 공존 → 도구 중복·권한 이원화, DESIGN §3)는 `--offline`에 성립하지 않음: ADT 무접촉이라 중복 대상 자체가 없고, SAP 권한을 요구하지 않아 이원화가 불가. ② **트랙 B 자동 배선** — Claude 어댑터 PostToolUse 훅(`offline-code-analysis.mjs`) 신설: ⓐ `Edit|Write`로 쓴 `.abap` 파일 ⓑ MCP 소스 쓰기 도구(`source_code` 인자)의 소스를 `vsp --offline` AnalyzeABAPCode로 검사해 findings를 additionalContext로 모델에 피드백. **경고 전용·차단 아님** — 13종 어느 것도 SAP 실행 불가를 뜻하지 않는다(사용자 기준: "SAP에서 안 도는 것만 차단"). vsp 미설치 시 침묵 통과(선택적 의존성 불변). ③ 훅당 vsp 프로세스 1회 기동(stdio JSON-RPC) — 상시 서버 아님.
- **대안·기각**: (a) **CLI `lint` 훅** — 실측상 실질 결함 검출 0(6종 스타일뿐), 기각. (b) **차단형 훅** — 사용자 기준(실행 가능하면 경고) 위배 + 오탐 시 작업 정지, 기각. (c) **vsp `--offline`을 플러그인 MCP 서버로 상시 등록** — 도구 표면 +4·smoke-mcp 계약 변경·세션 토큰 증가(D-040 무게 척도) 대비 훅 1회 기동으로 충분, 기각(후속 후보로만 보존). (d) **R-002 전면 폐지** — 온라인 모드 금지 근거(ADT 중복)는 여전히 유효, 기각.
- **정직 유보**: ⓐ 오프라인 **문법** 검증은 여전히 부재(실측 ⑵) — 서버 `CheckSyntax`가 유일 권위이며 V-PASS 완료 계약 불변. ⓑ 훅은 Claude 어댑터 한정(Codex/AG 미배선 — execution_owner 3사 격차와 동일 계열). ⓒ 13종의 실전 적중률 미측정(도그푸딩 관찰 대상). ⓓ syntax-checker.mjs는 깨진 import(`hooks/lib/stdin.mjs` 부재)의 미배선 파일로 확인 — 본 결정 스코프 밖, 후속 정리 후보.
- **영향**: `.harness/RULES.md` R-002 문구 · `DESIGN.md` §3 주의문 · `adapters/vsp/SAFETY-PROFILES.md` R-002 항 · 신설 `interactive/adapters/claude/hooks/offline-code-analysis.mjs` + `install-hooks.mjs` 4번째 훅 등록(PostToolUse 지원 확장) · `troubleshooting.md` §7(CLI/MCP 규칙 격차 명시) · `create-program.md`·`create-object.md` 사전검사 지시 교체 · 버전 0.3.4→**0.3.5** · 매니페스트 재생성 · 스냅샷 재핀. **불변** = R-003·실데이터 게이트·write_profile_gate·ENGINE template-only(D-040)·V-PASS 완료 계약·vsp CLI = 트랙 A verify 백엔드(D-001).

## D-050 · 2026-07-26 · referenceLibraries — 개인 노하우 볼트를 컨설턴트 참조 슬롯으로 (슬롯만 배포·내용물 로컬)

- **맥락**: 사용자 구상 — "그 회사 IMG가 아니더라도, 개개인이 가진 실서버 best-practice 자료(예: `D:/Claude for SAP/JNC/e2e-ontology` — Wiki 93문서 실측)를 컨설턴트 페르소나가 참조하면 답 품질이 오르는 구조". 기존 구조가 이미 **옵션 캐시 패턴**이다: 페르소나 참조 규약(spro-lookup·customization-lookup)이 `.sc4sap/spro-config.json`·`.sc4sap/customizations/`를 "있으면 최우선·없으면 침묵 폴백"으로 소비한다(소비층 배선 완료, 생성기 2종은 MIGRATION-MANIFEST deferred(L6+) — 이 결정과 별개의 백로그). 신설 슬롯은 이 패턴의 세 번째 자리다.
- **결정**: ① `.sc4sap/config.json`에 **옵션 필드 `referenceLibraries`** `[{name, path, note}]` 신설 — 로컬 지식 볼트(md 디렉터리) 등록. ② **ask-consultant에 참조 단계** 추가: 등록돼 있으면 질문 키워드로 파일명·grep 매칭해 **볼트당 최대 2~3문서만** 읽고(전량 로드 금지 — D-040 토큰 무게 척도), 답변에 출처(`{name}/{file}`)를 표기. 부재·불일치 시 침묵 폴백. ③ setup Step 2에 선택 등록 안내 1줄. ④ **배포 원칙 = 슬롯만 배포** — 볼트 내용은 어떤 산출물·커밋에도 미포함(연결 프로필과 동일 원칙: 슬롯은 배포, 값은 로컬).
- **대안·기각**: (a) **qmd(세컨드브레인) 연동** — 하네스 중립 위반(qmd는 사용자 개인 전역 설정) + 플러그인이 특정 개인 도구에 의존, 기각(사용자도 "qmd 말고" 명시). (b) **볼트 내용 번들** — 개인·고객 자료라 배포 불가, 기각. (c) **전 절차 배선(create-program 계획 단계 등)** — 무게 대비 실효 미검증, ask-consultant 한정 후 도그푸딩 관찰로 유보.
- **정직 유보**: ⓐ 검색은 파일명+grep 수준(시맨틱 검색 아님 — 볼트가 크면 매칭 품질 한계). ⓑ 실전 실효 미측정(도그푸딩 관찰 대상). ⓒ 생성기 2종(extract-spro·extract-customizations) deferred는 이 결정이 해소하지 않음 — HANDOFF 백로그 승격으로 가시화만.
- **영향**: `project-context.md`(스키마) · `ask-consultant.md`(참조 단계) · `setup.md` Step 2 · 버전 0.3.5→**0.3.6** · 매니페스트·스냅샷 재핀. **불변** = 번들 지식 177·페르소나 26·실데이터 게이트·R-004(동결 레포)·privacy 원칙(로컬 경로는 커밋 안 됨 — config.json은 프로젝트 로컬 파일).

## D-051 · 2026-07-27 · execution_owner 실행체 배선 — 위임 워커 1기(sap-worker) + Phase 3.5 소유권 프롬프트 (v0.4.0)

- **맥락**: 사용자 관찰 "개발이 계속 메인 세션에서만 돈다"의 실사 결과 — **정책만 있고 실행체·선택 UX가 없었다**. D-047/D-048이 흡수한 `execution_owner`(auto|main|delegated)는 `core/policies/development-loop.md`에 경계(P2 main 전용·P4 비위임·컨트롤 아티팩트 메인 전용·자기 리뷰 금지·비밀 미전달)까지 완비돼 있고 절차 3종이 이를 참조하는데, ⑴ `agents/`에 워커가 없고(리뷰어 1기뿐) ⑵ 소유권을 묻는 자리가 없고(`execution_mode`는 Phase 3.5에 [1][2][3] 메뉴가 있는데 owner는 "결정된 값을 기록하라"만 있었다) ⑶ 어댑터 3사에 디스패치 안내 0건(L1 이식 계약이 중립성 때문에 `Agent(...)` 문법을 제거 — `docs/research/L1-transform-contract.md`) ⑷ `.sc4sap/config.json`에 선호 슬롯 없음. 결과: 정책의 폴백 조항("환경이 워커를 지원하지 않으면 auto→main")이 **상시** 발동. 뿌리는 DESIGN §2 — 이식 때 페르소나 26을 서브에이전트에서 문서로 변환하고 8역할 파이프라인을 폐기하며 "진짜 잃는 것"으로 적어둔 셋(모델 라우팅·병렬 속도·**대형 작업의 컨텍스트 분리**) 중 셋째가 방치된 자리다. `core/personas/sap-executor.md`의 `source: sc4sap-custom/agents/sap-executor.md`가 그 흔적. 배포 문구(marketplace_long·claude_long)는 이미 "implementation may be delegated to a single fresh worker"라고 약속하고 있었다 — 기록-실물 불일치.
- **결정**: ① **워커 1기 신설** `interactive/agents/sap-worker.md` — 받는 것(계약·슬라이스·규칙·이송 id)·못 하는 것·반환 형식(압축 결과)의 정본. ② **기계 차단은 정책이 위임 불가로 못 박은 두 축만** — `disallowedTools` 4줄(`GetTableContents`·`GetSqlQuery` = P2 / `CreateTransport`·`ReleaseTransport` = P4). 나머지 write 도구는 **가진 채** 위임한다(P3 구현이 워커의 일 — 리뷰어와 정반대 설계이며, 목록을 넓히면 워커가 일을 못하고 좁히면 development-loop의 P2/P4 조항이 문서에만 남는다). ③ **선택 UX** = create-program Phase 3.5 **Step 1b** 소유권 프롬프트(`[1] main` / `[2] delegated`, 기본 `main`, 답하면 `selection_source: explicit`) + create-object는 규모가 클 때 1회 질문. modify-object(Minimal)는 무질문 `main` 유지 — auto의 정의상 소규모·국소 작업은 메인이 맞다. ④ **게이트** — smoke-mcp의 리뷰어 차단 계약 검사를 `checkAgentDeny()`로 일반화해 워커에 적용(부재·목록 소실·네임스페이스 노후 3방향), 음성시험 **16→20건**. 실물 파일 변조 없이 시험하려 `SC4SAP_AGENTS_DIR` 오버라이드 신설. ⑤ 어댑터 3사 "구현 위임" 절 신설 — 집행 강도 격차를 정직 병기(Claude = 기계 차단 / Codex = P2만 `disabled_tools` / AG = P2조차 미작동 실측(2026-07-19)이라 실데이터 불요 슬라이스로 한정 권고).
- **대안·기각**: (a) **선택 UX만 추가하고 에이전트 미신설**(하네스 중립 극대화) — 위임 시 P2/P4 차단이 3사 모두 절차 규범으로만 남아 위임이 정책 경계를 실제로 약화시킨다, 기각. (b) **8역할 파이프라인 부활** — DESIGN §2의 폐기 근거(품질 모델 단순화·세션 토큰 무게) 불변, 기각. 되돌리는 것은 "메인이 배정하는 워커 1기"뿐이고 품질 모델(1작업+1리뷰+기계검증)은 무변경. (c) **`.sc4sap/config.json`에 세션 선호 필드 신설** — 매 런 보이는 프롬프트로 충분하고 필드가 늘면 setup 대화가 길어진다, 기각(재요청 시 재검토). (d) **워커에 중첩 스폰(Task/Agent) 기계 차단 추가** — 도구명 미실측이라 죽은 문자열이 될 위험(리뷰어 fail-open 교훈과 동종), 절차 규범으로 유지.
- **정직 유보**: ⓐ **위임된 P3 write가 권한 프롬프트를 메인 UI로 올려 attended(D-025)를 유지하는지 라이브 미확인** — 훅·권한 층은 호출자와 무관하게 부모 프로세스에서 돌므로 유지될 것으로 보이나 단정하지 않는다. 그래서 Phase 3.5 기본값 = `main`이고, Claude README E2E 체크리스트에 종결 조건을 1줄 등재했다(HANDOFF 활성 백로그 ⑤). ⓑ 위임의 실제 토큰 절감 미측정 — ZUNIWTH 도그푸딩이 관찰 자리. ⓒ Codex/AG 위임 경로 실연결 미실측(D-048 ⓓ와 동일 계열). ⓓ 컨트롤 아티팩트·자기 리뷰·중첩 워커 금지는 기계 집행 없음(절차) — development-loop 보증 등급표에 명문화했다. ⓔ 이 변경 자체는 새-컨텍스트 독립 리뷰 미수행(사용자 판단 대기).
- **영향**: 신설 `interactive/agents/sap-worker.md` · 수정 = `scripts/smoke-mcp.mjs`·`scripts/test-smoke-mcp.mjs`(20건)·`core/procedures/create-program.md`(Step 1b·state.json 스키마 `execution_owner` 필수화)·`core/procedures/create-object.md`·`core/policies/development-loop.md`(폴백 절 어댑터 격차·보증 등급표)·어댑터 3사 README·`interactive/DESIGN.md`(§4-2 구조도·§3 항목 7)·`plugin-metadata.json` 0.3.9→**0.4.0**·매니페스트 5종 재생성·이식 스냅샷 재핀(목적지 해시 7줄, pin·roots 36·inventory 487 불변). **불변** = 품질 모델·리뷰어 독립성·실데이터 게이트(P2 main 전용은 오히려 기계 강화)·unattended=sealed·ENGINE template-only(D-040)·번들/엔진/vsp 무접촉·MIGRATION-MANIFEST 분류.

## D-052 · 2026-07-31 · knowledge 절차 — lesson의 대칭짝(몰랐던 사실 누적) + 인터뷰 계열 읽기 배선 (v0.4.1)

- **맥락**: 사용자 요구 — "프로젝트가 **몰라서 채운** 도메인(업무 도메인 + 이 솔루션 자체의 도메인)을 프로젝트 자체에 누적하고 싶다. 이미 아는 것은 누적 대상 아니고, 나중에 딴 데서 활용하는 건 제품 사용자가 알아서 할 일." 실사 결과 세 가지가 확인됐다. ⑴ **`lesson`을 참조하는 절차는 `create-program` 한 본뿐**이다(RULES 읽기 1 + 쓰기 제안 2 = 3건). 나머지 **19본은 0건** — 특히 사실이 실제로 확정되는 `deep-interview`·`ask-consultant`·`analyze-symptom`이 전부 0이다. ⑵ `deep-interview`에는 기록·누적 언급이 **0건**이고, 산출물 `.sc4sap/deep-interviews/`는 그 절차의 **출력**이지만 **자동으로 읽는 downstream 소비자가 레포 전체에 0건**이라 실질은 일회성 인계물이다. `create-program` Phase 1A 차원 4(회사 고유 업무 규칙)·차원 5(참조 자산)가 정확히 "몰라서 채우는" 자리인데 채운 결과가 남지 않는다 — 같은 시스템 두 번째 인터뷰가 첫 번째와 같은 비용을 낸다. ⑶ 반면 **본보기는 이미 레포 안에 있다**: `analyze-cbo-obj` → `.sc4sap/cbo/<MOD>/<PKG>/` → `create-program`이 읽음. 쌓고-읽는 왕복이 CBO 재고에만 있고 도메인 지식엔 없다. 더해 `lesson.md`는 실패 전용인데 그 경계가 글로 없어, "실패가 아니라 그냥 몰랐던 사실"의 목적지가 부재했다.
- **결정**: ① **절차 신설** `core/procedures/knowledge.md` + 스킬 `skills/knowledge/` — `lesson`의 대칭짝. 산출 = `.sc4sap/knowledge/domain.md`(**KD-id** · 이 프로그램보다 오래 사는 업무 사실) · `system.md`(**KS-id** · 특정 시스템 한정). ② **접두는 파일당 1개 고정 + 제품 네임스페이스와 분리** — 인용 규약이 맨몸(`KD-007`)이라 접두가 겹치면 모든 인용이 모호해지고 **사후 탐지가 불가능**하다(외부 프로젝트 ZUNIVAT_RAP 실측: 한 파일 안에서 `S-001`이 두 뜻으로 쓰였다). 초안은 `D-`/`S-`였으나 **이 제품이 이미 `D-0xx`를 결정 ID로 쓰고 배포 코어 16파일에 `D-025`·`D-043`·`D-050` 등이 노출된다** — 초안 예시 `D-007`이 실재 결정번호와 정면 충돌했다(교차검토 지적, 실측 확인). `KD`/`KS`는 미사용이라 이를 회피한다. 다만 접두 분리는 **같은 파일 안의 번호 중복**(동시 발급·수동 편집)은 막지 못하므로, 발급 전 기존 id를 읽도록 명시했다. ③ **불변식 4** — 근거 없는 문장은 원자로 기록 거부(**id 없는 `## Pending` 절로 격리**하고 인용 금지) · **정정은 삭제 아님**(무엇이 틀렸나/왜 그래 보였나/무엇이 뒤집었나 3줄, 가운데가 비면 미완) · 주장 범위 ≤ 증거 범위 · **실데이터 원값 저장 금지(MANDATORY)** — 범주는 `policies/data-protection/`이 다루는 전부(가격·급여·인사 포함, 열거는 예시일 뿐)이며 **조회 승인은 영구 저장 승인이 아니다**. `.sc4sap/`가 git-ignored라는 사실은 낭독·붙여넣기·복사를 막지 못한다. ④ **읽기는 인터뷰 계열 2곳만 자동** — `deep-interview` 첫 질문 전 · `create-program` Phase 1A 프리플라이트(industry/country 옆). 소비 규칙 셋: id 있는 `KD-`는 확정 문맥이라 재질문 금지 · **`KS-`는 `scope:`(profile/SID/client)가 현재 런과 일치할 때만** 확정(프로필 전환으로 시스템이 바뀌므로) · **`## Pending`은 질문 대상**. 사용자 반박 시 **`KD-` 업무 규칙은 사용자가 이기고 `KS-` 시스템 사실은 검증 후 정정**(사람 기억보다 DDIC/MCP가 강할 수 있다) — 어느 쪽도 침묵 덮어쓰기는 없다. ⑤ **쓰기는 4곳에서 제안만** — `deep-interview` 종료 · **`create-program` Phase 1B 종료**(사실이 확정되는 자리이고, Phase 8은 hard gate가 Phase 6으로 되돌릴 수 있으며 구현 중단 시 유실된다) · `ask-consultant` 답변 후 · `analyze-symptom` 가설 **확정 후**. 제안 전 **두 파일 bounded grep으로 중복 확인**(쓰기 전용 2절차는 지식 파일을 읽지 않으므로 이게 없으면 기록된 사실을 다시 묻는다). 새로 확정된 게 없거나 이미 기록됐으면 프롬프트를 내지 않는다. ⑥ **경계는 사건이 아니라 기록 단위** — `lesson.md`에 1문단 신설: 한 사건이 두 기록을 낳을 수 있고(상태 `C`의 실제 의미 = knowledge / 그걸 Closed로 가정해 누락한 배치 = lesson) 서로를 대체하지 않는다. 실패 없이 알게 된 **일반 SAP 사실**은 셋 중 어디도 아니며 배포 지식 갱신 후보로만 남긴다.
- **대안·기각**: (a) **볼트 수확·역반영 경로**(프로젝트 지식을 외부 볼트/세컨드브레인으로 올려보내기) — 사용자가 "재활용은 제품 사용자가 알아서"로 범위 밖을 명시, 기각. 읽기 슬롯은 D-050 `referenceLibraries`가 이미 갖고 있어 필요한 사용자는 자기 볼트를 등록하면 된다. (b) **`.sc4sap/config.json` 경로 override 슬롯**(팀 공유용 커밋 경로) — 업무 지식이 실데이터를 끌어당기므로 **기본이 git-ignored인 편이 안전**하고, 공유 경로로 옮기는 것은 제품 사용자 판단이다. 필드가 늘면 setup 대화가 길어진다(D-051 (c)와 동종), 기각 — 실수요 발생 시 재검토. (c) **도메인 판단 절차 전부 자동 읽기** — 매 런 고정 토큰이 붙는다(D-040 무게 척도 = 세션 토큰). 재질문 비용이 실제로 발생하는 곳은 인터뷰 계열뿐이라 거기만, 기각. (d) **`lesson` 확장(성공·실패 겸용)** — 5단계는 FAIL/CAUSE/VERIFY 축인데 "몰랐던 사실"에는 FAIL도 CAUSE도 없다. 겸용하면 VERIFY 게이트가 무의미해지고 RULES 승격 경로가 흐려진다, 기각. (e) **파일 스코프 접두**(`CBO-S-002` 꼴) — 기존 인용 전량을 무효화한다. 파일당 고유 접두가 같은 목적을 인용 비용 0으로 달성, 기각.
- **정직 유보**: ⓐ **실효 미측정** — "같은 시스템 두 번째 인터뷰가 더 짧다"는 이 결정의 근거이지 실측이 아니다. 도그푸딩(ZUNIWTH·ZUNIVAT 계열) 관찰 대상. ⓑ **기계 집행 0** — 접두 충돌·근거 누락·실데이터 혼입·역링크 편도는 전부 절차 규범이며 `lesson`과 동급 보증이다. 결정론적인 것(ID 충돌·깨진 역링크)은 스크립트로 뺄 후보로만 남긴다. ⓒ **쓰기 제안의 발동률 미검증** — 이 배선은 "제안하라"는 **문서 지시**이고, 같은 양식의 `lesson` 쓰기 제안이 `create-program`에 **이미 2건 존재하는데 실제로 발동해 왔는지에 대한 증거가 없다**(초안은 이를 "lesson 호출 0건"으로 잘못 적었다 — 교차검토가 반증). 즉 이 결정은 검증된 양식을 복제한 것이 아니라 **미검증 양식을 하나 더 얹은 것**이며, 발동률이 진짜 검증 대상이다. ⓓ **자동 읽기 비용은 고정이 아니다** — 두 파일 전체를 읽으므로 누적량에 비례해 커진다. cap·index·archive 규칙을 두지 않았고(아직 한계에 닿은 프로젝트가 없다), 커지면 헤더 index 기반 선택 읽기로 전환하라고만 적었다. ⓔ 어댑터 3사 격차 미실측 — 절차 문서 기반이라 3사 동일할 것으로 보이나 확인하지 않았다. ⓕ **독립 리뷰 = Codex(`gpt-5.6-sol`·reasoning=max) 교차검토 1회 수행**, blocking 4·should-fix 6·nit 1 전량 반영. 다만 **반영본 자체는 재리뷰되지 않았다**.
- **영향**: 신설 = `interactive/core/procedures/knowledge.md` · `interactive/skills/knowledge/SKILL.md`. 수정 = `core/project-context.md`(산출물 등재 + 규칙 4에 `knowledge/**` 편입 + 경로 override 미배포 명시) · `core/procedures/deep-interview.md`(프리플라이트 + 출력 4단계) · `core/procedures/create-program.md`(Phase 1A 프리플라이트 · **Phase 1B 종료 제안**) · `core/procedures/ask-consultant.md`(Step 6) · `core/procedures/analyze-symptom.md`(Step 6 라우팅) · `core/procedures/lesson.md`(경계 1문단) · `interactive/DESIGN.md` §3-2 · `CLAUDE.md`(절차 20→21·스킬 15→16, 그리고 D-051이 20건으로 올린 `test-smoke-mcp` 수가 16으로 남아 있던 **기록-실물 불일치** 정정) · `plugin-metadata.json` 0.4.0→**0.4.1** · 매니페스트 5종 재생성 · 이식 스냅샷 재핀(목적지 해시 2건 — `core/project-context.md`·`core/procedures/`; pin `a95eb0f`·roots 36·inventory 487 불변). **불변** = 품질 모델 · 실데이터 게이트(P2) · unattended=sealed · ENGINE template-only(D-040) · 번들/엔진/vsp 무접촉 · MIGRATION-MANIFEST 분류 · 도구 표면(155/186) · `.sc4sap/` git-ignored 원칙.

## D-053 · 2026-07-31 · 상류 PR #46 `package-to-process` 이식 범위 확정 — 프로세스 계층 채택 · BPML 유보 · trust-session 미신설

- **맥락**: 활성 백로그 ⑥. 07-31 예비 판정은 **8파일 중 5본만 읽고**(SKILL.md 앞 70줄 + dispatch-stocker 전문) 4덩어리로 나눴고, 공유 파일은 한 번도 diff하지 않았다. 이번 세션이 전문 정독 + `interactive/tools/spec/` 5종 실측 대조. **PR 규모 정정**: `cfcc320..78b5c2f` = **31파일 +3866/-1866**(예비 기록 "24파일 +2706/-48"은 오기). 내역 = 0.6.15분 28파일 +2804/-1866(작성 **2026-06-06~06-09**) + 0.6.16분 10파일 +1099/-37(07-19). **07-20은 머지일이지 작성일이 아니다** — 프로세스 계층은 두 달 가까이 상류에 있었고 우리가 못 본 것이다(⑦ = D-054). **예비 판정 정정 3건**: ⓐ 렌더러는 2종이 아니라 **3종**(`renderFlowchartSVG`/`flowchartMetrics` 누락)이고 **순수 증분이 아니다** — 기존 export 4건의 동작이 바뀐다(`renderSelectionScreenSVG`의 한국어 하드코딩 기본값 → 언어별 기본값 = **실재 버그 수정**, 현행 sapkit은 EN/JA 스펙에 "조회 조건"이 박힌다 · `renderProcessFlowSVG`·`…HorizontalSVG`의 `heading` 기본값 `'Process Flow Chart'`→`null` · `renderScreenImages`가 `processFlow`의 `{nodes,edges}` 그래프형 수용 · Selection/ALV 목업 v13 재스타일). ⓒ 실행 골격은 440줄이 아니라 **579줄**(140+179+140+81+39). ⓓ `build-bpml.mjs`는 "별건"이 아니다 — `renderFlowchartSVG`·`flowchartMetrics`·`renderSequenceDiagramSVG`·`sequenceDiagramMetrics`를 **직접 import**하므로 ⓐ가 **하드 선행조건**이다. **예비 판정이 아예 못 본 4건**: ⑴ `render-process-images.mjs`(75줄 신규 — document-template이 요구하는 Step 6 CLI, 어느 덩어리에도 없었다) ⑵ `render-md-images.mjs`(68줄 신규 — **package-to-process와 무관한 program-to-spec 개선**, 현행 sapkit MD 스펙은 ASCII 와이어프레임+Mermaid다: `program-to-spec.md:123,201-203`) ⑶ `build-spec.mjs` +75줄 = **한/영 혼용 검출 가드**(역시 program-to-spec 개선) ⑷ `image-swap`·`template-clone`·`xlsx-zip`·`asset/template_base.xlsx`는 sapkit 것과 **동일**(앞 3종 CRLF 정규화 후 diff 0 · 템플릿 sha256 `143d7cfc…` 일치) = 할 일 0. **새 위험(예비 판정 부재)**: `build-bpml` xlsx 모드는 **L2~L5 행마다 헤드리스 Edge를 1회씩 스폰**한다(4병렬·각 30초 타임아웃). 실 패키지면 50~200회이며 이 PR에서 가장 무겁고 깨지기 쉬운 지점이다(내용주소 캐시·2시트 폴백은 있음). **프로세스 계층이 비어 있다는 판정은 측정으로 확증**: `core/knowledge/` 177본 중 문서흐름 체인을 담은 파일 **0건**(grep 실측).
- **결정**: ① **범위 = 도구층 4건 + 프로세스 계층 3건**. 도구층 = `tools/spec/screen-image-renderer.mjs` 1180→1732(렌더러 3쌍 + 언어 기본값 수정 + v13 재스타일) · `tools/spec/render-process-images.mjs`(신규) · `tools/spec/build-spec.mjs` +75(언어 혼용 가드) · `tools/spec/render-md-images.mjs`(신규). 프로세스 계층 = `core/knowledge/modules/common/document-flows.md`(모듈별 문서흐름 사전 + 군집 알고리즘) · `core/procedures/package-to-process.md`(재작성) · `skills/package-to-process/SKILL.md`(15줄 래퍼). ② **BPML(`build-bpml.mjs` 827줄 + `bpml-render.md` 137줄)은 이번 범위 밖 — 재검토 트리거 2개를 못박는다**(HANDOFF가 지적한 "유보 영구화" 실패 모드 회피): ⓐ 프로세스 문서 첫 실전 산출 후 수령자가 엑셀 표를 요구할 때 ⓑ 그와 무관하게 **도그푸딩 1회 완주 시점에 무조건 재판정**. ③ **`trust-session`은 신설하지 않는다 — 최대 장벽이 아니라 오판이었다**(근거는 아래). ④ **골격 재작성 규범**: 메인 컨텍스트가 전 단계 소유(sapkit 절차 관례) · `Agent(...)` 디스패치 0 · 모델 배너 2종(`[Model: …]` 접두 · `Opus 4.7|Sonnet 4.6|Haiku 4.5` phase banner) 제거 = 3사 중립 · `level`/`model` frontmatter 제거. **살리는 것** = 7단계 순서 · 소크라테스 인테이크 · 진입점 탐지법(TRAN 검색 × `key_programs[]`) · Step 4 사용자 승인 루프(병합/분할/개명, 3회 캡) · Step 7 검증 체크리스트 · 실패 처리 규칙 · `<Data_Extraction_Safety>`(행 데이터 요청을 거부하고 Open Questions에 기록 — sapkit 정책과 정합하므로 경로만 교체). 진행바(20자)는 sc4sap 하우스 스타일이라 선택. ⑤ **P0/P1 절차다** — SAP 쓰기·전송이 없고 `GetTableContents`/`GetSqlQuery`를 스스로 금지한다. ⑥ **provenance 전제 변경을 명시**: 이 파일들의 출처는 sc4sap-custom이 아니라 **babamba2**다. 현재 `migration-map.json`의 `scripts/spec/** → tools/spec/ (class: copy)`는 **실측상 정확**하나(5파일 전부 CRLF 정규화 후 diff 0), 이식 후에는 `tools/spec/`이 sc4sap-custom의 바이트 사본이 아니게 된다 — 집행 시 `MIGRATION-MANIFEST.md` + 그 규칙 `note`에 제2출처를 기록하고 목적지 트리를 재핀한다.
- **`trust-session` 재판정 (⑥의 "최대 장벽"이 아님 — 근거 3)**: ⑴ **Layer 1은 이미 다른 기계로 구현돼 있다.** trust-session Layer 1 = "MCP 도구를 *열거*(와일드카드 금지)해 `.claude/settings.local.json`에 넣되 실데이터 2종 제외". sapkit은 `adapters/claude/permissions-template.json`으로 같은 결과를 **정적으로** 얻는다 — 실측 **allow 187건 · `GetTableContents`/`GetSqlQuery` 0건**, `/sapkit:setup`이 사용자 승인 하 1회 병합, 축소 거부 가드 동반(D-042). sapkit이 거부한 것은 "런타임에 세션 도중 사용자 설정 파일을 고쳐 쓰는 행위"이지 그것이 사려던 결과가 아니다. ⑵ **이 스킬은 이미 허용된 것 외를 쓰지 않는다** — `<MCP_Tools_Used>`의 26개 도구를 템플릿과 대조해 **누락 0건**. 즉 trust-session의 존재 이유인 프롬프트 피로가 이 스킬에서는 발생하지 않는다. 남는 프롬프트는 `.sc4sap/` 밖 `Write`와 `Bash(node …)`뿐이고 그것은 attended-only가 **일부러 남기는** 프롬프트다. ⑶ **Layer 2(`mode:"dontAsk"`)는 디스패치 구조의 부산물이다** — 5개 사이트 전부 `Agent(...)` 호출이며, DESIGN §2가 폐기한 8역할 파이프라인을 되살리지 않으면 침묵시킬 디스패치 자체가 없다. **따라서 진짜 장벽은 설계 충돌이 아니라, 골격이 sapkit에 없는 서브에이전트 3종(`sap-stocker`·`sap-analyst`·`sap-writer`)을 전제한다는 사실이며 이는 재작성으로 해소된다**(sapkit 보유 = `sap-reviewer`·`sap-worker` 2기).
- **대안·기각**: (a) **BPML 포함 전량 이식** — 작업량 약 2배에 더해 행당 브라우저 스폰(50~200회)의 무게·고장 위험을 지금 같이 떠안는다. 프로세스 계층의 구멍은 `.md`+PNG 산출물로 이미 메워지고 BPML은 다른 독자(PMO/Fit-Gap)를 위한 **두 번째 산출 형식**이다, 기각(트리거 2개로 재검토 보장). (b) **골격 통이식 후 trust-session만 제거** — `sap-stocker`/`sap-analyst`/`sap-writer` 부재로 기동 자체가 불가하고, 모델 배너·`level`/`model` frontmatter도 3사 중립 위반이라 어차피 전면 손질이다, 기각. (c) **지식 3본만 뽑고 도구는 미이식** — `document-template.md`의 Renderer Constraints #3이 `render-process-images.mjs`를 명시적으로 요구하고, 그것은 다시 ⓐ 렌더러에 의존한다. 지식만 가져오면 Mermaid 텍스트로 퇴화해 "품질이 뷰어에 달린" 상류 이전 상태가 된다, 기각. (d) **서브에이전트 3기 신설로 원형 보존** — D-051 (b)와 동일 근거(DESIGN §2의 폐기 근거 = 품질 모델 단순화·세션 토큰 무게 불변), 기각. (e) **BPML을 md 모드만 부분 이식** — md 모드도 같은 렌더러 4함수에 의존하고, 계약서(`bpml-render.md`)를 반쪽만 가져오면 xlsx 절이 죽은 문서가 된다, 기각. (f) **`trust-session`을 attended 호환형으로 축소 이식**(실데이터 2종 제외 열거만) — 그것이 곧 현행 권한 템플릿이며 런타임 설정 변조만 추가된다, 기각.
- **정직 유보**: ⓐ **이번 세션은 범위 결정뿐 — 코드 0줄 이식했다.** 아래 영향은 문서 2건이 전부다. ⓑ **렌더러 이식이 program-to-spec 출력 겉모습을 바꾼다**(v13 재스타일 + `heading` 기본값 변화). 현행본/신규본 PNG를 **육안 대조하지 않았다** — 집행 세션의 첫 검증 자리다. ⓒ **3렌더러의 실전 품질 미검증** — 상류에서도 실 패키지 산출물을 본 적이 없고, 우리는 소스만 읽었다. ⓓ **문서흐름 사전의 앵커 테이블 정확성 미검증** — 14모듈 × 정규흐름의 테이블·TCode는 상류 주장 그대로이며 SAP 실물 대조를 하지 않았다(sapkit 모듈은 15 + common이라 BC가 사전에 없다). ⓔ **babamba2 코드 정적 검토 수준** — `build-spec`·렌더러·CLI 2종을 읽었으나 감사는 아니다. 다만 `rasterizeSvgToPng`의 시스템 헤드리스 브라우저 `spawn`은 sapkit이 **이미 program-to-spec에서 쓰는 기존 경로**다(신규 위험 아님). ⓕ **독립 리뷰 미수행** — 이 범위 판정 자체가 새-컨텍스트 검증을 받지 않았다. ⓖ 진행바·Step 6b 등 UX 요소의 채택 여부는 집행 세션 판단으로 남긴다.
- **영향**: 수정 = `docs/reference/DECISIONS.md`(이 항목) · `HANDOFF.md`(백로그 ⑥ 갱신). **코드·번들·매니페스트·스냅샷 전부 무접촉**이며 버전 범프 없음. **불변** = 품질 모델 · attended-only(D-025) · 실데이터 게이트(P2) · unattended=sealed · ENGINE template-only(D-040) · 번들/엔진/vsp 무접촉 · MIGRATION-MANIFEST 분류 · 도구 표면(155/186). **다음 착수점** = 도구층 4건 이식(ⓑ 육안 대조 포함) → 프로세스 계층 3건.

## D-054 · 2026-07-31 · 상류 감시선 — 진짜 상류는 `babamba2`임을 기록하고, 두 번째 감시선 배선은 유보

- **맥락**: 활성 백로그 ⑦. `report-sc4sap-public-drift.mjs`가 보는 원본은 로컬 `sc4sap-custom`인데 거기엔 `package-to-process`가 없어 PR #46이 리포트에 뜨지 않았고, 사용자가 육안으로 발견했다. 이번 세션 실측 4건. ⑴ **"포크를 올린다"는 불필요하다** — 이 머신에 `D:\claude for SAP\superclaude-for-sap`가 이미 있고 **origin이 곧바로 `babamba2/superclaude-for-sap`**다(hjaewon 포크가 아니다). 낡아 있었을 뿐이며 이번 세션 `git fetch`로 PR #46까지 받았다(HANDOFF ⑦의 "포크가 뒤처져"는 `sc4sap-custom`의 `release` 리모트를 본 것이고, 별도 직결 클론의 존재를 못 봤다). ⑵ **두 레포는 객체 그래프가 분리돼 있다** — 핀 `a95eb0fe`가 babamba2 클론에 없고(`git cat-file` 실패), 역으로 babamba2 HEAD `78b5c2f`도 sc4sap-custom에 없다. `--src`를 babamba2로 돌리면 **exit 4**(핀 부재 메시지)로 정확히 실패한다 = 도구는 정상, 핀이 안 맞는 것. ⑶ **날짜로 과거 핀을 복원할 수 없다** — 현 `pin_method`는 `rev-list -1 --until`인데 babamba2는 장수 `active` 브랜치를 병합하는 히스토리라 `--until=2026-07-10`이 **그날 main의 끝이 아니었던 커밋**(`211555c`, 커밋일 06-09)을 돌려준다. ⑷ **루트 집합이 다르다** — babamba2엔 `bridge/`·`rules.md`가 있고 `engine/`이 없다(현 allowlist 36 roots는 sc4sap-custom 기준). 더해 **현 감시선의 원본은 07-16 이후 정지**했고(sc4sap-custom HEAD `5e087ed`, 2026-07-16) **미분류 pending이 58건**이다(이번 세션 실행 실측, 상류 HEAD 기준).
- **결정**: ① **이번엔 사실만 기록하고 배선은 하지 않는다.** 지금 보고 있는 원본만으로도 아무도 안 읽은 변경이 58건 쌓여 있어, 감시 대상을 늘리면 안 읽는 목록을 하나 더 만든다. ② **정본 사실 3건을 여기 못박는다**: 진짜 상류 = `babamba2/superclaude-for-sap` · 이 머신 직결 클론 경로 = `D:\claude for SAP\superclaude-for-sap` · sc4sap-custom은 **이식 정본 출처로 계속 유효**하다(핀 계보가 거기 있다). ③ **배선할 때의 설계 제약을 미리 확정한다** — 두 번째 감시선은 과거 핀 복원이 아니라 **`watch_from` = 배선 시점 HEAD**로 시작한다(제약 ⑵⑶ 때문에 다른 방법이 없다). 자체 root allowlist가 필요하고(제약 ⑷), dispositions는 `<source>:<path>` 키로 단일 파일 유지. 도구는 이미 `--src`를 받으므로 빠진 것은 제2 출처 레코드 + `--source` 선택지뿐이다. ④ **재검토 트리거** = ⓐ 기존 58건 pending을 사람이 한 번 훑은 뒤 ⓑ 또는 상류를 또 놓쳤다는 사례가 1건 더 발생할 때. 둘 중 먼저 오는 쪽.
- **대안·기각**: (a) **hjaewon 포크를 상류에 맞춰 push** — 직결 클론이 이미 있어 목적을 달성하지 못하는 우회다(포크는 `release` 경로용). 기각. (b) **두 번째 감시선 즉시 배선** — 도구 변경 자체는 작지만 58건 미분류 위에 새 목록을 얹는다. 감시는 읽는 사람이 있을 때만 감시다, 기각(트리거로 보장). (c) **감시 대상을 babamba2로 교체** — sc4sap-custom이 이식 스냅샷의 핀 계보(`a95eb0f`·roots 36·inventory 487)를 쥐고 있어 교체하면 provenance 게이트의 기준점을 잃는다, 기각. (d) **자동 이식 채널 신설** — R-004·D-027 §9.2의 "자동 이식 0" 원칙 불변, 기각.
- **정직 유보**: ⓐ **"상류 변경을 계속 놓친다"는 사실은 이 결정으로 해소되지 않는다** — 유보를 선택했으므로 다음 상류 변경도 같은 방식(사용자 육안)으로 발견될 공산이 크다. 그 비용을 알고 미룬 것이다. ⓑ 이번 PR #46 발견도 도구가 아니라 사용자 육안이었다(재발 1회 = 트리거 ⓑ 발동 조건이다). ⓒ babamba2 클론의 신선도 유지 방법(수동 `git fetch`)은 아무 데도 자동화돼 있지 않다. ⓓ `upstream-drift-dispositions.json`은 PR #46에 대해 여전히 무기록 = `pending` — D-053이 범위를 정했으므로 집행 시 `adopted`/`intentionally-diverged`를 기록할 자리가 생긴다.
- **영향**: 수정 = `docs/reference/DECISIONS.md`(이 항목) · `HANDOFF.md`(백로그 ⑦ 갱신). **코드·provenance 파일 전부 무접촉**. **불변** = R-004(private 무질의) · 자동 이식 0 · 이식 스냅샷 핀(`a95eb0f`·roots 36·inventory 487) · CI 대상 아님.

## D-055 · 2026-07-31 · 백로그 ⑥ 1단계 집행 — 도구층 4건 이식 + template-clone 경로 결함 수리(제2출처 기록)

- **맥락**: D-053이 정한 범위의 1단계. 상류 `babamba2/superclaude-for-sap` 직결 클론(D-054 ②)에서 `git show 78b5c2f:scripts/spec/*`로 4파일을 꺼내 EOL만 레포 관례(CRLF)로 맞춰 이식했다. **D-053의 예측이 전부 실측과 일치**: 줄 수 1180→1732 · 92→167(+75) · 신규 75·68, 렌더러는 3쌍(`renderFlowchartSVG`/`flowchartMetrics` · `renderSequenceDiagramSVG`/`sequenceDiagramMetrics` · `renderProcessMapSVG`/`processMapMetrics`). **집행 중 발견한 별건 결함 1건**: `template-clone.mjs`의 기본 템플릿 경로가 상류 레이아웃 `asset/`을 그대로 물려받았는데 이식 때 목적지가 `assets/spec/`로 개명돼 있어 **`build-spec.mjs` CLI가 전건 실패**하고 있었다(`template not found` 실측). 즉 program-to-spec의 엑셀 산출 경로는 이식 시점부터 레포에서 한 번도 돌지 않았고, `program-to-spec.md:149`가 안내하는 명령이 그 상태였다. 이번에 이식한 언어 혼용 가드가 `buildSpec` 안에만 있어 이 결함을 고치지 않으면 **검증조차 불가능**했다(실제로 1차 검증은 스크래치패드에 상류 레이아웃을 흉내 내 통과시켰다).
- **결정**: ① **도구층 4건 이식** — `tools/spec/screen-image-renderer.mjs`(1732) · `build-spec.mjs`(167) · `render-process-images.mjs`(신규) · `render-md-images.mjs`(신규). 상류 바이트를 EOL 정규화 후 **sha256 4/4 동일**로 이식(전사 오류 0). ② **`template-clone.mjs` 기본 경로를 `assets/spec/`으로 수리**(사용자 승인 하 — 대안 2종 제시 후 "지금 한 줄 고친다" 선택). 이로써 이 파일은 핀 커밋의 무변환 사본이 아니게 되므로 **매니페스트 note에 명시**했다. ③ **`MIGRATION-MANIFEST.md`의 `scripts/spec/**` 행에 제2출처를 기록**하고 스냅샷을 재생성했다 — `tools/spec/` 트리 핀이 파일 5→7 · sha `784ea20a…`→`511e83a2…`로 이동. note를 매니페스트에만 쓴 이유 = `migration-map.json`은 생성물이고 규칙·note의 정본은 매니페스트 표다(백틱은 목적지 토큰으로 파싱되므로 제2출처 표기에 백틱을 쓰지 않았다). ④ **`upstream-drift-dispositions.json`은 손대지 않는다** — D-053 ⓓ가 "기록할 자리가 생긴다"고 봤으나 **실측 결과 자리가 없다**: `scripts/spec/**` 5파일은 핀 `a95eb0f`와 sc4sap-custom HEAD `5e087ed` 사이에 **blob이 전부 동일**해 감시선이 애초에 보고하지 않는 경로다. 보고되지 않는 경로에 `adopted`를 박으면 **나중에 그 경로가 진짜로 드리프트할 때 이미 처리된 것으로 가려진다**(fail-open). 대신 이 사실을 여기 기록한다. ⑤ **버전 0.4.1 → 0.4.2**.
- **검증 (전건 이 세션 실측)**: ⓐ **육안 대조(D-053 ⓑ가 남긴 첫 검증 자리) 완료** — 동일 image-spec으로 이식 전/후 PNG를 렌더해 비교: 치수 4종 **전부 불변**(1035×377 · 1035×212 · 1328×175 · 1035×267), 변경은 스타일뿐(둥근 모서리·드롭섀도·ALV 헤더 반전). ⓑ **언어 기본값 버그 재현 후 수리 확인** — `lang:'en'` + blockLabel 미지정 시 **이식 전에는 "조회 조건"/"옵션"이 영문 명세서에 박혔고**, 이식 후 "Selection Criteria"/"Options"로 나온다. 선형 흐름도 heading도 하드코딩 `Process Flow Chart` → 언어별(`처리 흐름도`). ⓒ **신규 렌더러 3종 실물 산출** — 분기 flowchart(920×1056, 예외 side-path·loop-back·범례), 시퀀스 다이어그램(747×644, alt/else 프레임·self-message·note·actor 구분), 프로세스 맵(1040×313, snake wrap 실동작). ⓓ **CLI 2종 정상**(manifest JSON 출력·graceful degrade 문구 확인). ⓔ **언어 혼용 가드 정확도** — ko 스펙에 영문 4건을 심어 **4건 전건 검출**, SAP 식별자(`S_BUKRS`·`BUKRS`·`1000`)와 한글은 오검출 0. ⓕ **엑셀 파이프라인 E2E** — 수리 후 레포에서 직접 `build-spec` 실행 성공(87,311 B · PNG 3종 swap). ⓖ **게이트 6종 exit 0**(provenance·링크 701·번들·엔진 provenance·도구표면 155/186·매니페스트 5종).
- **대안·기각**: (a) **결함을 백로그로만 남긴다** — 이번에 이식한 가드가 도달 불가 코드로 남고 엑셀 경로도 계속 죽는다, 기각(사용자 선택). (b) **호출부(build-spec)에서 경로를 계산해 넘긴다** — 사본 분류는 지키지만 이식한 build-spec이 상류와 갈라져 다음 이식 때 diff가 더러워진다, 기각. (c) **BPML까지 함께** — D-053 ②가 이미 기각(트리거 2개 유지). (d) **dispositions에 `adopted` 4건 기록** — ④의 fail-open 근거로 기각.
- **정직 유보**: ⓐ **음성시험 2종(17/17·20/20)은 이 머신에서 또 완주하지 못했다** — 백그라운드 120초 초과로 첫 항목에서 멈췄다(기지 spawn 블록, CI가 담당). ⓑ **시퀀스 다이어그램에 경미한 겹침 1건** — note 박스 직후 메시지 라벨("결과 통보")이 박스 하단 테두리를 몇 px 침범한다. 상류 레이아웃 상수(`SQ_NOTE` 진행량)의 성질이며 이식 결함이 아니다, 미수정. ⓒ **ALV 목업의 sampleRows가 두 버전 모두 빈칸**으로 렌더된다(이식 전후 동일 = 회귀 아님). 원인 미조사. ⓓ **`render-md-images.mjs`는 아직 어느 절차도 호출하지 않는다** — 상류의 program-to-spec 절차 개편(`workflow-steps.md` +125 · `spec-templates.md` +187)은 D-053 범위 밖이라 미이식이고, 배선은 2단계 이후 판단으로 남는다. ⓔ 새 렌더러 3종의 **실 패키지 산출물은 여전히 미검증**(D-053 ⓒ 유지) — 이번 검증은 합성 probe다. ⓕ **독립 리뷰 미수행**.
- **영향**: 수정 = `interactive/tools/spec/`(4파일 이식 + template-clone 1줄) · `MIGRATION-MANIFEST.md` · `provenance/{migration-map,sc4sap-public-source}.json`(재생성) · `plugin-metadata.json`+매니페스트 5종(0.4.2) · `HANDOFF.md` · 이 항목. **불변** = 엔진·번들·vsp 무접촉 · 도구 표면 155/186 · 실데이터 게이트 · attended-only · unattended=sealed · ENGINE template-only · 이식 스냅샷 핀(`a95eb0f`·roots 36·inventory 487) · `upstream-drift-dispositions.json` 무접촉. **다음 착수점** = 백로그 ⑥ 2단계(프로세스 계층 3건).

## D-056 · 2026-07-31 · 백로그 ⑥ 2단계 집행 — 프로세스 계층 3건 신설(골격 재작성) · 백로그 ⑥ 종결

- **맥락**: D-053 ①이 정한 2단계. 상류 골격 579줄(SKILL 140 + workflow 179 + dispatch-analyst 140 + dispatch-writer 81 + dispatch-stocker 39)은 **sapkit에 없는 서브에이전트 3종**(`sap-stocker`·`sap-analyst`·`sap-writer`)을 `Agent(...)`로 부르는 구조였다. **집행 중 확인한 해소 경로**: 그 3종은 sapkit에 **페르소나로 전부 실재**한다(`core/personas/sap-{stocker,analyst,writer}.md`) — 즉 없는 것은 실행체이지 지식이 아니었고, [analyze-cbo-obj](../../interactive/core/procedures/analyze-cbo-obj.md)가 이미 쓰는 관용구("Adopt the sap-stocker persona … and perform the full inventory pass yourself")를 그대로 적용하면 디스패치 5곳이 전부 사라진다. **집행 중 발견한 중립성 위반 1건(D-053 ④ 목록에 없던 것)**: 상류 골격은 사용자 질문을 **`AskUserQuestion` 도구 호출**로 지시하는데, 이는 Claude 전용 표면이다 — sapkit 절차 21본 실측 결과 **그 도구를 부르는 절차는 0건**이고 관용구는 "(exactly one question)" + 인용문이다. 그대로 옮겼으면 Codex·Antigravity에서 죽는 절차가 됐다. **집행 중 발견한 게이트 충돌 1건**: `check-links.mjs`는 **fenced code block을 무시하지 않는다**(LINK_RE를 파일 전문에 적용). 문서 골격 예시 안의 `![alt](path)`·TOC 링크가 실링크로 검사돼 깨짐 8건이 났다 — core/ 전체에서 `![`를 쓰는 파일이 이 파일뿐이었던 것이 그 증거다.
- **결정**: ① **3파일 신설** — `core/knowledge/modules/common/document-flows.md`(171줄: 군집 알고리즘 7단계 + 14모듈 문서흐름 사전 + 엣지케이스 4) · `core/procedures/package-to-process.md`(440줄: 7단계 + 문서 골격 + 렌더러 제약 10 + 실패 처리 + 안전 레일) · `skills/package-to-process/SKILL.md`(15줄 래퍼, 형제 스킬과 동형). ② **골격 재작성 규범 집행(D-053 ④)** — 메인이 7단계 전부 소유 · `Agent(...)` 0 · 페르소나 채택으로 대체 · 모델 배너/`level`·`model` frontmatter 제거. ③ **상류 Step 0(trust-session)을 삭제**해 단계가 0~7(8개)에서 **1~7(정확히 7개)**로 정합됐다 — D-053 ③의 귀결이다. ④ **진행바(20자 ASCII)는 채택하지 않는다**(D-053 ⓖ가 집행 세션에 남긴 판단) — sapkit 절차 21본 어디에도 없는 상류 하우스 스타일이고, 메인이 직접 실행하는 구조에서는 도구 호출이 그대로 보여 "긴 침묵"이라는 원래 근거가 성립하지 않는다. 대신 **단계 진입 시 한 줄 헤더**를 요구한다(스킵도 사유와 함께 출력). ⑤ **`AskUserQuestion` 전량 제거** — 3사 중립이 도구 표면에도 적용된다는 것을 이 절차가 실증한다. ⑥ **문서 골격에 자리표시 표기법 도입** — `TOC{title}{#anchor}` · `IMG{alt}{path}` · `FALLBACK{…}`. 링크 게이트가 코드펜스를 구분하지 못하는 현실에 절차 문서가 맞춘 것이며, 게이트를 고치는 대신 표기를 바꾼 이유는 게이트 변경이 이번 범위 밖이고 **오탐이 아니라 설계 한계**이기 때문이다(추가 이득: 예시가 실링크가 아니라는 것이 독자에게도 분명해진다). ⑦ **BPML은 계속 범위 밖**이되 Step 6 말미에 재검토 트리거 2개를 문서에 못박았다(D-053 ② 보존). ⑧ **버전 0.4.2 → 0.4.3** · 자산 계수 지식 178·절차 22·스킬 17.
- **검증 (이 세션 실측)**: ⓐ **게이트 6종 exit 0**(provenance · 링크 738 깨짐 0 · 번들 · 엔진 provenance · 도구표면 155/186 · 매니페스트 5종·계수 일치). ⓑ **절차의 다이어그램 spec 계약을 실물로 검증** — 절차에 적어둔 예시 JSON을 그대로 `render-process-images.mjs`에 먹여 `macro.png`(676×170)·`seq-1.png`(389×432) 산출 확인. 문서가 말하는 계약과 도구가 받는 계약이 일치한다. ⓒ **상류 잔재 정적 검사 0건**(`Agent(` · `dontAsk` · `trust-session` · 모델 배너 3종 · `[Model:` · `sc4sap:` 접두 · `configs/` · `scripts/spec` · `AskUserQuestion`). ⓓ 스냅샷 재핀(지식 트리 94→95 · 절차 트리 25→26).
- **대안·기각**: (a) **서브에이전트 3기 신설로 원형 보존** — D-053 (d)/D-051 (b)와 동일 근거(품질 모델 단순화·세션 토큰 무게), 기각. (b) **companion 파일 6본 구조를 그대로 옮긴다** — sapkit 절차는 1파일 자족이 관례이고(형제 21본 전부), 6본으로 쪼개면 로드 지시가 절차 본문보다 길어진다. 골격·템플릿·제약을 한 파일에 합치고 사전만 지식으로 분리했다, 기각. (c) **문서 골격을 별도 파일로** — 지식이 아니라 이 절차 전용 산출 규격이라 절차 안이 제자리다, 기각. (d) **`check-links.mjs`에 코드펜스 인식을 추가** — 게이트 변경은 이번 범위 밖이며 음성시험 자산도 함께 손봐야 한다. 백로그로도 올리지 않는다: 현 관례(펜스 안에 링크를 쓰지 않는다)가 core/ 22본에서 이미 성립해 실수요가 없다, 기각. (e) **진행바 채택** — ④ 근거로 기각.
- **정직 유보**: ⓐ **실 SAP 패키지로 완주한 적이 없다** — 이 절차는 이번 세션에서 단 한 번도 라이브 실행되지 않았다. 검증한 것은 문서 정합·게이트·도구 계약이지 **절차의 실효가 아니다**. 첫 도그푸딩이 진짜 시험대다. ⓑ **문서흐름 사전의 SAP 실물 대조 미수행**(D-053 ⓓ 승계) — 14모듈 앵커 테이블·TCode는 상류 주장 그대로이며, 그래서 지식 파일 머리에 "dictionary match = 이름 힌트이지 증거가 아니다"를 명문화했다. ⓒ **군집 임계값 2종(Jaccard 0.35 · 사전 중첩 60%)과 신뢰도 가중치(0.3/0.4/0.3)는 상류 튜닝값을 그대로 옮긴 것**이며 우리가 측정한 적이 없다. ⓓ **`render-md-images.mjs`는 여전히 미배선**(D-055 ⓓ 그대로) — program-to-spec 절차 개편은 D-053 범위 밖이다. ⓔ **독립 리뷰 미수행** — 1단계와 동일. 이 레포의 품질 모델(1명 작업 + 1명 새-컨텍스트 리뷰)의 절반이 비어 있다. ⓕ **음성시험 2종은 이번에도 이 머신에서 완주 실패**(기지 spawn 블록, CI 담당) · doctor FAIL 2 = 기지 CLI 핀 드리프트(Codex 0.145.0·agy 1.1.1), 무관.
- **영향**: 신설 = `core/knowledge/modules/common/document-flows.md` · `core/procedures/package-to-process.md` · `skills/package-to-process/SKILL.md`. 수정 = `analyze-cbo-obj`·`program-to-spec`·`compare-programs`의 Related 절(상호참조 3줄) · `interactive/DESIGN.md`(절차 트리) · 루트 `CLAUDE.md`(계수 178/22/17) · `plugin-metadata.json`+매니페스트 5종(0.4.3) · `provenance/{migration-map,sc4sap-public-source}.json`(재생성) · `HANDOFF.md` · 이 항목. **불변** = 엔진·번들·vsp 무접촉 · 도구 표면 155/186 · 실데이터 게이트(이 절차는 P0/P1이며 로우데이터 2종을 스스로 금지) · attended-only · unattended=sealed · ENGINE template-only · 이식 스냅샷 핀(`a95eb0f`·roots 36·inventory 487) · MIGRATION-MANIFEST 분류. **백로그 ⑥ 종결** — 다음 착수점은 ⑥이 아니라 도그푸딩(ZUNIWTH)이다.

## D-057 · 2026-08-02 · 런타임 경로 `.sc4sap` → `.sapkit` 개명 집행 완료 (D-041 Phase 2 개봉 · D-004 선행조건 이행)

- **맥락**: 설계 v4(`docs/reference/designs/2026-08-01-runtime-path-rename-sapkit.md`, 교차 리뷰 4회로 BLOCKER 8건 봉쇄 — 50a96fb3~34a207a4)가 확정한 대원칙 **R-PRESERVE**(개명은 legacy-only 입력의 결과와 각 소비자의 채택 기준을 보존하고 `.sapkit`을 후보로만 추가한다) + 규칙 3개(R-TIE·R-NEW·R-ENV, R-E)를 이 세션에서 집행했다. **§9 선행조건 중 ①(CheckSyntax #12 라이브 red→green 종결)·②(ZUNIWHT/ZUNIVAT 도그푸딩 checkpoint)는 미충족 상태로 착수**했다 — 충족 근거는 조건 ③(사용자 명시 지시)이며, 그 판단의 실질 근거는 두 조건 모두 **라이브 SAP 세션 의존**인데 본 작업은 **레포 내부(git 상태 + 로컬 런타임 디렉터리) 한정**이고 R-PRESERVE가 기존 프로젝트 무접촉을 보장한다는 것이다(설계 문서 헤더에 착수 시점부터 기록됨).
- **결정**:
  ① **설계 v4를 그대로 채택·집행** — 원칙·규칙 원문은 설계 §4, 기각한 대안(탐색기 통일·`config.json` state 제외·clean break)과 그 이유는 설계 §10에 있고 이 항목은 그 위에 집행 사실만 얹는다. **커밋 체인 7개**: `e18ba324`(§8-1 설계 상태 갱신) → `af24950c`(§8-2 엔진 소스 이중화 — `profile.ts`의 `resolveProjectRuntimeDir`/`resolveHomeDir`이 `.sapkit`을 `.sc4sap`과 나란히 후보로 인식, engine **4.13.19→4.14.0**, jest 677→719 green, **R-TIE 역검증**: tie-break를 채택 기준보다 먼저 두도록 순서를 뒤집으면 7케이스가 red로 재현) → `8030d052`(§8-3 번들 재핀 — sourceCommit·integrity·바이트 3자 일치, 능력 표면 무변화 155도구) → `58707496`(§8-4 런타임 층 24파일 + 문서 층 101파일 개명 — `.sapkit` 우선·`.sc4sap` 폴백) → `dffe4137`(§8-5 마이그레이터·rename 게이트·적합성 러너 신설 + 각 음성시험 + CI 배선) → `7057b0c2`(§8-6~7 **v0.4.4** 버전 범프·매니페스트 5종 재생성·이식 스냅샷 재핀) → `de2d2db6`(§8-11 1차 이종 리뷰 반영 17파일).
  ② **이종 교차 리뷰 2라운드**(Codex `gpt-5.6-sol`·read-only, 매회 새 컨텍스트) — 1차 **NEEDS-FIX**(**BLOCKER 1**: `--revert`가 이행 후 목적지에 새로 쌓인 산출물(제외·미분류 항목)을 "정상 divergence"로 보지 않고 journal 이후 목적지가 있으면 **무조건 지워버려** 실데이터 손실 경로가 됨 · MAJOR 5 · MINOR 2) → 전건 원문 확증 후 수리(`de2d2db6` — divergence 판정에 이행 후 생긴 비이행 산출물까지 포함하도록 로직 자체를 교정 + 회귀 음성시험 2건 추가, 그 외 ENV_INVALID terminal화·목적지 lstat no-follow·mkdir 원자 예약·Windows DACL icacls 검증·게이트/러너 역할 분담 명문화·cwd 도구 3종 기대값 11케이스) → 2차 **SHIP-WITH-NITS**(8건 전부 RESOLVED · 신규 결함 0 · R-PRESERVE/blocklist 회귀 0 · NIT 2). **1차 리뷰가 확인해준 것**: R-PRESERVE 대원칙과 R-TIE 적용 순서 자체는 전 소비자 결함 0 — 즉 설계는 안전했고, 신설 코드(`--revert`)의 가장자리 처리가 별도 결함을 냈다. **교훈**: 원칙만으로는 부족하다. 이종 리뷰가 신설 코드의 가장자리(happy path 밖 — 이행 후 상태 변화)에서 실데이터 손실로 이어지는 결함을 잡았고, 이는 설계 §10이 이미 남긴 "원칙 서술만으로는 재발을 막지 못한다"는 결론을 구현 단계에서 재확인한 사례다.
  ③ **NIT-1 수리(이 세션)** — `.github/workflows/offline-gates.yml`에 `win-migrate-gate`(windows-latest) 잡 1개 신설, `node interactive/scripts/test-migrate-runtime-dir.mjs` 1스텝. `test-migrate-runtime-dir.mjs`의 win32 전용 자격증명 DACL 검증 블록(설계 §5 ⑼, `process.platform === 'win32'` 조건부)은 기존 `node-gates`가 `ubuntu-latest`라 CI에서 한 번도 실행된 적이 없었다 — 이제 CI에서 통과 경로를 확인한다(로컬 재실행 62/62 PASS, DACL 블록 포함).
- **검증(이 세션 실측 — 최종 수치)**: 엔진 jest **720 green/0 fail** · 적합성 러너(`conformance-runtime-dir.mjs`) **183 assert/0 실패**(안전 회귀 9종 PASS — tier fail-open·blocklist 약화·tie-break 순서 회귀를 기계적으로 봉쇄) · 마이그레이터 음성(`test-migrate-runtime-dir.mjs`) **62/62** · rename 게이트 음성(`test-check-runtime-path-rename.mjs`) **16/16** · 게이트 코어 전종 green(스냅샷·links **742/0**·rename·매니페스트·smoke-mcp·verify-engine·engine-provenance — 이번 종결 세션에서 링크·매니페스트 독립 재확인). **canary**(스크래치 시험 프로젝트 실측): dry-run 무변경(포함 6·제외 logs·미분류 열거만) → apply 0.19초·journal 목적지 동봉·원본 무손상 → 실소비자(`vpass --resolve-only`)가 `.sapkit`을 실제로 선택 → `--status`가 `COEXIST_OK` 보고 → `--revert` 무변경 대조 후 원상 복귀 → 홈 스코프(`profiles/` 이행·`bin/` 제외)까지 전부 green. **D-040 KPI 측정치**(합격 주장 없음 — §9 처분대로 "baseline 달성 선언 금지"만 지키고 측정만 한다): 이행 후 필요한 수동 단계 수 = **프로젝트 스코프 3건**(vsp 재설치·훅 재배선·원본 정리) / **홈 스코프 4건**(+env 재등록).
- **대안·기각**: 설계 v4가 4회 리뷰로 원칙 차원의 대안은 이미 소진했다(v0 4문장 반증·v1 R-B 철회·v2 `config.json` 일반화 철회·v3초판 R-TIE 선순위 철회 — 설계 §10). 이 항목은 v4 확정 이후 **구현·집행 단계**에서 나온 대안만 기록한다. (a) 1차 리뷰 BLOCKER를 "문서 경고만 추가"로 봉합 — 실데이터 손실 경로가 코드에 남으므로 기각, divergence 판정 로직 자체를 고쳤다. (b) `ENV_INVALID`를 tier 판정까지 전파 — 연결 해석만 중단하고 `config.json`의 `blocklistProfile`은 그대로 유지하는 편이 R-PRESERVE(하위 strict가 상위 minimal로 약화되지 않는다)에 더 부합해 채택, 전파안은 기각. (c) NIT-1을 기존 `node-gates`(ubuntu) 잡에 조건부로 끼워 넣기 — win32 DACL 블록은 플랫폼 자체가 다르므로 별도 `windows-latest` 잡이 필요하다(기존 `ps-gate`와 동일 이유), 기각.
- **정직 유보 (8건, 전부 기록)**: ⑴ **3사(Claude/Codex/Antigravity) 실연결 재기동 미실측** — §7-4대로 "3사 호환" 주장은 유보한다(launch shim 자체는 적합성 러너로 검증 완료). ⑵ **permissions-template는 수동 정합 확인**(도구 184 바이트 동일 + `.sapkit` 3줄 추가)에 그쳤다 — **접속 머신에서 1회 재생성이 빚으로 남는다**(이 머신에서 재생성하면 D-042의 축소 거부 가드와 충돌한다). ⑶ **NIT-2** — 마이그레이터 `mkdir` 원자 예약은 회귀시험으로 고정되지 않았다(2차 리뷰가 구현 결함이 없음을 확인했을 뿐, 재발 방지 시험은 없다). ⑷ 적합성 러너의 `tier-guard.runtimeDir` 21건은 출하 인터페이스로는 관측 불가라 `unobservable`로 분리 집계했고 decision/tier로 간접 고정했다. ⑸ **케이스 #9(R-NEW 생성 위치)의 실제 생성·중복은 미고정** — 계산값만 있다(설계 §4-3 비유일성 고지의 실태 기록 성격이지, 계약으로 굳힌 것이 아니다). ⑹ `test-smoke-mcp` 18/20·doctor Codex CLI 0.146.0≠0.144.6은 **이 머신 선행 기저**이며 이번 변경과 무관하다. ⑺ **§9 선행조건 ①②는 개명과 무관하게 여전히 열려 있다** — 도그푸딩 자리는 이 작업으로 채워지지 않는다. ⑻ **기존 프로젝트·실사용 머신 이행은 사용자 판단**(설계 §8-13) — 마이그레이터는 사람이 직접 실행한다(에이전트 대행 금지, 설계 §5-2).
- **영향**: 신설 = `interactive/scripts/migrate-runtime-dir.mjs` · `check-runtime-path-rename.mjs` · `conformance-runtime-dir.mjs` · `test-migrate-runtime-dir.mjs` · `test-check-runtime-path-rename.mjs` · `__tests__/fixtures/runtime-dir-selection.json`. 수정 = 엔진 소스(`lib/profile.ts` 등, R-TIE·R-NEW·R-ENV) · 번들(`server.bundle.cjs` 등) · 런타임 층 24파일 + 문서 층 101파일(`.sapkit` 우선·`.sc4sap` 폴백) · `.github/workflows/offline-gates.yml`(`win-migrate-gate` 잡 신설 = NIT-1) · `plugin-metadata.json`+매니페스트 5종 · 이식 스냅샷 재핀. **버전** = engine `4.13.19→4.14.0` · plugin `v0.4.3→v0.4.4`. **불변** = 품질 모델 · attended-only(D-025) · 실데이터 게이트(P2) · unattended=sealed · ENGINE template-only(D-040) · MIGRATION-MANIFEST 분류 · 도구 표면(155/186 — 개명으로 신규·삭제 0). **다음 착수점** = §9 선행조건 재론이 아니라 ① 이 머신 플러그인 재설치(v0.4.4 반영) ② 도그푸딩(ZUNIWTH) ③ 실사용 머신·기존 프로젝트 이행은 사용자가 원할 때 마이그레이터 직접 실행.

## D-058 · 2026-08-02 · 실사용 프로젝트 교훈층의 제품 지식 승격 — 선별 기준 확립 및 1차 반영(2묶음)

- **맥락**: 사용자의 실사용 프로젝트 2곳(`D:\Claude for SAP\JNC` · `JNC-Dashboard`)의 `.sc4sap/` 교훈층(LESSONS 14건 · RULES 12건 · knowledge KS 6건, 2026-07-28~08-02 축적)에 제품으로 되먹일 것이 있는지 확인 요청. 이 방향(사용 현장 → 제품)은 지금까지 D-결정이 다룬 적이 없다 — 종전 지식 유입은 전부 상류 이식(D-053/055/056) 또는 설계 산물이었다. **대조 결과 가장 무거운 발견**: JNC L-001의 IMG 오기재는 우연이 아니라 **`spro-lookup.md`가 그 실패로 안내하고 있었다** — 결정 흐름이 `question is "what is the … IMG path?" ──► answer from static doc, done`으로 정적 문서에서 종결시키는데, 정적 지식만으로 IMG 경로를 답하면 ⑴ IMG 노드가 없는 응용 T-code(`KS01`·`KP26`·`KO88`·`KSV5`·`KB21N`·`KB31N`·`KSB1`·`KOB1`·`KE5Z`·`FB50` — `CUS_IMGACH` 부재 실측)에 없는 경로를 지어내고 ⑵ 액티비티 ID가 `SIMG_CFMENU<메뉴영역><TCODE>` 패턴이라 T-code로 검색되는 동명이인 노드(`SIMG_CFMENUORKSKO01` = "Create **Accrual** Orders")를 단다. 레포 전체 grep에서 `CUS_IMGACT|CUS_IMGACH|SIMG_CFMENU` **0건** = 검증 경로가 제품에 아예 없었다.
- **결정**: ① **승격 선별 기준 3개를 세운다** — ⓐ **일반 참만 승격**: `scope:` 가 특정 시스템에 묶인 사실(JNC KS-001~004: IDES-DEV·S4H/100의 `AUFTRAG` 그룹 20 공실, `CA90` 인터벌 실재 등)은 배포 제품에 넣지 않는다. 그 관찰에서 **시스템 독립적인 층만 추출**한다(번호범위 **그룹 ≠ 인터벌**, 표준 배송 그룹의 존재). ⓑ **도구 표면 안만 승격**: sapkit MCP 도구의 응답을 오독하게 만드는 함정은 제품 문제이므로 승격하고, JCo `RFC_READ_TABLE` 직호출 경로의 함정(JNC-D L-012/L-013 — `OPTIONS` CHAR72, `TABLE_WITHOUT_DATA`의 진짜 의미)은 sapkit이 제공하지 않는 경로라 제외한다. ⓒ **이미 있는 것은 보강 판단을 분리**: L-004(RFC Remote-Enabled 수동 단계)·L-009(클래식 시그니처 거부)는 `function-module-rule.md`에 이미 있어 이번 범위에서 뺐다. ② **묶음 1 — 도구 응답 오독 방지**를 `troubleshooting.md`에 §8 신설로 반영: `GetSqlQuery`의 행 축약 질의(`SUM`/`COUNT`/`AVG`/**`DISTINCT`**)에서 `truncated: true`는 결과 절단이 아니라 **기저 매치 행수 > 반환 행수**의 산물이라는 것 · `OR` 6~7개 초과 시 HTTP 400(그리고 400은 미존재 테이블·필드·부적합 집계와 구별되지 않는다) · `GrepObjects` FUGR 검색이 FM include에 미도달해 실재해도 0 매치 · `$` 접두 로컬 패키지는 `transport_request: "local"` 리터럴 우선 시도(도구는 `$TMP`만 자동 인식) · `CreateTransport` description 비-ASCII 손상. 추가로 `Basic authentication requires SAP_CLIENT to be provided`를 **§1 실패표 + §4 신설 소절**에 배치했다 — 증상이 "MCP 장애"로 읽히지만 실제로는 `active-profile.txt`가 이름만 갖고 프로필 실체는 유저 홈(git-ignored)에 있어 **다른 머신 클론 시 조용히 재현**되는 것이다. ③ **묶음 2 — IMG 검증**을 `spro-lookup.md` § 2a 신설 + 결정 흐름 분기 수정 + `modules/common/spro.md`의 *IMG Activity Verification* 절로 반영(`CUS_IMGACH`/`CUS_IMGACT` `SPRAS='E'`, 메뉴영역 6종, **풀패스는 DDIC 조회 불가**라는 경계 명시). ④ **버전은 범프하지 않는다** — 신설 파일 0, 자산 계수 178/22/17 불변, 기존 문서 19본 보강뿐이다. ⑤ **배치는 "호출 직전에 읽히는 문서"를 기준으로 정한다** — 사용자 질문("실제 도움이 되는 자리에 들어간 것이 맞나")을 받아 로딩 경로를 실측한 결과, **묶음 1의 절반이 헛놓여 있었다**: `troubleshooting.md`를 참조하는 문서는 전수 조사 결과 전부 "프로필 설정하러 가라" 맥락(`transport-client-rule` · `setup` · 페르소나 3종 · 지식 4본)이라 §8은 **`/sapkit:troubleshooting` 호출 시에만** 로드되는데, `GetSqlQuery` 응답을 오독하는 순간은 진단 요청 **이전**이다. 따라서 §8은 상세 설명 자리로 남기고 **호출 직전 문서에 요지 + 역참조를 심었다**: ⓐ `data-extraction-policy.md`(P2 도구 호출 전 필독 계약 — `clean-code.md:122` · `table_exception.md:22` · `sap-executor.md:72`가 "before any … call"로 지목)에 truncated·400 소절. **이 정책이 권장하는 우회로(`COUNT`/`SUM` only)가 정확히 그 함정이 상시 발화하는 형태**라는 것이 배치 근거다. ⓑ `transport-client-rule.md`(`sap-executor`가 "Any `CreateTransport` MCP call" 전에 읽는 정책)에 description ASCII + `transport_request: "local"` 우선. ⓒ **묶음 2에도 구멍이 하나 있었다** — 페르소나의 `<Reference_Data>`는 `spro-lookup.md`(캐시 항목)와 `modules/common/spro.md`(공통 참조, 컨설턴트 **14종**에 명시)를 모두 걸고 있어 두 편집분은 도달하지만, 같은 블록의 `SPRO Configuration (fallback): Refer to ../knowledge/modules/{MOD}/spro.md`는 **spro-lookup을 건너뛰고 모듈별 파일로 직행**한다. 그런데 모듈별 `spro.md` 14본은 전부 `Config Name | Table/View | Description` 구조로 **IMG 경로 열이 아예 없다** — 재료가 없는 상태에서 IMG 경로를 요구받으면 일반 지식으로 지어내게 되고, 그것이 정확히 JNC L-001의 발생 형태다. 그래서 **모듈별 `spro.md` 14본 머리에 경고 블록 1개씩**을 넣었다(이 표에는 IMG 경로가 없다 · T-code가 액티비티 ID에 있다고 그 노드가 아니다 · 아예 노드가 없는 T-code가 많다 + §2a·common 역참조). 일괄 삽입은 스크래치 스크립트로 수행했고 EOL(CRLF)·본문 무손상을 확인했다. ⑥ **연결해둔 참조 볼트(D-050 `referenceLibraries`)를 한 절차 전용에서 전 진입점 계약으로 승격** — 사용자 지적("세팅에서 연결해둔 곳은 컨설턴트든 누구든 참고하게 해야 한다, 참고 안 하면 의미가 없다")을 받아 실측하니 **소비자가 `ask-consultant.md` 단 1건**이고 페르소나 26종·나머지 절차 21본에서 **0건**이었다. 즉 사용자가 볼트를 등록해도 `/sapkit:ask-consultant`로 물을 때만 반영되는 사실상 휴면 슬롯이었다. 처방 2단: ⓐ 컨설턴트 페르소나 **14종**(`<Reference_Data>` 보유분)에 **최우선 항목**으로 삽입 — 어느 절차에서 페르소나를 채택하든 볼트를 먼저 본다. ⓑ **`project-context.md`에 소비 계약을 명문화** — 이 파일은 **스킬 래퍼 17/17이 1단계에서 읽는**(실측) 사실상 유일한 always-on 지점이라, 여기 적힌 의무가 전 절차에 걸린다. 함께 **우선순위 경계**를 못박았다: 볼트는 관행 질문에서 번들 일반지식을 이기지만 **SAP 표준 동작·라이브 판독·이 프로젝트 정책(데이터 보호·승인 게이트)을 넘지 못한다**. 매칭·예산 규칙(볼트당 2–3본·키워드+grep·무단 복사 금지)은 `ask-consultant` § Reference Libraries에 **한 곳만 두고 참조**시켜 중복 드리프트를 피했다.
- **검증(이 세션 실측)**: 게이트 **8종 exit 0** — 이식 스냅샷(재핀 후 무드리프트) · 링크 **746/깨짐 0** · rename 게이트 · 적합성 러너 **183 assert/0 실패** · smoke-mcp(155/65) · verify-engine(4.14.0) · 엔진 provenance · 매니페스트 5종·계수 일치. **rename 게이트가 이번 편집을 실제로 잡았다** — 새 문장에 `~/.sc4sap/profiles/`를 쓰자 구역 A 캡 초과(10 > 9)로 exit 1. 캡을 올리지 않고 **문장에서 구 이름을 제거**해 40/40으로 복귀시켰다(§4 앞부분이 이미 홈 해석 순서를 설명하므로 재언급이 불필요했다). 스냅샷 재핀 diff는 목적지 sha256 6곳뿐이고 pin(`a95eb0f`)·roots 36·inventory 487·파일 수(95/26)는 불변 = 원본 무접촉. **배포 반영은 아직 0이다(실측)** — 이 머신의 플러그인 캐시 `~/.claude/plugins/cache/sap-agentic-harness/sapkit/0.4.4/core/procedures/troubleshooting.md`는 2026-08-02 09:43 스냅샷 **29,730 B**이고 레포본은 **35,275 B**, 캐시에서 `Tool Response Pitfalls`·`IMG node existence`를 grep하면 **0건**이다. 커밋·푸시 후 `claude plugin update sapkit` 재설치까지 가야 세션이 이 문서를 읽는다. 재배치 후 게이트 재확인: 링크 **776/0**(모듈별 경고 블록 14×2 링크 증가분 포함) · rename · 스냅샷 · 매니페스트 전부 exit 0.
- **대안·기각**: (a) **신규 지식 파일로 분리**(예: `knowledge/.../mcp-tool-pitfalls.md`) — 계수·매니페스트 재생성을 유발하고, 내용이 "진단 중 만나는 오독"이라 `troubleshooting.md`(harness-neutral diagnostics)가 이미 제자리다, 기각. (b) **JNC KS 원자를 그대로 이식** — ⓐ 기준 위반(IDES 특정). 특히 "그룹 20이 비어 있다"는 다른 시스템에서 거짓이 될 수 있고, 거짓이 되는 순간 사용자를 화면 앞에서 막는다(L-002가 정확히 그 실패였다), 기각. (c) **`RFC_READ_TABLE` 함정까지 수록** — ⓑ 기준 위반. 다만 프로필 부재 소절에서 우회 경로의 존재 자체는 언급하지 않았다(제품이 지원하지 않는 경로를 처방으로 읽히게 하지 않기 위해), 기각. (d) **묶음 3(FM 시그니처 비대칭·RFC 플래그 확인 쿼리)까지 이번에 함께** — 사용자가 1+2로 범위를 지정했다, 이번 범위에서 제외(아래 유보 ⓐ).
- **정직 유보**: ⓐ **묶음 3 미반영** — abapGit 미러(클래식 `*"` 블록) ↔ ADT(모던 인라인) **FM 시그니처 표현 비대칭**은 `abapgit-roundtrip-rule.md`에 여전히 없고(그 파일은 EOL·미러 완전성·SUSH만 다룬다), `function-module-rule.md`의 RFC 플래그 절에는 확인 쿼리(`TFDIR` `FMODE='R'`)와 "활성화 성공·구문 0/0이 이 결함을 못 잡는다"는 관측이 없다. 다음 세션 후보로 남긴다. ⓑ **승격한 사실 중 이 세션에서 재측정한 것은 0건** — 전부 실사용 프로젝트의 기록(2026-07-28~08-02, S/4 2계통)을 근거로 옮겼고, 원 기록의 verified 문구를 신뢰한 것이다. 특히 `GetSqlQuery` `OR` 6~7 한계는 **정확한 임계값이 아니라 관측 구간**이다(OR 9 → 400, OR 6 이하 → 정상). ⓒ **`CreateTransport` 한글 손상의 발생 지점 미확정**(클라이언트 인코딩인지 백엔드 코드페이지인지) — 문서에도 그대로 미확정으로 적었다. ⓓ **엔진 수리는 하지 않았다** — 묶음 1의 절반(`$TMP`만 인식하는 로컬 판별, `GrepObjects`의 FUGR 미도달, description 인코딩)은 **문서 우회로 덮은 도구 결함**이다. 지식으로 회피하는 것과 고치는 것은 다르며, 후자는 `UPDATE-RUNBOOK` 경로의 별건이다. ⓔ **독립 리뷰 미수행**. ⓕ 원 교훈층 문서(`D:\Claude for SAP\*/.sc4sap/`)는 **읽기만 했다** — 승격했다는 표시를 그쪽에 남기지 않았으므로, 같은 교훈이 다음 세션에 다시 후보로 올라올 수 있다. ⓖ **`GrepObjects` FUGR 함정은 배치처가 없다** — core 문서 전수 grep 결과 이 도구의 호출을 지시하는 절차·정책이 **0건**이다(에이전트가 자율적으로 고르는 도구). §8에만 남겼고, 따라서 이 항목은 진단 요청 전에는 읽히지 않는다는 ⑤의 문제를 그대로 안고 있다. ⓗ **재배치의 실효 역시 미측정** — 정책 문서에 넣었다는 것은 로드 경로에 올렸다는 뜻이지, 에이전트가 그 문장을 읽고 실제로 오독을 피한다는 증거가 아니다. 첫 실사용이 시험대다. ⓘ **`<Reference_Data>`가 없는 페르소나 12종**(`sap-analyst`·`sap-stocker`·`sap-writer`·`sap-critic`·`sap-planner`·`sap-architect` 등)에는 볼트 항목을 개별 삽입하지 않았다 — `project-context.md` 계약(⑥ⓑ)으로만 커버된다. 특히 `package-to-process`가 채택하는 3종이 여기 속하는데, 그 절차는 사용자의 E2E 볼트와 주제가 정확히 겹친다. 계약이 실제로 그 자리에서 작동하는지는 미측정이다. ⓙ **볼트 소비의 실효도 미측정** — 등록된 볼트로 답이 달라지는지 이번 세션에서 확인하지 않았다(이 머신 `config.json`의 `referenceLibraries` 설정 여부조차 조회하지 않았다 — 사용자 런타임 상태라 읽지 않았다).
- **영향**: 수정 = `interactive/core/procedures/troubleshooting.md`(§1 표 1행 · §4 소절 신설 · §8 신설) · `interactive/core/procedures/spro-lookup.md`(§2a 신설 · 결정 흐름 분기) · `interactive/core/knowledge/modules/common/spro.md`(번호범위 그룹 주석 · IMG Activity Verification 절) · `interactive/core/policies/data-protection/data-extraction-policy.md`(응답 해석 소절 — ⑤ⓐ) · `interactive/core/policies/transport-client-rule.md`(호출 경로 함정 2건 — ⑤ⓑ) · `interactive/core/knowledge/modules/{Ariba,BW,CO,FI,HCM,MM,PM,PP,PS,QM,SD,TM,TR,WM}/spro.md` **14본**(머리 경고 블록 — ⑤ⓒ) · `interactive/core/personas/sap-{ariba,bw,co,fi,hcm,mm,pm,pp,ps,qm,sd,tm,tr,wm}-consultant.md` **14본**(`<Reference_Data>` 볼트 항목 — ⑥ⓐ) · `interactive/core/project-context.md`(볼트 소비 계약·우선순위 경계 — ⑥ⓑ) · `provenance/migration-map.json`(목적지 재핀) · `HANDOFF.md` · 이 항목. **불변** = 엔진·번들·vsp 무접촉 · 도구 표면 155/186 · 자산 계수 178/22/17 · 플러그인 v0.4.4 · 실데이터 게이트(P2) · attended-only · unattended=sealed · ENGINE template-only · 이식 스냅샷 핀(`a95eb0f`·roots 36·inventory 487) · MIGRATION-MANIFEST 분류 · 사용자 프로젝트 무접촉(읽기 전용).

## D-059 · 2026-08-02 · 성숙층 소비 아키텍처 — knowledge-sourcing 사다리 신설(L0~L5) · 3겹 그물 배선

- **맥락**: D-058이 볼트(D-050)·IMG 검증을 점 단위로 배선하자, 사용자가 방향을 일반화했다 — *"세컨드브레인과 spro-lookup 등 학습되서 점점 성숙해지는 부분들이 플러그인 전반에서 잘 이용될 수 있게 제대로 설계해달라"*. **소비자 전수 실측 결과, 성숙층 5계열의 읽기 배선이 절차군별로 불균질했다**: ⓐ 학습 가드레일(`.sapkit/RULES.md`) — modify-object·create-object·create-program(계획 전)만 읽고 **진단 계열(analyze-symptom·troubleshooting)과 컨설팅(ask-consultant)·페르소나 전체가 안 읽음**. JNC-D 실사례: L-011의 `SAP_CLIENT` 오진은 그 원인이 이미 R-009로 적혀 있는 상태에서 재발했다 — 규칙이 있는데 진단 절차가 그걸 조회하지 않는 구조. ⓑ 학습 원자(`knowledge/` KD/KS) — deep-interview·create-program은 모범적으로 읽고(preflight 패턴), analyze-symptom·ask-consultant는 **쓰기 dedup에만** 쓰며 읽기는 없음. `knowledge.md` §Read points가 "인터뷰 계열 한정이 의도"라고 명시하고 있었다. ⓒ 추출 스냅샷(spro-config·customizations·cbo) — 프로토콜 2본 + 페르소나 priority-1 + create-program A/B/C 게이트로 **가장 잘 배선된 계열**(추가 불요 판정). ⓓ 볼트 — D-058 ⑥이 1차 배선(페르소나 14 + 계약), **절차 앵커는 여전히 0**. ⓔ 이 전부를 **한 문서가 서열화한 적이 없다** — 층간 우선순위·충돌 규칙·인용 의무가 산재하거나 부재.
- **결정**: ① **`core/policies/knowledge-sourcing.md` 신설(정본)** — 사다리 L0(RULES, 구속력=정책급)→L1(KD/KS 원자)→L2(스냅샷)→L3(볼트)→L4(번들)→L5(모델 일반지식, unverified 플래그 의무). 사다리 밖 2요소를 명시: **라이브 MCP 판독은 현재상태 사실에서 저장층 전부를 이기고**(tier·P2 게이트 내에서), **정책은 지식이 아니라 법이라 볼트 포함 어느 층도 못 넘는다**. 질문 유형별 우선순위(이 시스템의 사실 vs 관행), 충돌 규칙(상위 승·볼트가 이 시스템 사실과 충돌하면 divergence를 사용자에게 표면화·하위층이 상위층의 낡음을 드러내면 Correct 경로), 예산(RULES 캡 40·볼트 2–3본·캐시 targeted only), 인용 규약(R-/KD-/KS- id·스냅샷 타임스탬프·`참조:`·L5 플래그), **write-back 표**(lesson/knowledge 제안 트리거 + 스냅샷 신선도 90d/30d — 전부 제안이지 자동 기록 아님, 볼트는 플러그인에 읽기 전용). 정책 위치 선택 이유 = 계수 비대상(매니페스트 불변) + 래퍼 3단계("Policies override convenience")의 기존 지위. ② **3겹 그물 배선** — ⓐ **always-on**: `project-context.md`에 컴팩트 사다리 표(래퍼 17/17이 1단계에서 읽음 — D-058 ⑥ 실측 재사용). D-058이 넣은 볼트 문단 2개는 사다리로 흡수해 **순감**(항상 로드되는 파일이라 토큰 절약). ⓑ **페르소나**: 컨설턴트 14종 `<Reference_Data>`에 **priority 0** 라인(RULES 구속 + KD/KS 인용, 볼트 라인 위) — 어느 절차가 채택하든 상속. ⓒ **현장 앵커(증거 기반 최소주의)**: analyze-symptom Step 1(증상 키워드 bounded grep — L-011/R-009 증거) · troubleshooting §1 진입부(동일) · ask-consultant Step 4(사다리 순서로 답변 소싱) · deep-interview preflight(볼트 추가 — KD/KS는 기존) · create-program 인터뷰 preflight(볼트 추가 — RULES:262·KD:164 기존) · package-to-process Step 1-5 신설(KD/KS+볼트 — 사용자 E2E 볼트와 주제 정합이 최대인 절차). ③ **read-points 조문 정합** — `knowledge.md` §Read points에 신규 독자 3+페르소나 상속을 등재하고 "인터뷰 계열 한정이 의도" 문장을 "측정된 비용이 있는 곳(인터뷰=재질문 비용·진단=기록된 실패 재유도 비용)"으로 개정. `lesson.md`에 CONSULT 측 우산 역참조. ④ `interactive/DESIGN.md` 정책 트리에 1항목(설계 정본 갱신). ⑤ 버전 불변(신설 1파일이 정책이라 계수 비대상 — manifests --check 통과로 확인).
- **검증(이 세션 실측)**: 게이트 전종 exit 0 — 링크 **807/깨짐 0**(md 286→**287** = 정책 신설분) · rename · 이식 스냅샷(재핀 후 무드리프트, pin `a95eb0f`·roots 36·inventory 487 불변) · 매니페스트 5종·계수 일치(정책 비계수 확인) · smoke-mcp 155/65 · verify-engine 4.14.0. 페르소나 삽입 14/14 성공(멱등 가드 포함), CO 육안 확인 — Reference_Data 서열이 `학습층(P0) → 볼트(P1) → SPRO 캐시(P1) → 커스터마이징 캐시 → 번들` 순으로 정렬됨.
- **대안·기각**: (a) **사다리를 project-context.md 안에 전부 넣고 정책 파일 없이** — 래퍼가 매 호출 로드하는 파일에 ~100줄을 얹으면 세션 토큰 무게(D-040)가 상시 증가. 컴팩트 표(always-on ~15줄) + 상세(on-demand 정책)로 분리 채택, 기각. (b) **절차 22본 전부에 앵커** — program-to-spec·compare-programs·analyze-code·release 등은 실패 사례 증거가 없고 always-on 계약이 커버. 증거 없는 앵커는 절차 본문 무게만 늘린다, 기각(아래 유보 ⓑ). (c) **`<Reference_Data>` 없는 페르소나 12종에 블록 신설** — 구조가 이질적(analyst/stocker/writer/critic 등은 참조 섹션 자체가 없음)이라 강제 삽입은 드리프트 위험. 절차 앵커+always-on으로 커버하고 관찰 후 판단, 기각. (d) **기계 강제(PreToolUse 훅으로 RULES 미조회 시 경고)** — 3사 중립 위반(훅은 Claude 어댑터 한정) + approval-gates.md의 기존 결정("관문=문서 규약, 기계 강제는 Claude 훅 옵션 한정")과 정합하려면 별도 설계 필요. 문서 계약으로 시작하고 실패가 관측되면 훅을 재론, 기각. (e) **새 절차(knowledge-ladder.md)로 신설** — 절차 계수 22→23 + 스킬 노출 판단 유발. 규범이지 실행 절차가 아니므로 정책이 제자리, 기각.
- **정직 유보**: ⓐ **이 설계 전체가 문서 계약이다** — 어떤 층도 기계적으로 강제되지 않는다(훅 0). 에이전트가 사다리를 실제로 오르는지는 다음 실사용에서만 관측된다. ⓑ **앵커 없는 절차 6본**(program-to-spec·compare-programs·analyze-code·analyze-cbo-obj·release·vpass) — always-on 계약만으로 커버되는지 미검증. ⓒ **`<Reference_Data>` 없는 페르소나 12종**은 여전히 개별 라인이 없다(대안 c 참조) — package-to-process가 채택하는 stocker/analyst/writer는 절차 앵커(Step 1-5)로 커버했으나 다른 절차가 그 페르소나들을 채택할 때는 always-on 그물뿐이다. ⓓ **L2 신선도 임계(90d/30d)는 기존 프로토콜 값의 승계**이지 재측정이 아니다. ⓔ **볼트 실효 미측정**(D-058 ⓙ 승계) — 이 머신 config.json의 referenceLibraries 설정 여부도 여전히 미조회(사용자 런타임 상태). ⓕ **배포 반영 0** — D-058과 동일: 커밋→push→플러그인 재설치 전이며, 이 세션의 캐시본에는 이 설계가 없다. ⓖ knowledge.md의 "파일이 커지면 헤더 인덱스" 항목은 손대지 않았다 — 캡 미도입 상태 유지.
- **영향**: 신설 = `interactive/core/policies/knowledge-sourcing.md`. 수정 = `interactive/core/project-context.md`(사다리 신설 + D-058 볼트 문단 흡수·순감) · 페르소나 14본(priority 0 라인) · `analyze-symptom.md`(Step 1 선조회) · `troubleshooting.md`(§1 진입부) · `ask-consultant.md`(Step 4 소싱 서열) · `deep-interview.md`(볼트 preflight) · `create-program.md`(볼트 preflight) · `package-to-process.md`(Step 1-5 신설) · `knowledge.md`(§Read points 개정) · `lesson.md`(우산 역참조) · `interactive/DESIGN.md`(정책 트리 1항목) · `provenance/migration-map.json`(재핀) · `HANDOFF.md` · 이 항목. **불변** = 엔진·번들·vsp 무접촉 · 도구 표면 155/186 · 자산 계수 178/22/17(정책 비계수) · 플러그인 v0.4.4 · 실데이터 게이트(P2) · attended-only · unattended=sealed · ENGINE template-only · 이식 스냅샷 핀 · MIGRATION-MANIFEST 분류.

## D-060 · 2026-08-02 · CI 적색 수리(엔진 리더 probe의 dotenv 공급) + v0.4.5 배포 범프(업데이터 버전 게이트 실측)

- **맥락**: push run #62(`f7dab6e5` — D-057 체인 최초 CI)·#63(`5fb1d901` — D-058/059) **연속 실패**를 사용자가 보고. 실측: 실패 스텝은 양 런 모두 단 하나 — 신설 '마이그레이터 음성시험'(`test-migrate-runtime-dir.mjs`)이 **ubuntu(node-gates)·windows(win-migrate-gate) 양쪽**에서 red. 로그 판독: 음성 케이스 자체(⑴~⑺)는 전부 ✅였고, journal 계약을 **엔진 리더**(`engine/dist/lib/profile.js`)로 확증하는 probe 서브프로세스가 `Cannot find module 'dotenv'`로 죽었다. 원인 삼각측량: dist의 외부 require는 dotenv 하나(profile.js:78 — `./secrets`의 keyring은 함수 내 지연 require라 probe 경로 밖)인데, **dotenv는 engine `dependencies`가 아니다** — prod dep은 pino 2종뿐이고 라이브러리는 전부 devDeps(번들이 esbuild 내장이라). 로컬은 `engine/node_modules`(풀 설치)가 있어 62/62, 무설치 CI 러너는 MODULE_NOT_FOUND. 따라서 **win-migrate-gate는 신설(D-057 ③ NIT-1) 이후 CI에서 한 번도 green인 적이 없다** — D-057 ③의 "이제 CI에서 실제로 돈다"는 '돌긴 하나 red'였다(정정 — append-only 원칙대로 새 항목으로 남긴다). 이 커밋 이전 마지막 green(#61)은 이 시험이 CI에 없던 시점이다.
- **결정**: ① **시험 약화 기각** — 시험 주석이 명시한 설계 의도("dist 부재 시 skip이 아니라 **실패** — '리더로 검증했다'가 핵심 주장")는 D-057 이종 리뷰로 굳은 계약이다. ② **전체 `npm ci` 기각** — dotenv 하나 때문에 devDep 수백 개(±1분×2잡·매 push)를 깔고, `--omit=dev`는 정작 dotenv를 안 깔며(devDep 트리 소속) postinstall(patch-package)·optional native(node-rfc) 리스크만 든다. ③ **채택 = lockfile 핀 버전(`dotenv@17.3.1`)만 스크래치 설치 + `NODE_PATH` 공급** — `npm install --prefix $RUNNER_TEMP/probe-deps --ignore-scripts`(트리 재해석 0·3~5초) 후 `NODE_PATH`를 `GITHUB_ENV`로 후속 스텝에 전파. CJS require의 최종 폴백이 NODE_PATH라 probe의 `require('dotenv')`에 정확히 닿는다(ESM bare import엔 안 먹지만 이 경로는 CJS다 — 레포 밖 cwd에서 resolve+load 실증). 두 잡에 각 셸 문법(bash·pwsh)으로 동일 스텝. **실패 양식 보존**: 향후 dist가 외부 require를 늘리면 게이트가 그 모듈명으로 다시 크게 실패한다 — 조용한 우회가 아니다. ④ **v0.4.4→v0.4.5 범프** — push 직후 사용자의 `claude plugin update sapkit`이 **"already at the latest version (0.4.4)"로 no-op**(실측): 업데이터는 버전 게이트라 내용 해시를 보지 않는다. D-058/059의 "버전 불변" 판단(계수 불변 근거)은 매니페스트 정합으로는 옳았으나 **배포 전달을 막았다** — 이후 규칙: **설치본 내용이 바뀌는 커밋은 패치 범프가 배포의 일부다.**
- **검증(이 세션 실측)**: NODE_PATH 메커니즘 로컬 실증(스크래치 설치 → 레포 밖 cwd에서 `require.resolve`+load OK) · 마이그레이터 음성 **62/62** 로컬 재확인 · 매니페스트 재생성 후 `--check` OK(5종·계수 일치) · 스냅샷·links 재확인 green · **push 후 CI green은 다음 런에서 확인**(이 항목 작성 시점엔 미착지 — 결과는 HANDOFF 재개점에 기록). **집행 중 별건 사고 1건(자기 기록)**: 버전 치환에 PS 5.1 `Get-Content -Raw`/`Set-Content`를 썼다가 BOM 삽입 + CP949 오독으로 `plugin-metadata.json` 한글 주석이 깨졌다 — git checkout 복원 후 **Node 전용 스크립트**(파싱 검증 동반)로 재실행. 교훈: 이 레포의 UTF-8 무BOM 파일에 PS 텍스트 I/O를 쓰지 말 것(CLAUDE.md의 PS 인코딩 경고가 실물로 확인된 사례).
- **정직 유보**: ⓐ probe 의존 목록을 일반화하지 않았다(단일 모듈 전제) — dist의 외부 require가 늘면 워크플로 스텝도 같이 늘려야 한다. ⓑ **근본 해법은 엔진 수리다**(dist가 dotenv를 안 쓰게 하거나 dependencies로 승격) — UPDATE-RUNBOOK 경로의 별건으로 남긴다. ⓒ 사용자의 `/reload-plugins`가 보고한 "1 error during load"는 이번 세션 미조사(사용자 로컬 상태 — CI와 무관). ⓓ CI green 실측 전에 이 항목을 쓴다 — 결과가 red면 새 항목으로 잇는다.
- **영향**: 수정 = `.github/workflows/offline-gates.yml`(2잡 probe 의존성 스텝) · `interactive/plugin-metadata.json`(0.4.5) + 매니페스트 5종 재생성 · `HANDOFF.md` · 이 항목. **불변** = 시험·마이그레이터·엔진 코드 무접촉 · 자산 계수 178/22/17 · 도구 표면 155/186.

## D-061 · 2026-08-02 · CI 적색 2차 수리 — DACL 음성 케이스의 전제를 실측 분기로 (D-060 ⓓ의 후속)

- **맥락**: D-060 수리 push 후 run 재확인 — **dotenv 공급은 작동**(ubuntu node-gates green · win 잡에서 "엔진 리더가 신 세대를 고른다 ✅ COEXIST_OK ✅"), engine-tests·ps-gate·vsp-build 전부 green. 남은 적색은 win-migrate-gate **62건 중 59 PASS / 3 FAIL** — 전부 `dacl-strict` 음성 케이스("소스 DACL이 사본과 다르면 거부한다")다. 판독: 이 케이스는 dotenv 크래시에 가려 **러너에서 이번에 처음 실행**됐고, 시험의 전제 — *"`/inheritance:r`로 보호한 소스를 복사하면 사본은 부모 상속만 받아 더 느슨해진다"* — 가 러너에서 성립하지 않았다. 러너의 `fs.copyFileSync`는 보호 DACL(상속 차단 + 명시 ACE)을 **그대로 보존**해 소스·사본이 동일했고, migrator는 계약("보호가 약화된 사본이면 거부")대로 **동일 보호를 확인하고 정상 이행**했다(exit 0 · journal 동봉). 즉 **migrator 결함이 아니라 시험 전제의 환경 의존성**이다 — 로컬(이 머신)에서는 복사가 보호를 잃어 거부 분기가 관측되고, 러너에서는 관측 자체가 불가능하다.
- **결정**: 시험을 **전제 실측 분기**로 개정 — 케이스가 자신의 전제를 같은 API(`fs.copyFileSync` + icacls 대조, migrator와 독립 구현한 `aclOf`)로 먼저 재고: ⑴ 복사가 보호를 잃는 환경(로컬) → 기존 3검사(거부·사유 DACL·목적지 미생성) 그대로. ⑵ 보존하는 환경(러너) → 거부 대신 **안전 속성 자체를 확증**: 이행 성공 + **사본 자격증명 DACL이 소스 보호와 동일** + journal 존재(3검사). 어느 분기든 검사 수 3으로 시험이 침묵하지 않으며, 안전 속성("자격증명 보호가 약화된 채 복제되지 않는다")은 양쪽에서 동일하게 assert된다. 기각: (a) 러너 분기를 skip 처리 — 관측 불가를 무검증으로 바꾸는 것이라 기각(보존 확증이 가능한데 버릴 이유 없음). (b) 부모에 상속 ACE를 심어 차이를 강제 — 보호 DACL이 상속 차단이라 부모 ACE가 적용되지 않아 불안정, 기각. (c) migrator를 "환경 무관 거부"로 변경 — 보호가 보존된 이행을 거부하는 것은 계약 후퇴, 기각.
- **검증**: 로컬 재실행 **62/62 PASS**(거부 분기 실측 — "소스 DACL이 사본과 다르면 거부한다 ✅") · push 후 CI green은 다음 런에서 확인(결과는 HANDOFF).
- **정직 유보**: ⓐ 러너의 copyFileSync가 보호 DACL을 보존하는 **정확한 기전**(CopyFileW의 SD 복사 조건 · node 버전 차이 여부)은 특정하지 않았다 — 실측 분기는 기전 규명 없이도 안전하게 동작한다. ⓑ 보존 분기가 러너에서 green이 되는 것은 push 후에야 확인된다.
- **영향**: 수정 = `interactive/scripts/test-migrate-runtime-dir.mjs`(aclOf 헬퍼 + dacl-strict 분기) · `HANDOFF.md` · 이 항목. **불변** = migrator·엔진·워크플로 무접촉.

## D-062 · 2026-08-02 · 배포 온보딩·Codex 동등 v2 집행 — 방식 ④(설치 후 재작성) · 훅 기본 미설치 · 서버 게이트 수리(engine 4.14.1) · v0.5.0

- **맥락**: 설계 v2(`docs/reference/designs/2026-08-02-claude-onboarding-codex-parity-no-engine.md`) §13 P0~P4를 당일 집행. 실행 구조 = 메인 오케스트레이션 + 모델 지정 서브에이전트 8기(파일 비중첩 분할: P0 probe sonnet · P1 opus 2 · P2 opus/sonnet · P3 sonnet/opus · 엔진 수리 opus · 문서 정합 sonnet), 판정·문서 계약·게이트·커밋은 메인 전용.
- **결정**:
  - ① **Codex bundled MCP = 방식 ④ 채택 — §6-2의 세 방식 전부 실측 기각·"모두 불가 시 출시 중단+npm 폴백" 조항 supersede.** P0 clean-home probe(0.146.0): Codex는 wrapper 내부 command/args/env를 **일절 치환·재기준화하지 않고**(상대경로는 세션 cwd 기준 → 기동 실패, `${…ROOT}`류 변수 전무), cwd는 사용자 프로젝트로 보존, env는 그대로 전달, 캐시 경로는 `<CODEX_HOME>/plugins/cache/<마켓>/<플러그인>/<버전>/`으로 결정적. 채택 형태 = 커밋 생성물 wrapper(`adapters/codex/.mcp.json`)에 `{{SAPKIT_PLUGIN_ROOT}}` 토큰 + 신설 `scripts/codex-wire-mcp.mjs`(status/apply·멱등·파일시스템 전용)가 설치 후 캐시 절대경로로 재작성. E2E 실측 = 임시 CODEX_HOME에서 marketplace add(로컬) → plugin add → wire apply → `codex mcp list` 등재 → 서버 기동 tools/list 65(readonly)·cwd 보존. 토큰 미배선 상태는 `required:false`라 스킬·세션 생존이 정상 경로(setup·doctor가 안내). §14-3 1번("Codex MCP가 절대 캐시경로를 요구")의 독해: 방식 ④에서 절대경로는 wrapper에 물리적으로 들어가되 **사람이 아니라 스크립트가 쓴다** — 그 조건의 정신(§2-1: 사용자에게 캐시 절대경로 탐색·복사를 시키지 않는다)은 충족되며, 이 독해를 판정 기준으로 확정한다(v0.5.0 독립 리뷰 MINOR 5 반영).
  - ② **Codex 서버 id `sap` 유지**: 전역 `[mcp_servers.sap]`는 bundled를 **조용히 완전히 가린다**(동시 기동·오류 없음 — 실측). §14-3 "동시 기동" 위반이 아니므로 id 개명(네임스페이스 전면 교체) 대신 doctor ⑦ 그림자 탐지 + 사용자 확인 후 제거 안내로 완화.
  - ③ **실데이터 2종 Codex 기본 = `disabled_tools` 하드 차단 유지**: per-tool `approval_mode`는 **사용자 config.toml 전용 — 플러그인이 선언·배포할 수 없다**(0.146.0 스키마 실측)라 §7-3 1번 전제가 불성립. 0.146.0 plugin-scoped 경로의 `codex exec`는 기본·prompt 모두 fail-closed(자동 취소) 실측이나, TUI 미실측 + 구판(0.144.1) 전역 경로 fail-open 이력으로 하드 차단 기본 유지. plugin enable/disable 명령 부재 실측(add/list/marketplace/remove뿐) → `toggle-plugin.mjs` 존치(§12-2 ④ 조건 미충족).
  - ④ **훅 6종 = 기본 미설치 + 스위치 보존 집행 — §7-5 supersede 4건**: ⑴ HANDOFF §8(불변 규칙 4)의 "훅 유지" → "훅 = 선택 기능(기본 미설치·스위치 보존)" ⑵ D-043③ 중 배포 기본 훅 배선 부분(템플릿 2종 제외·Codex 하드차단·서버 바닥선은 유지) ⑶ D-049의 offline-code-analysis 기본 배선 → 선택 기능화 ⑷ D-046②가 이연한 "동봉-미등록 훅 2종 등록 여부" → 전 훅 기본 미등록·스위치 보존으로 종결. setup Step 4 자동 설치 제거, 선택 기능 문서 신설(`adapters/claude/hooks/README.md`), 기존 배선은 setup 재실행 시 1회 질문(유지도 정상).
  - ⑤ **BLOCKER-1 — 서버 tier 게이트가 전 transport에서 미배선이었고, 당일 엔진 수리(4.14.1)로 봉쇄**: 신설 conformance가 발견 — `guardTool()`이 어떤 배포 transport도 쓰지 않는 등록 경로(BaseHandlerGroup)에만 걸려, stdio에서 QA/PRD/tier-미해석 write·실행이 SAP로 디스패치됐다(가짜 호스트 실측). 훅이 유일 실효 방어였으므로 "훅 기본 미설치"는 이 수리 없이는 §14-3 위반. 설계 §7-2 지시("런타임을 수리한 뒤 출시")대로 `BaseMcpServer.registerHandlers`의 wrappedHandler 머리에 guardTool 배선(연결 전 거부·기존 분류 재사용·신규 정책 0). jest 729/0(신규 9·역검증 red 확인), `conformance-server-gates.mjs` 22단언 = PASS 21·GAP 1·FAIL 0, DEV 통과(A5) 무회귀, smoke 155/65 불변.
  - ⑥ **BLOCKER-2 기록 — blocklist env 노브의 유효 경로는 프로파일 sap.env뿐**: 기동 시 `applyProfile()`이 `MCP_BLOCKLIST_PROFILE`·`MCP_BLOCKLIST_EXTEND`·`MCP_ALLOW_TABLE`을 process.env에서 지우고 sap.env 값만 재주입 — 셸 export·MCP env 블록 값은 조용히 무시된다(실측·conformance B2p GAP로 박제). 수리는 별건 백로그(엔진 UPDATE-RUNBOOK 경로), 이번엔 문서 정직화(설정 위치 = sap.env 안 키). 서버 지원 프로파일 = minimal/standard(기본)/strict/off, 그 외 standard 폴백 — 훅의 custom은 서버에 없음(재확인). **소유자 머신 후속**: D-043 노브가 sap.env 밖에 설정돼 있다면 현재 무효일 수 있다 — 프로파일 파일 확인 필요.
  - ⑦ **toolSurface 도입**: `.mcp.json`류 고정 `--exposition` 인자 제거(생성물화), 런처가 프로젝트 `.sapkit/config.json`의 `toolSurface`로 결정 — readonly(기본) / development는 활성 프로파일 `SAP_TIER=DEV`일 때만 `readonly,high`, QA·PRD·미해석·오타·부재는 전부 readonly fail-closed(stderr 1회 고지). 명시 CLI 인자는 검증 없이 우선(기존 수동 등록 경로 호환). launcher는 적합성 진리표 소비자로 등재(tool-surface 축 5케이스 신설·assert 230). **기존 사용자 영향**: toolSurface 미설정 프로젝트는 업데이트 후 write 도구가 축소된다(155→65) — 의도된 안전 축소, 릴리스 노트·setup repair가 development 선택 절차 안내.
  - ⑧ **marketplace version 중복 = 유지**(§11-1 실측 종결): `claude plugin validate` 플러그인·마켓 양쪽 PASS(경고는 `_generated` 무시 고지뿐), 중복은 생성기+`--check`가 동기화 관리 — 제거 이득 0·스키마 위험만.
  - ⑨ **업데이트 UX 실측(§11-2 종결)**: Codex 재`add` = **완전 교체**(0.5.0 캐시 신설 + 0.4.5 구캐시 제거 실측 — 잔존 없음) · `marketplace upgrade`는 Git 마켓 전용(로컬 참조형 마켓은 "not configured as a Git marketplace" — 소스가 항상 최신이라 불필요) · 업데이트 후 새 캐시는 TOKEN_PENDING → wire apply 1회로 재배선(멱등 실측). **v0.4.5→v0.5.0 범프**(설치본 내용 변경 = 범프가 배포의 일부, D-060 ④).
- **검증(전부 당일 실측)**: 신설 시험 = launch-toolsurface **53/53** · setup-state **121/121** · codex-wire **51/51** · doctor **43/43** · server-gates **22(PASS 21·GAP 1)** · hook-switch **13/13**. 기존 = 적합성 러너 assert 230/0 · rename 게이트 음성 16/16 · smoke 155/65 불변 · 매니페스트 7종 `--check` 0 · engine jest **729/0**. 수리 = test-smoke-mcp CRLF 오탐 2건(`\n`→`\r?\n`, 20/20 복귀 — D-057 유보 ⑹의 "18/20 선행 기저" 원인 규명·종결). CI 등재 = conformance-server-gates·test-hook-switch·setup-state·launch-toolsurface·codex-wire(node-gates), test-doctor(win-migrate-gate — .cmd 스텁이라 win 전용). **push 후 CI green은 다음 런에서 확인**(D-060 교훈 — 로컬 green만으로 CI green을 주장하지 않는다).
- **정직 유보**: ⓐ Codex TUI approval 흐름·IDE/app 시나리오 미실측(§14-2 RC 항목으로 잔존) ⓑ compatibility.json codex의 minimumSupported/lastVerified는 RC 통과 후에만 채움(지금 doctor는 WARN(미검증)이 정상) ⓒ `codex exec` 1턴 도구 가시성 레이스 실측 — RC 시험은 2턴 확인으로 설계할 것 ⓓ B2p(env 노브) GAP 유지 — 엔진 수리 별건 ⓔ 이 레포 자체도 reload 후 65도구가 된다(toolSurface 미설정) — write 작업 재개 전 `.sapkit/config.json`에 development 선택 필요 ⓕ 새-컨텍스트 독립 리뷰는 커밋 후 최종 diff 대상으로 수행(결과는 HANDOFF).
- **영향**: 신설 = setup-state·codex-wire-mcp·conformance-server-gates·test-hook-switch + 각 시험 4본 · `adapters/claude/hooks/README.md` · codex wrapper 생성물. 수정 = launch.cjs(toolSurface) · gen-plugin-manifests(7종) · doctor(capability 9검사) · compatibility.json(codex capability) · setup.md(§8-1 흐름) · codex/AG README · engine 4.14.0→**4.14.1**(BaseMcpServer 가드 배선) + 번들 재핀 · offline-gates.yml · rename 게이트 등재(ZONE_B 2·ZONE_C 1·ALLOWLIST 1) · **v0.5.0**. 불변 = 계수 178/22/17 · 실데이터 2종 배포 기본(Claude 템플릿 제외·Codex 하드차단) · `engine/` 소스 유지(§10) · 트랙 A 무접촉.

## D-063 · 2026-08-02 · 실사용자 제보 3건 판정 — ①은 실측 기각, ②③ 수리(launch 진단 · engine 4.14.3) · v0.5.1

- **맥락**: 다른 프로젝트에서 sapkit 0.4.4를 쓰는 사용자가 이슈 3건을 제보했다(요지: "쓰기가 원천 불가인데 그 사실이 드러나지 않는다"). 제보는 원인 진단까지 담고 있었고, 그 진단을 그대로 반영하면 잘못된 방향으로 고치게 되므로 **레포 실물 대조와 실측을 먼저** 했다.
- **결정**:
  - ① **이슈 1(쓰기 도구 미노출 — "`--exposition`에 `low` 누락이 원인") = 기각.** 제보와 같은 0.4.4 배포 캐시를 같은 인자로 직접 기동해 `tools/list`를 실측: `readonly`=74(write 0) · **`readonly,high`(0.4.4 배포 기본값)=186(write 79)** · `readonly,high,low`=311(write 141). 쓰기 핸들러는 `high` 그룹에 있고(`HighLevelHandlersGroup`), `low`는 `*Low` 저수준 변종을 더할 뿐이라 제보대로 고치면 도구가 311개로 폭증하면서 원인은 그대로 남는다. tier 게이트도 원인이 아니다 — `guardTool`은 목록을 거르지 않고 호출 시점에 throw하며 DEV는 무조건 통과. **레포 고정 스냅샷(mcp-surface.json)도 default 155 중 write 62로 같은 사실을 박제하고 있다.** → 엔진·인자 변경 없음.
  - ② **다만 제보가 겨냥한 상태는 v0.5.0부터 전 사용자 기본값이 된다**(D-062 ⑦ toolSurface — 미설정 프로젝트는 readonly). 즉 이 제보는 "지금 고쳐라"가 아니라 **릴리스 노트·안내의 우선순위 근거**로 읽는다. 제보자가 요청한 "쓰기 절차 스킬의 도구 선검사"는 채택 가치가 있으나 이번 범위 밖(백로그).
  - ③ **이슈 2(alias 불일치의 오류가 원인을 가린다) = 수리.** 인과는 실물이다 — 포인터만 프로젝트를 따라 이동하고 프로필 실체는 홈에 남아, 어긋나면 `MCP_ENV_PATH`가 안 잡히고 번들이 inspection-only로 떨어져 모든 호출이 `Basic authentication requires SAP_CLIENT to be provided`로 실패한다. 기존 `PROFILE_NOT_FOUND` 경고는 이름만 알렸다 → **실재 alias 목록 + 조치 위치 + "SAP_CLIENT는 헛다리"** 명시를 더했다(`launch.cjs`, 해석 로직 무접촉·readdir는 try/catch). 없는 alias 재현으로 실측.
  - ④ **이슈 3(ReloadProfile이 복구하지 못한다) = 수리, 단 "진짜 복구"는 불가로 판정.** 연결 파라미터가 없으면 launcher가 mock broker를 만들어 `new StdioServer(handlersRegistry, broker)`에 넘기고 프로세스 수명 동안 교체 경로가 없다 → in-process 복구는 아키텍처 변경이라 범위 밖. 제보자의 대안(재시작 필요를 명시)을 채택해 `restartRequired`+`note`를 반환한다(engine 4.14.2).
  - ⑤ **그런데 ④만으로는 실효가 0이었고 E2E가 그것을 잡았다 → 4.14.3이 진짜 뿌리.** `BaseMcpServer`의 wrappedHandler는 **전 도구**에 대해 `getConnection()`을 먼저 부르는데, 프로필이 틀린 상태에서 던지는 예외가 바로 그 인증 오류다 — 즉 **고쳐진 프로필을 읽어 들이라고 만든 도구가 핸들러 실행 전에 죽었고**, 4.14.2의 새 필드는 사용자에게 닿지 않았다. 제보자가 관찰한 "같은 오류 반복"의 실제 기전이다. ReloadProfile은 `context.connection`을 전혀 읽지 않으므로 이 도구에 한해 연결 열기를 건너뛴다(readonlyGuard가 같은 이유로 이미 둔 예외의 나머지 절반).
  - ⑥ **번들 반영 함정 박제**: `npm run bundle`의 엔트리는 `dist/server/launcher.js`(tsc 산출물)이라 `npm run build` 없이는 소스 변경이 번들에 들어가지 않는다. 4.14.2가 이 함정에 빠졌고 **jest는 소스를 보므로 green이었다.** UPDATE-RUNBOOK 절차 1을 `npm run build:bundle`로 고치고 "번들 grep이 가장 싼 검증"을 명문화했다.
- **검증**: E2E로 제보 시나리오 재현(없는 alias로 기동 → 서버 살아있는 동안 포인터 수정 → ReloadProfile) — **수리 전 인증 오류 / 수리 후 `ok:true · alias:IDES-DEV · restartRequired:true · note` 전문**. jest 729→**733 green/0 fail**(신규 4: 핸들러 양방향 2 + 연결 0회/1회 2, 기존 "DEV 전 도구 통과"의 연결 계수 −1 갱신 = 그 단언이 변경을 실제로 잡음). 게이트 전종 exit 0(스냅샷 재핀·links 817/0·rename·적합성 230·server-gates·smoke 155/65 불변·매니페스트 7종·verify-engine·provenance).
- **정직 유보**: ⓐ **제보자 환경에서 쓰기 도구가 실제로 안 보였다는 증상 자체는 재현하지 못했다** — 0.4.4는 이 머신에서 write 79개를 정상 노출한다. 그쪽 세션의 실제 기동 인자를 확인하지 않으면 원인 미상으로 남는다(관찰 불완전 가능성 포함). ⓑ in-process broker 교체 불가는 **코드 구조 판독**으로 결론냈다 — 교체 API를 신설하는 설계는 검토하지 않았다. ⓒ 제보자 부수 관찰(stderr 로그가 프로젝트/홈 두 곳·타임스탬프 부재)은 미수리 — 이 레포 `.sc4sap/state/mcp-stderr.log`도 07-12에 멈춰 있어 재현된다. ⓓ push 후 CI green은 다음 런에서 확인.
- **영향**: 수정 = `interactive/server/launch.cjs`(진단) · `engine/src/handlers/system/readonly/handleReloadProfile.ts` · `engine/src/server/launcher.ts` · `engine/src/server/BaseMcpServer.ts` · 시험 2본 · UPDATE-RUNBOOK · 번들 재핀(4.14.1→**4.14.3**) · **v0.5.1**. 불변 = 도구 표면 155/65 · 계수 178/22/17 · 연결된 서버의 ReloadProfile 출력(불필요한 세션 열기만 사라짐) · 트랙 A 무접촉.

## D-064 · 2026-08-03 · 실사용 교훈 승격 2차 — 4프로젝트 대조 · 엔진 백로그 13 등재(7건) + RAP 함정 지식 신설 · v0.5.2

- **맥락**: 사용자 요청 — 실사용 4곳(`JNC-DashBoard`·`ZUNIVAT_RAP`·`ZUNIVAT-MODI`·`ZUNIWTH`)의 `.sc4sap/` 교훈층(LESSONS·RULES)에 제품 반영분이 있는지 대조. D-058(1차)은 JNC 2곳만 소비했고 승격 표시를 원본에 남기지 않아(유보 ⓕ) 재대조가 전제였다. 대조 결과: **JNC-DashBoard는 대부분 반영 완료**(troubleshooting §8·정책 2본 실측 — 잔여는 묶음 3 그대로), **나머지 3곳(합계 L 36·R 36)은 첫 대조**. 가장 무거운 발견 2건 — ⑴ 교훈층에 **엔진층 결함 후보 7건**이 verified 상태로 축적돼 있는데 `UPSTREAM-FIX-HANDOFF` Known-remaining·HANDOFF §6 어디에도 없었다. ⑵ 제품이 RAP 도구군(Behavior/ServiceDefinition/ServiceBinding/MDE 계열)을 배포하면서 **RAP 함정 지식이 0**이었다 — `rap-eml.md`(549줄)는 문법 레퍼런스고, `use etag`·`facet`·`Edm.Boolean`·`IWBEP` 레포 grep 전부 0건. ZUNIVAT_RAP에서 그 공백의 실비용이 실측돼 있다(캐시를 모르고 멀쩡한 바인딩을 삭제·재생성, A2X URL을 보고 어노테이션 부재 오진 등 판정 3연속 오류).
- **결정**: 사용자 지정 범위 = **버그 등재 + RAP 반영**(전량 승격 아님). ① **HANDOFF §6에 엔진 백로그 13 신설** — 7건을 등재만 하고 전건 "판정 대기"로 명시(원 기록의 verified를 신뢰해 옮겼을 뿐 이 세션 재현 0건 · 판정→기각/수리는 UPDATE-RUNBOOK 별건 — D-058 유보 ⓓ의 "문서 우회와 수리는 별건" 원칙 + D-063 선례(제보 3건 중 ① 실측 기각). 판정 최우선 = RuntimeRunClassWithProfiling 스테일 로드(잘못된 쓰기 실행이 승인 절차를 사실상 우회 — P3 안전 모델 직결). ② **`core/knowledge/abap/conventions/rap-odata-rules.md` 신설**(신규 sapkit-native 파일 · 지식 178→179): ZUNIVAT_RAP R 17건에서 D-058 기준 ⓐ(일반 참만 — `T000-CCCATEGORY='C'` 메커니즘은 일반이라 수록, "이 시스템 클라이언트 700이 C" 류 시스템층은 제외)·ⓑ(도구 표면 함정은 지식 파일이 아니라 백로그로 — 지식 파일은 SAP 일반 사실만)를 적용해 BDEF 작성(마스터 조합·투영 etag 미상속·트리거 제약·additional save 후크 제한)·CDS 산물(SRVD 주석·DDLX facet 위치·변환 exit)·OData 표면(Edm.Boolean 도메인 매핑·백엔드 캐시 진단 순서·srvd/srvd_a2x 이중 저장소·계약별 표면차)·온프레미스 V4 발행(ADT 전용 차단 vs `/IWFND/V4_ADMIN` 정공법, Note 3101976)을 수록. 실측 기반 방법론 경고 2건 포함(부재 표본으로 금지 증명 불가 · "관측 도구가 맞는가"를 소거 후보에 넣을 것). ③ **배선(D-058 ⑤ — 호출 직전 문서 기준)**: `create-object.md` Mandatory Rule Reads에 RAP/OData 항목(modify-object는 이 목록을 명시 승계하므로 자동 커버) + `analyze-code.md` 규칙 표 1행. ④ **v0.5.2 범프**(신규 자산 1 — D-056 선례: 파일 신설은 범프, D-058 선례: 기존 보강만이면 유지).
- **검증(이 세션 실측)**: 게이트 9종 exit 0 — 이식 스냅샷 **재핀 후 통과**(conventions tree 20→21, pin·roots 36·inventory 487 불변 = 원본 무접촉 · 이 머신은 원본 보유 머신이라 재핀 가능) · links **821/0**(289 md) · rename · conformance-runtime-dir · smoke **155/65 불변** · conformance-server-gates · verify-engine **4.14.3 불변** · engine provenance · manifests 7종·자산 수 일치. doctor: FAIL 1 = Antigravity 설치 1.1.1 ≠ 고정 1.1.4 — **이 변경과 무관한 기존 로컬 상태**(compatibility 재검증 별건), WARN = 캐시 0.5.1 vs 레포 0.5.2(재설치 전 정상).
- **대안·기각**: (a) RAP 함정을 `rap-eml.md`에 병합 — 이식 트리(`reference/` 31파일) 내부 수정 + 문법서에 함정 편 혼입으로 정체성이 섞인다, 신규 파일 분리 채택. (b) 도구 함정(패치 소실·RunUnitTest 무결과 등)을 지식 파일에 수록 — 기준 ⓑ 위반(엔진을 고치면 사라질 내용이 SAP 지식으로 박제됨), 백로그로만. (c) troubleshooting §8 확장·ZUNIWTH ABAP 작법층(CURR 100배 등)·묶음 3 동시 처리 — 사용자가 범위를 "버그 등재 + RAP"로 지정, 다음 후보로 유보. (d) UPSTREAM-FIX-HANDOFF Known-remaining에 직접 등재 — 그 절은 "reference HANDOFF §6 대조로 확정된" 결함 목록이라 미판정 제보를 섞으면 성격이 흐려진다, HANDOFF §6 백로그(판정 대기 명시)로.
- **정직 유보**: ⓐ **백로그 13은 재현 0건** — 전부 원 프로젝트 기록(2026-07-27~31, S/4 757 계통)의 verified 문구를 신뢰한 이전이다. 특히 ②(RunUnitTest)는 4.13.1/4.13.11의 IDES 라이브 green 이력과 상충하므로 시스템 조건 분리가 판정 쟁점이다. ⓑ **RAP 지식의 실효 미측정** — 로드 경로에 올렸다는 것이지 에이전트가 함정을 실제로 피한다는 증거가 아니다(D-058 ⓗ 동일). 첫 RAP 실사용이 시험대. ⓒ **승격 표시를 원본 프로젝트에 남기지 않았다**(D-058 ⓕ 동일 — 읽기 전용 원칙 유지). 이 D-064가 대조 기록이므로 다음 대조는 여기서 시작하면 된다. ⓓ **미승격 잔여를 명시한다**: ZUNIWTH ABAP 작법층(CURR 100배·EXCEPTIONS 트랩·xlsx·CUA/ALV — R-013 ①은 wave24 검증 대기) · 묶음 3 · ZUNIVAT-MODI 소소분(RAWSTRING NOT NULL·CheckSyntax source_code 패턴·abapGit zip 전체 상태) · troubleshooting §8 도구 함정 확장. ⓔ **배포 반영 0** — push + 재설치 전이며 이 세션의 캐시본(0.5.1)에는 이 지식이 없다. ⓕ 독립 리뷰 미수행.
- **영향**: 신설 = `interactive/core/knowledge/abap/conventions/rap-odata-rules.md`. 수정 = `HANDOFF.md`(§6 백로그 13 + 재개점) · `interactive/core/procedures/create-object.md`(RAP 규칙 read 1항) · `interactive/core/procedures/analyze-code.md`(표 1행) · `interactive/plugin-metadata.json`(v0.5.2) · 생성물 7종 · `provenance/migration-map.json`(재핀) · 이 항목. **불변** = 엔진·번들 무접촉(4.14.3) · 도구 표면 155/65 · vsp 무접촉 · 실데이터 게이트(P2) · attended-only · unattended=sealed · ENGINE template-only · 이식 pin · MIGRATION-MANIFEST 분류 · 사용자 프로젝트 무접촉(읽기 전용).

## D-065 · 2026-08-03 · 실사용 v0.5.1 제보 3건 판정 — ②수리(안내문 경로) · ①문서 반영+백로그 · ③기각·재분류(도구는 실재, 이정표가 부재)

- **맥락**: `ZUNIVAT_RAP\output\escalations\sapkit-v0.5.1-feedback.md` — v0.3.9→v0.5.1 업그레이드 직후 세션 1회 전손 보고(쓰기 도구 전부 소실 → 가설 3회 실패 → BIL 수리 착수 불가). D-063 원칙 그대로 **제보 진단을 그대로 반영하지 않고 실물 대조 먼저** — 그 판단이 이번에도 셋 중 하나(③)를 뒤집었다. 부수 실증: 같은 원인으로 소유자 머신의 **전 프로젝트가 업그레이드 후 일제히 74도구**(연결된 readonly = 65+연결시 read 9)가 됐고, 이 판정 세션 자체도 74도구로 돌고 있었다.
- **판정**: **① toolSurface 조용한 잠금 = 증상 사실, 기본값은 의도 설계, 공백 3건 실재.** readonly 기본은 D-062가 명문으로 예견·선택한 것("조용한 write 유지보다 안전한 축소를 택한다" — 설계 §7-1). 실재하는 공백 = ⓐ 기존 프로젝트 이관 부재(설문은 setup Step 3 안에만 있어 업그레이드 사용자는 질문 자체를 못 받음) ⓑ 경고가 stderr 전용(에이전트 불가시 — 제보자가 "도구 목록에 없다" 하나로 설치 파손·권한·tier와 구분 불가) ⓒ troubleshooting에 toolSurface 항목 부재(§4는 tier만). 처방: ⓒ는 이번에 반영(§1 실패표 1행 + §4 *Tool surface* 절 신설 — tier 가드와의 감별법 명시), ⓐⓑ는 **플러그인 백로그**(§6 말미 신설 — 자동 이관은 D-062 원칙과 긴장 관계라 별도 D-결정 필요). 제보 각주의 "D-063 ① 재검토" 제안은 **불성립** — 그 제보자는 0.4.4였고 toolSurface는 v0.5.0 신설이라 시점이 안 맞는다(D-063이 "미래에는 맞는 말"로 이미 예견, 이번 제보가 그 미래의 첫 실증). **② TOOLSURFACE_DEFAULT 안내문 오지시 = 사실, 수리.** `launch.cjs:331`이 `<project>/.sapkit/config.json`을 하드코딩하는데 `readToolSurface`(:223)는 selectedDir가 있으면 그 세대만 읽는다 — 레거시 `.sc4sap` 프로젝트가 안내를 따르면 아무 효과가 없는 죽은 지시. 수리 = 지시 대상을 `surface.file`(키만 없는 기존 config) > `selectedDir/config.json`(선택된 세대) > 양쪽 후보 병기(세대 미해석) 순으로 렌더. 제보의 부속 주장 "안내를 따르면 `.sapkit/` 생성으로 세대가 뒤집힐 위험"은 **과잉 우려로 판정** — `candidateFrom`(:145)은 `active-profile.txt`/`sap.env`만 보고 config.json은 세대 판정에 관여하지 않는다. **③ BIL 구현부 read-back 부재 = 기각, 발견가능성 결함으로 재분류.** 판독 도구는 실재한다 — `GetLocalTypes`가 implementations include(CCIMP)를 읽는다(설명문 명시). 3중 확인: 소스 핸들러 존재+엔진 편입 커밋 이후 무수정(파일 이력 1커밋) · 현행 번들 포함(grep 13) · 기본 155 표면 등재(`mcp-surface.json`) — 제보자가 v0.3.9로 일하던 내내 사용 가능했다. 제보자가 시험한 직관적 이름 6종이 전부 빈 껍데기/500/무결과를 주면서 정답을 안내하지 않은 것이 실체(제보문 스스로 "GetLocalTestClass·GetLocalDefinitions 패턴이 이미 있다"고 쓰고도 세 번째 형제를 못 봄 — 이름 함정의 강도를 방증). 처방 = troubleshooting §8 이정표 항목(이번 반영) + 엔진 백로그 13-8(도구 설명문 역참조·`GetInclude` CCIMP 500 정직화·`GrepObjects` main-only 명시 — 재번들 동반 별건).
- **검증(이 세션 실측)**: `test-launch-toolsurface.mjs` **58/58**(신규 단언 5 — 레거시 세대 지시·`.sapkit` 미지시·기존 config 파일 지시·세대 미해석 양쪽 병기) · 게이트 전종 exit 0(이식 스냅샷 재핀 — procedures tree 내 troubleshooting.md 편집분 · links · rename · 적합성 · smoke 155/65 불변 · server-gates · verify-engine 4.14.3 불변 · provenance · manifests).
- **대안·기각**: (a) 안내문에 항상 양쪽 세대 경로 병기 — 세대가 확정된 프로젝트에 오답 후보를 남긴다, 세대 미해석일 때만 병기로 한정. (b) ①ⓐ 자동 이관을 이번에 집행 — "업그레이드가 조용히 잠근 것"을 "업그레이드가 조용히 여는 것"으로 뒤집는 셈이라 D-062 원칙과 정면 긴장, 설계 검토 없이 불가, 백로그. (c) ③ 엔진 설명문 수리 동시 집행 — 도구 표면 문자열 변경 = 재번들·smoke 스냅샷 갱신 동반, UPDATE-RUNBOOK 경로 별건으로 분리.
- **정직 유보**: ⓐ **`GetLocalTypes`의 실동작은 미실측** — 존재·표면·설명문·이력 확인까지다. 제보자 시스템의 BIL 대상 read-back 성공은 회신 시 실측을 요청할 것. ⓑ ①ⓐⓑ 미해결 상태로 다음 업그레이드 사용자도 같은 함정을 밟는다 — 회신·릴리스 노트가 유일한 완화. ⓒ 이 세션에서 ENGINE 잔재 훅(`tdd-guard.py`)이 launch.cjs Edit에 ask를 걸어 수리 흐름이 한 번 끊겼다 — 제거 편집은 분류기가 차단(가드레일 자가 해제 방지 — 올바른 차단)해 사용자 손에 넘겼다, 별건. ⓓ 버전 v0.5.2 유지 — 미배포 누적분이라 범프 불요(설치본 0.5.1 대비 업데이트 게이트는 충족, D-060). ⓔ 제보 회신은 미발송 — ③의 "GetLocalTypes를 쓰라" + ①의 열쇠 절차가 회신 골자.
- **영향**: 수정 = `interactive/server/launch.cjs`(안내 target 렌더) · `interactive/scripts/test-launch-toolsurface.mjs`(+5 단언) · `interactive/core/procedures/troubleshooting.md`(§1 표 1행 · §4 Tool surface 절 · §8 이정표 항목) · `HANDOFF.md`(백로그 13-8 · 플러그인 백로그 신설 · 재개점) · `provenance/migration-map.json`(재핀) · 이 항목. **불변** = 엔진·번들 무접촉(4.14.3) · 도구 표면 155/65 · 자산 계수(지식 179) · v0.5.2 · 실데이터 게이트 · attended-only · 사용자 프로젝트 무접촉(제보 파일은 읽기만).

## D-066 · 2026-08-04 · execution_owner 발동 구조 수리 — 결정론 해석·기본 위임(Claude)·디스패치 의무화 + 리뷰어 소유권 정합 (v0.5.3)

- **맥락**: 사용자 실사용 제보 "여러 프로젝트에서 개발착수 때 서브에이전트 호출이 전혀 없다 — 메인 컨텍스트 조기 고갈". 실사로 소거: 설치본은 0.5.2 단일 캐시(전 프로젝트 공유)이고 D-051 배선(Step 1b·sap-worker) 실재 — 버전·파일 부재가 아니다. 원인은 확정이 아니라 유력 가설 3겹(발동 퍼널 미관측 — Codex 검토 지적): ⑴ Step 1b 자가해석 탈출구("a value you resolved yourself without asking is auto") + 모델의 자기실행 중력 → 무표시·무고지 main ⑵ owner가 delegated로 풀려도 Phase 4는 "may run"(비강제)이고 스폰 문법이 절차 밖(README 링크 — 라이브에서 링크 추종이 안 일어남) ⑶ resume이 Phase 0–3.5를 우회해 owner 미해석. 보증 등급표("Procedural — the model may skip or misapply it")·D-052 ⓒ(문서 지시 발동률 미검증)가 예고한 실패 모드의 첫 실측. 설계 = 초안 v1 → **Codex(gpt-5.6-sol·reasoning=max·read-only) 교차 검토 "조건부 OK"(BLOCKING 6·SHOULD-FIX 5·NIT 3)** → 전건 원문 대조(반증 0) 후 v2 반영(`docs/reference/designs/2026-08-04-execution-owner-activation.md`). 검토가 잡은 v1 결함: 원인 확정 과잉 · P2/P4 "기계 차단" 과장(실제는 MCP 4이름 — vsp query 셸 경로는 기계 밖) · config "README 1줄" 오판(setup-state CONFIG_KEYS allowlist 정합 필요 실측) · 고지 후 같은 턴 스폰이면 번복 불가 · **리뷰어 계약의 실재 모순 발굴**(sap-reviewer.md·review-checklist.md가 "worker가 request 준비·result 기록" ↔ 정본 development-loop은 main 전용). 지배 제약(사용자 명시) = **더 무거워지지 않을 것 — 기능만 잘 되게**.
- **결정**: ① **Full(create-program) 소유자 해석 결정론화** — explicit(사용자 명시) > default(**워커를 무개입 호출 가능한 어댑터 = delegated**(Claude, 동봉 `sapkit:sap-worker`) / 수동 새 세션 어댑터 = main(Codex·AG)). 판정 기준은 capability(지금 호출 가능한가)이지 파일 존재가 아니다. 별도 질문 삭제 — 해석 결과를 기존 Phase 3.5 Step 1(mode) 프롬프트에 1줄 편승, 같은 응답에서 번복(explicit 기록), **응답 전 디스패치 금지**. owner-`auto`는 Full에서 값·출처 양쪽 소멸(Standard/Minimal의 요청값으로만 존속 — development-loop 개정). resume: persisted owner 존중(재계산 금지), owner 없는 구 state는 재개 시 1회 해석·고지·기록. ② **delegated면 Phase 4 MUST dispatch** — 메인 대리 구현은 계약 위반. 실행체 인라인 명명("README 가서 읽어야 아는" 구조 제거 — 기동 문법 정본은 어댑터 README 유지, 코어 중복 금지). 기동 실패 fail-closed: default→main 폴백+고지+`effective_owner` 기록 / explicit→침묵 폴백 금지·중단·지시 대기. 시작 후 번복 = 취소가 아니라 중단+실상태(PROVISIONAL_WRITE 포함) 보존·보고. ③ **Phase 6 리뷰어 동일 수리** — 실행체 명명(`sapkit:sap-reviewer`/새 세션) + "main이 체크리스트를 직접 수행 = fresh reviewer context 아님 = 게이트 미충족" 명문(v1의 "자기 리뷰" 표현은 delegated 런에서 부정확 — 교정) + 컨트롤 아티팩트 소유 모순 교정(worker→main, 수정 적용 주체는 "implementation owner"로 중립화) + sc4sap-lite 잔재 개명. ④ **경계 정밀화** — 기계 차단의 정확 범위 명문(MCP 4이름 한정), sap-worker 절차 경계 3→4(셸 `vsp query` 금지 = P2 main 전용), transport 등록(Create*의 transport 인자)=P3 워커 몫 / 라이프사이클(생성·패키지 할당·릴리스·임포트)=main 확정. ⑤ **config 슬롯 이연** — setup 정합 비용(CONFIG_KEYS·정본 필드 표·테스트)이 지배 제약과 충돌. 재개봉 트리거 = "매 런 main 지정" 마찰 실관찰(D-051 (c) 재검토 조건 승계). ⑥ **선행 canary(코드와 별개, 사용자 실사용)** — 첫 Full 런에서 explicit delegated 1회: 가설 판별(선택 실패 vs 디스패치 실패) + D-051 ⓐ 조건부 종결(**비허용 도구 호출이 실제 발생한 런에서만** 프롬프트 라우팅 확인 — permissions-template 병합 환경에선 P3가 원래 무프롬프트) + D-040 증분 측정(main 소비·전체 토큰·wall time·프롬프트 수·spawn 성공률). Claude README E2E 체크리스트를 위임 ①~⑤ 단계로 분해해 실패를 단계 귀속 가능하게 했다.
- **대안·기각**: (a) 문구 강화만("MUST display") — 같은 Procedural 등급 미세조정, 재발. (b) 훅 기계 강제 — 훅 0개 기본(안전 정본=서버 게이트) 위반 + 3사 격차 확대 + 무게 증가. (c) setup 질문 추가 — 설치 부담 증가(지배 제약 위반). (d) Phase 2 탐색 위임 동시 도입 — 절감 폭 최대이나 신규 기능·리뷰 표면 증가, 후속 후보로만. (e) 프롬프트 유지 + 기본만 [2] — "표시가 안 된다"가 실측인데 표시를 전제로 한 수리. (f) 3사 전부 delegated 기본 — Codex/AG에 매 런 수동 새 세션 강요 = 오히려 무거움. (g) config 슬롯 1차 포함 — (⑤ 근거). (h) canary 없이 즉시 반전만 — 선택/디스패치/활성 미판별 채 수리 지점 고정 + ⓐ 위험 수용 무근거 확대 → canary를 결정에 편입해 회피.
- **정직 유보**: ⓐ **D-051 ⓐ 미종결 상태의 기본값 반전** — D-051이 그 미실측을 이유로 기본 main을 택했으므로 이는 명시적 번복이다(수용 조건: attended parent 유지·백그라운드 위임 금지·기동 실패 fail-closed). canary가 조건부 종결. ⓑ 토큰 절감·작업 1건 증분 미측정(D-040 §896 — baseline 전 합격 선언 금지 준수, "고정 +0"도 예상치일 뿐). ⓒ **이 수리도 Procedural이다** — 실패 표면 3단(표시→선택→README 추종→스폰)→1단(스폰) 축소 + 가시성 1줄(미발동의 관찰가능화)이 전부이며 모델 무시 가능성은 남는다, 보증 등급표 무변. ⓓ Codex/AG 위임은 이 수리로 늘지 않는다(수동 세션 현실 — 어댑터 README에 격차 정직 병기). ⓔ 발동률 개선의 실증은 canary·도그푸딩 몫 — "관측 spawn 0회"의 분모(적격 Full 런 수)도 미확정이었다. ⓕ **반영본(집행 diff)의 새-컨텍스트 독립 리뷰 미수행** — 설계 단계 Codex 검토(BLOCKING 6 전건 반영)는 수행했으나 집행 diff 자체는 미리뷰.
- **영향**: 수정 = `core/procedures/create-program.md`(Step 1b 결정론·Step 1 편승·Phase 4 의무화·Phase 6 명명·state 스키마 `selection_source: explicit|default`+`effective_owner`·Resume 구 state 조항) · `core/policies/development-loop.md`(Full/Standard·Minimal 해석 분리·vsp query·transport 경계·폴백 개정) · `agents/sap-worker.md`(절차 경계 4·transport 등록=P3) · `agents/sap-reviewer.md`·`core/procedures/review-checklist.md`(worker→main·sapkit) · 어댑터 README 3본(기본값 서술·Claude E2E 위임 ①~⑤ 분해) · `interactive/DESIGN.md` §3-7(D-066 현행화 + §2 "자동 디스패치 폐기"와의 효력 관계 명시) · `plugin-metadata.json` 0.5.2→**0.5.3** + 매니페스트 재생성 · 이식 스냅샷 재핀 · 신설 = `docs/reference/designs/2026-08-04-execution-owner-activation.md`. 커밋 3분할 = 코어 `ccc2f5d` · 리뷰어 `7fa017d` · 문서·범프(이 커밋). **불변** = 품질 모델(1작업+1새컨텍스트리뷰+기계검증) · 실데이터 게이트(P2) · attended-only(D-025) · unattended=sealed · ENGINE template-only(D-040) · 번들/엔진/vsp 무접촉(4.14.3) · 도구 표면 155/186 · 보증 등급표 · MIGRATION-MANIFEST 분류.

## D-067 · 2026-08-04 · 루트 라이선스 정본화 — 대문 LICENSE 신설(MIT·상류 고지 승계) + GPL-3.0 31파일 미규명 등재

- **맥락**: 사용자 질문 "루트 README에 라이선스 MIT라고 되어 있는데 내가 별도로 요청한 기억이 없다". 실사 4건. ⑴ **루트에 `LICENSE` 파일이 없다** — `README.md:42`가 "라이선스 MIT."라고 주장하는데 근거 파일이 대문에 없었다(주장-실물 불일치). 그 문장의 출처는 루트 README 신설 커밋 계열(`1a59d341` 2026-08-02 신설 → `7834d4cb` 제거 → `cd17f94f` 08-03 재신설)이며, **라이선스 선택 자체를 결정한 세션은 없다** — MIT는 고른 것이 아니라 차용한 상류 전부가 MIT여서 따라온 것이다. ⑵ **LICENSE 3종 전부 상류 저작권자**이고 사용자 명의 표기가 레포 어디에도 없었다: `interactive/LICENSE`(paek seunghyun · 2026.04.14) · `engine/LICENSE`(백승현 Paek Seunghyun) · `vsp/LICENSE`(Alice Vinogradova and contributors · `oisee/vibing-steampunk` 포크). ⑶ **MIT의 유일한 의무가 고지 유지**이므로 이 3파일은 제거 대상이 아니라 **보존 대상**이다 — `interactive/README.md:46`의 "MIT(LICENSE) (업스트림 `babamba2/superclaude-for-sap` 고지 승계)"는 근거 파일이 옆에 있어 정확하다. ⑷ **별건 발견 — 배포물 안에 GPL-3.0 선언이 있다**: `core/knowledge/abap/reference/SKILL.md:10` frontmatter `license: GPL-3.0` + 같은 디렉터리 `README.md:214`("GPL-3.0 License - See LICENSE file in repository root", 출처는 `SAP-samples/abap-cheat-sheets`로 기재). 해당 디렉터리 추적 파일 **31건**이며 `interactive/THIRD_PARTY_NOTICES.md`는 GPL을 **한 줄도 언급하지 않고** 지식 원천 전체를 "MIT 승계"로 서술한다 = MIT로 마켓플레이스 배포 중인 v0.5.3 안의 고지 공백.
- **결정**: ① **루트 `LICENSE` 신설** — MIT 표준 전문 + 저작권자 `Copyright (c) 2026 Hong Jaewon`. 하단에 **`## Upstream notices (retained, not superseded)`** 절을 붙여 3서브트리(`interactive/`·`engine/`·`vsp/`)의 상류 고지 파일을 표로 지시하고 "위 고지가 그것들을 대체하지 않는다"를 명문화 — 대문 저작권 라인이 상류 고지를 삼키는 오독을 막는다. 컴포넌트 단위 귀속은 기존 `interactive/THIRD_PARTY_NOTICES.md`로 위임(중복 정본 금지). ② **`README.md:42`는 유지하되 링크화** — `라이선스 [MIT](LICENSE) — 상류 고지 승계.` 주장과 파일이 같은 자리에서 맞물린다. ③ **하위 LICENSE 3종·`interactive/README.md`·THIRD_PARTY_NOTICES 본문 무접촉** — MIT 고지 의무 대상이므로 손대지 않는다. ④ **GPL-3.0 31파일은 이번에 판정하지 않는다** — 출처 규명이 선행이며(상류가 무심코 복사한 오기인지, 실제 GPL 저작물인지) 미규명 상태의 어느 판정도 잘못된 고지를 고착시킨다. HANDOFF 백로그에 등재만 한다.
- **대안·기각**: (a) **README 한 줄 제거만**(사용자 제시 B안) — 부정확한 주장은 사라지나 공개 배포물의 사용 권한 근거가 하위 디렉터리에만 남아 대문에는 허가증이 없는 상태가 된다(저작권 기본값 = 전권 유보). 사용자가 A안 선택, 기각. (b) **루트 LICENSE에 GPL 예외를 즉시 명기** — 결정 ④의 미규명 상태에서 선언하면 오기일 가능성을 정본에 박는다, 기각(규명 후). (c) **`interactive/LICENSE`를 사용자 명의로 교체** — MIT 고지 의무 위반, 기각. (d) **GPL 31파일 즉시 제거로 충돌 선제거** — 지식 코어 31파일의 실효를 미규명 근거로 버리는 과잉 대응이고 되돌리기 비싸다, 기각.
- **정직 유보**: ⓐ **GPL-3.0 31파일 충돌 소지는 이 결정으로 해소되지 않는다** — MIT 배포는 계속되며 고지 공백도 그대로다. 알고 미룬 것이다(백로그). ⓑ **저작권자를 개인 명의 `Hong Jaewon`으로 적었다** — git 설정 이름 기준이며, 고용 저작물(회사 귀속) 여부는 확인하지 않았다. 회사 귀속이면 정정 대상이다. ⓒ **`engine/LICENSE`(백승현 단독)와 `engine/README.md:774`(백승현 & Oleksii Kyslytsia) 저작권자 불일치** 실측 — 어느 쪽이 맞는지 미규명, 이번 범위 밖으로 무접촉. ⓓ **법률 검토가 아니다** — 파일 실측과 라이선스 문면에 근거한 문서 정비이며 변호사 판단을 대체하지 않는다. ⓔ 독립 리뷰 미수행(P0 문서 작업).
- **영향**: 신설 = `LICENSE`(루트). 수정 = `README.md`(42행 링크화) · `docs/reference/DECISIONS.md`(이 항목) · `HANDOFF.md`(GPL 백로그 등재). **코드·번들·매니페스트·이식 스냅샷·버전 전부 무접촉**(범프 없음 — v0.5.3 유지). **불변** = 하위 LICENSE 3종 · `interactive/THIRD_PARTY_NOTICES.md` · MIT 고지 승계 구조 · 품질 모델 · 실데이터 게이트 · ENGINE template-only(D-040) · MIGRATION-MANIFEST 분류.

## D-068 · 2026-08-04 · GPL-3.0 31파일 규명 — 오기 아님(실제 GPL 저작물) · 고지 정직화 집행 · 재작성은 백로그 (D-067 ⑷ 정정)

- **맥락**: D-067이 백로그로 넘긴 건을 사용자 요청("해줘")으로 즉시 규명. **결과는 D-067의 전제를 뒤집는다 — 이 항목은 그 정정이다.** D-067 맥락 ⑷·유보 ⓐ와 HANDOFF 블록은 "출처로 기재된 `SAP-samples/abap-cheat-sheets`가 Apache-2.0 계열이니 GPL-3.0 표기는 **상류 오기일 가능성**이 있다"를 유력 가설로 적었다. 실측 결과 **원자료가 Apache-2.0인 것은 사실이지만 그것이 GPL 표기를 오기로 만들지 않았다** — 실제 GPL-3.0 저작물을 경유해 들어왔다. 규명 체인 5건: ⑴ 이식 출처 = `migration-map.json:178` `skills/sap-abap/**` → `core/knowledge/abap/reference/`, **`class: copy`**(개작 없는 바이트 사본), `source_matches: 31` + `MIGRATION-MANIFEST.md:36` 동일 기재. ⑵ 우리 `SKILL.md` frontmatter = `name: sap-abap` · `license: GPL-3.0` · `mcpmarket-version: 1.0.0`. ⑶ **실질 원천 = `secondsky/sap-skills`** — README 원문 "Open source under GPL-3.0", 40플러그인 중 `sap-abap` 실재(웹 확인). ⑷ **결정적 지문** — 우리 `SKILL.md:20-24` Related Skills 5개(`sap-abap-cds`·`sap-btp-cloud-platform`·`sap-cap-capire`·`sap-fiori-tools`·`sap-api-style`)가 **전부 secondsky 플러그인 목록의 이름과 일치**(다른 출처에서 이 조합은 나오지 않는다). ⑸ 내용 원자료는 확인대로 Apache-2.0(각 파일 3행 `**Source**:` 링크, 예 `internal-tables.md:3` → `01_Internal_Tables.md`). **사용자 제공 사실**: "sc4sap-custom 자체가 babamba2 걸 그대로 가져와서 약간 손봤을 뿐" — 즉 이 31파일에 사용자 개작이 없고 `class: copy`와 정합한다. 따라서 **성격은 우리가 만든 결함이 아니라 상류 고지 오류의 승계**다(MIT 레포 `babamba2/superclaude-for-sap`가 GPL 저작물을 담고 있었고, `THIRD_PARTY_NOTICES.md:7`의 "지식 원천 전체 = MIT 승계"는 그 MIT 선언을 근거로 쓰였다). **다만 승계는 면책이 아니다 — 현재 배포 주체는 sapkit이다.**
- **결정**: ① **고지 정직화만 지금 집행**(4옵션 중 1) — `interactive/THIRD_PARTY_NOTICES.md` 표에 GPL 서브트리 행 신설 + 기존 지식 원천 행에 "아래 GPL 서브트리 제외" 단서 + **`## GPL` 절 신설**(계보 도식·확정 근거·미확정·해소 경로). 절 첫 문단에 **"이 절은 사실을 은닉하지 않기 위한 기록이며 충돌의 해소가 아니다. 처분은 미정이다"**를 명문화 — 고지가 해결로 오독되는 것을 막는다. ② **`SKILL.md:10`의 `license: GPL-3.0`은 유지** — 사실이므로 그것이 정확한 고지다(제거가 곧 은닉). ③ **재작성(옵션 2)은 백로그** — 해소 경로는 확인됐다(GPL은 secondsky의 편집·구성 **표현**에만 미치고 ABAP 문법 사실에는 미치지 않으며, 원자료가 Apache-2.0으로 공개돼 있어 원자료에서 재구성하면 Apache-2.0 파생 = MIT와 무충돌). **함정을 백로그에 못박는다: 항목 선별·순서·구성을 그대로 두고 문장만 고치는 것은 재작성이 아니다**(여전히 편집 저작물의 파생 — 작업을 다 하고 문제가 남는 실패 모드). 규모 = 31파일 · 지식 코어 178의 17% · 원본 34문서 대조 = 별도 세션.
- **대안·기각**: (a) **31파일 즉시 제거** — 충돌은 즉시 해소되나 해소 경로가 확인된 상태에서 지식 17%를 버리는 과잉이고 되돌리기 비싸다, 기각(재작성 실패 시 후보로 존속). (b) **전체 GPL-3.0 전환** — 나머지 상류가 MIT라 편입은 합법이나 제품 라이선스 정책 대전환이며 31파일이 그 대가를 정당화하지 않는다, 기각. (c) **고지 없이 배포 계속**(백로그만 유지) — 잘못된 고지("MIT 승계")를 알면서 유지하는 것이라 은닉에 해당, 기각 — 이것이 이번 집행의 직접 근거다. (d) **secondsky에 MIT 재라이선스 요청** — 타인 의사에 의존해 처분이 무기한 미정이 된다, 기각(병행은 가능). (e) **`SKILL.md`의 GPL frontmatter 삭제로 표면 정리** — 사실 은닉이며 상황을 악화시킨다, 기각.
- **정직 유보**: ⓐ **충돌은 해소되지 않았다** — MIT 선언과 GPL 저작물이 같은 배포물에 병존하는 상태는 그대로이며, 이 결정은 그것을 문서로 정확히 기술한 것뿐이다. 배포는 계속된다. ⓑ **법률 검토가 아니다** — 라이선스 문면·파일 실측·웹 원문에 근거한 공학적 판정이며 변호사 판단을 대체하지 않는다. 배포 규모가 커지면 실제 검토가 필요하다. ⓒ **문서 저작물에 대한 GPL 전염 범위는 코드보다 불확실하다** — 31파일은 마크다운이고 링크·컴파일 개념이 없어 "결합물" 판정이 애매하다. 이 불확실성에 기대어 무해하다고 결론내지 않았다(그래서 고지를 적었다). ⓓ **babamba2의 수령 경로 미확정**(secondsky 직접 vs `mcpmarket` 경유) — 처분 무영향으로 판단해 추적을 중단했다. ⓔ **babamba2·secondsky에 이 사실을 통보하지 않았다** — 상류 고지 오류 제보는 별건이며 사용자 판단 사항. ⓕ 31파일 전수의 내용-원자료 대응은 표본 1건(`internal-tables.md`)만 확인했다 — 전수 대조는 재작성 세션의 첫 단계다. ⓖ 독립 리뷰 미수행(P0 문서 작업).
- **영향**: 수정 = `interactive/THIRD_PARTY_NOTICES.md`(표 2행 + `## GPL` 절 신설) · `docs/reference/DECISIONS.md`(이 항목) · `HANDOFF.md`(D-067 블록의 "오기 가능성" 서술 → 규명 결과로 갱신 + 재작성 백로그 등재). **코드·번들·매니페스트·이식 스냅샷·버전 무접촉**(v0.5.3 유지 — `THIRD_PARTY_NOTICES.md`는 이식 목적지가 아니라 sapkit 자체 문서이므로 provenance 게이트 무관, 실측 확인). **불변** = `SKILL.md` frontmatter 포함 31파일 **전량 무접촉**(고지만 추가) · 루트 LICENSE(D-067) · 하위 LICENSE 3종 · MIGRATION-MANIFEST 분류 · 품질 모델 · 실데이터 게이트. **알려진 잔재**(범위 밖·무접촉): `THIRD_PARTY_NOTICES.md` 3행의 구 이름 `sc4sap-lite` — D-066 ③ 개명 누락분.

## D-069 · 2026-08-06 · 실사용 교훈 승격 3차 — 5프로젝트 대조 · 엔진 백로그 7건 등재+5건 보강 · ABAP 작법 지식 이관(기존 6곳 보강·신설 0) · troubleshooting §8 확장

- **맥락**: D-064(2차)가 유보 ⓓ로 명시한 미승격 잔여(ZUNIWTH ABAP 작법층 — CURR 100배·EXCEPTIONS 트랩 · 묶음 3 — FM 시그니처 비대칭·TFDIR 확인 · ZUNIVAT-MODI 소소분 — RAWSTRING NOT NULL·CheckSyntax source_code·abapGit zip 전체 상태 · troubleshooting §8 도구 함정 확장)의 소비 + D-064 대조 이후 축적분의 첫 승격(ZUNIVAT_RAP L-026~L-034(2026-08-03~04) · ZUNIWTH L-011(2026-08-05) · **JNC는 5번째 프로젝트로 첫 대조** — L-001~L-004, S4H/client 100 = 두 번째 시스템 교차 재현원). 원칙은 전부 승계: **등재/이관만**(판정·수리는 UPDATE-RUNBOOK 별건 — D-063 선례), 원본 프로젝트 **읽기 전용**(승격 표시 없음 — D-058 ⓕ·D-064 ⓒ), 승격 기준 3개(D-058 — ⓐ 일반 참만·시스템 종속 사실 제외 ⓑ 도구 표면 함정은 지식이 아니라 백로그로 ⓒ 기존 항목은 보강 분리), 배치 = **호출 직전에 읽히는 문서**(D-058 ⑤).
- **결정**: ① **HANDOFF §6 엔진 백로그 13에 13-9~13-15 신규 7건 등재** — ⑨ `GetSqlQuery` wide-SELECT(경계 18~28컬럼 사이)에서 WHERE 통째 무시·무관 앞 N행이 success로 반환(징후 3종: 술어 불만족 행·truncated+정확히 row_number개·execution_time 0.8s 붕괴) — 침묵 실패가 아니라 **그럴듯한 오답**이라 P2 판단·쓰기 게이트 승인 문서 오염 가능, **13-1과 동급 판정 최우선 후보로 명기** ⑩ `UpdateBehaviorImplementation` 실패 스테이징본 교착(탈출 = `UpdateLocalTypes` → BDEF 먼저 활성 → `ActivateObjects`) ⑪ `UpdateLocalTypes(activate_on_update:true)` 거짓 성공(판정 = `GetInactiveObjects` 잔류 0 + read-back) ⑫ `UpdateBehaviorDefinition` 백틱 ×4 증식(`UpdateView`는 정상 — BDEF 쓰기 경로 고유) ⑬ `GetIncludesList`가 `INCLUDE ... IF FOUND` 비실재 객체명 반환 ⑭ `UpdateLocalTypes` 전문 재전송 한계(1490줄/67KB/~40k 토큰 실측 — 대상이 크면 조용히 사용 불가, 패치 경로 부재) ⑮ CLAS 쓰기 `transport_request` 누락 시 CTS 잠금 메시지로 오도(PROG의 corrNr 400 명시 실패와 비대칭). ② **기존 5건 교차 보강** — 13-2(해소 방향 증거: 2026-08-03 v0.5.1/engine 4.13.11 `/testruns` bridge에서 KR-DEV 17/17 = 사용자 ADT 일치, ZUNIVAT_RAP R-011 같은 날 취소선 폐기 — 판정 시 해소 확인부터) · 13-3 ⓐ항(매 건 `activate:true`+`GrepObjects`면 CLAS 연속 패치 안전 — 6건 연속 실증, "전체교체" 처방 완화 + 메커니즘 확정: 패치는 비활성본 기록·다음 패치가 활성본 fetch) · 13-4(JNC L-004 두 번째 시스템 재현 + L-003 신규 세부: `CreateServiceDefinition` preCheck가 정상 DDL도 거부·동일 바이트가 Update로 즉시 성공) · 13-5(JNC L-001 — V4에서도 category 1 고정·Preview 부재·`ListServiceBindingTypes`는 0/1 양쪽 반환) · 13-6(JNC L-002 — ADT 수동 publish 즉시 성공, 2시스템 판정 일치). ③ **ABAP 작법 지식 이관 — 전부 기존 파일 보강, 신설 0**: `clean-code.md`(CURR 이중단위 — `TCURX CURRDEC=0` 통화의 DB 내부값 = 표시값 1/100, 임계값 비교 금지·외부 입력 무환산 대입 금지·화면 육안 검수 불가) · `function-module-rule.md`(표준 FM 호출 전 시그니처 확인 의무 + **EXCEPTIONS 없는 FM에 `OTHERS = 1` 금지**(sy-subrc 항상 0 → 실패가 성공으로) · RFC 예정 FM의 `TFDIR FMODE='R'` 확인 쿼리(활성·구문 0/0이 못 잡음) · FM 시그니처 양방향 비대칭(ADT 모던 인라인 ↔ abapGit 클래식, 신규 작성 시 같은 시스템 기존 FM 형식 모사) — **D-058 유보 ⓐ의 묶음 3 소비**) · `field-typing-rule.md`(RAWSTRING/STRING >255byte NOT NULL 금지 — SAP 표준 25건 전수 예외 0) · `abapgit-roundtrip-rule.md`(오프라인 zip = 원격 전체 상태 — 변경분만 담으면 나머지가 삭제 후보, 전체를 담아 구조적 방지 + FM 시그니처 미러 측 역참조 2줄) · `create-object.md` Step 4(`CheckSyntax` `source_code` 사전검증 1문 앵커 — 서버 무접촉 사전 컴파일, class/program/interface 한정). ④ **troubleshooting §8 확장 3항** — `UpdateSourceByPatch` 3종(13-3 짝: activate:false 연속 유실·CRLF 다중행·CLAS 메인만 — 증상→감별(diff_preview에 직전 패치 부재)→처방) · `GetSqlQuery` wide-SELECT(13-9 짝 — **징후 3종을 감별법으로** 수록, ~15컬럼 상한 처방) · `RunUnitTest` 빈 결과(해소 이력 — 엔진 버전 확인 먼저, junit 거부·컨테이너 전 로컬 테스트 실행은 정상). ⑤ **버전 불변(v0.5.3)** — 신설 파일 0·자산 계수 불변(지식 179·절차 22·스킬 17)이라 D-058 ④ 선례로 비범프. 단 아래 유보 ⓓ — 전달 조건이 D-058 때와 다르다.
- **검증(이 세션 실측)**: 게이트 전종 exit 0 — 이식 스냅샷 **재핀 후 통과**(pin `a95eb0f`·roots 36·inventory 487 불변 = 원본 무접촉) · links **826/0**(289 md — md 계수 불변 = 신설 0 확인) · verify-engine **4.14.3 불변** · engine provenance · smoke **155/65 불변** · conformance-server-gates · manifests **7종·자산 수 일치**(비범프 정합) · rename(구역 A 41건/캡 42 — HANDOFF·DECISIONS는 구역 B 제외 확인 후 편집) · conformance-runtime-dir **230 assert/0 실패**. doctor: FAIL 1 = Antigravity 1.1.1 ≠ 1.1.4(기존 로컬 상태 — 이 변경과 무관, D-064 선례 판정) · WARN 2(Codex pre-conformance·legacy 전역 sap)도 기존.
- **대안·기각·보류**: (a) CURR 함정을 `field-typing-rule.md` Amount 행에 — 함정의 발화 시점이 테이블 필드 타이핑이 아니라 **금액 비교·파일 파싱 코드 작성 시점**이라 구현 공유 기준(`clean-code.md`)이 호출 직전 문서다, 기각. (b) FM 시그니처 비대칭을 abapgit 파일 단독 수록 — 서버 쓰기 방향이 FM 파일의 기존 HARD RULE(인라인 전용)과 연속이라 **FM 파일 정본 + 미러 파일 역참조 2줄**로 분리 채택. (c) 신규 지식 파일 신설(currency-rules.md 류) — 내용이 기존 파일 절 하나 분량인데 계수·매니페스트·버전 범프를 유발한다(D-040 무게), 기각. (**보류 2건 — 건드리지 않음**) CUA/ALV(ZUNIWTH R-013 ①) — 원 프로젝트 스스로 wave24 검증 대기·가설 미확정 표기(HANDOFF 미승격 잔여에도 보류 명시돼 있었음), 검증 전 승격 금지 · openpyxl→xlsxwriter(ZUNIWTH R-007) — 처방이 Python 라이브러리 선택이라 ABAP 지식 트리에 호출 직전 문서가 없다(SAP 측 일반 참 = `CL_FDT_XL_SPREADSHEET`는 sharedStrings 방식만 읽는다 — 배치처가 생기면 그 형태로 재론).
- **정직 유보**: ⓐ **이 세션 재현 0건** — 등재·보강·이관 전부 원 프로젝트 기록(2026-07-27~08-05, S/4 2계통)의 verified 문구를 신뢰한 이전이다. 특히 13-9의 경계(18~28컬럼)는 이분탐색 미실시 관측 구간이고, 13-12의 "07-31 전역 피드백 ③과 동일 뿌리"는 추정이다(관측 배율 4→8 vs 4→16 상이). ⓑ **독립 리뷰 미수행**. ⓒ **원본 무접촉 유지** — 5프로젝트 `.sc4sap/`는 읽기만 했고 승격 표시를 남기지 않았다(D-064 ⓒ 동일). 다음 대조는 이 항목에서 시작하면 된다. ⓓ **배포 반영 0 — 그리고 이번엔 전달 조건이 다르다**: doctor 실측으로 이 머신 설치 캐시가 **이미 0.5.3(레포와 동일)**이라, 이 커밋분이 사용자에게 전달되려면 push 시점에 패치 범프가 필요하다(D-060 규칙 — 설치본 내용이 바뀌는 커밋은 패치 범프가 배포의 일부. D-065의 비범프는 설치본 0.5.1 < 레포 0.5.2로 게이트가 이미 충족된 경우였다). 이 세션은 지시 범위(신설 0 = 비범프)대로 집행하고 **범프 판단을 push 세션에 명시적으로 넘긴다**(HANDOFF 재개점에 기재). ⓔ **이관 지식의 실효 미측정** — 로드 경로에 올렸다는 것이지 에이전트가 함정을 실제로 피한다는 증거가 아니다(D-058 ⓗ·D-064 ⓑ 동일).
- **영향**: 수정 = `HANDOFF.md`(§6 백로그 13 헤더·서문 5프로젝트화 + 13-9~15 등재 + 13-2·3·4·5·6 보강 + 재개점 + 미승격 잔여 갱신) · `interactive/core/procedures/troubleshooting.md`(§8 서문 기간 + 신규 3항) · `interactive/core/procedures/create-object.md`(Step 4 IMPLEMENT에 CheckSyntax 사전검증 1문) · `interactive/core/knowledge/abap/conventions/clean-code.md`(CURR 절 신설) · `…/function-module-rule.md`(표준 FM 호출 절 · TFDIR 확인 문단 · 시그니처 방향성 절) · `…/field-typing-rule.md`(NOT NULL >255byte 절) · `…/abapgit-roundtrip-rule.md`(전체 상태 절 · FM 역참조 절) · `interactive/provenance/`(스냅샷 재핀) · 이 항목. **불변** = 엔진·번들·vsp 무접촉(4.14.3) · 도구 표면 155/65 · 자산 계수(지식 179·절차 22·스킬 17) · 플러그인 v0.5.3 · 실데이터 게이트(P2) · attended-only · unattended=sealed · ENGINE template-only(D-040) · 이식 pin(`a95eb0f`) · MIGRATION-MANIFEST 분류 · 사용자 프로젝트 무접촉(읽기 전용).

## D-070 · 2026-08-06 · 설계 입구 3형태 — create-program Intake Resolution 신설(spec-provided·deep-interview 산출물 소비) + deep-interview 소비 배선 (v0.5.4)

- **맥락**: 2026-08-06 실사용 분석 발원(백로그 등재 = 직전 커밋 `a0c0fdd`, 이 항목이 그 집행). 정식공정(create-program)의 앞문이 인터뷰뿐이라 **설계서 지참자(도메인 전문가)는 입구가 없다** — 공식 경로대로면 이미 문서로 답한 13차원을 처음부터 재질문받거나, 공정 밖으로 직행해 뒤 장치 3개(독립 리뷰·기계 검증·위임)를 통째로 우회하게 된다. 실증(ZUNIWTH, 읽기 전용 확인): 정식공정 런 2건이 각기 다른 수동 편법으로 진입했다 — ZUNIWR2020(2026-06-24 승인)은 프로젝트 CLAUDE.md "derive-don't-ask" 지시로 설계서(`구현설계.md`)를 정본 스펙화, ZUNIWR2030(2026-07)은 1a/1b를 state.json note **"설계서 도출로 대체(사용자 결정)"**로 완료 처리. 동근 실측 = deep-interview 산출물(`.sapkit/deep-interviews/*.md`)의 자동 downstream 소비자 **레포 전체 0건**(D-052 ⑵ 기실측 — 실질 일회성 인계물). 원칙(사용자 확정): **입구가 셋이어도 뒤 공정은 동일** — 입구는 "스펙을 만드는 방법"만 다르고, 스펙 승인(해시 동결)→구현→검증→독립 리뷰는 불변.
- **결정**: ① **create-program에 Intake Resolution 절 신설**(Phase 0 직후·Phase 1 앞 + 파이프라인 도식 1줄 병기) — 런 시작 시 세 신호를 순서대로 검사해 인터뷰 범위를 해석: ⓐ **spec-provided**(사용자가 지목·첨부한 설계서/스펙 문서 = 1차 입력) ⓑ **deep-interview 산출물**(`.sapkit/deep-interviews/`에 이 요구와 매칭되는 brief — 매칭은 사용자 1줄 확인 후 소비) ⓒ 둘 다 없으면 표준 2단 인터뷰(현행 그대로, 기본값 불변). ② **문서 입력 경로 규칙 5개** — Phase 0 플랫폼 preflight는 어떤 입구에서든 전량 수행(지참 문서가 품는 플랫폼 오가정 — S/4에서 XK02류 폐기 T-code 안내 실패(ZUNIWTH L-003 실증) — 를 스펙에 굳기 전에 잡는 자리) · 13차원(1A 6+1B 7) **대조표(coverage map)**를 만들어 문서가 답하는 차원 = 재질문 금지·정확 출처 인용 확인 재진술만(Phase 1A knowledge preflight의 KD 소비 규칙 준용 명시), 결손 차원만 One-Question-Per-Turn 그대로 질문(일괄 제안 금지·Recovery clause 결손 차원에 전부 존속) · **1A-⑥ 표준 SAP 대안 제안 의무 무면제**(문서에 표준 대안 검토 근거가 있으면 확인 재진술로 갈음, 없으면 여전히 제안 의무) · **산출물 계약 불변** — `module-interview.md`·`interview.md` 생성 + 각 차원 출처 명기(`source: user-spec §x | deep-interview <file> | interview`), Phase 2 enforcement(두 파일 없으면 거부) 그대로 · **Phase 3·승인 게이트 불변** — 스펙은 지참 문서를 1차 입력으로 작성하되 지참 문서가 spec.md를 대체하지 않고 승인·SHA-256 해시 동결은 현행 그대로. ③ **MANDATORY 문구 정밀화** — "never skip"의 보호 대상은 **13차원이 닫히는 것**이지 질문 행위 자체가 아님을 Phase 1 도입부에 명문: 설계서 지참 = 사용자가 답을 문서로 미리 준 것 = 우회("just build it") 아님; 단 **문서가 없는데, 또는 문서가 실제로 답하지 않는 차원까지 커버리지를 주장하는 것**은 여전히 프로토콜 위반. One-Question-Per-Turn 절에도 결손 차원 한정 1문 배선(문서 기재 답의 재진술은 bulk proposal이 아님). ④ **deep-interview 소비 배선 명시** — Output 절에 standing input 선언: 이후 create-program 런의 Intake Resolution이 이 디렉터리를 읽어 이미 답한 차원을 재질문하지 않는 데 쓰인다, create-object 후속이면 freeze 입력으로 동일 소비(D-052 소비자 0 해소). ⑤ 코어 문서에 `.sc4sap` 리터럴 불사용 — 미이행 프로젝트의 구 디렉터리 해석은 project-context.md 포괄 조항 참조로 표현(rename 게이트 구역 A 무누출 유지; `deep-interviews/`는 migrate-runtime-dir 이행 목록에 기존재).
- **대안·기각**: (a) **인터뷰 폐지**(설계서 요구로 일원화) — 타깃 사용자(요구가 막연한 층)의 유일한 입구를 제거한다, 기각. (b) **deep-interview 폐지**(create-program 인터뷰로 흡수) — create-object 경로의 유일한 앞문이자 절차 선택 전 탐색 단계다, 기각.
- **정직 유보**: ⓐ **실사용 미검증** — spec-provided·deep-interview 입구는 이 세션에서 실행된 적이 없다. canary·도그푸딩(ZUNIWTH)이 관찰 자리. ⓑ **이 수리도 Procedural** — 기계 강제 없음(모델이 무시할 가능성은 남는다 — D-066 ⓒ와 같은 등급). ⓒ **새-컨텍스트 독립 리뷰 미수행** — 커밋 후 별도 에이전트가 수행 예정. ⓓ **배포 반영 0** — push·CI green·재설치 후에야 설치본이 이 문서를 읽는다.
- **영향**: 수정 = `interactive/core/procedures/create-program.md`(도식 1줄 + Intake Resolution 절 신설 + Phase 1 도입부·One-Question-Per-Turn 정밀화) · `interactive/core/procedures/deep-interview.md`(Output 소비 배선 1문단) · `interactive/provenance/`(이식 스냅샷 재핀 — pin 불변) · `HANDOFF.md`(재개점 D-070 블록 + §6 백로그 집행 완료 전환) · 이 항목. **불변** = 플러그인 **v0.5.4 유지**(`a0c0fdd`와 같은 전달 묶음 — 재범프 금지) · 엔진·번들·vsp 무접촉(4.14.3) · 도구 표면 155/65 · 자산 계수(지식 179·절차 22·스킬 17 — 신설 파일 0) · 스펙 승인 해시 동결·Phase 2 enforcement·Phase 6 리뷰 게이트·완료 상태 모델(DRAFT/PROVISIONAL_WRITE/COMPLETE) 전부 현행 · 실데이터 게이트(P2) · attended-only · unattended=sealed · ENGINE template-only(D-040) · MIGRATION-MANIFEST 분류 · 사용자 프로젝트 무접촉(읽기 전용).

## D-071 · 2026-08-10 · SAPKIT renew 다판 착수 — 끝그림 「포크 0」 · 브랜드 SAPKIT 단일 · 무중단 교체 원칙 · 청사진 신설

- **맥락**: 사용자 발화 원문 — "이 프로젝트 저 프로젝트 짜깁기가 아니라 내걸로", "지금은 뭔가 걍 짬뽕느낌이라 짜깁기한 기능들이 제대로 사용되고 있는질 모르겟어", "원작자 고지도 없애는 진짜 나만의 제품". 차용 후 완전 소유(D-017)의 다음 단계를 **명시적 다판(多版) 작업**으로 세운다. 고지의 즉시 삭제가 법적으로 불가함을 설명했고 **"부품 교체 완료 시마다 은퇴"**로 합의됐다. 이 항목은 renew **1차 판(기반 공사)**의 상위 결정이고, D-072~D-077이 그 집행이다.
- **결정**: ① **끝그림 = 포크 0** — 몸통 전부 자작, 외부는 정식 의존성으로만, 계보성 고지는 부품 교체 완료 시마다 은퇴. ② **브랜드 SAPKIT 단일** — 이름 슬롯이 달라 충돌하지 않는다(플러그인 `sapkit` · 검사기 명령 `sapkit` · 새 엔진 SAPKIT Engine/패키지 `sapkit-engine`). 옛것은 교체와 함께 이름을 물려준다. 후보 `skit`은 사용자가 기각("그럴듯한 네이밍 다시하고 싶다"). ③ **무중단 교체 규칙** — 병행 제작 → 검증 통과 → 교체 → 구부품·고지 은퇴. 빅뱅 교체 금지. 쓰던 부품은 새 부품이 검증을 통과할 때까지 현역. ④ **`docs/BLUEPRINT.md` 신설** — 끝그림 · 교체 사다리(⑴ SAPKIT Engine 슬림 자작 ⑵ 검사기 재작성 ⑶ 지식 재저작 ⑷ interactive/ 상류 고지 은퇴) · 단계별 검증 기준 · **엔진 도구 실사 표**(정적 전수조사 315파일 — 실측 표면 186종 / 제품 자산 실질 참조 109종 / 훅 전용 16종 / 미참조 61종). ⑤ **도구 수 목표치 사전 고정 금지** — 사용자 반문 "50종으로 추려도 되는거야?"에 "숫자는 실사가 정한다"로 답했고 사용자가 수용. 청사진에 수치를 못박지 않는다.
- **대안·기각**: (a) **새 레포에서 처음부터** — git 이력이 곧 "어떻게 내 것이 됐는지"의 증거다, 히스토리 리셋 기각(기존 모노레포 위에 쌓는다). (b) **이번 판에서 부품 교체까지** — 무중단 원칙과 충돌하고 1판에 담기지 않는다, 청사진 등재만. (c) **고지 즉시 삭제** — 유지되는 차용 코드의 원저작자 고지 삭제는 법적으로 불가, 기각(제거된 것의 고지만 "해소 기록"으로 전환 — D-074).
- **정직 유보**: ⓐ 사다리 ⑴~⑷는 **미착수**(이번 판 범위 밖 명시). ⓑ 실사 표의 **"실질 참조"** 판정 기준(권한 allowlist·훅의 기계 열거를 사용에서 제외)은 이번 판이 도입한 것이라 재론 여지가 있다 — 청사진에 기준을 명시해 두었다. ⓒ 미참조 61종은 "제거 결정"이 아니라 사다리 ⑴의 검토 재료다.
- **영향**: 신설 = `docs/BLUEPRINT.md`. 이 항목은 D-072~D-077의 상위 근거이고, 다음 판의 착수점은 청사진 사다리 ⑴이다.

## D-072 · 2026-08-10 · 이식 장부 은퇴 — 원본 대응 검증의 존재 이유 소멸 (D-039 ⑧ 정정)

- **맥락**: `check-migration-snapshot`은 sc4sap-custom 이식분의 원본 대응을 고정 스냅샷으로 검증했다(D-027 §9.2 — 원본 무접촉·CI 실행 가능이 그 게이트의 설계 목표였다). renew 1차 판부터 **콘텐츠는 의도적으로 원본에서 갈라진다**(D-074 GPL 제거·D-075 V-PASS 재저작이 첫 사례). 게이트를 남겨두면 그 정당한 편집이 전부 red가 된다 — 그래서 이 항목이 이번 판의 맨 앞이다.
- **결정**: ① 게이트 `check-migration-snapshot.mjs`·그 음성시험·공급 도구 `build-migration-snapshot.mjs`·`report-sc4sap-public-drift.mjs`를 **실행 경로에서 삭제**(로컬 게이트 목록 + `.github/workflows/offline-gates.yml` 양쪽 — 어중간한 잔존 금지). ② `interactive/provenance/`의 이식 스냅샷 3종과 `interactive/MIGRATION-MANIFEST.md`는 **"이식 완료 기록 — 이후 갱신 의무 없음"** 헤더를 달아 **보존**한다. ③ 근거를 그 헤더에 남긴다: 이식 시대는 끝났고, 콘텐츠 무결성은 이제 **git 이력**이 담당한다.
- **대안·기각**: (a) 게이트 유지 + 편집 때마다 스냅샷 재핀 — 갈라짐이 의도인 상태에서 매번 재핀은 의식일 뿐 아무것도 assert하지 않는다, 기각. (b) provenance 스냅샷까지 삭제 — `interactive/THIRD_PARTY_NOTICES.md`가 `migration-map.json`의 `class: copy`를 GPL-3.0 계보의 근거로 인용한다. 지우면 고지의 증거가 사라진다, 기각.
- **정직 유보**: ⓐ **D-039 ⑧이 드리프트 리포터를 "보존"으로 기록했는데 이 항목이 그것을 supersede한다**(append-only 규칙에 따라 원 항목은 고치지 않는다). ⓑ 동결된 스냅샷 안의 산문에는 실행 불가가 된 절차 서술이 남아 있다(`_how_to_record` 등) — `_retired` 헤더가 그 절차를 더는 실행할 수 없다고 명시한다.
- **영향**: 삭제 = `interactive/scripts/{check-migration-snapshot,test-check-migration-snapshot,build-migration-snapshot,report-sc4sap-public-drift}.mjs`. 수정 = CI node-gates 스텝 21→19 · `interactive/provenance/{migration-map,sc4sap-public-source,upstream-drift-dispositions}.json`(`_retired` 헤더, 내용 바이트 보존) · `MIGRATION-MANIFEST.md` · `interactive/README.md`. **불변** = 이식 pin·inventory·원본 무접촉.

## D-073 · 2026-08-10 · 옛 실험 설비 전면 제거 — 안전 규칙 CLAUDE.md 이관 · AGENTS.md 최소 승계 (이 로그 머리말 「역할 한정」 무효화)

- **맥락**: D-040이 ENGINE(final-harness 무인 루프)을 template-only로 내린 뒤 실수요 트리거가 없었다. 레포에는 **실행되지 않는 실험 설비**가 계속 남아 있었고, 문서·CI가 그것을 계속 가리켰다. 사용자 동기("짜깁기한 기능들이 제대로 사용되고 있는질 모르겟어")의 직접 대상.
- **결정**: ① 삭제 — `phases/` · `src/` · 루트 `scripts/` · `.harness/` · `packs/` · `domain/` · `adapters/final-harness/`+lock · git 추적 중이던 `.claude/quality-gate.json`(합계 194파일). **`adapters/vsp/`는 유지**(검사기 계약·안전 문서). ② **순서 고정: 이관 → 삭제.** `.harness/RULES.md`의 현행 유효 안전 규칙을 먼저 `CLAUDE.md` 안전 절로 옮긴 뒤 삭제했다 — 승계 6건(R-002 vsp 오프라인 한정 · R-003 DEV tier write · R-004 동결 원본 무접촉/private 금독 · R-005 비밀정보 커밋 금지 · R-006 write 성공 불신 · R-008 재개 전 원격 대조) + AGENTS.md P2에 있던 실데이터 건별 승인. ③ **`AGENTS.md`는 삭제하지 않고 최소 승계본**으로 — SAP 정책 등급 P0~P4를 제품 코어 9파일이 인용하므로 삭제하면 무중단 불변식이 깨진다. 엔진·`.harness` 의존 실행 구조 서술만 걷어냈다. ④ CI에서 `ps-gate` 잡 제거(잡 5→4). ⑤ 삭제로 고아가 된 게이트 항목(개명 게이트의 `scripts/vsp-env.ps1` 폴백 의무·앵커·ALLOWLIST, `phases/`·`.harness/` 제외 항목)과 `adapters/vsp/` 문서의 dot-source 안내를 함께 정리.
- **대안·기각**: **AGENTS.md 통째 삭제**(사양이 허용한 선택지) — 제품 코어 9파일(`development-loop.md`·write 절차 3본·리뷰·extract 2본 등)이 P0~P4를 인용해 깨진 참조가 생긴다, 기각. 결과 기준("깨진 참조 0")을 지키는 쪽이 최소 승계본이었다.
- **정직 유보**: ⓐ **승계하지 않은 3건** — R-001(엔진 LESSONS→RULES 승격 루프 종속이라 대상 소멸) · **R-007**(마스터데이터 텍스트 테이블 INNER JOIN 행 누락) · **R-009**(S/4 금액 원천 = ACDOCA, BSEG 아님). 뒤 둘은 ABAP 작법이라 배치처가 제품 지식층인데 **이번 판에서 이관하지 않았다** — 실질 공백이다(`rldnr`/선도원장 `'0L'`은 `interactive/` grep 0건). 백로그. ⓑ **이 로그 머리말의 「역할 한정」 조항**("부트스트랩 후에는 final-harness의 harness-docs가 그 프로젝트 결정의 정본")은 final-harness 소멸로 **무효**다. append-only라 머리말을 고치지 않고 이 항목으로 정정한다 — 이 로그가 레포 결정의 유일 정본이다. ⓒ 삭제 대상은 git 이력으로 복구 가능하다는 것을 사용자에게 고지했고, 그것이 선택의 전제였다. ⓓ 디스크에 남은 비추적 잔여(`phases/…/.sc4sap/logs/*.jsonl` 1건)는 git 밖이라 지우지 않았다 — 사용자 몫.
- **영향**: 삭제 194파일(-23,927줄) · 수정 = `CLAUDE.md`(안전 절 신설) · `AGENTS.md`(최소 승계본) · CI · `.gitignore` · `interactive/scripts/{check-runtime-path-rename,test-check-runtime-path-rename}.mjs` · `adapters/vsp/{SAFETY-PROFILES,VERIFY-PATTERNS,COMMANDS}.md`. **불변** = 제품(`interactive/`) 기능·도구 표면·설치 경로 · `engine/` · `vsp/`.

## D-074 · 2026-08-10 · GPL-3.0 참조 지식 31파일 제거 — 고지를 「제거로 해소」 기록으로 전환 (D-068 집행)

- **맥락**: D-067 ⑷가 미규명으로 등재하고 D-068이 "오기 아님, 실제 GPL 저작물"로 규명한 31파일(`interactive/core/knowledge/abap/reference/`)이 그대로 배포되고 있었다. MIT 대문 아래 GPL-3.0 저작물이 섞여 있는 상태가 renew의 "법적 꼬리"다.
- **결정**: ① 디렉터리 **전량 삭제**(31파일 · -10,198줄). 부분 인용·사본 잔존 금지. ② `interactive/THIRD_PARTY_NOTICES.md`의 GPL 절을 **"제거로 해소(2026-08-09)"** 기록으로 전환 — 일자·경위·향후 자체 집필 경로(청사진 사다리 ⑶: SAP 공식 Apache-2.0 원자료 기반으로 선별·구성부터 새로)를 남긴다. 유지되는 차용 고지(engine/·vsp/·interactive/ 상류)는 그대로. ③ 지식 계수 실측 재계산 **179 → 148**.
- **검증(실측)**: 디렉터리 부재 · `check-links interactive` 0(md 258 · 링크 772 · 깨짐 0) · **묶음 고유 문구 3개 레포 전역 grep 0건**("ABAP Entity Manipulation Language (EML)" · "91% (31 of 34 source files)" · "Common Table Expressions can declare SQL hierarchies") · notices 정합.
- **대안·기각**: (a) 재저작을 먼저 하고 그 다음 삭제 — 재저작은 판 규모의 작업이고 그동안 법적 꼬리가 배포된 채 남는다, 기각(선삭제·후집필). (b) 고지 절 삭제 — 무엇이 왜 사라졌는지의 기록이 없어진다, 기각.
- **정직 유보**: ⓐ **삭제로 실제 지식 공백이 생긴다** — 같은 주제(ABAP SQL·내부 테이블·RAP/EML·성능 등)를 다루던 참조층이 없어졌고 대체 집필은 사다리 ⑶이다. ⓑ 삭제 시점에 `domain/abap/RULES.seed.md`의 S-016~S-024가 그 묶음의 앵커를 인용하고 있었는데, 같은 판의 D-073이 `domain/`을 통째로 삭제해 자연 해소됐다. ⓒ git 이력에는 남는다(워킹 트리 0).
- **영향**: 삭제 = `interactive/core/knowledge/abap/reference/`(31). 수정 = `interactive/THIRD_PARTY_NOTICES.md` · `…/knowledge/abap/conventions/rap-odata-rules.md` · `…/procedures/create-object.md`(깨진 링크 1문장). **불변** = 나머지 지식 148 · 절차 22 · 페르소나 26 · 도구 표면.

## D-075 · 2026-08-10 · V-PASS 의식 폐지 + 기계 확인 유지 — 「반영 확인」 절차로 개명·재저작, 진입점 스킬은 사용자 결정으로 복원

- **맥락**: 완료의 절반을 "V-PASS"라는 **도장 의식**(전용 러너 `tools/vpass/vpass.mjs`가 증거 체인을 돌리고 `.sapkit/vpass/`에 verdict 산출물을 남김)이 담당했다. 사용자가 **제거를 결정**했다(작성자 권고는 유지였고, 사용자가 그것을 넘어섰다). 동시에 사용자는 **"기계 확인 단계 유지"를 별도로 선택**했다 — 근거는 사용자 실측: **SAP 도구의 성공 응답이 거짓인 사례가 있었다**(CLAS 거짓 성공). 즉 죽일 것은 **이름과 의식**이고, 살릴 것은 **기계로 확인하는 단계**다.
- **결정**: ① `interactive/skills/vpass/`·`interactive/tools/vpass/` **삭제**. ② 전용 절차를 `core/procedures/verify-vpass.md` → **`verify-applied.md`("반영 확인 — machine check")**로 **개명·재저작**(절차 계수 22 유지). 옛 본문은 러너 명령줄을 조립하고 verdict를 번역하는 래퍼였고, 러너가 사라져 지시 대상이 없어졌다 — **MCP 기반 절차로 다시 썼다**: ⓐ 반영된 소스 되읽기 대조(`GetProgFullCode`/`ReadClass`/`GetInclude`/`ReadFunctionGroup`+`ReadFunctionModule`/`ReadInterface`/`ReadView`, 참조본이 있으면 `GetSourceDiff`) ⓑ 문법·활성 확인(`CheckSyntax` + `GetInactiveObjects` 0건). P1 읽기 전용이고 산출물을 남기지 않는다. ③ **완료 의미론 재기술** — `create-program`·`create-object`·`modify-object`·`policies/development-loop.md`·`agents/sap-worker.md`의 완료 조건을 **"기계 확인 + 독립 새-컨텍스트 리뷰(R-PASS)"** 양쪽 필수로. 도구 성공 응답만으로 완료 처리하는 문구는 새로 만들지 않는다(절차 Purpose가 `Create*`/`Update*` OK · `ActivateObjects` ACTIVE · 빈 `GetInactiveObjects`를 모두 "쓴 쪽의 자기 보고"로 규정한다). 상태 이름 `PROVISIONAL_WRITE`·`R-PASS`·`COMPLETE`(D-025)는 V-PASS 명칭이 아니므로 유지. ④ 두 런타임 경로 게이트에서 vpass 항목 제거. ⑤ **진입점 스킬 복원(사용자 결정)** — 사양 초안은 "스킬 17→16"이었고 구현도 그대로 갔으나, 독립 사양 리뷰가 **"「확인해줘」의 유일한 상시 로드 진입 표면이 사라진다"**(호스트에 노출되는 것은 `skills/`뿐, `core/procedures/`는 아니다)를 지적했다. 사양 자체가 "진입점 역할 유지"와 "17→16"을 동시에 요구해 **자기모순**이었으므로 사용자에게 올렸고, 사용자가 **"이름만 바꿔 살린다"**를 선택했다 → `interactive/skills/verify-applied/SKILL.md` 신설, **스킬 계수 17 유지**로 사양 정정.
- **검증(실측)**: `smoke-mcp` 0(도구 표면 **155/65 불변**) · `test-smoke-mcp` 20/20 · `check-links` 0 · 개명 게이트·경로 적합성 게이트 0 · 절차 `.md` **22 불변** · 스킬 디렉터리 17(vpass 삭제로 16 → verify-applied 신설로 17) · `interactive/` 안 `vpass` 잔존 2건(해소 기록 주석 1 + 이행 목록 1, 후자는 D-076에서 소멸).
- **대안·기각**: (a) **V-PASS 유지**(작성자 권고) — 사용자 결정으로 기각. (b) **전용 절차 삭제** — 확인 기능 자체가 소실된다, 기각(개명·재저작). (c) **스킬 없이 절차만 유지**(사양 문면) — 새 대화에서 "확인해줘"가 어디로도 라우팅되지 않는다(무중단 불변식과 충돌), 사용자 결정으로 기각.
- **정직 유보**: ⓐ 재저작 절차는 **실사용 미검증** — 이 세션에서 SAP에 실행된 적이 없다. ⓑ 옛 체인이 포함하던 **unit·ATC는 빠졌다** — 사양이 유지 대상을 ①되읽기 ②문법·활성으로 **재정의**했기 때문이고, 그만큼 기계 확인의 폭은 좁아졌다. ⓒ 다운스트림 작업자는 이 결정을 "개선"이라며 되돌리지 말 것 — **도장 제도의 부활 금지, 확인 기능의 소실도 금지**가 사용자 지시다.
- **영향**: 삭제 = `interactive/skills/vpass/` · `interactive/tools/vpass/`. 개명·재저작 = `core/procedures/verify-applied.md`. 신설 = `interactive/skills/verify-applied/SKILL.md`. 수정 = 절차 3본 · `policies/development-loop.md` · `core/project-context.md` · `agents/sap-worker.md` · 게이트 2종+음성시험 · `scripts/get-vsp.mjs`(주석). **불변** = 도구 표면 155/65 · 절차 22 · 페르소나 26 · 스킬 17.

## D-076 · 2026-08-10 · 호환층(`.sc4sap` 시대) 제거 — 사람 선행 게이트 통과 후 폴백 삭제 · 엔진 5.0.0 · 개명 게이트 재작성

- **맥락**: D-057이 런타임 경로를 `.sc4sap` → `.sapkit`으로 개명하면서 4.14.0이 **이행 기간용 병존**(R-TIE/R-NEW/R-ENV/R-PRESERVE)을 넣었다. 확인된 실사용자는 소유자 본인뿐이므로(1인 사용 확정) 병존을 영구 유지할 이유가 없다. 단 **자격증명이 구 디렉터리에 있는 채로 폴백을 지우면 접속이 끊긴다** — 그래서 사양이 **사람 선행 게이트**를 걸었다.
- **결정(선행 게이트 결과 포함)**: ① **사람 선행 게이트 통과** — 검사 결과 `~/.sc4sap`(profiles·work·bin)과 프로젝트-로컬 `.sc4sap`이 살아 있었고 `.sapkit`은 없었다. 사용자에게 보여주고 승인을 받아 **사용자가 직접** 마이그레이터를 실행했다(도구가 "에이전트 대행 금지"를 명시). 홈 스코프는 자격증명 DACL 대조에서 한 번 거부됐다 — 구 디렉터리에 Codex 샌드박스 그룹 읽기 ACE가 명시로 걸려 있어 사본(부모 상속만 받음)과 달랐다. **사용자가 그 ACE를 떼고 → 이행하고 → 새 디렉터리에 같은 ACE를 다시 붙이는** 경로로 통과. 이어 검사기 재설치(`SAPKIT_HOME_DIR` 지정)·훅 재배선까지 사용자가 수행. 재검사 실측: 두 스코프 **COEXIST_OK** · profiles 3 · `~/.sapkit/bin/vsp.exe` 존재 · `SC4SAP_*` 환경변수 프로세스·User·Machine **어느 범위에도 없음**. ② **폴백 제거** — `SC4SAP_HOME_DIR` 읽기 중단(`SAPKIT_HOME_DIR`이 유일 override, 설정됐는데 경로가 없으면 하드 `ENV_INVALID` — 조용한 폴백 없음) · `<cwd>/.sc4sap` 후보 제거 · R-TIE 타이브레이크·journal COEXIST_OK 판정·폐기 경고 제거 · `LoadedProfile`에서 `runtimeDirGeneration`/`homeGeneration` 제거, `PathReason` 5종→3종. ③ **마이그레이터와 그 음성시험 삭제**(제 역할을 마쳤다). ④ **`check-runtime-path-rename.mjs` 재작성** — 폐기 대신 **"구 세대 토큰 재등장 금지" 단순 게이트**로. 3구역·ALLOWLIST·캡·폴백 의무는 전부 소멸, **안전 앵커는 유지**(`keychain:sc4sap/` · `zrsc4sap_oop_ex` — 런타임 경로가 아니라 SAP 안에 실재하는 이름이라 개명하면 예제가 깨진다). ⑤ `conformance-runtime-dir` legacy 축소(케이스 43→26 · 안전 회귀 9군→5군 · assert 138). ⑥ **엔진 5.0.0**(4.14.3에서 major) — 문서화된 해석 경로와 공개 형태를 제거하는 파괴적 변경이고, 4.14.0이 그 병존을 minor로 **추가**했으므로 제거는 대칭으로 major. UPDATE-RUNBOOK 절차로 재번들·재핀.
- **검증(실측)**: 존속 게이트 전종 exit 0 · 음성시험 8종 exit 0(`test-setup-state` 118/118 · `test-launch-toolsurface` 56/56 · `test-doctor` 47/47 · `test-get-vsp` 21/21 · 개명 게이트 음성시험 15/15) · `cd engine && npm test` **717 passed / 9 skipped / 0 failed**(103 suites) · **번들 반영 실측**: `interactive/server/server.bundle.cjs`에서 `SC4SAP_HOME_DIR` **0건**(구 번들 2건) · **capability diff 0**(readonly 65→65 · readonly,high 155→155, 목록 동일) · `.gitattributes` `-text` 보호 온전 · `SC4SAP_`·`.sc4sap` 잔존 27파일 전부 역사·시험 자산(활성 코드 0).
- **대안·기각**: (a) **폴백 유지**(배포 사용자 보호) — 확인된 실사용자가 소유자 1인이고 이행이 끝났다, 기각. (b) **게이트 폐기** — CLAUDE.md·CI가 이름으로 참조하고, 안전 앵커(SAP 실재 이름)를 지킬 주체가 사라진다, 기각(재작성 선택). (c) **5.0.0 대신 4.15.0** — 공개 형태와 지원 경로를 없애는 변경이라 minor로 감추면 정직하지 않다, 기각.
- **정직 유보**: ⓐ **엔진 시험 733/11 → 717/9**. −18은 **은퇴한 주제**의 시험이지 커버리지 손실이 아니다(fixture 43→26에서 −17, helper −1; 5건은 "구 세대가 이제 무시되는지"를 확인하는 쪽으로 **재조준**). 그래도 절대 수가 줄었다는 사실은 남는다. ⓑ **`check-engine-provenance --rebuild`(재현 빌드) 미실행** — 이 머신(Windows+Node 24)의 `spawnSync npm.cmd` 제약. 기계 판정의 정본은 CI(Linux) 잡이고, 이 판은 **CI 미확인 상태로 커밋**된다. ⓒ 새 게이트에 **`PENDING`(인계) 경고 목록**을 두었다 — 쓰기 경계 밖 파일이라 못 고친 낡은 서술을 실패시키지 않고 경고만 한다. 목록이 비면 상수째 지워야 한다. ⓓ **구 디렉터리는 사용자 머신에 그대로 남아 있다**(copy-not-move). 이제 아무도 읽지 않으므로 사용자가 직접 지우면 된다 — 에이전트는 손대지 않았다. ⓔ 4개 `.gitignore`에서 `.sc4sap/`가 빠졌으므로 레포 루트의 잔여 구 디렉터리는 `git status`에 미추적으로 뜬다(자격증명 없음 확인 — `sap.env` 부재).
- **영향**: 삭제 = `interactive/scripts/{migrate-runtime-dir,test-migrate-runtime-dir}.mjs`. 수정 = `engine/src/`(리졸버 코어 외 6) · 엔진 시험·fixture · `interactive/server/launch.cjs` · `adapters/claude/lib/profile-resolve.mjs` · 훅 3본 · `permissions-template.json` · `tools/extract/` 2본 · `scripts/` 6본 · 게이트·음성시험 6본 · 절차 2본 · `project-context.md` · `.gitignore` 4 · CI(`win-migrate-gate` 잡 · dotenv probe 제거) · **번들 재핀 5.0.0**(sourceCommit `ace43db6`). **불변** = 도구 표면 155/65 · 자산 계수 · 설치/업데이트 경로 동작.

## D-077 · 2026-08-10 · 겉면 이름 정리 + 브랜드 표기 SAPKIT 통일 + 플러그인 v0.6.0

- **맥락**: 마켓·플러그인 설명문이 여전히 **상류 제품 서술**("Lite, harness-portable edition of SuperClaude for SAP" 등)로 자기를 소개하고 있었다. 사용자 동기의 직접 대상("원작자 고지도 없애는 진짜 나만의 제품")이되, **법적 고지와 겉면 서술은 다른 층**이다 — 전자는 유지, 후자만 정리한다.
- **결정**: ① `interactive/plugin-metadata.json` 설명문(마켓 long/short · Claude long · Codex long)을 **SAPKIT 자체 서술로 재작성** → 생성물 7종 재생성. 상류 제품명 0. ② **법적 고지 무접촉** — `LICENSE` 3종·`THIRD_PARTY_NOTICES.md`의 원저작자 고지, `interactive/README.md`의 라이선스 승계 1줄, `procedures/package-to-process.md`의 `source:` frontmatter(이식 원본 파일·커밋 핀)는 **그대로 둔다**(귀속 흔적). ③ **검사기 표기 전환** — 사용자-facing 문서·설치 안내에서 제품 호칭을 **"SAPKIT 검사기(현재 명령어 `vsp`)"**로. 명령어 `sapkit`은 재작성 판(사다리 ⑵)의 산출물이므로 **존재하지 않는 명령을 안내하지 않는다**. 설치명 변경·`get-vsp` 수정·`vsp/` 디렉터리명·릴리스 자산 재발행은 이번 판 범위 밖. ④ 문서-실체 어긋남 정정(`verify-engine.mjs` 헤더의 편입 이전 서술 등). ⑤ **브랜드 표기 `SAPKIT`으로 통일** — 실측 `SAPKIT` 124 vs `SAPKit` 40이었고, 사양·청사진·인계 문서가 쓰는 형태가 `SAPKIT`이다. `displayName`도 `"SAPKIT"`. 식별자(`sapkit`·`sapkit-engine`·`.sapkit`·`SAPKIT_HOME_DIR`)와 고지 원문·역사 인용은 예외. ⑥ **플러그인 v0.5.4 → v0.6.0** — 기능 변경(지식 감량 179→148 · 스킬 개편 · 호환층 제거 · 엔진 major)이라 마이너 범프.
- **대안·기각**: (a) 라이선스 승계 1줄까지 제거 — 귀속 흔적을 끊는다, 기각(불변식 2). (b) 설치 명령을 `sapkit`으로 먼저 바꾸기 — 오늘 설치되는 명령은 `vsp`가 사실이고, 없는 명령을 안내하는 문서가 된다, 기각. (c) 표기를 `SAPKit`으로 통일 — 소수 표기이고 사용자가 읽은 문서(사양·청사진)가 `SAPKIT`이다, 기각.
- **정직 유보**: ⓐ **마켓 문구는 사용자 최종 확인 전이다** — 최종 보고에 전문을 실어 확인받는다. ⓑ **표기 통일은 되돌리기 쉬운 결정**(`displayName` 1필드 + 산문)이고, 사용자가 `SAPKit`을 원하면 그쪽으로 되돌리면 된다. ⓒ **배포 반영 0** — push·CI green·재설치 후에야 설치본이 v0.6.0을 읽는다.
- **영향**: 수정 = `interactive/plugin-metadata.json`(설명문·`displayName`·version) · 생성물 7종 · `interactive/server/verify-engine.mjs`(헤더) · `interactive/README.md`·어댑터 README 3 · `core/procedures/{setup,troubleshooting}.md` · `skills/setup/SKILL.md` 외 표기 통일분. **불변** = `LICENSE` 3종·`THIRD_PARTY_NOTICES.md` 고지 · 도구 표면 · 기능 동작.

## D-078 · 2026-08-10 · 도구 실사 수치 정정 — D-071 ④의 109/16/61은 재대조 전 값 (BLUEPRINT §4가 정본)

- **맥락**: D-071 ④는 청사진의 엔진 도구 실사 결과를 **표면 186 / 실질 참조 109 / 훅 전용 16 / 미참조 61**(조사 315파일)로 기록했다. 그 값은 **V-PASS 제거(D-075) 이전** 트리에서 측정된 것이고, 사양 R8은 실사 표를 "R2 재기술 이후 상태와 **재대조**"하도록 요구했다. 재대조는 실제로 수행돼 `docs/BLUEPRINT.md` §4가 갱신됐지만, append-only인 D-071 본문은 고칠 수 없어 두 수치가 병존하게 됐다. 최종 리뷰가 이 불일치를 지적했다.
- **결정**: **`docs/BLUEPRINT.md` §4의 값이 정본이다** — 표면 **186** / 실질 참조 **110** / 참조 없음 **76**(권한 allowlist 전용 60 + 훅 열거 전용 16), 조사 284파일, 유령 참조 0. 110 + 76 = 186으로 카탈로그와 정합한다. D-071 ④의 109/16/61/315는 **재대조 전 값**이며, 인용하지 말 것. 차이의 원인은 `verify-applied.md` 신설(참조 +1)과 조사 대상 파일 집합의 변동(vpass 자산 삭제)이다.
- **대안·기각**: D-071 본문 수정 — append-only 규칙 위반, 기각(정정도 새 항목으로).
- **정직 유보**: ⓐ 두 측정이 같은 방법론을 썼는지 완전히 대조하지는 않았다 — 조사 파일 수가 315 → 284로 줄어든 것은 삭제 자산 때문으로 보이나 그 자체를 기계로 확인하지는 않았다. 다음에 실사를 돌릴 때는 **방법(추출 정규식·제외 규칙)을 청사진에 박아** 재현 가능하게 만들 것. ⓑ 이 항목은 수치 정정만 하고 실사 자체를 다시 돌리지 않았다.
- **영향**: 수정 = `HANDOFF.md` 재개점의 실사 수치 1줄. **불변** = `docs/BLUEPRINT.md` §4(이미 정본) · D-071 본문(무접촉).

## D-079 · 2026-08-10 · 청사진 사다리 ⑴ 착수 — SAPKIT Engine 자작 개시 · 도구 표면 186종 전량 승계 · 참조-재저작 · 증거 계층

- **맥락**: D-071이 등재만 해 둔 사다리 ⑴(SAPKIT Engine 슬림 자작)의 **착수 판**이다. 실수요 트리거 3종이 동시에 섰다. ⓐ **소유권** — renew 재구성의 출발 동기("이 프로젝트 저 프로젝트 짜깁기가 아니라 내걸로" · D-071 맥락)가 그대로 남아 있는데, 제품으로 실려 나가는 MCP 서버 번들의 소스 정본은 여전히 남의 포크다(`engine/` — TS 559파일 · handler 348파일 · 번들 8.3MB). ⓑ **포크 유지보수 부채** — 엔진 백로그 13(HANDOFF §6, 하위 13-1~13-15 · 전건 판정 대기)의 수리도, 브랜드 통일의 남은 꼬리(엔진 사용자 노출 문구 3곳의 옛 제품명 `sc4sap` — `launcher.ts:232`·`:237` · `nativeRfc.ts:55`)의 수정도 **전부 남의 구조 위에서** 해야 하고, 그때마다 재번들·재핀(UPDATE-RUNBOOK)이 따라붙는다. ⓒ **상류 리스크 재발 방지** — 상류에서 흘러든 저작물이 법적 꼬리가 되는 사태를 이미 실증으로 겪었다(GPL-3.0 31파일: D-067 등재 → D-068 규명 → D-074 전량 제거). 판단 재료도 갖춰졌다 — `docs/BLUEPRINT.md` §4의 자산 참조 실사(정본 확정은 D-078)에 이번 판이 **실사용 실사 축**(§4.7)을 더했다.
- **결정**:
  ① **착수 = 병행 제작(M1).** 새 엔진은 새 경로 `sapkit-engine/`에 짓는다. 무중단 4단(청사진 §3.1)의 ① 단계이며 구 부품(`engine/` · `interactive/server/` 번들 · 기존 게이트)에 **무접촉**이다. 제품은 이 판 내내 **구 번들로 동작한다**. 교체(③)·게이트 이관·계보 고지 은퇴(④)는 전량 검증 후 **교체 판**의 안건이다.
  ② **표면 = 도구 186종 전량 승계.** 이름·인자·응답 형태를 완전히 동일하게 두고 **개명하지 않는다**. 전송 3종(stdio/HTTP/SSE)과 RFC 백엔드 5경로(`odata`·`soap`·`native`·`gateway`·`zrfc`)도 **전부 재제작**하며, 수요순은 **제작 순서에만** 적용되고 범위에는 적용되지 않는다. **다이어트의 대상은 구조와 소유권이지 도구 표면이 아니다** — 도구·기능을 깎는 방향의 후속 제안은 이 결정을 뒤집는 것이고 새 D-항목을 요구한다. 이 범위는 제작자가 권고한 것(시작 후보군 110종대)보다 **넓은 쪽을 사용자가 명시적으로 고른 결과**다.
  ③ **저작 규칙 = 참조-재저작.** `engine/` 소스 · 번들에 구워지는 `@babamba2/*` 외부 패키지 8종(`mcp-abap-connection` · `mcp-abap-adt-clients` · auth 3종(`broker`·`providers`·`stores`) · `interfaces` · `logger` · `header-validator` — 접속·인증·클라이언트 계층 포함) · 구 엔진 jest 시험(717 passed / 9 skipped, D-076 실측)은 **읽기 전용 참고서**다. **읽는 것은 허용, 복사·붙여넣기는 금지.** 목적은 `engine/LICENSE` 계보 고지의 깔끔한 은퇴이며, **상류가 MIT이므로 이것은 법적 의무가 아니라 소유권 선택**임을 명시해 둔다. **예외 1건 — MCP 규약 계층은 공식 `@modelcontextprotocol/sdk`를 그대로 쓴다**(사용자 결정 2026-08-10): 포크가 아니라 평범한 공용 부품이고, 응답 형태가 구 엔진과 자동으로 일치해 동등성 대조가 쉬워지며, 계보 고지 은퇴에도 걸림돌이 되지 않는다. `@babamba2/*` 8종은 어느 쪽이든 **전면 금지**다.
  ④ **증거 계층 = 표면의 실사용 여부로 갈린다.** ⓐ **실사용 표면**(실호출 이력이 있는 도구·경로) = **녹화-재생 대조**(오프라인 · CI). ⓑ **미사용 표면**(꼬리 49종 · HTTP/SSE 전송 · 잔여 RFC 경로) = **도구별 계약 시험 신규 저작 + 대표 건 attended 실기**. ⓒ **전 표면 공통** = tool-catalog 대조 **diff 0** · `smoke-mcp`·`conformance-server-gates` 통과 · 마일스톤별 **실 SAP attended 확인**. 도구 × 증거 급을 추적하는 **커버리지 표**를 둔다.
  ⑤ **버그 처리 = "그럴듯한 오답·거짓 성공"은 수리하며 짓는다.** 엔진 백로그 13의 하위 항목 중 그 계열은 신 엔진에서 고쳐진 채로 태어난다. **의도적 차이 목록(divergence allowlist) 사전 등재 3건** — **13-9**(`GetSqlQuery` wide-SELECT의 WHERE 통째 무시) · **13-11**(`UpdateLocalTypes(activate_on_update:true)` 거짓 성공) · **13-13**(`GetIncludesList`가 `INCLUDE … IF FOUND`의 비실재 객체명 반환). 등재 항목은 동등성 비교에서 **제외**되되 **각각 근거 문서 + 대체 기대 시험**을 반드시 동반한다 — 제외가 곧 무증거가 되지 않게 하는 조건이다. 성능·한계·UX류 결함은 **동일 재현 후 별건 수리**. 미분류 항목은 이 기준(오답·거짓 성공 = 수리, 그 외 = 재현)으로 제작 중 분류한다.
  ⑥ **ZMCP 유지 — SAP 측 보조 오브젝트는 예외.** 신 엔진도 기설치된 `ZMCP_ADT_*`(`interactive/server/sap-assets/`의 dispatch·textpool·DDIC 계열)를 **그대로 호출한다**. SAP 오브젝트 무접촉 원칙 · 기설치본 재사용 · **추가 SAP 작업 0**.
  ⑦ **배포 정체성은 명시적 미결.** npm/MCP 레지스트리 발행 정체성(패키지명·발행 주체·범위)은 **교체 판의 안건**이며, 착수 판에서 발행 관련 작업을 벌이지 않는다.
  ⑧ **꼬리 49종은 계약에 포함하되 재평가 체크포인트 1회.** 한 달 실측에서 양쪽 증거(자산 참조 · 실호출)가 모두 0인 49종(`Delete*` 25종 전부 포함)도 ②의 전량 승계 대상이다. 다만 **최종 교체 직전에 한 번 재평가**하고, 그때의 결정은 **새 D-항목**으로 남긴다 — 지금 결정된 것이 아니다.
- **대안·기각**: (a) **시작 후보군 110종대로 좁혀 시작**(청사진 ⑴의 초기 안) — 사용자가 전량 승계를 명시 선택, 기각. 좁히면 제품 표면이 조용히 줄고 ④ⓒ의 "tool-catalog diff 0" 계약 자체가 성립하지 않는다. (b) **`Get*`/`Read*` 쌍 통합·개명을 자작과 묶기** — 지식·절차·스킬이 동시에 깨진다(청사진 §3.2 금지), 기각. 표면 재편은 교체 이후의 별건이다. (c) **상류 코드 부분 재사용(포크 후 정리)** — 계보 고지를 은퇴시킬 수 없고 유지보수 부채가 그대로 넘어온다, 기각. (d) **MCP 규약 계층까지 자작** — 규약 재구현은 소유권 이득이 없고 응답 형태 표류 위험만 는다, 기각(사용자 결정). (e) **엔진 백로그 13 전건을 신 엔진에서 동시 수리** — 동등성 대조의 기준선이 흔들린다, 기각(오답·거짓 성공 계열만 allowlist로 분리). (f) **발행 정체성 선결** — 착수 작업량과 무관하고 되돌리기 비싼 결정이라 이연(⑦).
- **정직 유보**: ⓐ **186종 전량 재제작의 공수는 미측정**이다 — 이 결정은 범위를 정했을 뿐 완주 근거를 갖고 있지 않다. ⓑ **녹화-재생 대조는 녹화 원본에 의존한다** — 실호출이 없는 표면에는 녹화가 없고, 그래서 ④ⓑ의 계약 시험 신규 저작이 짝으로 붙는다. ⓒ **divergence allowlist 3건은 등재만이고 재현 판정은 미수행**이다 — 엔진 백로그 13은 전건이 "등재만 · 판정 대기" 상태 그대로다(D-064·D-069). 신 엔진이 다르게 동작하는 것과 구 엔진이 실제로 그 결함을 갖고 있는 것은 별개이며, 판정은 제작 중에 붙는다. ⓓ **"복사가 아님"을 기계로 증명하는 게이트는 없다** — 참조-재저작의 경계는 사람 판단이다. ⓔ **실사용 실사는 소유자 1인 · 머신 1대 · 1개월의 기록**이다(2026-07-13~08-10) — 꼬리 49종 판단이 이 표본에 묶여 있고, 그래서 ⑧의 재평가 체크포인트를 뒀다. ⓕ **이 항목은 착수 기록이다** — 아래 「영향」의 신설·수정은 문서와 새 경로에 한정되고 제품 동작 변화는 0이다.
- **영향**: 신설 = `sapkit-engine/`(새 경로 · 병행 제작 · 선행 커밋의 스캐폴드). 수정 = `docs/BLUEPRINT.md`(사다리 ⑴ 승계 범위를 전량으로 전환 · §4.7 실사용 실사 축 등재). **불변** = `engine/` · `interactive/` 제품 트리 · `interactive/server/` 번들(엔진 5.0.0 현역) · 기존 게이트·CI · 도구 표면 155/186 · `LICENSE` 3종·`THIRD_PARTY_NOTICES.md` 고지 · unattended=sealed · ENGINE template-only(D-040).

## D-080 · 2026-08-11 · M1에 자격증명 참조 해석 편입 (fail-closed) + attended 진입 스크립트 신설 — 실 SAP 계정 잠금 사고에서 나온 결정

- **맥락**: D-079가 지은 M1은 오프라인 증거만 갖고 있었고(jest 793 · 게이트 37 · 픽스처 0건), attended 3구간(C1 녹화 · C2 재생 판정 · C3 실기)은 **부를 진입점이 없어** 착수 자체가 불가능했다 — `recordSequence`/`replaySequence`의 호출부가 `__tests__/` 안에만 있었다. 진입점을 짓고 첫 attended 실행을 하자 **사고가 났다**. 배포 프로파일의 `sap.env`는 `SAP_PASSWORD`에 비밀번호가 아니라 **`keychain:<service>/<account>` 참조**를 담는데(구 엔진 `engine/src/lib/secrets.ts`가 정한 형식), 신 엔진에는 그 해석 계층이 **통째로 없었다**. 참조 문자열이 그대로 비밀번호로 SAP에 날아가 401이 났고, 시퀀스 러너가 "오류 응답도 대조 대상"이라는 **올바른 이유로** 다음 단계를 계속 태워 실패 로그온이 6~7건 쌓였다. `login/fails_to_user_lock` 문턱을 넘겨 **실 계정이 잠겼다**(사용자가 SU01로 해제). 오프라인 시험 793건이 전부 놓친 결함이며, 하네스의 첫 실전 실행이 잡아냈다.
- **결정**:
  ① **자격증명 참조 해석을 M1 범위에 편입한다.** `sapkit-engine/src/profile/secrets.ts`를 **참조-재저작**(D-079 ③)으로 신설하고 `resolve.ts`에 배선한다. 스킴은 구 형식 `keychain:<service>/<account>` 그대로 — 형식을 바꾸면 기존 프로파일이 전부 깨진다. **읽기만** 구현한다(쓰기·삭제는 프로파일 관리인 `sapkit:setup`의 일이지 서버의 일이 아니다).
  ② **성질은 fail-closed다.** 해석에 실패하는 **모든** 갈래(스킴 오타 · 키체인 모듈 부재 · 항목 없음 · 빈 값 · 조회 예외)에서 **접속 객체를 만들지 않고** 이름 있는 진단(`KEYCHAIN_REF_INVALID`·`KEYCHAIN_UNAVAILABLE`·`KEYCHAIN_ENTRY_NOT_FOUND`)만 남긴다. **해석하지 못한 참조가 비밀번호 자리로 나가는 갈래는 코드에 존재하지 않는다.** 이것이 이 결정의 핵심이며, 회귀 시험이 두 갈래로 못박는다.
  ③ **`@napi-rs/keyring@1.3.0`을 `optionalDependencies`로 선언한다.** 레포에 이미 있던 것(`interactive/server/runtime-deps/keyring/`)과 같은 판이다. 늦은 `require` — 이 모듈이 없는 환경(CI·컨테이너)에서도 서버는 뜨고, **참조를 실제로 만났을 때만** 오류가 된다. (불러오기 결과를 캐시하지 않는다. 첫 판은 캐시했으나 그 캐시를 비우는 시험 전용 표면이 호출부 없이 남는 문제가 리뷰에서 드러나 함께 걷어냈다 — Node 모듈 캐시가 이미 받아 주고 호출 빈도는 접속 생성당 1회다.)
  ④ **인증 실패는 시퀀스를 중단시킨다** — `harness/auth-guard.mjs`. 401 계열 첫 건에서 전송을 끊고, 404·문법 오류·게이트 거부는 그대로 통과시킨다. **오류를 대조하는 것과 같은 자격증명으로 실패를 반복하는 것은 다른 일이다** — 후자는 계정을 잠근다. 이 가드가 처음부터 있었다면 실패 로그온은 1건에서 끝났다.
  ⑤ **attended 진입 스크립트 2종을 신설한다** — `harness/record-attended.mjs`(C1) · `harness/replay-attended.mjs`(C2). 판정 규칙은 새로 쓰지 않고 기존 라이브러리를 조립하며, 라이브러리가 보지 않는 축만 얹는다 — **강등 감지**(무접속 문구 · 전 단계 오류 · 신 엔진 오채록) · 덮어쓰기 보호 · **고객 네임스페이스 제한**(대상이 고객 객체여야 하는 **15종** — 소스를 돌려주는 8 + SAP을 바꾸는 7 — 을 **실 SAP 호출 전에** 판정하고, 목록 밖 도구는 인자·응답의 ABAP 원본 표지로 사후 차단) · 인증 실패 중단 · **P2 배치 금지**(행 데이터 픽스처는 한 건씩) · 신 엔진 진단 수집. 뒤의 넷은 리뷰 3회가 끌어낸 것이다. 픽스처 0건은 **통과가 아니라 무증거**로 종료 코드 1이다.
- **대안·기각**: (a) **임시 평문 프로파일로 C1/C2를 진행하고 keychain은 교체 판으로** — 지금 당장 움직일 수 있지만 **아무도 쓰지 않는 설정으로 동등성을 증명**하게 되고, 평문 비밀번호 파일이 디스크에 남는다. 사용자 선택으로 기각. (b) **장부(DIVERGENCES)에 축소로 등재** — 등재는 "의도적 차이"의 자리이고 이것은 결함이다(장부 규칙: 미등재 차이 = 결함). 등재하면 결함이 합법화된다, 기각. (c) **`SAP_PASSWORD_STORAGE=file` 암호화 파일 폴백도 함께 구현** — 구 엔진에서 그 폴백은 **오류 문구에만 있고 구현이 없다**(HANDOFF §6 백로그 14 신설). 없는 기능을 승계할 이유가 없다, 기각. (d) **해석 실패 시 원문을 평문 비밀번호로 되돌리기** — 오타 난 참조가 곧 비밀번호가 되어 SAP로 날아간다. 이번 사고의 재현 경로 그 자체, 기각.
- **정직 유보**: ⓐ **계정 잠금은 원인을 기계로 확정하지 못했다** — ADT/HTTP는 잘못된 비밀번호와 잠긴 계정을 똑같이 401로 돌려준다. "몇 분 전 성공한 자격증명이 실패 로그온 누적 직후 거부됐다"는 정황과 사용자의 SU01 해제로 확인했을 뿐, SAP 측 잠금 카운터를 읽지는 않았다. ⓑ **키체인 계층의 시험은 `reader` 교체점으로 돈다** — 네이티브 모듈 자체의 동작은 실 프로파일 1건으로 확인했고(접속 생성 · 참조 아님), 플랫폼 3종(Windows/macOS/Linux) 중 **Windows만 실측**이다. ⓒ **auth-guard의 판정은 문자열 정규식이다** — 401 계열을 텍스트로 알아본다. SAP이 다른 어휘로 인증 실패를 알리는 경로가 있으면 놓친다. ⓓ **재생 대조 첫 통과는 읽기 2종뿐이다**(`SearchObject`·`CheckSyntax`) — 증거 없는 도구가 **17종** 남았고 write·실데이터 계열은 전부 그 안이다. 배관 확인 시나리오에서 `GetClass`는 **표준 객체의 원본 소스를 커밋하게 되므로**, `GetInactiveObjects`는 **공유 시스템의 가변 상태를 기대값으로 굳히므로** 각각 빠졌다(리뷰 1차·2차). ⓔ **이 판의 attended 실행은 P1(읽기)에 한정됐다** — P3 write와 P2 실데이터는 아직 한 번도 태우지 않았다.
- **영향**: 신설 = `sapkit-engine/src/profile/secrets.ts` · 그 시험 · `harness/auth-guard.mjs` · `harness/record-attended.mjs` · `harness/replay-attended.mjs` · `harness/scenarios/`(형식 문서 + 읽기 전용 예시) · `fixtures/example-read-only.json`(첫 실증거). 수정 = `sapkit-engine/src/profile/resolve.ts`(fail-closed 배선) · 그 시험 · `package.json`(optionalDependencies) · `harness/README.md` · `harness/DIVERGENCES.md`(**D19·D20 등재** — 빈 문자열 처리 · 해석 실패 시 강등) · `HANDOFF.md`. **불변** = `engine/` · `interactive/` 제품 트리 · 번들(엔진 5.0.0 현역) · 기존 게이트·CI · 도구 표면 · D-079의 범위 결정 전부.

## D-081 · 2026-08-13 · 사다리 ⑴ 마일스톤 체계 확정 (M1 잔여 ~ M6) — 뼈대 먼저 · 도구는 증거 방식으로 · D8→M6 · D15→M2

- **맥락**: D-079가 사다리 ⑴(SAPKIT Engine 자작)을 착수하며 정의한 마일스톤은 **`M1` 하나뿐**이었다. M1의 오프라인 구간은 끝나 PR #1로 main에 머지됐지만 **M1은 아직 열려 있다** — 완료 판정 8항목 중 둘이 미충족이다: **재생 대조 전건 통과**(M1 도구 19종 중 **7종만** 증거가 있고 12종이 미증거) · **실 SAP 대표 절차 실기**(미수행). 그리고 **M2 이후가 어디에도 정의돼 있지 않았다.** 그 공백이 이미 실해를 냈다 — `sapkit-engine/harness/DIVERGENCES.md`의 두 항목이 **존재하지 않는 번호**를 해소 시점으로 적어 두고 있었다(**D8** 잔존 축소 3건 = "M2 이후, 늦어도 교체 판 이전" · **D15** destination·broker 인증 미구현 = "인증 확장(Basic 외) 마일스톤"). 여기서의 `D8`·`D15`·`D18`은 의도적 차이 장부의 일련번호이며 이 결정 로그의 `D-0xx`와는 다른 체계다. **이 항목은 코드를 짓지 않는다** — 남은 작업의 덩어리 경계와 각 덩어리의 완료 판정을 문서로 확정하고, 위 두 참조를 실재하는 번호에 거는 것이 전부다.
- **결정**:
  ① **경계의 축 = 뼈대를 앞에 몰아 닫고, 도구는 증거 방식으로 둘로 가른다.** 남은 일을 **뼈대**(접속 방식 · 전송 · RFC 경로)와 **도구 물량**으로 나누고 뼈대를 앞에 둔다. 근거 둘. **상태 정합** — 진짜 남은 뼈대는 전송 2종 · RFC 4경로 · 인증 확장 셋뿐이고 위험이 거기 몰려 있으므로 앞에서 닫는다. **증거 계층과 1:1** — D-079 ④가 증거 방식을 표면의 실사용 여부로 이미 갈라 놓았으므로(실사용 = 녹화-재생 대조 / 미사용 = 계약 시험 신규 저작), 도구를 그 경계로 자르면 **한 마일스톤 안에서 증거 방식이 하나로 통일된다.**
  ② **M1 잔여 ~ M6.** **M1(진행 중)** = 잔여 둘 — 미증거 도구 12종의 녹화·재생 대조 + 대표 절차 실기 1건. **M2** = 접속 방식 확장(destination · service-key · broker 인증, `--mcp=<destination>`·`--env=<name>` 통로). **M3** = 전송 2종(HTTP·SSE) + RFC 4경로(`soap`·`native`·`gateway`·`zrfc`) — **뼈대는 여기서 끝난다.** **M4** = 도구 실호출 116종(녹화-재생 대조). **M5** = 나머지 70종(자산참조만 21 + 꼬리 49 — 계약 시험 신규 저작). **M6** = 교체 직전 관문. **순서는 M1 → M2 → M3 → M4 → M5 → M6으로 고정**하고, M 안에서의 병행 여부는 정하지 않는다. 각 M의 완료 판정 전문은 `docs/BLUEPRINT.md` 사다리 ⑴ 절의 마일스톤 체계 표가 정본이다. **116/70 분할의 기준은 같은 문서 §4.7의 실사 정본**이며, 실사 수치가 갱신되면 경계도 따라 움직인다 — M4·M5의 정의는 *수치*가 아니라 *증거 방식*이다.
  ③ **전 M 공통 완료 요건 6개** (M1 잔여부터 M6까지 전부에 적용, M1 완료 판정 8항목의 형을 승계): jest 스위트 + `sapkit-engine` CI 잡 green · **기존 제품 게이트 전종 여전히 green**(구 부품 무접촉의 기계 증명) · 안전 게이트 적합성 + 음성시험 통과(tier · 블록리스트 · 실데이터 2종) · **노출 제어 회귀 0**(무프로파일 inspection-only / onprem / readonly 세 상태의 tools/list 분기가 그 M의 표면에 대해 유지) · 그 M의 증거 급이 커버리지 표에 기록 · **마일스톤별 실 SAP attended 확인 1건**(소유자 attended 세션 · 전용 DEV 연습 패키지 안 · 배치/서브에이전트 무인 실행 금지).
  ④ **교체 전 필수 2건 + D8 + 꼬리 49종의 자리를 지정한다.** **D15 → M2** — D15가 스스로 "인증 확장(Basic 외) 마일스톤"이라 적었고 M2가 정확히 그것이다. 미해소 교체 시 destination 인증 등록은 접속을 잃는다. **D18 → M6** — D18 본문이 "교체 판에서 적합성 러너의 분류 어휘를 갱신"이라 적었다. 단 **M6 시점엔 아직 구 번들이 현역이므로 갱신은 '교체'가 아니라 '확장'이다** — 신 문구로 바꾸면 그 순간 구 번들 판정이 깨지고, 안 넓히면 교체 후 신 엔진의 정상 거부가 `OTHER`로 떨어진다. **두 문구를 다 인식하도록 넓히는 것**이 맞다. **D8 → M6** — D8의 판정 자리는 마일스톤이 아니라 **관찰 조건**이다("C1 녹화에서 발동이 관찰되면 그때 승계"). 관찰이 다 모이는 시점이 관문이며, 원래 문구의 실질 제약("늦어도 교체 판 이전")과 어긋나지 않는다 — "M2 이후"는 하한이었다. **꼬리 49종 재평가 → M6** — D-079 ⑧이 이미 "최종 교체 직전 1회 + 새 D-항목"으로 못박아 뒀고, 이 항목은 그 자리에 **번호만 붙인다.**
  ⑤ **정본 위치 = `docs/BLUEPRINT.md`의 사다리 ⑴ 절.** 이 문서가 CLAUDE.md 문서 계약에서 이미 "재구성 계획(사다리 단계 · 끝그림 · 도구 실사)의 정본"으로 선언돼 있고, ⑴의 「검증 기준」이 바로 옆이라 한 화면에서 읽힌다. **다만 「검증 기준」 5개는 사다리 ⑴ 전체의 끝 판정이고 M-표는 그 아래 단계다** — M 하나가 닫히는 것은 ⑴이 끝났다는 뜻이 아니며, 새 절의 도입 문장이 이 층위 차이를 명시한다.
  ⑥ **M6은 판정하는 자리이지 짓는 자리가 아니다 — 예외 하나.** D8 관찰이 **양성**이면(406/415 재협상 · discovery 외 폴백 · `skipSessionType` 중 하나라도 발동이 관찰되면) 그 항목은 결함으로 승격되고 승계 제작이 필요해진다. 그 경우 **M6은 판정만 하고 제작은 뼈대 계층(M3 성격)의 추가 작업으로 다룬다.** 관문이 새 기능을 짓지 않는다는 원칙과 충돌하지 않게 하기 위함이며, 분량과 일정은 관찰 시점의 판단이다.
  ⑦ **이 항목은 D-079를 뒤집지 않는다 — 그 안에서 순서만 정한다.** 도구 표면 **186종 전량 승계** · **개명 금지** · 참조-재저작 · MCP 규약 계층의 공식 SDK 예외 · ZMCP 유지는 전부 **불변**이다. M-체계는 *무엇을 만드는가*가 아니라 *무엇을 먼저 만드는가*를 정한 것이다. 범위를 깎는 방향의 후속 제안은 이 항목이 아니라 **D-079를 뒤집는 것**이고 별도 D-항목을 요구한다.
- **대안·기각**: (a) **뼈대 셋을 각각 한 M으로 두고 도구 167종을 통짜 한 M으로** — 마지막 M 하나가 전체 노동의 대부분이 되어 그 안에서 진도를 볼 눈금이 없다, 기각. (b) **도구 개수로 자른다**(60 → 116 → 137 → 186) — 진도가 숫자로 보이는 이점이 있으나 뼈대 셋이 여러 M에 쪼개져 들어가 **위험이 뒤로 밀리고** D15가 어느 M인지도 흐려진다, 기각. (c) **증거 방식만으로 자른다**(실호출 → 자산참조만 → 꼬리) — 증거 방식이 M마다 하나로 통일되는 이점은 채택안과 같으나 **접속 방식 확장(D15)이 도구 M 안에 묻혀** 뼈대가 끝난 시점이 관측되지 않는다, 기각. (d) **M1 잔여를 뒤로 흡수한다**(재생 12종 → M4 · 실기 → 각 M 공통 요건) — 빨리 M2로 갈 수 있으나 **증거가 빈 채로 뼈대 작업이 앞선다.** M1이 자기 검증 절차를 못 돈 상태에서 그 위에 쌓는 것이 된다, 기각. (e) **M1 잔여를 별도 번호로**(M1.5 등) — 장부는 정확해지나 번호 체계가 느슨해진다. **M1을 열어 두는 것**으로 같은 효과를 얻는다, 기각.
- **정직 유보**: ⓐ **M1의 19종 중 몇 종이 실호출 116에 속하는지 실측하지 않았다** — 보완 4종(`GetProgram`·`CreateProgram`·`CreateInclude`·`GetSourceDiff`)의 소속이 미확인이다. M4·M5의 완료 판정을 **집합 전량**으로 쓴 것이 이 미확인을 우회한다 — 겹침을 계산할 필요가 없다. ⓑ **M 안에서의 병행 가능 여부는 정하지 않았다** — 도구 작업 일부는 뼈대 완성 전에도 가능하지만 그 판단은 각 M 착수 시점의 일로 남긴다. ⓒ **116/70 분할은 소유자 1인 · 머신 1대 · 1개월(2026-07-13~08-10) 표본에 묶여 있다**(D-079 정직 유보 ⓔ) — 그래서 M4·M5를 수치가 아니라 증거 방식으로 정의했다. ⓓ **각 M의 공수는 미측정이다** — D-079 정직 유보 ⓐ가 그대로 유효하다. 이 항목도 범위와 순서를 정했을 뿐 완주 근거를 갖고 있지 않다. ⓔ **이 판은 작업 가지 `dryforge/tmp-practice-scenarios`에 커밋된다**(사용자 결정) — 그 가지에는 PR #2가 열려 있으므로 **PR #2가 머지돼야 M-표가 main에 도달한다.** 머지하지 않기로 하면 계획표도 함께 사라진다. ⓕ **공유 문서 4개가 끝난 사이클의 일회용 작업 문서를 각주로 인용하는 곳이 13곳 있다** — `sapkit-engine/harness/DIVERGENCES.md` 9 · `harness/replay/README.md` 2 · `harness/old-surface/README.md` 1 · `harness/scenarios/README.md` 1. 그 작업 문서는 커밋되지 않는 폴더(`.dryforge/001/`)에 있어 **다른 머신에서는 가리킬 대상이 없다.** 영구 문서가 일회용 문서를 가리킨 흠이며, **이 항목은 13곳 중 하나도 고치지 않았다** — 백로그. ⓖ **의도적 차이 장부의 커버리지 공백 3건도 배정하지 않았다** — 「채록하지 않기로 한 경로」의 `transport_request` 계열 6종과, 「C1에서 확인할 것」 중 D8에 속하지 않는 둘(잠금 보유 중 CSRF 재취득이 stateless인지 · 클라이언트 쿠키 고정이 write 403을 막는지). **차이가 아니라 관찰·커버리지 항목**이라 M-표에 넣지 않았다. 실질 자리는 M6으로 보이나 **이 항목이 배정하지 않는다** — 백로그.
- **영향**: 수정 = `docs/BLUEPRINT.md`(사다리 ⑴ 절에 마일스톤 체계 표 + 공통 요건 + M6 예외 신설) · `sapkit-engine/harness/DIVERGENCES.md`(D8·D15의 해소 마일스톤을 실재 번호로 결선하고 정의 위치를 함께 가리킴 — 두 항목의 나머지 본문 무수정) · `docs/reference/DECISIONS.md`(이 항목 append) · `HANDOFF.md`(재개점). **코드 0줄.** **불변** = D-079의 범위 결정 전부(186종 전량 승계 · 개명 금지 · 참조-재저작 · MCP SDK 예외 · ZMCP 유지 · 배포 정체성 미결) · `engine/` · `interactive/` 제품 트리 · `sapkit-engine/src/` · 번들(엔진 5.0.0 현역) · 기존 게이트 · CI · 안전 바닥선(3층 방어 · 실데이터 2종 상시 게이트 · attended-only · unattended=sealed).

## D-082 · 2026-08-13 · 마일스톤 완료를 「짓기 완료 / 증거 완료」 두 단계로 분리 — 오프라인 대량 제작 판의 근거 (D-081의 순서 고정은 증거 축으로 존속)

- **맥락**: D-081이 사다리 ⑴의 마일스톤 체계를 확정하며 **제작 순서를 M1 → M2 → M3 → M4 → M5 → M6으로 고정**했고, 그 ③(전 M 공통 완료 요건 6개 · 전문은 `docs/BLUEPRINT.md` 사다리 ⑴ 절의 M-표)은 **마일스톤마다 실 SAP attended 확인 1건**을 요구한다. 그런데 **M1은 아직 열려 있고 그 잔여가 전부 SAP 접속을 요구한다** — 재생 대상 10종의 녹화·재생 대조 · `CreateInclude` 실기 · 대표 절차 실기(C3). 이 셋은 소유자 attended 세션이 잡혀야만 움직인다. 그 결과 **세션이 잡히기 전까지는 오프라인으로 지을 수 있는 것까지 전부 멈춘다** — 도구 물량(M4·M5)도, 뼈대(M2·M3)도, 접속 없이 지을 수 있는 부분이 남아 있는데 순서 고정이 그것을 막는다. 이 항목은 그 교착을 푸는 판(`dryforge/offline-bulk-build` · 과제 34개 · **오프라인 전용**)의 근거이며, 그 판이 위 두 규칙과 정면으로 부딪힌다는 사실을 **조용히 어기지 않고 결정으로 해소**한다. **이 항목은 코드를 짓지 않는다** — 완료의 눈금을 둘로 나누고, 이 판이 어디까지 가는지를 못박는 것이 전부다.
- **결정**:
  ① **마일스톤 완료를 두 단계로 나눈다.** **`짓기 완료`** = 그 M의 제작물이 **오프라인 증거까지 초록**인 상태. 구체적으로 D-081 ③의 공통 요건 6개 중 SAP 접속을 요구하지 않는 것 전부 — jest 스위트 + `sapkit-engine` CI 잡 green · **기존 제품 게이트 전종 여전히 green**(구 부품 무접촉의 기계 증명) · 안전 게이트 적합성 + 음성시험 통과(tier · 블록리스트 · 실데이터 2종) · **노출 제어 회귀 0**(무프로파일 inspection-only / onprem / readonly 세 상태의 `tools/list` 분기) · 그 M의 증거 급이 커버리지 표에 기록. **`증거 완료`** = 거기에 **SAP 접속을 요구하는 증거**가 붙은 상태 — 실사용 표면의 녹화-재생 대조 실물 픽스처 · 미사용 표면의 대표 건 attended 실기 · **마일스톤별 실 SAP attended 확인 1건**(소유자 attended 세션 · 전용 DEV 연습 패키지 안 · 배치/서브에이전트 무인 실행 금지). **`증거 완료`가 되기 전에는 그 M이 "닫혔다"고 말하지 않는다** — 진척 보고·`HANDOFF.md`·대장 어디에서도 `짓기 완료`를 완료로 쓰지 않는다.
  ② **이 판이 도달하는 지점 = M2·M3·M4·M5의 `짓기 완료`.** 네 M 모두 **`증거 완료`는 열려 있다.** 이 판이 끝나도 사다리 ⑴은 닫히지 않고, M 하나도 닫히지 않는다.
  ③ **M1은 이 판의 범위 밖이다.** 위 맥락의 잔여 셋은 전부 SAP 접속을 요구하므로 **나중의 attended 세션에 속한다.** 예외 하나 — **커버리지 배선**(`sapkit-engine/harness/replay-attended.mjs`가 커버리지 표에 `attended`·`contractTests` 급을 넘기지 않는 것)은 오프라인 결함이므로 **이 판이 처리한다.** 이것은 M1을 닫는 작업이 아니라 M1이 닫힐 때 쓰일 계기를 고치는 작업이다.
  ④ **D-081을 뒤집지 않는다 — 순서 고정은 `증거 완료`의 순서로 살아남는다.** 증거를 태우는 순서는 여전히 **M1 → M2 → M3 → M4 → M5 → M6**이다. 이 판이 앞당기는 것은 **`짓기` 축 하나**뿐이다. D-081 ②의 M 정의와 경계(뼈대 먼저 · 도구는 증거 방식으로 둘) · ③의 공통 요건 6개 · ④의 D8→M6 · D15→M2 · D18→M6 · 꼬리 49종 재평가→M6 배정 · ⑤의 정본 위치(`docs/BLUEPRINT.md` 사다리 ⑴ 절) · ⑥의 M6 예외는 **전부 불변**이다.
  ⑤ **D-079도 뒤집지 않는다.** 도구 표면 **186종 전량 승계** · **개명 금지** · 참조-재저작(`@babamba2/*` 8종 전면 금지) · MCP 규약 계층의 공식 SDK 예외 · ZMCP 유지 · 배포 정체성 미결 · **안전 바닥선**(3층 방어 · 실데이터 2종 상시 게이트 · attended-only · `unattended=sealed`)은 전부 그대로다. 이 판은 *무엇을 만드는가*도 *언제 증거를 다는가*도 바꾸지 않고, **오프라인으로 지을 수 있는 것을 언제 짓는가**만 바꾼다.
  ⑥ **판 단위 순차로 확정한다 — 한 번에 한 판.** 도구를 올리는 모든 과제가 `sapkit-engine/src/tools/registry.ts` **한 파일**에 붙는다(그 파일이 스스로 "**유일한 등록 지점**"이라 선언한다). 판을 겹쳐 돌리면 **매 판마다 그 한 파일에서 충돌**하고, 충돌 해소가 곧 등록 누락의 통로가 된다. D-081 정직 유보 ⓑ는 "M 안에서의 병행 여부"를 각 M 착수 시점의 일로 열어 두었는데, **이 항목이 그 미결을 판 단위 순차로 닫는다.** 한 판 **안**의 과제 병행은 그대로 허용된다 — 닫는 것은 판과 판의 겹침이다.
  ⑦ **문서 반영.** 이 항목을 `docs/reference/DECISIONS.md`에 **append**하고(기존 항목 무수정), `docs/BLUEPRINT.md`의 M-표에 **`짓기 완료`/`증거 완료` 두 칸**을 반영한다. 후자는 같은 판의 별도 과제 몫이다.
- **대안·기각**: (a) **D-081대로 M1의 SAP 증거를 다 채우고 M2로 간다** — 원칙상 가장 깔끔하고 "증거 없는 것 위에 쌓지 않는다"(D-081 대안 (d) 기각 사유)를 그대로 지킨다. 그러나 M1 잔여가 **전부 attended 세션에 묶여 있어** 세션이 잡히기 전까지 오프라인으로 지을 수 있는 것이 전부 멈춘다. 기각 — 다만 그 원칙은 버려지지 않고 **`증거 완료` 축에 그대로 보존**된다. (b) **완료 정의를 그대로 두고 조용히 어긴다**(순서만 섞고 로그는 손대지 않음) — 34개 과제가 도는 동안 결정 로그는 **이 판이 대놓고 어기는 순서 고정을 현행으로** 들고 있게 되고, 다음 세션이 로그를 믿으면 실제 상태를 오독한다. 기각. (c) **D-081을 폐기하고 순서 고정을 없앤다** — 순서 고정의 근거(위험이 뼈대에 몰려 있음 · 한 M 안에서 증거 방식이 하나로 통일됨)는 **증거 축에서 여전히 유효**하다. 축 하나가 걸린다고 항목 전체를 버릴 이유가 없다. 기각. (d) **`짓기 완료`를 새 마일스톤 번호로 쪼갠다**(M2a/M2b …) — 장부는 정확해지나 번호가 두 배가 되고 D-081 ④의 D8·D15·D18 배정이 어느 쪽 번호를 가리키는지 흐려진다. **같은 M에 칸을 둘로 두는 것**으로 같은 효과를 얻는다. 기각(D-081 대안 (e)와 같은 사유). (e) **판을 여럿 동시에 돌려 총 시간을 줄인다** — 등록점 한 파일 충돌이 매 판 반복되고, 그 해소 과정이 도구 등록 누락의 통로가 된다. 기각(⑥).
- **정직 유보**: ⓐ **이 판은 SAP 접속 증거를 하나도 얻지 않는다** — 녹화 0 · 재생 0 · 실기 0 · 실접속 0. 이 판에서 태어나는 도구는 전부 **오프라인 증거만** 갖는다. 그 부채는 사라지지 않고 대장 `sapkit-engine/TOOL-LEDGER.md`가 **수로 보고한다** — 증거 급별 개수가 곧 남아 있는 attended 노동량이다. **부채를 눈에 보이게 두는 것이 이 분리의 값**이며, 대장이 그 값을 잃으면 분리도 함께 무의미해진다. ⓑ **오프라인 계약 시험은 신 엔진이 스스로 정한 기대값을 통과한 것**이지 구 엔진·실 SAP과 같다는 증거가 아니다. `짓기 완료`를 완료로 읽는 순간 그 차이가 지워진다 — 두 칸을 나눈 이유가 정확히 이것이다. ⓒ **`짓기 완료`에서 `증거 완료`까지의 공수는 미측정이다** — D-079 정직 유보 ⓐ와 D-081 ⓓ가 그대로 유효하다. 이 항목도 눈금과 순서를 정했을 뿐 완주 근거를 갖고 있지 않다. ⓓ **이 항목이 append되는 시점에 D-081은 `main`에 없다.** D-081 정직 유보 ⓔ가 경고한 상황("PR #2가 머지돼야 M-표가 main에 도달한다")이 **실제로 어긋난 방향으로 일어났다** — PR #2는 D-081 커밋들보다 **먼저** 머지됐고(`b52afc5`), D-081과 `docs/BLUEPRINT.md`의 M-표는 미머지 가지 `dryforge/tmp-practice-scenarios`(head `c5088d3`)에만 남아 있다. 이 판의 가지도 `b52afc5`에서 갈라졌으므로 **이 파일에서는 D-080 다음에 D-082가 온다.** 번호를 D-081로 쓰지 않은 것은 **충돌을 피하려고 자리를 비워 둔 것**이고, 그 가지가 합류하면 순서가 메워진다. **합류하지 않으면 이 항목이 인용하는 D-081과 M-표는 실재하지 않는 문서가 된다** — 판을 닫기 전에 합류 여부를 결정해야 한다. ⓔ **판 단위 순차(⑥)는 등록점이 한 파일이라는 *지금의* 구조에서 나온 판단이다** — 등록점을 쪼개면 근거가 사라지고 재검토 대상이 된다. 등록점 분할 자체는 표면을 건드리지 않으므로 D-079 ②(개명 금지)와 무관한 별건이다. ⓕ **`짓기 완료`의 요건 목록(①)은 D-081 ③의 6개를 접속 요구 여부로 가른 것**이고, 그 6개가 접속 요구/비요구로 깨끗이 갈리는지는 **M-표 전문과 대조하지 않았다** — 대조와 표 반영은 같은 판의 BLUEPRINT 과제 몫이며, 어긋나면 그 과제가 이 항목을 정정하는 새 항목을 요구한다.
- **영향**: 수정 = `docs/reference/DECISIONS.md`(이 항목 append) · `docs/BLUEPRINT.md`(M-표에 `짓기 완료`/`증거 완료` 두 칸 — 같은 판의 별도 과제) · `HANDOFF.md`(재개점 · 진척 표 — 같은 판의 별도 과제). **이 항목 자체는 코드 0줄.** **불변** = D-079의 범위 결정 전부(186종 전량 승계 · 개명 금지 · 참조-재저작 · MCP SDK 예외 · ZMCP 유지 · 배포 정체성 미결) · D-081의 M 정의·경계 · 공통 요건 6개 · D8/D15/D18·꼬리 49종 배정 · M6 예외 · 정본 위치 · `engine/` · `interactive/` 제품 트리 · 번들(엔진 5.0.0 현역) · 기존 제품 게이트 전종 · CI · 안전 바닥선(3층 방어 · 실데이터 2종 상시 게이트 · attended-only · `unattended=sealed`).

## D-083 · 2026-08-14 · 꼬리 49종 재평가 관문 결과 = **전량 유지** — 짓기 직전에 물었고, 사용자가 전량 제작을 택했다

- **맥락**: D-079 ⑧이 **"교체 직전 재평가 1회"**를 예약했고, D-081 ④가 그 자리를 **M6**에 배정했다. 그런데 오프라인 대량 제작 판이 **꼬리를 맨 마지막 묶음으로 모으면서** 문제가 드러났다 — 그 예약을 그대로 M6까지 두면, 재평가 시점에 꼬리 49종은 **이미 다 지어져 있다.** 다 지어 버린 뒤의 재평가는 판단이 아니라 **추인 절차**다(`spec.md` §4.4.2 · §12). 그래서 이 판은 재평가를 **짓기 직전**으로 앞당겨 관문 하나를 세웠고, 이 항목이 그 관문의 결과다.
  같은 판의 실사용 축 재측정(`docs/BLUEPRINT.md` §4.7 재측정본)이 **꼬리 49종의 이름을 처음으로 레포 안에 확정**했다는 사실도 이 관문의 전제다 — 그전에는 총계(`꼬리 49`)만 있었고 **이름 목록이 레포 어디에도 없어** 재평가 자체가 실행 불가능한 규칙이었다.
- **결정**:
  ① **꼬리 49종을 전량 유지한다 — 이 판에서 전부 짓는다.** 제외 0종.
  ② **관문은 실제로 열렸다.** 목록(삭제 계열 25종 + 그 밖 24종)과 그 성질(호출 0 · 자산 참조 0 · 삭제 계열은 오프라인 검증 원리상 불가)을 **짓기 전에** 사용자에게 보고했고, 제시된 선택지는 셋이었다 — 전량 유지 / 삭제 계열 25종만 미룸 / 꼬리 49종 전부 미룸. **사용자가 전량 유지를 택했다.**
  ③ **`spec.md` §11-4의 합격 조건(대장의 `안 지음` = 0)이 그대로 유지된다.** ②의 다른 두 선택지는 그 조건을 고쳐야 했으므로, 전량 유지는 이 판을 원래 정의대로 닫는 유일한 길이기도 하다.
  ④ **D-079 ②(표면 186종 전량 승계)는 이 관문으로 흔들리지 않는다.** 관문이 물은 것은 *범위*가 아니라 *이 판에서 지을지*다 — 범위 자체는 D-079 ②로 이미 정해져 있고 이 항목은 그것을 뒤집지 않는다(`spec.md` §12).
  ⑤ **삭제 계열 25종의 요구 증거 급은 `attended 실기`로 대장에 남는다.** 재생 대조가 원리상 불가능하기 때문이다 — 생성은 두 번째 실행에서 "이미 있다"로, 삭제는 "없다"로 실패한다(`spec.md` §3.3 사다리 1). 지어도 이 판에서는 **`지음 · 증거 대기`**이며, 그 25종이 곧 나중 attended 세션의 작업량이다.
- **대안·기각**: (a) **삭제 계열 25종만 미룬다** — "위험한 것부터 미룬다"는 직관에 맞고 attended 부채도 25종만큼 줄어든다. 그러나 그 25종은 **구 엔진에 이미 있는 기능**이라, 미루면 새 엔진이 그만큼 덜 갖춘 채로 남고 교체 판이 그 구멍을 다시 계산해야 한다. 또한 삭제 도구를 **짓는 것**과 **실행하는 것**은 다른 일이다 — tier 게이트·녹화 사전 검사가 실행 쪽을 막고 있고, 그 방어는 이 판에서 이미 기계로 확인됐다. 기각(사용자 판단). (b) **꼬리 49종 전부 미루고 137종에서 멈춘다** — 지금까지 지은 것에 SAP 증거를 붙이는 쪽으로 힘을 먼저 쓰겠다는 선택. 합리적이나 `안 지음`이 49로 남아 이 판의 합격 조건을 고쳐야 하고, **"다음 판이 무엇부터 하는가"가 다시 열린다** — 이 판이 없애려던 상태다. 기각(사용자 판단). (c) **관문 없이 그냥 전량 짓는다** — 결과는 같지만 D-079 ⑧이 예약한 판단 기회가 조용히 사라진다. 결과가 같더라도 **물어본 것과 안 물어본 것은 다르다.** 기각.
- **정직 유보**: ⓐ **재평가의 근거 데이터는 소유자 1인 · 머신 1대 · 1개월이다**(`docs/BLUEPRINT.md` §4.7 측정 한계). 다른 사용자의 분포는 다를 수 있고, **호출 0이 "필요 없음"의 증명이 아니다.** 전량 유지는 그 불확실성 위에서 **보수적인 쪽**을 택한 것이기도 하다. ⓑ **이 관문이 D-079 ⑧의 예약을 소진하지 않는다.** D-079 ⑧이 예약한 것은 **교체 직전**의 재평가 — *구 번들을 새 엔진으로 갈아끼울 때 무엇을 표면에 남길 것인가* — 이고, 이 관문이 물은 것은 **짓기 직전** — *이 판에서 지을 것인가* — 다. 묻는 시점도 대상도 다르므로 M6의 자리는 그대로 남는다. 다만 그때는 49종이 이미 지어져 있으므로, **교체 판의 재평가는 "짓지 말자"가 아니라 "표면에서 뺄 것인가"를 묻게 된다.** ⓒ **이 판이 끝나도 49종 중 어느 것도 SAP에서 한 번도 돌지 않았다** — 삭제 계열 25종은 특히, 오프라인 계약 시험이 통과했다는 사실이 **실제로 지운다**는 증거가 아니다. 대장이 그것을 `증거 대기`로 세는 것이 그 사실의 유일한 기록이다. ⓓ **이 항목은 코드 0줄이다.** 제작은 별도 과제(`T34`)가 하고, 그 결과는 대장이 보고한다.
- **영향**: 수정 = `docs/reference/DECISIONS.md`(이 항목 append). **불변** = D-079 전부(186종 전량 승계 · 개명 금지 · 참조-재저작 · 안전 바닥선) · D-081의 M 정의·경계·공통 요건 · D-082의 두 단계 완료 정의 · `spec.md` §11의 합격 조건 11개 · `engine/` · `interactive/` 제품 트리 · 번들(엔진 5.0.0 현역) · 기존 제품 게이트 전종.

## D-084 · 2026-08-15 · 사다리 완주를 「짓기 우선」으로 재배열 — SAP 증거는 최종 테스트 판으로 이연 · 판 큐 정본 `docs/RUN-PLAN.md` 신설

- **맥락**: 직전 재개점(2026-08-14)은 다음 작업을 **M1의 SAP 증거 태우기**로 고정했고, 「막힌 것 ⓑ」는 "오프라인으로 더 밀 수 있는 것이 없다"고 적었다. 그런데 그 문장은 **⑴(엔진)에 한한 사실**이다 — 사다리 전체로 보면 ⑵ 검사기는 검증 기준까지 오프라인(코퍼스 판정 diff 0 · exit code 계약)이라 **은퇴까지 SAP 없이 완주 가능**하고, ⑶ 지식 재저작은 코드 부품과 독립(BLUEPRINT §2.1 — "가장 김 · 병행 가능")이며, ⑴에도 잔여 코드(M2 UAA·JWT, D18 어휘, keyring `--omit=optional` CI)가 남아 있다. 사용자가 "⑶~⑷까지 전부 짓고 테스트는 최종으로 뺀다"는 방향을 명시했고, 아울러 판(dryforge ready→go 사이클)마다 3-doc이 머신 로컬 `.dryforge/`에 아카이브돼 **판 사이 맥락이 소실되는 문제**(git 밖 · 타 머신 불가시 — D-081 정직 신고 ⑥이 실증)를 함께 해소하기로 했다.
- **결정**:
  ① **다음 작업을 M1 증거에서 「사다리 ⑵·⑶·⑴ 잔여 코드의 오프라인 완주」로 바꾼다.** attended SAP 증거는 **최종 테스트 판(판6)** 하나로 모아 M1→M6 순서 그대로 태운다. D-082가 판 단위로 세운 「짓기 완료/증거 완료」 분리를 사다리 전체로 확장한 것이며 재정의가 아니다.
  ② **판 큐의 정본으로 `docs/RUN-PLAN.md`를 신설한다** — 판1(⑵ 검사기) → 판2(⑶-a 결정+집행) → 판3.x(⑶-b 반복) → 판4(⑶-c 집필) → 판5(⑴ 잔여 코드) → 판6.x(최종 테스트 판 · attended) → 판7(교체+`engine/` 은퇴) → 판8(⑷ 은퇴). 판1↔판2~4 병행 허용. 판 하나 = ready→go 1사이클이고, **판 완료 조건에 큐 갱신이 포함된다.** 판 사이 맥락은 `.dryforge/` 아카이브가 아니라 이 git 정본이 든다.
  ③ **판6이 열릴 때 결정할 것을 미리 등재한다** — 재생 대상 96종 전량 채록 vs 실사용-우선 채록 + 꼬리 증거 기준 인하(별도 D-append). 지금 정하지 않는다 — 판1~5의 결과와 실사용 분포를 본 뒤가 판단 시점이다.
- **대안·기각**: (a) **M1 증거부터(직전 재개점 그대로)** — 순서는 자연스러우나 크리티컬 패스가 아니다. ⑶이 최장 극(청사진 명시)이고 제품은 그동안 구 번들이라 증거 이연의 사용자 리스크가 0이다. 증거 노동을 먼저 태우면 끝그림 도달이 그만큼 늦어진다. 기각(사용자 판단). (b) **실사용(도그푸딩)으로 검증을 대체** — 대장은 판정 파일만 입력으로 받고(D-082 ①) §3.2가 검증 없는 교체·은퇴를 금지한다. 대신 판6에서 실사용과 채록을 겸행하고, 기준 인하는 그때 별도 D-항목으로 명시한다. 기각(부분 수용 — 판6 설계로 흡수). (c) **큐를 HANDOFF 재개점에만 둔다** — HANDOFF는 317KB라 ready의 입력으로 부적합하고, 재개점은 판마다 다시 쓰여 큐의 이력이 흐려진다. 전용 소형 정본이 낫다. 기각.
- **정직 유보**: ⓐ 엔진 결함이 판6에서야 드러날 수 있다 — 완충은 구 번들 현역(사용자 피해 0)과 차이 장부 D1~D132다. ⓑ ⑶-b의 "실전 검증분부터"(BLUEPRINT) 원칙은 대량 집필과 긴장이 있다 — 판3.x가 치환 순서를 그 원칙대로 지키는 것으로 푼다. ⓒ 판 구획은 시작점이지 약속이 아니다 — 판3.x·판6.x의 실제 횟수는 열려 있다.
- **영향**: 신설 = `docs/RUN-PLAN.md`. 수정 = `HANDOFF.md`(재개점 교체 · 막힌 것 ⓑ 범위 정정) · `CLAUDE.md`(문서 계약 표에 RUN-PLAN 행 추가) · `docs/reference/DECISIONS.md`(이 항목 append). **코드 0줄.** **불변** = D-079 전부 · D-081의 M 정의·경계·증거 순서 · D-082의 두 단계 완료 정의 · D-083 · §3.1 4단 절차·§3.2 금지 · 안전 정책(P2 건별 승인 · DEV-only · 연습 대상 신규) · `engine/`·`interactive/` 제품 트리 · 번들(엔진 5.0.0 현역) · 기존 제품 게이트 전종.

## D-085 · 2026-08-16 · 사다리 ⑵ 완주 — 검사기 `sapkit-cli` 자작 + 번들 동봉 + `vsp/` 은퇴 (고지 3→2)

- **맥락**: `vsp/`(Go 포크 · 상류 oisee/vibing-steampunk · MIT)는 로컬 오프라인 ABAP 검사만 쓰였는데(D-049로 온라인 MCP 모드는 이미 금지), 그 한 용도를 위해 **Go 툴체인 · 570파일 서브트리 · 상류 고지 1건 · 설치 시 바이너리 다운로드 단계**를 레포와 제품이 함께 졌다. 청사진 §⑵는 이 칸을 「검증 기준까지 오프라인이라 SAP 없이 은퇴까지 완주 가능한 유일한 칸」으로 지목했고, D-084가 그것을 판1로 큐에 올렸다. 판 실행 = dryforge ready→go 1사이클(3-doc은 머신 로컬 `.dryforge/` 아카이브 · 이 항목이 git 정본이다).
- **결정**:
  ① **언어·꼴 = TypeScript · 런타임 외부 의존 0 · `sapkit-cli/` 새 최상위.** 레포 도구줄(`sapkit-engine/`)의 관례를 미러한다(빌드 tsc · 시험 jest · `npm run verify` · `gates/`). CLI 인자 파서도 자작 소형 — 의존을 늘리는 것은 설계 변경이므로 묻는다.
  ② **전면 교체 · 부분 승계 아님.** 명령 4종 `lint`(규칙 7) · `parse`(문장 유형 93) · `analyze`(규칙 13 · JSON) · `check`(프로젝트 INCLUDE 정합 — **신설**, 구 대응물 없음). **SAP 접속도 MCP 모드도 코드에 없다** — 구 vsp의 SAP-fetch 경로 3곳은 의도적으로 미승계(장부 D-003).
  ③ **저작 규율 = D-079 ③ 준용(참조-재저작).** vsp 소스는 **읽기 전용 참고서 — 읽기 허용, 복사 금지**. MIT라 법적 의무가 아니라 **계보 고지를 깨끗이 은퇴시키기 위한 소유권 선택**이다. **계약 표면(명령 이름 · 규칙 키 · 심각도 · 플래그 · 판정 형식 · JSON 형태 · 문장 유형명)은 그대로 승계**하고 **메시지·설명 문구는 새로 쓴다**.
  ④ **완료 기준 = 판정 동등성 diff 0.** 코퍼스는 ⓐ 신작 합성 픽스처(규칙 13종 양·음성 + 문장 분류 커버리지) ⓑ oop-sample 템플릿 11파일의 **판1 시점 동결 사본**(판4 재작성·판6 후 삭제가 판1 CI를 깨지 못하게) ⓒ 구 내장 샘플(비커밋 · 광역 1회). 기준은 세 표면의 판정을 전부 담는다 — parse를 exit만 대조하면 새 분류기가 무검증 통과하기 때문이다.
  ⑤ **구 판정을 채록해 파일로 고정한다.** 은퇴하면 구 vsp도 Go도 없으므로 `sapkit-cli/fixtures/baseline/`(47파일 × 세 표면 = 141칸)과 `harness/RECORDING.md`가 **「구 vsp가 무엇을 어떻게 판정했는가」의 유일한 잔존 형태**가 된다. parse의 행 번호는 구 CLI가 내주지 않아 분류기 패키지를 직접 부르는 **일회용 비커밋 Go 셈**으로 떴다(실행이지 복사가 아니고 커밋하지 않는다 — 사용자 확정).
  ⑥ **판정을 조이지 않는다.** 구 구현의 이상 동작을 **그대로 승계**했다 — FIELD-SYMBOLS 이름을 늘 리터럴 `SYMBOLS`에서 읽어 규약을 지켜도 울리는 것 · 분류기가 만들지 않는 사문 유형(`Check`) · 파일당 10건 조기 중단 · analyze 구성의 `local_variable_names` 무동작 · 되돌림 `Move`가 넓어 `Unknown`이 도달 불가인 것. 고치는 것은 갈림 장부를 거친 후속 판이다. **출력·플랫폼 결함은 다르다** — 윈도우 `--stdin` 미작동(구 `parse`는 그때 빈 답을 exit 0으로 돌려줬다) · json 이스케이프 깨짐 · summary 순서 비결정성은 승계하지 않고 등재했다(D-004·005·006).
  ⑦ **의도적 차이는 등재하고, 등재 없는 차이는 결함이다**(엔진과 같은 규율) — `sapkit-cli/DIVERGENCES.md`(append-only) **D-001~D-010**. 비커밋 코퍼스에서 난 갈림은 원본 경로·코드 대신 **최소 합성 재현 조각**으로 적는다(공개 레포 유출 차단).
  ⑧ **번들을 제품에 동봉한다** — `interactive/checker/`(58KB 단일 파일). **설치 시 다운로드 단계가 사라져 설치가 완전 오프라인**이 됐다(D-044 유보 ⓑ 해소). 훅 `offline-code-analysis.mjs`는 **파일명·훅 이벤트를 유지한 채 내부만** 번들 spawn으로 바꿨다 — 개명하면 기설치 `settings.json`의 제자리 참조가 끊기고 fail-open이라 고장이 보이지 않는다. **경고 전용·무음 통과 성격 불변**(D-049 지위 불변 — 구문·활성의 권위는 서버 `CheckSyntax` + 반영 확인 절차).
  ⑨ **게이트 없는 동봉은 하지 않는다** — `verify-checker.mjs` 신설(번들 해시 ↔ integrity + **소스가 번들보다 새로우면 표류로 실패**). 새 게이트에는 음성시험을 붙였다(`test-verify-checker` 21/21 · `test-corpus-gate` 14/14). 제품 게이트 8종 → **9종**, 음성시험은 `test-get-vsp`가 빠지고 `test-verify-checker`가 들어와 8종.
  ⑩ **은퇴는 검증 뒤 · 별도 커밋**(`bd826187`) — `vsp/` **570파일**(커밋의 총 삭제 577 = 서브트리 570 + `adapters/vsp/` 4 + `interactive/` 3) · 배포 경로(`get-vsp` 계열) · `adapters/vsp/` · CI `vsp-build` 잡(setup-go 포함) 제거, 루트 LICENSE 표 갱신. **가역성이 분리의 이유다** — 문제가 나면 revert가 되돌림 수단이고 판2~판6이 실사용 구간이 된다. **GitHub 릴리스 자산은 삭제하지 않는다**(야생의 구버전 플러그인이 그 자산을 가리키므로 방치가 하위호환) · 기설치 `~/.sapkit/bin/vsp(.exe)`도 무접촉.
  ⑪ **안전 문구는 삭제가 아니라 일반화한다** — 「vsp `query` 우회 금지」류는 「SAP 행 데이터를 끌어오는 **모든 경로** 금지」로, R-002는 「**SAP 접점을 이원화하지 않는다**」로 넓혔다. **금지는 행위에 걸리지 도구 이름에 걸리지 않으므로**, 도구가 은퇴한다고 규칙에 구멍이 나면 안 된다. `AGENTS.md`의 `adapters/vsp/SAFETY-PROFILES.md` 포인터는 원 근거(rebase-v2 · D-025)로 재기술했고, **그 파일에만 있던 RV1~RV4 분류·V1~V5 측정표는 삭제 전에 `docs/reference/audits/2026-08-15-rv-classification-record.md`로 한 글자도 고치지 않고 옮겼다.**
- **대안·기각**: (a) **Go 재작성** — 툴체인이 레포·CI에 남고 동일 언어 이식은 파생물 위험이 크다. 기각(사용자). (b) **기존 npm ABAP 린터를 의존성으로** — 판정이 구 vsp와 달라 「diff 0」이라는 완료 기준 자체가 무너진다. 기각(사용자). (c) **실프로젝트 파일을 코퍼스에** — 공개 레포이고 마스킹 검사기가 고객 소스를 보지 않는다. 이번 판 제외, 후속 판에서 로컬 전용으로 가능. 기각(사용자). (d) **템플릿을 제자리 참조** — 판4가 재작성하고 판6 뒤 삭제할 파일이라 그때 판1 CI가 깨진다. 동결 사본으로 대체. 기각. (e) **은퇴를 같은 커밋에** — 되돌림 단위가 커진다. 별도 커밋으로 분리. 기각.
- **정직 유보**: ⓐ **CRLF 갈래를 상설 게이트가 영영 밟지 못한다** — 코퍼스가 `.gitattributes`로 LF 고정이기 때문이다(CI ubuntu ↔ 로컬 Windows 판정 동일성의 대가). 구·신이 CRLF에서 **똑같이** 판정이 바뀌는 것은 1회 실측으로만 확인됐고 그 기록은 `harness/RECORDING.md` §9다. BOM · 홀로 선 CR · 500KB 초과도 같은 성격(실측 완료 · 상설 아님). ⓑ **비-UTF-8(Latin-1/CP1252) 원문에서 열이 밀린다**(D-001) — 바이트를 그대로 나르려면 코어 표면이 `Buffer`를 받아야 하고 규칙·CLI가 함께 바뀐다. 표면을 지키고 등재했다. ⓒ **`check`는 `Z*·Y*·$*`만 결함으로 본다** — 네임스페이스 고객명(`/ABC/ZFOO`)은 정보 수준이다. spec 문언 그대로이고 넓히려면 새 결정이 필요하다(D-009). ⓓ **`docs/DESIGN.md` 본문(vsp를 검증 백엔드로 부르는 74곳)은 현행성 배너로만 막았다** — 그 문서는 R1 이전 서술이라 이미 부분적으로 역사 취급이고, 전면 재작성은 별도 판단이다. ⓔ **spec §6과 §7.6이 문언상 순환한다** — §6은 문서 재배선을 §7 관문 뒤로 두는데 §7.6(독립 리뷰)이 그 재배선을 심사 대상으로 삼는다. **되돌리기 어려운 삭제만 관문 뒤**라는 취지로 해석해 집행했고, 실제로 삭제는 리뷰 PASS 뒤에만 나갔다. ⓕ **상류 abaplint 계보가 조용히 사라졌다** — `vsp/pkg/abaplint`는 상류 abaplint(Lars Hvam Petersen · MIT)의 기계 번역이었고 그 고지는 Go 헤더에만 있어 `vsp/LICENSE`와 함께 떠났다. `sapkit-cli`는 abaplint 유래 **이름**(문장 유형명 · 규칙 키)을 계약 표면으로 승계하되 **표현 복제는 없다**(독립 리뷰가 Go 원본과 나란히 놓고 확인). MIT상 의무는 없으나 계보를 정직하게 남기기 위해 여기 적는다. ⓖ **광역 대조는 다시 못 돌린다** — 구 vsp가 떠났으므로 `RECORDING.md` §9가 그 실측의 유일한 기록이다.
- **영향**: 신설 = `sapkit-cli/**`(소스·픽스처·기준·하네스·게이트·장부) · `interactive/checker/**`(동봉 번들) · `interactive/scripts/verify-checker.mjs` + `test-verify-checker.mjs` · `docs/reference/audits/2026-08-15-rv-classification-record.md` · CI `sapkit-cli` 잡. 삭제 = `vsp/`(**570파일**) · `adapters/vsp/`(4) · `get-vsp.mjs`/`test-get-vsp.mjs` · `provenance/vsp-release.lock.json` · CI `vsp-build` 잡. 수정 = 훅 1종(내부만) · `plugin-metadata.json` 0.6.0→**0.7.0** + 생성물 7종 · 절차·정책·어댑터 README·`CLAUDE.md`·`AGENTS.md`·`docs/{DESIGN,ARCHITECTURE,PRD,RUN-PLAN,BLUEPRINT}.md`·`HANDOFF.md`·`LICENSE`·`interactive/scripts/setup-state.mjs`와 그 음성시험(은퇴한 `vspInstaller` 항목의 재등장을 막는 assert 신설 — 118/118 → **120/120**). **불변** = `sapkit-engine/**` 무접촉(구 부품 무접촉의 기계 증명) · 기존 게이트 **진입점 8종의 스크립트** 무수정(신설만 허용 — 위 보조 스크립트는 게이트 진입점이 아니다) · `engine/`·`interactive/server/` 번들(엔진 5.0.0 현역) · 역사 문서(designs·audits 기존분·DECISIONS 기존 항목·MIGRATION-MANIFEST·provenance 이식 스냅샷) · 안전 정책(P2 건별 승인 · DEV-only write) · D-049의 훅 지위 · D-079·D-081~D-084 전부.

## D-086 · 2026-08-16 · 사다리 ⑶-a 빈자리 처리 = **조회** 확정 (자체 집필 기각) — 조회처는 동봉 help-portal 체계 · ⑶-a 갈래 종결

- **맥락**: `interactive/core/knowledge/abap/reference/`의 GPL-3.0 지식 31파일(ABAP 문법 사전 · 10,184줄 — D-074가 적은 `-10,198`은 **커밋 전체**의 수이고 `reference/` 서브트리만은 10,184다. 실측 대조로 확인했으며 D-074는 append-only이므로 고치지 않고 여기 병기한다)은 **2026-08-09 커밋 `54fd84de`로 삭제**됐고, 그 처분의 결정 기록은 **D-074(2026-08-10)**다 — 삭제일과 기록일은 다르다. 삭제로 라이선스 충돌은 해소됐지만 **빈자리를 무엇으로 채우는가**는 열린 채였고, `docs/BLUEPRINT.md` §⑶-a가 그것을 「선택지(미결정) — 집필 대신 조회」로 예약하며 "착수 시점에 자체 집필과 나란히 놓고 고른다"고 적었다. D-084가 세운 판 큐에서 **판2가 그 착수 시점**이다.
- **결정** (2026-08-16 사용자 확정):
  ① **조회를 택한다** — 자체 집필과 절충(RAP 1편만 집필)은 기각. **문법 사전을 제품에 다시 싣지 않는다.** 제품에 남는 참조 지식은 실전 검증 함정 모음(`knowledge/abap/conventions/` 21편)이다.
  ② **조회처 = 이미 동봉된 help.sap.com 조회 체계.** 정본은 `interactive/core/procedures/help-portal-fetch.md`(+ 그것이 부르는 `interactive/tools/fetch/fetch-abap-keyword-doc.mjs` · `fetch-sap-help-doc.mjs`). ABAP 문법·키워드는 **공식 ABAP Keyword Documentation을 필요할 때 가져와** 출처와 함께 답한다. 이 조회처 선택은 **사용자 제안**이며(외부 저장소 링크 방식을 대체) 근거는 넷이다 — 이미 제품에 있고 실동작 검증됨(이식 장부 5-5) · Node 전용에 수동 폴백까지 문서화돼 **3사 하네스 중립** · 공식 문서라 권위가 높음 · 수요 지점에는 **레포 내부 상대 링크만** 남아 외부 URL 노출이 늘지 않음.
  ③ **`SAP-samples/abap-cheat-sheets`(Apache-2.0)는 고지 문서에 기록만 남긴다** — 「향후 자체 집필이 필요해질 때의 인용 가능 원자료」. **제품의 수요 지점에서는 가리키지 않는다.**
  ④ **전달은 편승** — 이 판의 콘텐츠 수정은 판1이 이미 올려 둔 **미배포 0.7.0 범프에 편승**해 전달된다(D-060의 전달 계약: 설치본 내용이 바뀌는 커밋은 버전이 올라야 기설치자에게 닿는다). **판2는 버전을 올리지 않는다.**
  ⑤ **외부 의존 무감시를 수용한다** — help.sap.com 등 외부 문서 사이트의 이동·폐쇄를 감시하는 게이트는 세우지 않는다. 방어는 **폐쇄 실패**(조회 불가 시 그렇게 말한다)뿐이다. 단 판2가 **새로 여는** 외부 노출은 0이다(기존 체계 재사용).
- **대안·기각**: (a) **자체 집필**(⑶-a 원안 — `abap-cheat-sheets`를 원자료로 선별·순서·구성부터 새로) — **실측 수요가 사실상 0이다**: 31파일을 가리키던 곳이 곁다리 2문장뿐이었고, 지식 INDEX에도 없었으며 정책이 로드하지도 않았고, 삭제 후 깨진 참조도 0이었다. 무게의 척도는 세션 토큰·설치 부담이고(D-040) 문법 사전은 그 척도에서 가장 무겁다. 게다가 집필은 **파생물 함정**(선별·순서·구성을 재창작할 의무)의 관리 노동을 상시 수반하는 "가장 긴 갈래"다. 미래 수요는 판3.x의 "실전 검증분부터 자체 문장" 흐름이 흡수한다. 기각(사용자). (b) **절충 — RAP 1편만 집필** — (a)의 비용 구조를 축소했을 뿐 파생물 관리 의무는 그대로 남고, 1편으로는 수요를 메우지도 못한다. 기각(사용자). (c) **외부 저장소를 링크로 가리키기** — 수요 지점마다 외부 URL이 늘고 상류 이동에 그대로 노출된다. 동봉 조회 체계가 같은 목적을 **레포 내부 상대 링크만으로** 달성한다. 기각(사용자 제안이 대체).
- **정직 유보**: ⓐ **외부 의존을 감시하지 않는다** — help.sap.com의 페이지 이동·폐쇄를 잡는 게이트가 없으므로 **발견 경로는 실사용 중의 조회 실패 보고뿐**이다. 이 수용을 여기 남긴다. ⓑ **전달이 판1의 범프에 편승한다** — 그래서 **push 직전 설치본 버전 확인**이 의무가 된다(재개점에 명기). 이미 0.7.0 설치본이 존재하는 머신이 발견되면 **패치 범프 후 push**. ⓒ **조회처의 실동작은 이 판에서 스모크 1회 수준**으로만 확인했다 — 상설 게이트가 아니다(ⓐ와 같은 성격).
- **영향**: 수정(판2 전체 범위) = `docs/reference/DECISIONS.md`(이 항목 append) · `interactive/THIRD_PARTY_NOTICES.md`(§GPL 「향후 경로」 문단만 — 계보·확정 근거·미확정 절과 표는 무수정) · `docs/BLUEPRINT.md`(§⑶-a의 검증 기준 + 「선택지(미결정)」 블록) · `interactive/DESIGN.md`(디렉토리 트리 주석 1곳) · 수요 지점 포인터 2곳(`…/knowledge/abap/conventions/rap-odata-rules.md` · `…/procedures/create-object.md`) · `docs/RUN-PLAN.md`·`HANDOFF.md`(판 마감·재개점). **⑶-a 갈래 종결** — 차용분은 D-074의 삭제로 이미 소진됐고 이 결정으로 빈자리 처리까지 닫혔으므로 **판8(⑷)의 ⑶-a 전제가 성립한다.** **코드 0줄.** **불변** = 지식 `.md` **148**(신설·삭제 0) · `interactive/plugin-metadata.json`·생성물 7종·플러그인 버전 · 게이트 스크립트·훅·서버 번들·검사기 번들·`engine/`·`sapkit-engine/`·`sapkit-cli/` · `help-portal-fetch.md`와 fetcher 2종 · 역사 문서(DECISIONS 기존 항목 · `MIGRATION-MANIFEST.md` · `interactive/provenance/` · `docs/superpowers/`) · D-074·D-085 전부.

## D-087 · 2026-08-17 · 사다리 ⑶-b copy 잔량 계수 방식 확정 + 잔량 명부 신설(총 170) — 체크 인정은 **재저작만**(삭제 예외 기각) · 체크 시점은 **독립 리뷰 통과 후** · 1차 배치 = 상시 로드 규약 5편

- **맥락**: `docs/BLUEPRINT.md` §⑶-b 주석은 「분류 장부(`interactive/MIGRATION-MANIFEST.md` · `interactive/provenance/`)는 은퇴한 역사이고 그것을 검사하던 게이트도 renew 1차에서 제거됐으므로, 이 갈래의 진척은 게이트가 아니라 **git 이력과 사람의 판단**이 센다」고 적으면서, 동시에 「`copy` 잔량을 계속 쓰려면 그 계수 방식을 **이 단계 착수 시점에 새로 정해야 한다**」는 숙제를 남겼다. ⑶-b의 완료 기준이 「`copy` 잔량 단조 감소」인데 **세는 방법이 없으면 그 기준은 측정 불가**다. D-084가 세운 판 큐에서 **판3.1이 그 착수 시점**이고, `docs/RUN-PLAN.md`의 판3.x 브리프가 첫 판에 배정한 두 공백 — ① 계수 방식 ② 1차 치환 대상 선정 기준 — 을 이 항목이 닫는다. 아울러 **어느 판도 맡지 않던 지식 폴더 밖 copy**가 있다는 사실이 이 판의 실사에서 드러났고, 그 처분도 함께 결정한다.
- **결정** (2026-08-16~17 사용자 확정):
  ① **계수 범위 1부 = 지식 폴더(`interactive/core/knowledge/`) 하위 copy 잔존 전부 − oop 템플릿 20 = 146.** 내역은 문서 141(modules 91 · industry 15 · country 17 · conventions 18) + 견본 코드 5(`templates/ecc` 3 · alv-sample 1 · procedural-sample 1). oop 템플릿 20파일은 **⑶-c(판4)의 눈금**이라 이 명부가 세지 않는다. 규약 21편 중 3편(`abapgit-roundtrip-rule` · `rap-odata-rules` · `source-repair-protocol`)은 **이식 후 신설된 자체분**이라 셈 밖이고, modules의 BC 등 `transform` 분류도 copy가 아니므로 셈 밖이다.
  ② **계수 범위 2부 = 편입분 24.** 지식 폴더 **밖**의 copy 중 어느 갈래도 맡지 않던 것들을 **판3.x 범위로 편입한다**(사용자 결정 — 산출자 권고는 이연이었다): 안전 훅 4(`interactive/adapters/claude/hooks/` — 훅 3종 + install-hooks) · 사양서 도구 5(`interactive/tools/spec/`) · 조회 도구 2(`interactive/tools/fetch/`) · 데이터보호 정책 12(`interactive/core/policies/data-protection/`) · 사양서 엑셀 템플릿 1(`interactive/assets/spec/template_base.xlsx`). **이번 판은 등재만 한다** — 각각을 갚는 방법(코드 재작성 · 재제작 등)은 그 파일을 맡는 후속 판3.x가 그때 정한다.
  ③ **셈 밖 3군의 소관을 명기한다**(잊히면 ⑷ 착수 전제가 헐거워지므로 여기 못박는다): **서버 결부 copy** — `interactive/server/sap-assets/` 30 · `interactive/server/tool-catalog/` 4 · server 유틸 2(`verify-engine` · `bundle-keyring`) · `server/` 번들 계열 3 — 은 **⑴ 교체(판7)가 은퇴·대체 범위에서 판정**한다. `interactive/server/runtime-deps/keyring/` 21은 **정식 패키지 귀속**(끝그림 ②)이 이미 커버한다. 루트 `LICENSE` 승계 1건은 **⑷ 자체 소관**이다. 따라서 **판8(⑷) 착수의 실질 전제 = 이 명부 전체(170) 소진 + 판4(oop 20) + 판7 소관분 판정**이다.
  ④ **계수 방식 = 명부 한 장 + 체크.** 위 범위의 파일 목록을 이 판이 1회 도출해 새 문서 [`docs/reference/copy-baseline.md`](copy-baseline.md)에 박아 둔다(총 170행 = 1부 146 + 2부 24). 판마다 재저작을 마친 파일에 체크를 찍고, **잔량 = 명부 총계 − 체크 누계**다. 도출 레시피(은퇴 사료의 분류 규칙 × 고정 인벤토리 487을 첫 매칭으로 적용 → `class=copy` → 목적지 경로 매핑 → 현존 대조)는 **재현 가능하게 명부 안에 적는다**.
  ⑤ **체크 인정 조건 = 재저작만.** 「그 파일을 **자체 문장·자체 구현으로 다시 썼다**」만 체크한다. **부분 편집은 체크가 아니다.** **파일을 지워서 갚는 길은 이 규칙에 없다** — 지금 문을 열어 두지 않는다. 실제로 버릴 파일이 나오는 판이 생기면 그 판이 별도 결정으로 열 수 있을 뿐이다.
  ⑥ **체크 시점 = 독립 새-컨텍스트 리뷰 통과 후.** 재저작 커밋만으로는 체크하지 않는다. 체크 옆에 **재저작 커밋 해시 + 리뷰 통과 근거(일자·결과)**를 병기한다.
  ⑦ **명부를 게이트·검사 스크립트로 만들지 않는다.** 진척은 사람 판단이 세고 명부는 그 요약이다(BLUEPRINT §⑶-b 주석). 명부 머리에 **은퇴 장부와의 구분**을 명문한다 — 은퇴 장부는 「원본과 대응하는가」를 물었고 갱신이 금지된 역사이며, 이 명부는 **다른 질문**인 「**우리가 다시 썼는가**」를 센다. 은퇴물은 도출 시점에 **읽기만** 했다.
  ⑧ **1차 선정 기준 = 소비 실증.** RUN-PLAN의 「실전에서 검증된 것부터」를 **정책·절차가 실제로 로드해 쓰는 지식이 먼저 자기 문장을 얻는다**로 읽는다. 그 기준으로 **판3.1 배치 = 상시 로드 규약 5편**(표준 정책 `interactive/core/policies/sap-standards.md`가 직접 로드하는 전부): `naming-conventions.md` · `sap-version-reference.md` · `cloud-abap-constraints.md` · `ecc-ddic-fallback.md` · `abap-release-reference.md`(모두 `interactive/core/knowledge/abap/conventions/` 하위).
  ⑨ **부속 확정**: 이 판의 콘텐츠 수정은 판1이 올려 둔 **미배포 0.7.0 범프에 편승**해 전달된다(D-060 · 판2와 동일) — **판3.1은 버전을 올리지 않는다.** **push 직전 설치본 확인 의무를 승계**한다: `node interactive/scripts/doctor.mjs`로 설치본 manifest version을 확인하고, 이미 0.7.0 설치본이 존재하는 머신이 발견되면 **패치 범프 후 push**. 이 판은 **전 구간 오프라인(P0)** — SAP 접속 없음.
- **대안·기각**: (a) **「삭제도 갚음」 예외** — 산출자가 명부 규칙에 임의로 넣었던 「삭제 + 기록 = 갚음」 조항을 독립 점검이 잡아냈고, 사용자가 **「다시 쓴 것만 인정」**으로 확정했다. 이유: 지금 버릴 파일이 정해진 것도 아닌데 미리 문을 열어 두면 **잔량이 재저작 없이 줄어드는 길**이 상시 열린다 — ⑶-b의 완료 기준이 재는 것은 「차용이 사라졌는가」가 아니라 「우리가 다시 썼는가」다. 기각(사용자). (b) **편입 24를 이연** — 산출자 권고였다. 지식 폴더 밖이라는 이유로 미루면 **어느 판도 맡지 않는 무주공산이 그대로 남고**, ⑷ 착수 전제를 셀 때 조용히 빠진다. 기각(사용자 — 판3.x 범위로 편입). (c) **명부를 게이트로 자동화** — 은퇴한 이식 게이트(`check-migration-snapshot` 계열)의 재림이고, BLUEPRINT §⑶-b 주석이 이미 「진척은 게이트가 아니라 git 이력과 사람의 판단이 센다」고 정했다. 기각. (d) **재저작 커밋만으로 체크** — 이 레포의 「write 성공 보고를 그대로 믿지 않는다」와 **두 칸 장부 오독 실증**(D-082 — `증거 대기`를 완료로 읽은 사고)이 근거다. 커밋은 「보냈다」이지 「맞게 다시 썼다」가 아니다. 기각.
- **정직 유보**: ⓐ **명부는 요약이고 정본은 git 이력이다** — 둘이 어긋나면 이력이 이긴다. 명부는 그 사실을 머리에 적는다. ⓑ **도출 레시피는 은퇴 사료에 의존한다** — 사료는 갱신되지 않으므로 **이식 이후 신설된 파일은 레시피가 잡지 못한다.** 이 명부는 「이식 시점 차용분의 고정 목록」이며 그 성격이 맞다(신설분은 애초에 차용이 아니다). ⓒ **2부 24는 등재만이다** — 갚는 방법이 이 항목에 없다는 것은 공백이 아니라 **의도적 이연**이며, 그 판이 정한다. ⓓ **GPL `reference/` 31은 명부에 없다** — ⑶-a에서 삭제·조회로 이미 소진됐고(D-074 · D-086) 레시피 재실행에서도 **부재로 검출되는 것이 정상**이다. 명부는 이 사실을 각주로 남긴다. ⓔ **앵커 제약** — `clean-code-oop` · `include-structure` · `oop-pattern` 3편은 개명 게이트가 지키는 정확 문자열 `zrsc4sap_oop_ex`를 품고 있어 **재저작 시 그 문자열을 보존**해야 한다. 명부 비고에 표기한다(판3.1 배치 5편은 비대상).
- **영향**: **신설 1건** = `docs/reference/copy-baseline.md`(명부 · 170행 · 이번 판 체크 5건). **수정** = `docs/reference/DECISIONS.md`(이 항목 append) · `docs/BLUEPRINT.md`(ⓐ §⑶-b 주석 블록에 계수 방식 확정 포인터 — §⑶-b **본문 무수정** · ⓑ **§3.3 「단계별 검증 기준 요약」 표의 ⑶·⑷ 두 행 현행화** — ⑶행의 「계수 방식은 착수 시 결정」이 이 항목으로 결정됐고, ⑷행의 「`copy` 잔량 0」만으로는 부족해졌다(명부는 oop 20과 서버 결부 copy를 세지 않는다 — 위 ③). **이 항목 자신이 만든 낡음을 같은 판에서 회수한 것**이며, 방치하면 닫힌 결정을 다시 열거나 ⑷ 전제를 과소평가하게 된다) · 규약 5편 in-place 재저작(`interactive/core/knowledge/abap/conventions/` — `naming-conventions` · `sap-version-reference` · `cloud-abap-constraints` · `ecc-ddic-fallback` · `abap-release-reference`) · `docs/RUN-PLAN.md`·`HANDOFF.md`(판 마감·재개점). **코드 0줄.** **불변** = 지식 `.md` **148**(신설·삭제 0) · `interactive/plugin-metadata.json`·생성물 7종·플러그인 버전 · 게이트 스크립트·훅·서버 번들·검사기 번들·`engine/`·`sapkit-engine/`·`sapkit-cli/` · 소비자 문서(`sap-standards.md`·절차·페르소나) · 역사 문서(DECISIONS 기존 항목 · `interactive/MIGRATION-MANIFEST.md` · `interactive/provenance/` · `docs/superpowers/`) · `interactive/THIRD_PARTY_NOTICES.md`(고지는 ⑷·판8까지 유지) · D-074·D-085·D-086 전부.

## D-088 · 2026-08-17 · ⑶-b **표 지배 참조 파일**의 재저작·체크 인정 규칙 — 셀 분류 재정의(식별자·공식 명칭 열 **보존** / 문장형 서술 셀 **재저작**) + 무변경 파일의 **검증 체크** 인정(명부 병기 양식 변형)

- **맥락**: 판3.4의 배치(1-A 모듈 전반부 43편)에서 처음으로 **표가 지배하는 참조 파일**이 대량으로 들어왔다. 실측: 43편 중 **15편은 표 밖 산문이 0행**(FI/bapi·tables·tcodes · CO/bapi·tables·tcodes · MM/tables·tcodes · SD/bapi·tables·tcodes · PP/bapi·tcodes · PM/bapi·tcodes)이고, 근사-0이 5편 더 있다(common 4편은 서문 2행뿐 · `MM/bapi.md:19`는 KR 산문 1행). 그중 bapi 5편은 Usage 열이 **문장형 셀**이라 아래 ①을 적용하면 재저작 표면이 생기지만, tcodes·tables류는 ① 적용 후에도 표면이 남지 않는다. 여기서 기존 계약이 충돌한다 — 「표 셀은 전량 보존」을 그대로 적용하면 그 파일들은 **무변경**이 되고, 무변경은 명부 §2의 「체크 인정은 **재저작만**」(D-087 ⑤)과 부딪힌다. ⑶-b의 완료 기준이 「`copy` 잔량 단조 감소」인데, 이 충돌을 방치하면 그 파일들은 **영구히 잔량에 남아 1-A가 절대 소진되지 않는다.** 이 항목이 그 충돌을 규칙으로 닫는다.
- **결정** (2026-08-17):
  ① **셀 분류를 재정의한다.** 표 셀을 한 덩어리로 다루던 것을 둘로 가른다. **식별자·공식 명칭 열** — TCode·테이블·BAPI·필드 이름 · System 열 · SAP 공식 명칭과 그 국문 대역 — 은 **사실 데이터이므로 보존**한다. **문장형 서술 셀** — bapi의 Usage 열처럼 그 자리에 저작 산문이 들어앉은 것(예 `FI/bapi.md:7` "Universal FI document posting: …") — 은 **재저작 대상**이며, 수치·식별자·규범 강도를 불변으로 두고 EN/KR 쌍 규정을 그대로 적용한다. 즉 「표냐 산문이냐」가 아니라 **「사실 데이터냐 저작 표현이냐」**가 경계다.
  ② **①을 적용해도 재저작 표면이 0인 순수 참조표 파일은 「검증 체크」로 인정한다.** 작업자가 「문장형 차용 산문 잔존 0 — 남은 것은 사실 데이터뿐」임을 **전수 확인**하고 **독립 리뷰가 재확인**하면 명부 체크를 찍는다. 파일이 무변경이면 커밋도 없으므로 **명부 병기 양식이 변형된다** — D-087 ⑥이 요구한 「재저작 커밋 해시 + 리뷰 근거」 중 해시 자리에 **「검증 체크(무변경)」**을 기입하고 리뷰 근거는 그대로 적는다. 이 변형은 D-087 ⑥의 **적용 형태**이지 그 요구(독립 리뷰 통과 후에만 체크)의 완화가 아니다 — 리뷰 관문은 두 경로에서 동일하다. 억지 재작성으로 무변경을 피하는 길은 열지 않는다(④ⓑ 참조). CLOSE가 명부 §2에 이 보충 규칙을 1줄로 append 한다.
  ③ **이것은 D-087 ⑤의 해석 보충이며 삭제 예외가 아니다.** D-087 ⑤가 닫은 것은 **「파일을 지워서 잔량을 줄이는 길」**이고, 이 항목은 그 문을 열지 않는다 — **파일은 그대로 남는다.** 이 항목이 하는 일은 「다시 썼는가」를 판정할 때 **무엇이 다시 쓸 수 있는 대상인가**를 정하는 것뿐이다. ⑶-b가 묻는 질문은 「차용 **표현**이 우리 것이 되었는가」이므로, 대상 표현이 애초에 존재하지 않는 파일에서 그 질문은 **이미 참**이다. 저작 표현은 ①로 전부 재저작되고 사실 데이터는 보존되므로, 두 경로를 합치면 파일 안에 차용 표현이 남지 않는다.
  ④ **결정 주체 = 사용자 상시 위임 하 「산출자 권고 채택」(사후 거부권).** 이 규칙은 사용자가 항목별로 확정한 것이 아니라, 2026-08-17 상시 위임(열린 결정은 산출자 추천 자동 채택 + 사후 거부권 — `HANDOFF.md` 재개점이 정본)하에서 **산출자 권고가 채택된 것**이다. 계기는 판3.4 의도 감사의 발견 F1이다. **사용자가 거부하면 되돌리는 방법**: D-089 정정 append + 명부 §2 보충 규칙 철회 + 해당 13편 체크 해제(잔량 77 → 90).
- **대안·기각**: (a) **해당 파일들을 배치에서 제외한다** — 이번 판의 판정을 미룰 수 있고 계약을 건드리지 않는다. 그러나 **같은 결정을 미룰 뿐이고**, 그 사이 1-A는 **영구 미소진**으로 남는다(tcodes·tables류는 판3.5 이후 배치에도 계속 나온다 — 남은 8모듈에도 각각 있다). 미루는 것이 규칙을 정하는 것보다 싸지 않다. 기각. (b) **참조표 셀을 강제로 재작성한다** — 「체크는 재저작만」의 문자를 지키는 가장 단순한 길이다. 그러나 SAP **공식 명칭을 바꿔 쓰는 일**이고, 그것은 이 갈래의 최상위 원칙인 **사실 무변**(누락 0 + 추가 0 양방향)을 정면으로 위반한다 — 실제로 손상되는 것은 제품 지식의 정확성이다. 표현을 우리 것으로 만들자는 규칙이 **사실을 왜곡하는 결과**를 낳으면 그 적용이 틀린 것이다. 기각. (c) **명부 총계에서 그 파일들을 빼 셈 밖으로 돌린다** — 잔량이 줄어 보이지만 D-087 ④의 「총계 170 불변」을 깨고, 명부 행을 지우는 길을 여는 것이라 D-087 ⑤·⑦의 정신에 저촉된다. 기각.
- **정직 유보**: ⓐ **「— S/4HANA: X」류 후속객체 태그 23셀을 「사실 데이터」로 분류한 것은 판정이다** — 무변경 13편 안에 그 형태가 정확히 23셀 있고(실측: FI/tcodes 4 · CO/tcodes 2 · MM/spro 2 · MM/tcodes 6 · SD/tables 3 · SD/tcodes 6), RD 리뷰가 「이것을 저작 서술로 볼 여지가 있다」고 지적했다. 이 항목은 그것을 **SAP 후속 오브젝트 이름을 지목하는 사실 데이터**로 분류해 보존했다 — 태그의 내용이 식별자이고, 바꿔 쓰면 지목이 흐려지기 때문이다. **판3.5는 같은 갈래를 다시 열지 말 것** — 새 증거 없이 재론하면 배치마다 판정이 흔들린다. ⓑ **「잔존 0」은 「문장형 차용 산문 0」이다** — 자작 산문은 애초에 대상이 아니고(모듈 spro의 경고 블록은 이식 후 자체 신설분이다 — 커밋 `5fb1d901`), 명사구·짧은 이행 주석도 범위 밖이다. 이 정의를 좁게 읽으면 무변경 판정이 부풀고, 넓게 읽으면 (b)의 사실 왜곡으로 되돌아간다. ⓒ **재저작 폭은 파일 간에 갈렸고 그것을 규칙으로 좁히지 않았다** — ①의 「저작 gloss냐 공식 명칭이냐」는 판정 재량을 남기며, 판3.4 실측에서 광폭(common/bapi Description 62셀 · common/enhancements gloss 36셀 · FI/bapi Description+Usage 54셀)과 협폭 수렴선(FI·CO·MM/tables류 — 명칭·명사구 보존, 진짜 술어절만)이 함께 나왔다. **전 파일에서 식별자·수치 다중집합 불변이 기계로 증명돼 사실 무변은 성립**하므로 위반이 아니지만, 「같은 파일이 다른 판에서 다르게 처리될 수 있다」는 것은 사실이다. ⓓ **무변경 인정은 리뷰의 전수 확인에 의존한다** — 기계 게이트가 아니다(D-087 ⑦이 명부 게이트를 금지했다). 이 판에서는 blob 해시 동일 13/13 + 551셀 전수 분류 + 술어 탐침 + RD 총괄 재검으로 확인했고, 그 방식이 이후 판의 선례다.
- **영향**: 수정 = `docs/reference/DECISIONS.md`(이 항목 append) · `docs/reference/copy-baseline.md`(§2 보충 규칙 1줄 + 1-A 43행 체크 — 그중 13행이 이 항목 ②의 양식 · §5 이력 append 120→77 · 머리 잔량) · `docs/RUN-PLAN.md`·`HANDOFF.md`(판 마감·재개점). **명부 총계 170 불변** · 판3.4 배치 43편의 지식 `.md` in-place. **코드 0줄.** **불변** = **D-087 전부**(이 항목은 ⑤의 해석 보충이고 ⑥의 병기 양식 변형이며, ④의 총계·⑦의 게이트 금지·⑧의 소비 실증 기준은 무수정) · 지식 `.md` **148**(신설·삭제 0) · `interactive/plugin-metadata.json`·생성물 7종·플러그인 버전 · 게이트 스크립트·훅·서버 번들·검사기 번들·`engine/`·`sapkit-engine/`·`sapkit-cli/` · 소비자 문서(절차·페르소나·정책 — 모듈 지식을 로드하는 28지점 무수정) · 체크 완료 50편 · 역사 문서(DECISIONS 기존 항목 · `interactive/MIGRATION-MANIFEST.md` · `interactive/provenance/` · `docs/superpowers/`) · D-074·D-085·D-086 전부.

## D-089 · 2026-08-18 · ⑶-b 잔량 **5갈래**(코드 `.mjs`·견본 `.abap`·정책 `.md`·바이너리)의 재저작 계약 신설 — 정책은 **구문 층 보존 + 파싱 동치 증명**, 코드류는 **동작 동결 재구현**, xlsx는 **생성 스크립트 재제작** · ⑶-b 갈래 완주(170/170)

- **맥락**: 판3.6은 명부 잔량 **29편 전량**을 처리하는 마지막 배치였고, 그 29편은 **산문 재저작 계약(D-087·D-088)이 그대로 서지 않는 5갈래**였다 — 견본 `.abap` 5 · 안전 훅 `.mjs` 4 · 사양서 도구 `.mjs` 5 · 조회 도구 `.mjs` 2 · 데이터보호 정책 `.md` 12 · xlsx 바이너리 1. `HANDOFF.md`와 `docs/RUN-PLAN.md`가 판3.3 이래 **「그 갈래를 여는 판이 계약을 먼저 정한다」**를 명문으로 승계해 왔고, 이 항목이 그 계약이다. 정찰 2건(코드류·정책류 실측)이 근거다. 특히 정책 12는 **D-088을 그대로 쓸 수 없다는 것이 실측으로 드러났다** — 12편 중 11편이 훅 `block-forbidden-tables.mjs`가 정규식으로 읽는 **살아있는 블록리스트 데이터**여서, 서식 한 글자가 런타임 차단 판정을 바꾼다. D-088은 「사실이냐 저작이냐」만 가를 뿐 **「파싱이 읽느냐」라는 축을 갖고 있지 않다.**
- **결정** (2026-08-18 · **사용자 상시 위임 + 2026-08-18 밤샘 위임 하 「산출자 권고 채택」** — 사후 거부권. 되돌리는 방법: 정정 append + 아래 갈래 계약 철회 + 해당 29편 체크 해제(잔량 0 → 29)):
  ⓐ **정책 12 = D-088의 변형 — 「구문 층」 신설(재저작 원천 배제).** D-088 ①의 셀 분류에 더해 **파싱이 읽는 구문 층**을 통째로 보존 대상으로 못박는다: H1/H2/H3 헤딩 구조(**H3→H2 승격 금지** — tier 상속이 깨진다) · 표 헤더 열 이름 리터럴(`Table`·`Pattern`·`View`·`Wraps`·`Why`) · `<!-- tier: -->`·`<!-- action: -->` 주석의 값과 위치 · 테이블/필드/패턴 식별자(산문·인용구 내재 포함) · 다중 테이블 구분자(`/`·`,`) · 와일드카드(`*`·`#`) · 파일명(상대링크 11). 여기에 **필수 게이트가 하드코딩한 6종**(`USR02`=auth-security/minimal · `BNKA`=banking-payment/minimal·deny · `KNA1`=master-data-pii/minimal·deny · `VBRK`=protected-business-data/standard·warn · `BALDAT`=audit-security-logs/strict·deny · `PA0008`=hr-payroll/deny)은 **소속 파일·tier·action이 한 글자도 변하지 않는다.** 재저작 표면은 표 밖 서문 산문 · Why 열 서술 · description 열이고, **Why 열은 강도 동급 유지**가 조건이다(훅 거부 메시지 + 에이전트 인용 템플릿의 **이중 사용자 대면** — `**NEVER extract**`류 볼드·강도 보존). **EN 단일 · KR 신설 금지**(`clean-code.md` 전례 준용). `table_exception.md`는 파싱 제외 1편이므로 **절차 문서로 취급**해 산문을 전량 재저작하되 「Pattern Syntax」 절은 훅 실동작과 대조해 기술 정확성을 유지한다. **체크 전제 = 파싱 동치 기계 증명** — 재저작 전후의 블록리스트 집합(테이블·tier·action·패턴)이 완전 동일함을 스크립트로 증명하지 못하면 체크하지 않는다.
  ⓑ **코드류 16편(견본 5 · 훅 4 · 사양서 5 · 조회 2) = 「동작 동결 재구현」.** 표현·구조만 자체 저작하고 **동작은 한 톨도 바꾸지 않는다** — 판정·출력·exit 코드·export 표면의 동치를 **채록과 차분으로 증명**한다. 리터럴 계약은 보존 대상이다(호스트 화이트리스트 `help.sap.com` · topic charset · exit 0/1/2/3 · zip 파트명 · 드로잉 앵커 `name="image{N}.png"` · `EMU_PER_PX` 9525 · `screen-image-renderer` export 이름 · 견본이 소비자와 맺은 1:1 표와 축자 고정 요소). **알려진 동작 갭도 함께 동결한다 — 개선은 별건이다.** 재저작 판에서 갭을 고치면 「무엇이 재저작이고 무엇이 수리인가」가 한 커밋 안에 섞여 **회귀 기준 자체가 사라진다.** 단 **원문 주석·헤더의 사실 오기**(코드에 부재한 이름 등)는 코드 정본으로 정정하고 보고에 명기한다 — 동작이 아니라 서술의 결함이기 때문이다.
  ⓒ **xlsx 1 = 생성 스크립트 재제작.** 바이너리를 손으로 편집하지 않고 **생성 스크립트 `interactive/tools/spec/gen-template-base.mjs`를 신설**해 시트 7 · drawing 구조 · sharedStrings · 최소 styles를 **전 구성 자체 산출**한다(내장 `image1/2.png`도 재저작한 렌더러로 자체 렌더). 산출물이 기존 파일을 in-place 대체한다. 검증 = **재현성 기계 증명**(재실행 산출물 해시 = 커밋 자산 해시) + build-spec **E2E**(산출 xlsx를 zip 재개봉해 시트·슬롯 앵커·이미지 주입 assert). **theme/metadata 파트는 의도적 미포함** — 소비 경로가 읽지 않으며, 넣으면 자체 산출이 아니라 원본의 껍데기를 흉내 내는 것이 된다.
  ⓓ **`interactive/core/knowledge/abap/conventions/alv-rules.md`의 인라인 복제 fence 1곳 동기화를 허용한다** — 「체크 완료편 무접촉」 원칙의 **명시 예외**이며 **코드 인용 fence만**이고 산문은 무접촉이다. 근거: 그 fence는 이 판이 재저작하는 견본의 **복제본**이므로, 동기화하지 않으면 같은 코드가 두 문서에서 갈린다.
  ⓔ **훅 판정 채록 러너 `interactive/scripts/test-hook-decisions.mjs`를 신설한다**(**74케이스** · 4훅 × deny/ask/allow 3계열). **안전 계층 L3(PreToolUse 훅) 판정의 첫 회귀 기준**이다 — 정찰이 「판정 로직을 직접 검증하는 시험이 레포에 없다」(기존 `test-hook-switch`는 설치 메커니즘만 커버)를 실측했고, 시험 없이 안전 훅을 재구현하는 것은 받아들일 수 없다. 채록은 **재구현 전에** 현행 훅으로 뜬다. **CI 편입은 이 판에서 하지 않는다 — 로컬 러너로 두고 판5(엔진 잔여 코드 판)에서 판단한다.** 근거: 러너가 이번 판에서 막 태어나 케이스 안정성이 아직 실측되지 않았고, 이 판의 자기 증명이 **「제품 게이트 전종 무접촉·green」**이라 워크플로 수정은 그 증명 표면을 이 판에서 넓힌다.
- **대안·기각**: (a) **정책 12에 D-088을 그대로 적용** — 가장 싸고 새 규칙이 필요 없다. 그러나 **실측이 반증한다**: `master-data-pii`에서 H3→H2 승격이 일어나면 CDS 뷰 19종이 minimal→strict로 튀어 minimal/standard 프로파일에서 **조용히 차단이 풀린다**(서식 정리처럼 보이는 tier 확장). 「사실은 안 바뀌었다」로는 이 손상을 못 잡는다. 기각. (b) **코드류를 「더 낫게」 다시 쓴다** — 재구현 중 발견된 갭(`Y*` 무커버 · 유령 엔트리 · 비객체 JSON fail-open · 전송 실패 exit 크래시)을 함께 고치는 안. 안전 계층의 **동작 변경이 재저작 커밋 안에 숨고**, 채록이 「고친 뒤의 동작」을 기준으로 굳어 원본과의 대조가 불가능해진다. 기각 — 고칠 값어치가 있는 갭은 별건 D-결정으로 연다. (c) **xlsx를 사람 손 편집 또는 이연** — 손 편집은 「자체 저작」을 증명할 방법이 없고(어느 바이트를 누가 만들었는지 남지 않는다), 이연은 **잔량 0을 영영 못 만든다**(⑶-b 완료 기준이 잔량 단조 감소다). 기각. (d) **채록 러너 없이 훅을 재구현** — 판정 동치를 눈으로만 재게 된다. 3층 방어의 한 층이라 기각. (e) **러너를 이 판에서 즉시 CI에 편입** — ⓔ의 근거로 판5로 이연했다(폐기가 아니다).
- **정직 유보**: ⓐ **Description 열 11셀 재저작은 갈래 내 일관성 이탈이다** — `banking-payment` 10셀 · `pricing-conditions` 1셀. 다른 파일에서 그 열은 보존됐고 D-088 ①이 그 열을 「SAP 표준 short text = 사실 데이터」로 다뤄 왔다. 리뷰가 **사실 이탈 0**을 확인했고 `rule.description`은 **훅 런타임이 읽지 않는 dead field**라 동작 영향도 0이므로 **수용**했으나, 「같은 열이 파일마다 다르게 처리됐다」는 사실은 남는다(D-088 정직 유보 ⓒ와 같은 성질). ⓑ **브랜드 표기가 3갈래로 갈렸다** — `fetch-abap-keyword-doc`은 헤더를 `sc4sap`→`SAPKIT`으로, `install-hooks`는 콘솔 접두를 `[sc4sap]`→`[sapkit]`으로 전환했고, `prefer-sqlquery-explicit-fields`는 판정 이유의 `sc4sap policy`를 **유지**했다(가족 4훅 일관 우선 · 러너는 브랜드 토큰을 단언하지 않는다). 어느 쪽도 동작 위반이 아니지만 **표기는 통일되지 않았다** — 정리는 별건이다. ⓒ **훅·조회 파서의 알려진 갭 4종을 동결 승계했다** — 패턴 파서가 첫 토큰만 취해 **`Y*` 커버리지 0**(문서 약속과 훅 동작의 갭) · `| View | Wraps | Why |` 헤더 행이 헤더 스킵 정규식에 안 걸려 **유령 엔트리 `VIEW`로 파싱**(CDS 하위표를 가진 전 파일 공통) · **비객체 JSON 입력 시 크래시 = 실질 fail-open** · `fetch-sap-help-doc`의 전송 실패 경로 `process.exit(1)`이 Node24/Windows에서 abort. 전부 **선재 결함**이고 ⓑ 계약대로 보존했다. **수리는 별도 D-결정 소관**이며 이 항목은 그 문을 열지도 닫지도 않는다. ⓓ **md 블록리스트는 상설 게이트가 읽지 않는다** — `conformance-server-gates.mjs`의 하드코딩 단언은 **서버 번들 문자열**을 대조하지 이 `.md`들을 읽지 않는다. 그러므로 정책 12의 파싱 회귀에 대한 유일한 방어가 이 판이 돌린 **파싱 동치 검증**이고, 그것은 **상설 게이트가 아니다.** 상설화는 후속 후보로 남는다. ⓔ **채록 74케이스는 현행 동작의 스냅샷이지 「옳은 동작」의 정의가 아니다** — 특이 5건(집계 SELECT도 블록리스트 FROM 판정 · `t~*` 별칭 별표 사각 · 동적 참조 ask · `RuntimeCreate*` prefix 사각 · bare 도구명 침묵)이 그대로 기준으로 굳었다. 동작을 고치는 판은 **러너부터 고쳐야 한다.**
- **영향**: **신설 2건** = `interactive/scripts/test-hook-decisions.mjs`(채록 러너 · `1b1384f8`) · `interactive/tools/spec/gen-template-base.mjs`(생성 스크립트 · `4d7e8ce5`). **수정** = 명부 29편 in-place 재저작(견본 5 · 훅 4 · 사양서 도구 5 · 조회 2 · 정책 12) + `interactive/assets/spec/template_base.xlsx` **신조 대체**(92,153B → 45,357B · ⓒ) + `conventions/alv-rules.md` fence 1곳(ⓓ) + `core/procedures/program-to-spec.md` 수치·예시 5곳 정합(`a5f5279a` — ⓒ가 만든 어긋남을 같은 판에서 회수) + `docs/reference/DECISIONS.md`(이 항목 append) · `docs/reference/copy-baseline.md`(29행 체크 · §5 이력 append **29→0** · 머리 완주 선언) · `docs/RUN-PLAN.md`·`HANDOFF.md`(판 마감·재개점). **⑶-b 갈래 완주 — 명부 170/170 · 잔량 0.** **불변** = **D-087·D-088 전부**(이 항목은 **새 갈래의 계약**이지 기존 규칙의 개정이 아니다 — 총계 170 · 체크 인정 조건 · 리뷰 관문 · 명부 게이트 금지 무수정) · 지식 `.md` **148**(신설·삭제 0) · `interactive/plugin-metadata.json`·생성물 7종·플러그인 버전(**미배포 0.7.0 편승** — D-060) · **기존 게이트 스크립트 무접촉**(신설 러너 2종은 별개 파일) · 서버 번들·검사기 번들·`engine/`·`sapkit-engine/`·`sapkit-cli/` · 체크 완료 141편(ⓓ의 fence 1곳이 **명시 예외**) · 역사 문서(DECISIONS 기존 항목 · `interactive/MIGRATION-MANIFEST.md` · `interactive/provenance/` · `docs/superpowers/`) · D-053(제2출처 표기)·D-074·D-085·D-086 전부.

## D-090 · 2026-08-18 · 판4 ⑶-c OOP 템플릿 **정본 전환** — 자체 저작 `zsapkit_oop_ex` 계열 22파일 신설 + 개명 게이트 **ANCHORS 6항 교체** · 신·구 **병존**(옛 20파일 제거는 판6 뒤) · 코퍼스 픽스처 무접촉

- **맥락**: 판4는 ⑶-c — `interactive/core/knowledge/abap/templates/oop-sample/`의 차용 20파일(`zrsc4sap_*` · prog 9쌍 + 화면 흐름로직 2)을 **SAPKIT 이름의 자체 저작 템플릿으로 대체**하는 판이다. 정찰이 셋을 실측했다: ① Main이 선언한 `INCLUDE ZRSC4SAP_OOP_EXTST`가 **댕글링**이다(그 파일이 레포에 없다 — `include-structure.md`는 `_tst`를 OOP 필수로 명문하므로 이대로 SAP에 올리면 활성화가 실패할 개연) · ② 소비자 문서의 **축자 인용이 실코드와 모순**이다(`review-checklist`·`sap-executor`·`clean-code-oop`의 `NEW lcl_alv( go_data )` — 실제 `LCL_ALV`의 CONSTRUCTOR는 인자를 받지 않는다) · ③ 개명 게이트 `check-runtime-path-rename.mjs`의 **ANCHORS 7항 중 6항이 `zrsc4sap_oop_ex`**를 6문서에서 지키고 있어, 정본을 새 이름으로 옮기면 그 6항이 그대로 거부한다. 즉 「템플릿을 다시 쓴다」는 일에는 **게이트 데이터를 어떻게 할 것인가**라는 결정이 붙어 있고, 판3.6 브리프와 `HANDOFF.md`가 판4에 넘긴 지시는 **「옛 앵커를 보존하라」**였다. 이 항목이 그 지시를 대체한다.
- **결정** (2026-08-18 · **사용자 상시 위임 + 2026-08-18 밤샘 위임 하 「산출자 권고 채택」** — 사후 거부권. 되돌리는 방법: 정정 append + ANCHORS 6항을 `zrsc4sap_oop_ex`로 환원 + 음성시험 literal 환원 + 소비자 6문서 토큰 환원. 신 22파일은 지우지 않아도 그 순간 무참조로 돌아간다):
  ⓐ **앵커를 전환한다 — ANCHORS의 ABAP 앵커 6항을 `zrsc4sap_oop_ex` → `zsapkit_oop_ex`로 교체하고, 음성시험 `test-check-runtime-path-rename.mjs`의 앵커 literal도 함께 갱신한다**(keychain 1항은 무접촉). 근거: 앵커의 취지는 **「문서 속 정본 예제 이름이 실수로 사라지는 것을 막는다」**이지 특정 문자열을 영구 동결하는 것이 아니다. **정본이 전환되면 앵커도 따라간다** — 옛 이름은 존치되는 옛 파일에 남고 문서에서는 **의도적으로** 사라지므로, 옛 이름을 계속 지키는 앵커는 그 순간부터 「지킬 대상이 없는 감시」가 된다. 이 수정은 게이트의 **데이터**(보호 문자열 목록) 갱신이며 **판정 로직은 무접촉**이다 — 게이트가 여전히 개명을 잡는다는 것은 복제 트리 실증 **6/6**으로 따로 확인했다. 그러므로 `CLAUDE.md`의 **「게이트 수정 금지」 경고와 충돌하지 않는다**: 그 경고는 `sapkit-engine/`·`sapkit-cli/` 작업이 **「제품 게이트 전종 green」이라는 구 부품 무접촉 증명**을 무너뜨리지 못하게 막는 것이고, 판4는 그 두 트리를 건드리지 않는다.
  ⓑ **신·구를 병존시킨다.** 신 22파일(`zsapkit_oop_ex` 계열 · prog 10쌍 + 화면 2 — **`_tst`를 신설**해 ①의 댕글링 결함을 해소했다)이 **정본**이고, 옛 20파일은 **무참조 상태로 존치**한다. 제거는 **판6의 실 SAP 검증 뒤**다(BLUEPRINT §3.2 — 검증 없는 교체·은퇴 금지). 이 판이 만든 것은 아직 SAP에 한 번도 올라가 본 적이 없으므로, 옛 파일을 지우는 순간 되돌아갈 자리가 사라진다.
  ⓒ **소비자 인용의 정본은 실코드다.** ②의 생성자 모순을 **신 실코드에서 축자로 복사**해 해소한다(`go_data = NEW #( ).` / `go_alv = NEW #( ).`). 문서가 코드를 규정하는 것이 아니라 코드가 문서를 규정한다 — 인용이 실코드와 갈리면 그 인용이 결함이다.
  ⓓ **체크 완료편 산문의 최소 수정을 2곳 허용한다**(D-089 ⓓ와 같은 성질의 **명시 예외**): `conventions/oop-pattern.md`의 **:3 출처 서술**(옛 템플릿의 파생 출처를 적은 문장 — 신 정본에는 **거짓 진술**이 된다)을 **역사 서술로 정리**하고, **:45의 include 열거**에 `tst`를 더해 정합시킨다. 근거: 재저작이 아니라 **앵커 전환이 만든 사실 어긋남의 즉시 정합**이며, 판3.6이 ⓒ의 xlsx 재제작이 만든 어긋남을 같은 판에서 `program-to-spec.md` 5곳으로 회수한 선례(`a5f5279a`)와 동종이다.
  ⓔ **`sapkit-cli/fixtures/corpus/templates/`는 무접촉이다 — 신 템플릿으로 「동기화」하지 말 것.** 그 11파일은 **옛 템플릿의 바이트 스냅샷**이고, `vsp/` 서브트리 은퇴 뒤 **구 vsp 판정을 재현할 수 있는 유일한 잔존 기준선**이다(D-085 · `sapkit-cli/harness/RECORDING.md`). 신 템플릿으로 갈아 끼우면 그 기준선이 **영구 소실**되고 코퍼스 대조 게이트는 「무엇과 같은지」를 잃는다. 라이브 참조가 아니므로 낡아도 무해하다 — **낡아 보이는 것이 정상이다.**
- **대안·기각**: (a) **옛 앵커를 그대로 두고 신 템플릿을 추가만 한다** — 판3.6이 판4에 넘긴 지시가 그것이었고 게이트를 한 글자도 건드리지 않는다. 그러나 그러면 **정본이 둘**이 된다: 게이트는 6문서가 옛 이름을 품을 것을 요구하고 문서는 신 템플릿을 가리켜야 하므로, 6문서 각각이 **두 이름을 동시에** 들고 있어야 한다. 「어느 것을 베껴 쓰라는 말인가」가 소비자(create-program · sap-executor · review-checklist)에게 열린 채 남고, 그 모호성은 생성되는 ABAP에 그대로 들어간다. 기각. (b) **ANCHORS에 신 이름을 추가하고 옛 이름도 유지한다(6→12항)** — 이름 소실은 양쪽 다 막힌다. 그러나 (a)의 이중 정본 문제가 그대로이고, 더해서 **문서에서 사라지는 것이 정상인 문자열을 게이트가 붙잡는다** — 옛 이름을 문서에서 지우는 순간 게이트가 거부하므로 전환 자체가 불가능해진다. 기각. (c) **옛 20파일을 이 판에서 삭제한다** — 병존의 어수선함이 사라지고 「정본이 둘」이라는 오해도 원천 차단된다. 그러나 신 템플릿은 **실 SAP에 한 번도 올라가 본 적이 없다**(구문 3곳은 릴리스 하한조차 미확인이다 — 정직 유보 ⓐ). BLUEPRINT §3.2에 정면으로 저촉된다. 기각 — 제거는 판6 뒤다. (d) **코퍼스 픽스처를 신 템플릿으로 동기화한다** — 픽스처가 「현행 템플릿」을 반영해 깔끔해 보인다. 그러나 그 픽스처의 존재 이유는 현행성이 아니라 **구 vsp 판정의 재현 기준선**이고, 갈아 끼우면 다시 만들 수 없다(구 vsp는 은퇴해 다시 뜰 수 없다 — D-085). 기각. (e) **소비자 인용을 옛 문자열대로 두고 신 코드를 그 인용에 맞춘다**(생성자가 인자를 받도록 설계) — 문서 수정이 0이다. 그러나 **문서의 오기에 맞춰 코드를 비트는 일**이고, 인용 한 줄 때문에 두 클래스의 결합을 강화하게 된다. 기각.
- **정직 유보**: ⓐ **이 판의 산출물은 실 SAP에서 한 번도 검증되지 않았다** — 22파일 중 어느 것도 생성·활성·구문 확인을 거치지 않았고, 특히 **구문 3곳은 릴리스 하한조차 미확인**이다: `CALL TRANSACTION … WITH AUTHORITY-CHECK`(7.52+로 적었으나 미확인) · `UP TO @gc_max_rows ROWS`(호스트 변수 행 상한) · `SELECTION-SCREEN COMMENT`의 전역 텍스트명 8자 축약. **판6 몫**이고, 그때까지 이 템플릿은 **오프라인 검사기가 통과시킨 코드**일 뿐이다(lint 12/12 무소견은 SAP 구문 검사가 아니다). ⓑ **`_tst` 접미 표기가 갈렸다** — 파일·INCLUDE 이름은 옛 관습을 승계해 `zsapkit_oop_extst`(EXTST)인데 `create-program.md`의 규범 표기는 `{PROG}_tst`다. 옛 20파일이 같은 갈림을 이미 갖고 있었고(그쪽은 파일 자체가 없었다) 이 판은 **관습 승계 쪽**을 골랐다 — **판6이 실 SAP에서 재고할 것.** ⓒ **`include-structure.md`의 「6필드 머리글」 규범은 선재 자기 붕괴 상태다**(판3.6이 S1로 등재) — 이 판의 신설물이 만든 것이 아니고 **별건**이다. ⓓ **`LCL_EVENT_SALV`의 3메서드는 미배선 참조 형판이다** — 지금 어디서도 호출되지 않으며 주석에 그렇게 명기했다(SALV 이벤트 브리지의 시연 형판 · **죽은 코드가 아니다**). 배선 여부는 소비 판이 정한다. ⓔ **「신 정본」은 문서상의 지위이지 SAP상의 지위가 아니다** — 소비자 6문서와 게이트가 신 이름을 가리키게 됐다는 뜻이고, SAP 시스템 안의 기존 오브젝트는 이 판이 무접촉이다.
- **영향**: **신설 22** = `interactive/core/knowledge/abap/templates/oop-sample/zsapkit_oop_ex{,a,c,e,f,i,o,s,t,tst}.prog.{abap,xml}` **20** + `zsapkit_oop_ex.prog.screen_0100/0200.abap` **2** (TP1 `bc86bfc9`). **수정 8** = 소비자 6문서(`core/procedures/create-program.md` · `core/procedures/review-checklist.md` · `core/personas/sap-executor.md` · `knowledge/abap/conventions/clean-code-oop.md` · `…/include-structure.md` · `…/oop-pattern.md`) + `interactive/scripts/check-runtime-path-rename.mjs`(ANCHORS 6항 — ⓐ) + `interactive/scripts/test-check-runtime-path-rename.mjs`(앵커 literal — `afb1e786`). TP2 = `aad03850` · 회수 = `a66c4415`(Main 헤더 계수 `ten`→`nine` · ⓓ의 2곳). **변경 전모 30파일.** 여기에 `docs/reference/DECISIONS.md`(이 항목 append) · `docs/RUN-PLAN.md`·`HANDOFF.md`(판 마감·재개점). **불변** = **옛 20파일 `zrsc4sap_*` 전량**(ⓑ — 무참조 존치 · 제거는 판6 뒤) · **`sapkit-cli/fixtures/corpus/templates/` 11파일**(ⓔ) · `docs/reference/copy-baseline.md`(**oop 20은 명부 셈 밖** — ⑶-c 눈금이고 ⑶-b 명부의 **170/170·잔량 0**은 이 판으로 변하지 않는다) · 지식 `.md` **148**(`templates/`는 계수 대상이 아니고 신설물은 `.abap`/`.xml`이다) · `interactive/plugin-metadata.json`·생성물 7종·플러그인 버전(**미배포 0.7.0 편승** — D-060) · 서버 번들·검사기 번들·`engine/`·`sapkit-engine/`·`sapkit-cli/` 전부 · 게이트의 **판정 로직**(ⓐ는 데이터만 · 나머지 게이트 스크립트는 무접촉) · SAP 시스템 내 기존 오브젝트 · 역사 문서(DECISIONS 기존 항목 · `interactive/MIGRATION-MANIFEST.md` · `interactive/provenance/`) · **D-085**(구 판정 기준선 규율 — ⓔ가 그 집행이다) · D-087·D-088·D-089 전부.

## D-091 · 2026-08-18 · 판5 ⑴ 엔진 잔여 코드 계약 — **게이트 편집은 D-결정·판 큐가 명시 배정한 것만**(D18 이행) · M2는 **오프라인 절반**에서 닫고 M-표 승격 없음 · keyring 폴백은 **require 실행을 관측해서만** 주장 · 훅 판정 러너 CI 편입(D-089 ⓔ 이행 완료)

- **맥락**: 판5는 D-084가 그린 「짓기 우선」 활주로의 **마지막 오프라인 판**이고, 대상은 `sapkit-engine/`의 잔여 코드였다(제품이 아니다 — 구 번들 엔진 5.0.0이 여전히 현역이고 교체는 판7 소관). `docs/RUN-PLAN.md` 판5 브리프가 네 갈래를 배정했다: ⓐ M2 인증 확장 코드(UAA 토큰 취득 + 그 위의 JWT 접속 계층) ⓑ D18(무접속 거부 어휘를 구·신 둘 다 인식하게 넓히기) ⓒ keyring 폴백의 CI 증명 ⓓ `test-hook-decisions.mjs` CI 편입 판단(D-089 ⓔ가 판5로 이연한 몫). 착수 전 정찰이 **자기모순 하나**를 표면화했다 — 같은 `HANDOFF.md` 절이 「`conformance-server-gates.mjs`를 고쳐라(ⓑ)」와 「**제품 게이트 스크립트를 고치지 말 것** · D-090의 앵커 전환을 자기 작업에 확대 적용하지 말 것」을 동시에 명령한다. 그대로 두면 판5가 자기 배정 작업을 수행하는 것 자체가 규칙 위반처럼 읽힌다. 이 항목이 그 모순을 기록으로 닫고, 나머지 셋에서 나온 **완료선·증명 방식·이연 해소**를 함께 적는다.
- **결정** (2026-08-18 · **사용자 상시 위임 + 2026-08-18 밤샘 위임 하 「산출자 권고 채택」** — 사후 거부권. 되돌리는 방법: 정정 append + ⓐ의 alternation을 구 문구 단독으로 환원(+ `test-refusal-vocab.mjs` 철회) + ⓒ·ⓓ의 CI 스텝 3종과 `CLAUDE.md` 3줄 환원. ⓑ의 auth 코드는 아무 데도 배선돼 있지 않으므로 그 순간 무참조로 돌아간다):
  ⓐ **D18을 판5에서 이행하고, 그 편집의 정당성을 일반 규칙으로 못박는다.** `interactive/scripts/conformance-server-gates.mjs:316`의 무접속 분류 정규식을 **alternation으로 넓힌다** — 구 문구 `Basic authentication requires SAP_CLIENT`를 **그대로 두고** 신 엔진의 `ERR_NO_CONNECTION`을 더한다(**신 문구로 교체하지 않는다** — 구 번들이 현역인 동안 그쪽 판정이 `OTHER`로 떨어진다). 정당성의 두 다리: **① 차이 장부 D18 원문이 「적합성 러너의 분류 어휘를 갱신해야 한다」를 「반드시 할 일」로 명시 요구**하고, **② 판 큐 정본(`docs/RUN-PLAN.md`) 판5 브리프가 그 이행을 판5에 명시 배정**했다. 「게이트 수정 금지」의 취지는 `sapkit-engine/`·`sapkit-cli/` 작업이 **임의로** 게이트를 고쳐 「제품 게이트 전종 green」이라는 **구 부품 무접촉의 기계 증명**을 무너뜨리는 것을 막는 데 있다 — **명시 배정된 이행은 임의 수정이 아니다.** 편집의 실체도 그 취지와 충돌하지 않는다: **분류 어휘 데이터의 확장 2줄**(주석 1 + alternation 1)이고 **판정 로직은 무접촉**이며, 구 문구를 지운 곳이 없어 **C1의 엄격도가 변하지 않는다**(리뷰가 실증했다 — 편집 후 제품 게이트 전종 재실행 green). **그러므로 일반 규칙을 세운다: 게이트 편집은 D-결정 또는 판 큐 정본이 명시 배정한 것만 한다.** 판4의 D-090 ⓐ(앵커 데이터 교체)와 이 항목이 그 규칙의 두 선례이고, 둘 다 **데이터 갱신 · 판정 로직 무접촉 · 판정 능력 독립 실증**을 함께 냈다. 되돌림 방어로 **엔진측 소시험 `sapkit-engine/gates/test-refusal-vocab.mjs`(8건)를 신설**해 CI에 배선했다 — 제품 게이트의 정규식을 **복제하지 않고 읽어 와** 구·신 문구 양쪽에 대입하므로, 누가 alternation을 좁히면 그 자리에서 빨개진다. **잔여 1건**: 같은 파일 `:612`의 C1 evidence 문자열은 여전히 구 문구만 명시한다 — **지금은 정확하다**(러너가 구 번들만 검사한다). 정리는 **구 번들이 은퇴하는 판7** 몫이다.
  ⓑ **M2의 이 판 완료선은 「오프라인 절반」이고, M-표 승격은 하지 않는다.** 지은 것은 **auth 모듈 6종**(`src/auth/`의 `uaa`·`tokenSource`·`jwt`·`callback`·`errors`·`index`) · `ConnectionConfig`의 **선택 4필드 확장**(`authType`·`jwtToken`·`refreshToken`·`uaa` + `AuthType`·`UaaCredentials`) · `AdtClient`의 **Basic/Bearer 분기** · `planServiceKeyConnection`(service key 재료를 인증 계층 모양으로 옮기고 **service URL이 없으면 토큰을 받아도 접속이 서지 않음**을 미리 가른다)이다. **그럼에도 M-표 M2 행은 `일부`를 유지한다** — 그 행의 `짓기 완료` 기준 ⓐ가 **destination 프로파일 실접속 성공**이고, 그것은 정의상 SAP 접속이라 **판6 몫**이기 때문이다. `증거 완료`는 말할 것도 없이 열려 있다. **startup이 토큰을 받지 않는 것은 미완이 아니라 의도된 정지선이다** — 토큰 취득은 UAA로 나가는 실왕복이고 `authorization_code`는 사람이 브라우저 앞에 있어야 끝나므로, 기동 한복판에서 말없이 시작하지 않는다(attended 명시성). 그래서 `MCP_DESTINATION_TOKEN_PENDING` 진단은 코드로 남되 **뜻이 좁아졌다**: 「엔진이 못 받는다」 → 「아직 안 받았다」. 설계 결정 셋을 함께 못박는다: **① 토큰은 무상태다** — 프로세스 메모리 캐시 + `exp` 60초 버퍼뿐이고 세션 파일도 키체인도 쓰지 않는다(**D-080 ①과 정합** — 서버는 비밀을 **읽기만** 한다는 한 방향). **② 갱신 실패는 거기서 끝난다** — `UAA_REFRESH_FAILED`를 올리고 처음 취득 갈래로 **흘러내리지 않는다**(구 부품의 조용한 전체 재로그인 폴백을 **승계하지 않았다**). **③ 엔진이 브라우저를 열지 않는다** — 인가 URL을 호출부에 건네고 끝이다. 세부와 대체 기대 시험의 정본은 `sapkit-engine/harness/DIVERGENCES.md`의 **D116 신설** · **D15 상태 갱신 2차** · **D91·D112 전제 변화 노트**다.
  ⓒ **keyring 폴백은 「require가 실제로 실행됐다」를 관측해서만 증명한다 — DI 주입만으로 「폴백 입증」을 주장하지 않는다.** 정찰이 실측한 공백이 그것이다: `src/profile/secrets.ts`의 `nativeReader()`는 try/catch require로 이미 fail-closed지만, **기존 시험은 전부 reader를 주입**해 그 갈래를 흉내 냈을 뿐 **실제 `require('@napi-rs/keyring')` 실패 경로는 한 번도 실행된 적이 없었다.** 그래서 `sapkit-engine/gates/keyring-fallback-smoke.mjs`(**12건**)를 신설해 **require seam을 그 모듈 이름에만 걸어 차단**하고, **가로채기 마커로 require 시도 자체를 관측**한 뒤 `keychain:` 참조 프로파일로 산출물을 실기동해 inspection-only 강등(노출 65종 · tier `UNKNOWN` · 접속 0)을 확인한다. 여기에 **루프백 리스너로 프로파일 주소 인바운드 0건**을 세어 「해석하지 못한 참조로 실패 로그온을 쌓지 않았다」를 증거로 남긴다(D-080이 나온 **계정 잠금 사고**의 재발 축이다 — 에러 문자열의 부재는 트래픽의 부재가 아니다). 이 스모크가 정말 무는지는 **변이 시험으로 실증했다** — 12케이스 중 **8케이스가 red**로 떨어지며 fail-open 역사 버그와 인바운드 발생을 모두 검출했다.
  ⓓ **훅 판정 채록 러너를 CI에 편입한다 — D-089 ⓔ가 판5로 이연한 판단을 「편입」으로 닫는다.** `interactive/scripts/test-hook-decisions.mjs`(**74케이스**)를 `.github/workflows/offline-gates.yml`의 `node-gates` 잡, `test-hook-switch` 직후에 세운다(선례 동형 — 임시 fixture만 쓰는 오프라인 시험이라 머신 상태에 의존하지 않는다). 함께 위 ⓐ·ⓒ의 엔진측 시험 2종을 `sapkit-engine` 잡에 세우고, `CLAUDE.md`의 게이트·음성시험 목록에 **3줄**을 더한다. 근거: **로컬 러너는 아무도 돌리지 않으면 존재하지 않는 것과 같고**, 안전 계층 L3 판정의 유일한 회귀 기준을 그 상태로 두는 것은 D-089가 러너를 만든 이유를 반쯤 지운다.
- **대안·기각**: (a) **D18을 판7(교체 판)로 미룬다** — D18 원문이 「교체 판에서」라고 적었으니 문자 그대로면 판7이다. 그러나 그러면 판7이 **교체와 게이트 갱신을 한 커밋에 섞게 되고**, 그때 판정이 어긋나면 「교체가 깨뜨렸는가, 게이트가 낡았는가」를 가를 수 없다. 지금 넓혀 두면 **구 번들 대상 판정이 그대로 green인 채로** 신 문구 인식만 미리 선다(실증됨). 기각 — 선반영이 안전한 순서다. (b) **구 문구를 신 문구로 교체한다** — 진단으로 옳은 쪽만 남아 깔끔하다. 그러나 구 번들이 현역이라 교체하는 순간 C1이 `OTHER`로 떨어진다. D18 원문이 이미 그렇게 경고했다. 기각. (c) **M2를 `짓기 완료`로 승격한다** — 코드는 다 있고 표가 실제보다 뒤처져 보인다. 그러나 M2 행의 `짓기 완료` 기준 ⓐ가 **실접속 성공**이라 승격은 **기준을 조용히 낮추는 일**이 된다. D-082 ①이 갈라 둔 「짓기/증거」 눈금이 무너지고 2026-08-12에 실제로 났던 오해(「증거 대기」를 완료로 읽는 것)가 재발한다. 기각. (d) **토큰을 keychain·세션 파일에 영속한다** — 재로그인이 줄고 마찰이 준다. 그러나 이 엔진의 자격증명 취급은 **한 방향**이다(D-080 ① — 프로파일이 `keychain:` 참조로 갖고 서버는 읽기만 한다). 서버가 토큰을 **쓰기** 시작하면 그 원칙이 뒤집히고 **지워야 할 비밀이 하나 더** 생기며 그 수명을 아무도 관리하지 않는다. 기각 — 무상태로 둔다(도입하려면 별도 D-결정). (e) **갱신 실패 시 구 부품처럼 조용히 전체 재로그인** — 사용자가 끊김을 느끼지 않는다. 그러나 도구 호출 한복판에서 브라우저 상호작용이 시작되거나 **다른 권한 주체의 토큰이 조용히 대신 실린다** — 사람이 자기가 무엇으로 인증됐는지 모른 채 SAP에 요청을 보내게 된다. attended 명시성에 정면으로 어긋난다. 기각(D116 ⓐ). (f) **keyring 폴백을 `npm ci --omit=optional` 트리로 증명한다** — 사양이 권고했고 배포 형상과 같다. 그러나 **모듈이 없는 트리는 코드가 require를 아예 부르지 않아도 똑같이 초록**이라 「폴백 갈래가 실제로 탔다」를 증명하지 못한다. require seam 차단은 **가로채기 마커로 require 실행 자체를 관측**하므로 같은 `MODULE_NOT_FOUND`를 같은 자리에 세우면서 증거가 더 강하고, 설치가 0이라 기존 잡의 트리도 오염시키지 않는다. **사양 권고를 더 강한 쪽으로 바꿔 채택**했다. (g) **러너를 계속 로컬로 둔다** — D-089 ⓔ가 케이스 안정성 미실측을 이유로 이연한 것이니 한 판 더 볼 수도 있다. 그러나 74케이스는 판3.6 이후 재현이 안정적이었고, CI에 없는 회귀 기준은 회귀를 잡지 못한다. 기각.
- **정직 유보**: ⓐ **실 UAA에도 실 SAP에도 한 번도 붙지 않았다 — 전부 목·로컬 스텁이다.** 토큰 엔드포인트도 콜백 왕복도 오프라인에서만 돌았고, 「토큰을 받는 코드가 있다」와 「그 통로로 실제 시스템에 붙어 봤다」는 다른 일이다(D15 2차가 그대로 적었다). **판6 몫**이며, 그때까지 M2는 **`일부`**다. ⓑ **CI yaml은 로컬에서 js-yaml 파스까지만 확인했다** — GitHub Actions 스키마 정합과 러너에서의 실제 동작은 **첫 push 뒤 CI가 실측**한다. keyring 스모크의 대조군 갈래는 키체인이 없는 headless 러너에서 skip으로 갈라지도록 썼고, 그 분기가 실제로 어떻게 도는지도 첫 CI가 처음 보여 준다. ⓒ **opaque 토큰(`exp`를 읽을 수 없는 것)은 만료를 스스로 알지 못한다** — 캐시가 「만료 없음」으로 다루므로 **호출부가 `invalidate()`를 명시로 불러야** 갱신이 걸린다. 지금은 호출부가 없어 노출되지 않지만 **배선 판이 반드시 지켜야 할 의무**다. ⓓ **`authType: 'jwt'`인데 토큰이 없는 접속은 생성자가 던진다** — 인증 헤더 없는 요청이 SAP에 나가는 갈래를 두지 않으려는 선택이고 옳지만, **그 던짐이 기동 자리에서 읽을 만한 진단으로 보이는지는 아직 확인되지 않았다**(배선이 없어 확인할 자리가 없었다). 배선 판에서 진단 품질을 함께 볼 것.
- **영향**: **신설 12** = `sapkit-engine/src/auth/{uaa,tokenSource,jwt,callback,errors,index}.ts` **6** + 그 시험 `src/auth/__tests__/{uaa,tokenSource,jwt,callback}.test.ts` **4**와 `__tests__/helpers.ts` + `src/adt/__tests__/bearer.test.ts` + `src/profile/__tests__/destination.test.ts`(신설분) + **엔진측 게이트 2종** `sapkit-engine/gates/test-refusal-vocab.mjs`(8건 · ⓐ) · `sapkit-engine/gates/keyring-fallback-smoke.mjs`(12건 · ⓒ). **수정** = `sapkit-engine/src/contracts.ts`(선택 4필드 + 타입 2종) · `src/adt/client.ts`(Bearer 분기) · `src/profile/destination.ts`·`index.ts`(`planServiceKeyConnection`) · `src/server/startup.ts`(**진단 문구·재료 조립만 — 토큰 취득은 미배선**) · `sapkit-engine/harness/DIVERGENCES.md`(**D116 신설** + **D15 상태 갱신 2차** + **D91·D112 전제 변화 노트**) · `sapkit-engine/README.md` 1줄 · `interactive/scripts/conformance-server-gates.mjs`(**2줄** — 주석 1 + alternation 1 · ⓐ) · `.github/workflows/offline-gates.yml`(**3스텝** — ⓒ·ⓓ) · `CLAUDE.md`(**3줄** — 목록 등재). **변경 전모 25파일.** 커밋 = E1 `fbe685d5` · E2 `0bb8e040` · E3 `74829a89` · 회수 `681e1f8b`(R-E F-2 — D18 방어 시험 CI 배선 + 엔진 스모크 2종 등재). 여기에 `docs/reference/DECISIONS.md`(이 항목 append) · `docs/BLUEPRINT.md`(M-표 M2 각주) · `docs/RUN-PLAN.md`·`HANDOFF.md`(판 마감·재개점). **불변** = **BLUEPRINT M-표의 판정 전부**(M2 `일부` 유지 · **승격 없음** · `증거 완료` 여섯 다 열린 채) · `sapkit-engine/TOOL-LEDGER.md`(접속 계층이라 도구가 아니다 — **증거 대기 143종 그대로**) · **제품 무접촉**(`engine/`·`interactive/server/` 번들·`interactive/checker/`·`sapkit-cli/` 전부) · 게이트의 **판정 로직**(ⓐ는 분류 어휘 데이터 · 나머지 게이트 스크립트 무접촉) · 지식 `.md` **148** · `interactive/plugin-metadata.json`·생성물 7종·플러그인 버전(**미배포 0.7.0 편승** — D-060) · 이월 백로그 전량(`SD/bapi.md:31` 잔존 1건 · 소비자 4곳 INCLUDE 순서 정렬 · 브랜드 표기 4갈래 혼재 · 훅 파서 갭 4종 · **md 블록리스트 상설 게이트 무방비** 등 — 이 판은 하나도 손대지 않았다) · D-079~D-090 전부(특히 **D-080 ①**은 ⓑ ①이 그 집행이고, **D-082 ①**은 ⓑ의 승격 거부가 그 집행이다).

---

## D-092 · 2026-08-18 · 판6.1 첫 attended SAP 판 — 증거 전략 **실사용 우선 + 꼬리 기준 인하**(집행은 판6 종료판) · M2 destination 계열 **보류**(BTP 부재)와 그 순서 파급 · P2 실데이터 **단 한 건** 지정 · 재생 판정의 **비결정 필드** 처리

- **맥락**: 판6은 D-084의 판 큐가 「미뤄 둔 SAP 증거를 태우는」 구간으로 잡아 둔 자리이고, 판6.1은 그 첫 판이다. 착수 시점의 대장(`sapkit-engine/TOOL-LEDGER.md`)은 **증거 대기 143종**이었고 그 중 **재생 대조 96 · attended 실기 47**이 전부 SAP 접속을 요구했다. 여기서 갈림길이 하나 있었다 — **96종을 전량 채록할 것인가**. 판 큐 정본이 그 질문을 「판6.1의 `/ready`가 물을 것」으로 명시 예약했고(RUN-PLAN 판6.x 브리프), 이 항목이 그 답이다. 동시에 **M2가 요구하는 destination·service-key·broker 실접속은 이 판에서 세울 수 없다**는 사실이 확정됐다 — 사용자에게 BTP/클라우드 계정이 없다. 순서가 **M1→M6으로 고정**돼 있으므로(D-081) 그 부재는 M1 하나의 문제가 아니라 **M2 이후 전부의 봉쇄**를 뜻한다. 그리고 이 판은 M1을 닫기 위해 **P2 실데이터 도구(`GetSqlQuery`)를 처음으로 실제로 호출**해야 했다.
- **결정** (2026-08-18 · 사용자 확정. 되돌리는 방법: 정정 append + ⓐ의 산식 변경을 되돌리고 `build-plan.json` 재생성 + ⓒ의 연습 테이블 폐기):
  ⓐ **채록 전략은 「실사용 우선 + 꼬리 증거 기준 인하」다.** 판6을 진행하며 **실제로 쓰인 도구**를 그 자리에서 시나리오로 만들어 녹화·재생하고, 판6이 끝나는 시점까지 한 번도 쓰이지 않은 재생 대상은 **계약 시험 급으로 인하**한다. 근거는 증거의 값이 균일하지 않다는 것이다 — 실제 업무 흐름에서 밟히는 도구의 재생 증거는 그 흐름이 다시 깨지는 것을 막지만, 아무도 부르지 않는 도구의 재생 증거는 **한 번 세우고 아무도 다시 보지 않는다**. 그 둘에 같은 노동을 배정하는 것이 계획의 잘못이다. **다만 인하의 집행은 이 판이 하지 않는다** — 무엇이 「쓰이지 않았다」인지는 판6이 끝나야 확정되기 때문이다. 집행은 **판6 종료판**에서 `harness/build-plan.mjs`의 **산식을 바꾸고 대장을 재생성**하는 방식으로 한다(대장은 기계 생성물이라 손으로 고치는 경로가 없다 — D-082). **그때까지 대장의 「증거 대기」 수치는 인하가 반영되지 않은 수치다.**
  ⓑ **M2의 destination·service-key·broker 실접속 증거는 세울 수 없다 — 보류를 기록으로 남긴다.** 판5가 지은 인증 코드(D-091 ⓑ)는 UAA 토큰 취득과 그 위의 JWT 접속 계층까지 있으나 **실 UAA에도 실 SAP에도 붙은 적이 없고**, 붙이려면 BTP 계정이 있어야 한다. 사용자에게 그 계정이 없으므로 이 판이 그것을 만들지 않는다. **파급을 정확히 적는다**: 순서가 M1→M6으로 고정돼 있으므로(D-081) 이 보류는 M2 한 칸이 비는 것이 아니라 **M2 이후 「증거 완료」 전체가 봉쇄**된다는 뜻이다 — M3·M4·M5의 도구 증거를 아무리 쌓아도 M-표의 그 행들은 열린 채다. 체험 계정 개설 여부는 **사용자가 나중에 정한다**. 단 **`--env=<name>` 명명 프로파일 접속 확인은 BTP가 필요 없고**(D15 표의 `--env` 행), **교체 검증 기준 1~4도 M2 실접속을 요구하지 않는다**(BLUEPRINT §실측) — 그러므로 이 보류가 **사다리 ⑴의 교체 판정 자체를 막지는 않는다.** `--env` 확인은 판6.2 재료로 넘긴다.
  ⓒ **이 판의 P2 실데이터 호출은 「빈 연습 테이블 하나에 대한 SELECT」 단 한 건이다.** 대상은 이 판이 제품 MCP로 새로 만든 `ZSAPKIT_M1_TAB`($TMP · 빈 표)이고, 질의는 두 필드를 고르는 SELECT · 행 상한 100 · **예상이자 실제 결과 0행**이다. 그 밖의 어떤 테이블·질의도 이 판에서 실행하지 않았고 `GetTableContents`는 등장하지 않았다. **건별 사람 승인의 실체는 3-doc의 spec §4 그 절 자체**이며(승인 기록이 계약 문서에 박혀 있다), 기계 하한은 두 겹이다 — 채록기의 마스킹 검사(실테이블·실데이터를 담은 픽스처는 저장 자체가 거부된다)와 **재생 러너의 배치 거부**(행 데이터 도구가 섞인 픽스처는 `--fixture` 단건으로만 돈다). 후자는 이 판에서 **실제로 발동했고**, 우회 스위치(`--allow-row-data`)를 쓰지 않고 단건 재생으로 처리했다. 「행이 0건인 표라도 실데이터 도구는 실데이터 도구다」가 이 지정의 취지다.
  ⓓ **재생 판정의 비결정 필드는 등재가 아니라 정규화가 맡는다 — `execution_time`에 구멍 하나를 뚫는다.** `GetSqlQuery` 응답의 `execution_time`은 SAP이 그 질의에 실제로 쓴 시간이라 부를 때마다 다르다(실측: 같은 빈 표에 구 **18.464** · 신 **0.475**). 정규화기의 머리말은 「숫자·불리언·null은 건드리지 않는다 — 결정적인 값이야말로 대조가 봐야 할 신호다」라고 적고 있었으나, 이 측정이 그 전제가 **숫자 전체에 대해서는 참이 아님**을 보였다. 그대로 두면 재생 판정이 **엔진 동등성이 아니라 그날 시스템이 얼마나 바빴는지**로 정해진다 — 시나리오 README의 함정 ⑵(가변 상태를 기대값으로 굳히지 마라)가 도구 단위로 말한 것과 같은 병이 필드 단위로 난 것이다. 그래서 **이 값만** 자리표시자로 바꾸고 나머지 숫자는 그대로 둔다(`returned_row_count`·`total_rows`는 여전히 대조가 봐야 할 신호다). **자리표시자에 따옴표를 씌운다** — 그 응답은 text 블록 안의 JSON 문자열이라 따옴표 없이 넣으면 블록이 더 이상 JSON으로 읽히지 않고, 하필 그 블록을 JSON으로 읽는 것이 **D1의 대체 기대 시험**이다. 이것은 **의도적 차이가 아니므로 차이 장부에 등재하지 않는다** — 구·신이 다르게 동작하는 것이 아니라 SAP이 매번 다르게 답하는 것이다.
  ⓔ **차이 장부 D1의 이연을 끝낸다.** D1(`GetSqlQuery` — wide-SELECT에서 WHERE가 통째로 무시되던 것의 수리)은 「대체 기대 시험은 실데이터 도구 작업이 소유한다」는 산문만 들고 이연 상태였다. 그 작업이 이 판이므로 여기서 닫는다: `substituteTest`를 **실재하는 파일 경로**로 바꾸고(산문이면 대장이 없는 증거를 있다고 보고한다) 재생 판정용 `check`를 물렸다. **그 검사는 자를 새로 짜지 않고 도구가 쓰는 `verifyWherePredicate`를 그대로 부른다** — 자가 두 벌이 되면 「도구는 거부했는데 등재는 옳다고 말하지 못하는」 어긋남이 생기고, 그 어긋남은 신 엔진 결함처럼 보인다. 덮는 갈림은 **하나뿐**이다: 구가 술어를 어긴 표를 성공으로 냈고 신이 그 표를 거부한 자리. 신이 **옳은 표를 거부**했거나(과수리) 거부 문구가 다른 오류이거나 구도 오류였으면 `allowlisted-fail`로 떨어진다.
- **대안·기각**: (a) **재생 대상 96종 전량 채록** — 계획서의 원래 모양이고 증거가 가장 두껍다. 그러나 그 96종은 **attended 세션에서만** 태울 수 있고, 판6이 유일한 SAP 구간이라 전량 채록은 이 구간을 몇 배로 늘린다. 더 나쁜 것은 **연습 대상을 96종만큼 새로 만들어야** 한다는 것이다 — 픽스처는 공개 레포에 커밋되고 마스킹 검사기는 고객 소스코드를 보지 않으므로(2026-08-12에 실무 FI 클래스가 공개될 뻔했다) 남의 객체를 겨눌 수 없다. 실사용에서 밟히지 않는 도구를 위해 그만한 $TMP 자산을 짓는 것은 증거가 아니라 **증거의 외형**을 만드는 일이다. 기각. (b) **인하를 이 판에서 집행한다** — 대장 수치가 바로 줄어 보기 좋다. 그러나 「판6에서 쓰이지 않았다」는 판6이 끝나야 정해지므로, 지금 인하하면 **아직 쓰일 수도 있는 도구를 미리 깎는 것**이 된다. 기각 — 결정만 기록하고 집행은 종료판. (c) **BTP 체험 계정을 이 판에서 개설한다** — M2 봉쇄가 풀린다. 그러나 계정 개설은 사용자의 외부 계약 행위이고 에이전트가 대신 결정할 일이 아니다. 기각(사용자가 나중에 정한다). (d) **M2를 건너뛰고 M3~M5의 증거를 먼저 태운다** — 봉쇄를 우회한다. 그러나 순서 고정은 D-081의 결정이고, 그 이유는 **아래 계층의 증거 없이 위 계층을 쌓으면 실패가 어느 층의 것인지 가릴 수 없다**는 것이다. 순서를 흔들려면 별도 D-결정이 필요하다. 기각. (e) **`execution_time` 차이를 차이 장부에 등재한다** — 등재하면 재생이 통과한다. 그러나 등재는 **구·신이 다르게 동작하고 신이 옳다**는 주장이고, 여기서 다른 것은 엔진이 아니라 SAP의 그날 사정이다. 등재하면 그 도구의 **모든** 차이가 등재로 삼켜져(등재의 `applies`가 도구 이름 전체를 덮는다) 진짜 결함이 숨는다. 기각. (f) **`GetSqlQuery` 픽스처를 재생 대상에서 빼고 계약 시험으로만 닫는다** — 배치 거부 문제가 사라진다. 그러나 그러면 **실 SAP을 한 번도 밟지 않은 채** M1의 유일한 P2 도구를 닫게 된다. 빈 표 한 건은 위험이 사실상 0이면서 그 도구가 살아 있는 SAP에 실제로 붙는다는 것을 증명한다. 기각.
- **정직 유보**: ⓐ **`GetInactiveObjects`의 픽스처는 시스템 전역 상태에 기대고 있다.** 그 도구는 구 선언에 **인자가 하나도 없어** 「내가 만든 객체만」으로 좁힐 방법이 존재하지 않는다. 시나리오를 읽기 전용으로 두어 **자기가 목록을 흔들지 않는 것**까지가 이 판이 할 수 있는 전부이고, 이 판 밖의 누군가가 무언가를 비활성으로 남기거나 활성화하면 그 재생은 깨진다. 녹화 시점의 목록에는 이 판의 객체가 하나도 없었고 **남의 잔재 둘**(`YYDOCTEST`·`ZFIRS0010` — 이름과 종류만, 소스도 데이터도 없다)만 있었으며, 공개 레포에 그 이름이 박히는 것은 **사용자가 보고 그대로 두기로 했다**. 재생이 어긋나면 신 엔진이 아니라 그 상태를 먼저 의심해야 한다. ⓑ **`UpdateSourceByPatch`의 시나리오는 `old_string`과 `new_string`을 같은 글자로 둔다.** 치환은 한 번 돌면 원본이 사라져 두 번째 실행이 대상을 찾지 못하므로, 재실행 가능한 시나리오로 만드는 길이 그것뿐이었다(함정 ⑶). 그래서 이 픽스처가 증명하는 것은 **치환 경로가 구·신에서 같게 돈다**는 것이고, **치환이 소스를 실제로 바꾸는 갈래**는 증명하지 않는다. 그쪽은 계약 시험의 몫이다. ⓒ **인클루드의 숙주를 `ZSAPKIT_M1_DEMO`가 아니라 `ZSAPKIT_M1_INCMAIN`으로 따로 세웠다.** 계획서의 설계 힌트는 전자였으나, `zsapkit-m1-program-update-activate` 픽스처가 그 프로그램의 소스를 **통째로 다시 쓰기** 때문에 거기에 INCLUDE 문을 끼우면 그 픽스처를 재생할 때마다 인클루드의 집이 사라진다. 대가로 $TMP 객체가 하나 늘었다. ⓓ **`GetSourceDiff`는 이 판에서 SAP을 밟지 않았다** — 요구 급이 `계약 시험`이고 이미 충족돼 있어 재생이 불요하다. 그러므로 M1 19종이 전부 「증거 있음」이라는 것과 「19종 전부가 실 SAP을 밟았다」는 같은 말이 아니다. ⓕ **독립 리뷰가 짚은 구조적 이월 셋**(이 판이 손대지 않았다): ① **행 데이터 픽스처 하나가 배치 재생을 통째로 막는다** — `fixtures/`에 `zsapkit-m1-sql-empty.json`이 영구히 있으므로 안전한 나머지 7종의 회귀 재생도 `--fixture` 단건으로만 돈다. 「우회하지 말 것」은 규율이지 구조가 아니다 — 행 데이터 픽스처를 별도 디렉터리로 빼거나 게이트를 「그 픽스처만 건너뛴다」로 바꾸는 쪽을 검토해야 하고, 판정 기계를 고치는 일이라 **별도 D-결정**이 필요하다. ② **`substituteEvidenceFromLedger`는 경로가 실재하기만 하면 `passed: true`를 찍는다** — 그 시험이 통과했는지도, 인용한 절이 있는지도 보지 않는다. 실무상 jest·CI가 그 파일을 돌리므로 공백은 아니지만 대장의 「통과」가 실제 보증보다 세다(이 판의 「9건」 오기가 정확히 그 틈으로 들어왔고 리뷰가 잡아 8건으로 고쳤다). ③ **판정 파일에 픽스처 대조 게이트가 없다** — `evidence/replay/*.json`의 도구 이름이 실재 픽스처의 스텝과 맞는지 아무도 보지 않아 손으로 쓴 판정 파일이 대장을 부풀릴 수 있다. 이 판의 9건은 **리뷰어가 손으로 대조해 전건 일치를 확인했다**. ⓔ **도그푸딩 관찰 하나**: 이 세션의 MCP 서버는 프로세스 계보로 확인한 **0.7.0**이지만, `installed_plugins.json`에는 이 프로젝트 경로에 대한 **로컬 스코프 0.5.4 항목이 남아 있고** `doctor`가 그것을 읽어 WARN을 낸다. 실행에 쓰인 것과 doctor가 보고하는 것이 갈리는 자리다 — 정리는 사용자 몫으로 남긴다.
- **영향**: **신설** = `sapkit-engine/harness/scenarios/` 시나리오 **6**(`zsapkit-m1-include-create`·`-include-update-activate`·`-ddic-read`·`-patch-activate`·`-inactive-list`·`-sql-empty`) · 그 픽스처 **6**(`fixtures/` 5 + `fixtures/attended-only/` 1) · 재생 판정 파일 **9**(`sapkit-engine/evidence/replay/`) · SAP $TMP 객체 **5**(`ZSAPKIT_M1_TAB`·`ZSAPKIT_M1_STR`·`ZSAPKIT_M1_FG`/`Z_SAPKIT_M1_FM`·`ZSAPKIT_M1_INCMAIN`·`ZSAPKIT_M1_INC01` — 레포 밖). **수정** = `harness/replay/divergences.ts`(D1 활성화 — ⓔ) · `harness/DIVERGENCES.md`(「D1 활성화」 절 append) · `harness/recorder/normalize.ts`·`types.ts`(`duration` 종류 신설 — ⓓ) · **시험 7파일**(`recorder/__tests__/normalize` · `replay/__tests__/{divergences,replay,coverage,evidenceInputs}` · `ledger/__tests__/{ledger,evidence}` — 뒤 넷은 **이연의 본보기를 D1에서 D2로 옮긴 것**이고 `ledger.test.ts`는 `replayVerdictDir`를 명시해 **레포의 실제 판정 파일을 읽지 않도록 격리**한 것이다. 지금까지는 `evidence/replay/`가 비어 있어 우연히 격리돼 있었다) + **신설 시험 14건**(재생 판정 6 + 장부 등재 확인 1 + 정규화 7) · `TOOL-LEDGER.md` 재생성(**증거 대기 143 → 126 · 증거 있음 43 → 60**). **M1 19종 전부 「증거 있음」.** **불변** = **제품 무접촉**(`engine/`·`interactive/` 번들·`interactive/checker/`·`sapkit-cli/` — 제품 게이트 9종 전부 exit 0이 그 기계 증명이다. `doctor`의 FAIL 1은 착수 전 기준선과 같은 **선재 로컬 환경 상태**(Antigravity 설치본 1.1.1≠고정 1.1.4)) · 지식 `.md` **148** · **BLUEPRINT M-표의 판정**(M1 「증거 완료」 도장은 **CI 5잡 green 확인 뒤 별도 커밋** — 전 M 공통 요건) · 이월 백로그 전량.

## D-093 · 2026-08-19 · 판6.2 — **교체 관문 = 검증 기준 1~4**(M-표는 제작 진도표 · 정본 다섯 자리 supersede) · **M3 완료 = 전송 3종**(RFC 3경로는 교체 판정으로 이월 · `gateway` 장부 신규 등재) · **attended 실기 46종은 실사용으로 안 쌓인다 → 전용 판** · ⑶-c 템플릿 갈래 마감(신 10종 실 SAP 확인 · 옛 20파일 제거 · 화면·GUI 상태 4종 **미확인**)

- **맥락**: 판6.2는 「SAP 접속은 필요하되 새 코드는 짓지 않는」 판으로 잘라 낸 자리다. 처음 잡았던 계획은 M2 실접속과 M3 실증을 여기 넣었는데, 검증 결과 **M2는 BTP 계정이 있어도 지금 코드로 못 선다** — `src/server/startup.ts`의 destination 갈래는 service key를 읽어 진단만 남기고 **언제나 접속 없는 상태로 끝나며**, 토큰 취득 함수(`src/auth/`의 `uaa`·`tokenSource`·`callback`)는 **기동 경로에서 한 번도 불리지 않는다**(부르는 곳은 시험뿐). 그 미배선은 사고가 아니라 **D-091 ⓑ가 그은 의도적 정지선**(기동 한복판에서 브라우저 OAuth 왕복을 말없이 시작하지 않는다)이므로 뚫는 것은 새 코드 + 그 결정을 뒤집는 새 결정이다. 그래서 **판을 가르는 기준을 「SAP이 필요한가」 × 「새 코드가 필요한가」로 세웠다** — 둘이 한 판에 섞이면 희소 자원인 attended 세션 한복판에서 설계 결정을 하게 되고, 이 프로젝트가 반복해서 사고를 낸 자리가 정확히 거기다. 동시에 이 판은 **정본이 두 층위로 갈려 있다**는 것을 마주했다: BLUEPRINT의 「검증 기준」 1~4의 문면은 도구 전량 증거를 요구하지 않는데, 같은 문서의 「⑴이 끝나는 것은 M6까지 전부 닫히고…」와 `RUN-PLAN`의 판6 완료 기준은 요구한다. M2가 봉쇄된 지금 **뒤쪽 읽기는 사다리 ⑴을 무기한 정지시킨다.**
- **결정** (2026-08-19 · 사용자 확정. 되돌리는 방법: 정정 append + BLUEPRINT·RUN-PLAN의 아래 다섯 자리를 되돌린다):
  ⓐ **교체(swap)의 관문은 BLUEPRINT 「검증 기준」 1~4다. M-표는 제작 진도표이지 교체 조건이 아니다.** 두 층위 중 앞쪽을 택하고 뒤쪽을 **supersede**한다. **파급을 정확히 적는다**: 기준 4(실 SAP 대표 절차가 구·신에서 같은 결과)는 **판6.1의 C3에서 이미 섰고**, 기준 1~3은 전부 오프라인이다. 그러므로 교체(판7)의 남은 조건은 **오프라인 측정 셋뿐**이고, 꼬리 도구의 증거는 **교체 뒤 실사용으로** 쌓인다. 되돌림 비용은 **검증 기준 5(구 번들 현역 유지)를 교체 이후로 연장**해 낮춘다 — 즉 **`engine/` 은퇴는 교체와 같은 판에 하지 않는다.** 판7의 정의가 「교체 + 은퇴」 묶음이었으므로 **그 정의 자체를 가른다.** 이 결정이 무력화하는 자리는 **다섯**이고 이 판이 전부 갱신했다: BLUEPRINT의 「⑴이 끝나는 것은…」 문장 · BLUEPRINT §3.3 사다리 ⑴ 행의 은퇴 대상 · RUN-PLAN 판6.x 「완료 기준」 줄(**그 줄의 셋째 조건 「대장 증거 대기 0」도 함께 뒤집힌다**) · RUN-PLAN 불변 레일 「판7·판8은 판6 완료가 전제다」 · RUN-PLAN 판7 브리프의 「전제 = 판6 완료」와 그 목표 묶음.
  ⓑ **M3의 완료 = 전송 3종(stdio·HTTP·SSE) 각각으로 기동 → 도구 호출 성공 + 전 M 공통 요건.** RFC 5경로 중 `native`(유료 SAP NW RFC SDK + 네이티브 애드온) · `gateway`(별도 RFC 중계 미들웨어 호스트) · `zrfc`(SAP 측 핸들러 클래스 + SICF 노드 + 대리자 FM — **설치 자체가 P3/P4**)는 **장비·비용·SAP 측 설치가 선행돼야 밟힌다.** M3에 묶어 두면 M3가 가까운 어느 판에서도 닫히지 않는다. 세 경로의 해소 자리를 **교체 판정 시점의 재평가**로 모은다. **장부의 현행 서술을 정확히 옮긴다** — D21의 해소 자리는 「교체 판정 전까지」이고 **D22는 「attended 세션(실 SAP 접속)」이지 교체 관문이 아니며**, `gateway`는 **D21·D22 어느 항목의 소관도 아니다**(장부에 gateway 전용 등재가 없었다). 그러므로 이것은 「장부가 이미 적어 둔 대로」가 아니라 **새로 모으는 것**이고, `gateway`는 **장부 신규 등재**가 필요했다 — 이 판이 등재했다(`sapkit-engine/harness/DIVERGENCES.md` 「판6.2 실측」). ⚠ **이 셋은 교체를 막는 조건이 아니다** — ⓐ가 관문을 기준 1~4로 확정했고 그 넷은 RFC 경로를 요구하지 않는다. **이월 항목이지 통과 조건이 아니다**; 이 구별을 흐리면 ⓐ와 ⓑ가 서로를 무력화한다.
  ⓒ **attended 실기 46종은 실사용 축적으로 쌓이지 않는다 — 전용 판을 판 큐에 세운다.** 증거 급 `attended`는 산식상 `Create*`·`Delete*`이고(`harness/build-plan.mjs`), **직접 세어 확인한 실측은 48종**(`Create*` 23 + `Delete*` 25)이며 그중 **증거 있음 2종**(`CreateInclude`·`CreateProgram` — 판6.1 산물), **증거 대기 46종**(`Create*` 21 + `Delete*` 25)이다. 정상 업무 흐름은 **25종을 삭제하지 않는다.** 그러므로 D-092 ⓐ의 「M4·M5는 실사용 축적으로 넘긴다」는 이 46종에 대해서는 계획이 아니라 **유예**다. 연습 자리(`$TMP`) 안에서 **생성→삭제 왕복을 배치로 태우는 전용 attended 판**을 세운다. **교체의 전제는 아니다**(ⓐ에 따라).
  ⓓ **⑶-c 템플릿 갈래를 닫는다 — 다만 「닫혔다」의 범위를 좁혀서 적는다.** 신 템플릿 **핵심 10종**(프로그램 1 + 인클루드 9)이 온프렘 DEV `$TMP`에서 **생성·활성·되읽기 대조**까지 통과했고(전부 제품 MCP · abapGit 미사용), 옛 20파일(`zrsc4sap_oop_ex*`)을 제거했다. **화면 2종·GUI 상태 2종은 서지 못했다** — 원인은 템플릿이 아니라 **`ZMCP_ADT_SRV` OData 서비스의 Dispatch 핸들러 고장**이다(등록·라우팅은 살아 있다 — 아래 정직 유보 ⓑ). 그러므로 **`ZSAPKIT_OOP_EX`는 활성이지만 실행 완주는 불가**하고, 「10종 활성」을 검증 완료로 읽어서는 안 된다. 제거를 SAP 확인 뒤로 묶은 것은 되돌아갈 자리를 없애지 않기 위해서였고(BLUEPRINT §3.2 · D-090 ⓑ), 제거 조건이 **핵심 10종**이었으므로(화면·GUI 상태는 조건이 아니다) 제거는 선다. 아울러 **시험 인클루드를 `zsapkit_oop_extst` → `zsapkit_oop_ex_tst`로 개명**했다. **근거가 바뀌었다** — 이월 항목 F3(D-090 정직 유보 ⓑ)은 「어느 쪽이 SAP에서 실제로 통하는지 판6이 정한다」로 적혀 있으나 **두 이름 다 유효한 ABAP 프로그램명이라 SAP이 정할 것이 없다.** F3의 질문 전제가 틀렸다. 근거는 **`create-program.md`의 규범 표기 `{PROG}_tst`와의 정합** 하나다.
- **대안·기각**: (a) **M-표를 그대로 두고 M6까지 다 채운 뒤 교체한다** — 정본을 안 건드려도 되고 증거가 가장 두껍다. 그러나 M2가 BTP 부재로 봉쇄돼 있고(D-092 ⓑ) 순서가 M1→M6으로 고정돼 있어(D-081) **사다리 ⑴이 사용자의 외부 계약 행위(BTP 계정 개설)에 무기한 인질**이 된다. 검증 기준 1~4가 M2 실접속을 요구하지 않는데도 그렇게 되는 것은 **두 층위를 섞어 읽은 결과**이지 안전 요구가 아니다. 기각. (b) **교체와 `engine/` 은퇴를 판7에 함께 둔다**(현행 정의 유지) — 판이 하나로 끝나 깔끔하다. 그러나 은퇴하는 순간 **되돌아갈 자리가 사라진다.** 검증 기준 5가 「4가 통과할 때까지 구 번들 현역」이라고 적은 것의 취지는 되돌림 여지이고, 교체 직후가 가장 되돌릴 일이 많은 구간이다. 기각 — 판7을 가른다. (c) **RFC 3경로를 M3에 그대로 둔다** — 장부를 안 건드려도 된다. 그러나 셋 다 조달 불가능한 선행 조건을 갖고 있어 M3가 **어느 판에서도 닫히지 않는다.** 닫히지 않는 완료 조건은 계획이 아니라 정지다. 기각. (d) **`gateway`를 D21이나 D22에 얹는다** — 항목이 안 늘어난다. 그러나 이 장부는 **등재 항목의 본문을 수정하지 않는 것이 규칙**이고(D112가 같은 이유로 D91에 얹지 않고 새 항목이 됐다), 무엇보다 D21·D22의 본문이 대상을 각각 `native`·`zrfc`로 못 박아 두었다. 기각 — 신규 등재. (e) **46종을 실사용 축적에 계속 맡긴다** — 전용 판을 안 세워도 된다. 그러나 `Delete*` 25종은 **정상 업무 흐름이 부르지 않는다.** 맡겨 두면 영원히 안 쌓이고, 「쌓일 것이다」라고 적어 두면 다음 사람이 그것을 계획으로 읽는다. 기각. (f) **abapGit 오프라인 zip으로 22파일을 한 번에 올린다** — 사용자가 처음 제안한 길이고 `.prog.xml` 10개까지 한 번에 밟힌다. 그러나 이 레포의 지식(`abapgit-roundtrip-rule.md` §Offline ZIP Is the Entire Remote State)이 「오프라인 zip은 그 패키지의 **전체 상태**로 읽히고 zip에 없는 객체는 전부 삭제 후보로 뜬다」고 적는다. `$TMP`에는 **보호 자산 8종과 남의 잔재**가 있어 부분 zip은 반드시 삭제 후보를 띄우고, 주 `.prog.xml`이 화면 정의(`<DYNPROS>`)와 GUI 상태(`<CUA>`)를 통째로 담고 있어 「화면을 뺀 zip」도 만들 수 없다. 대안 둘(패키지 전체 zip · 전용 패키지 신설)은 각각 **남의 객체 취급**과 **P4 이송 권한**을 부른다. 기각 — **되살리려면 전용 패키지가 서는 판에서 하라.** 그때는 삭제 목록이 구조적으로 비고 xml 10개까지 한 번에 밟힌다.
- **정직 유보**: ⓐ **`.prog.xml` 10파일은 이 판이 끝나도 미확인이다** — 제품 도구 경로가 **소스만 보내기** 때문이다. 「22파일 확인 완료」라고 적으면 안 된다: 확인된 것은 **소스 12개 중 10개**이고, 화면 흐름로직 2개조차 실리지 못했다. ⓑ **화면·GUI 상태 실패의 진단은 「고장」이지 「미설치」가 아니다** — 초기 판정이 「서비스 미설치/고장」이었으나 독립 리뷰가 반증했다: `ZMCP_ADT`(IWPR)·`ZMCP_ADT_DISPATCH`·`ZMCP_ADT_UTILS`·`ZMCP_ADT_FLUSH_CACHE`가 `$TMP`에 실재하고, Gateway 에러로그에 `Service: /SAP/-ZMCP_ADT_SRV-0` Frontend Error가 **남는다**(등록·라우팅 생존). orchestrator 실측: 항목 2건, `requestKind: Server OData v2`, `package: /IWFND/COC_SDP_LIB_10`, 문구는 "unbekannter interner Serverfehler", **상세 조회는 빈 구조를 돌려준다**(`errorContext`·`sourceCode`·`callStack` 전부 빔). 단축덤프가 없는 것은 서비스가 예외를 안에서 잡기 때문이다. **탐지와 진단은 다르다** — 확신에 찬 오귀인이 문서에 적히면 그대로 퍼진다. 다음 걸음은 「Basis 설치 확인」이 아니라 **Gateway 에러로그 + `ZMCP_ADT_FLUSH_CACHE`(register/diag)** 쪽이다. 커밋 `a7eb24e`의 메시지에는 좁히기 전 문구가 남아 있고 **이 항목이 정본**이다. ⓒ **`interactive/core/procedures/verify-applied.md` ②가 REPS 되읽기 1순위로 `GetProgFullCode`를 지정하는데, 그 도구는 공백·들여쓰기를 붕괴시킨다**(`*& What    :` → `*& What :` — 독립 리뷰가 직접 호출해 재현). 절차 정본을 곧이곧대로 따르면 **거짓 불일치**가 나고, 이 판은 `GetProgram`/`GetInclude`로 대조해 피했다. **이 판은 고치지 않았다** — 절차 정본 수정이 배정 범위 밖이고 「필요하다는 사실을 적고 멈춘다」에 해당한다. **기계 확인의 절반이 걸린 자리이므로 이월 1순위다.** ⓓ **미검증 구문 3곳의 결과는 예고와 원인이 달랐다** — `CALL TRANSACTION … WITH AUTHORITY-CHECK` **통과** · `UP TO @gc_max_rows ROWS` **통과** · `SELECTION-SCREEN COMMENT` **불통이나 원인은 「8자 축약」이 아니라 중복 선언**이었다(`COMMENT (15) gv_tgrid`가 그 필드를 스스로 선언하므로 TOP의 `DATA`가 두 번째 선언). D-090 정직 유보 ⓐ가 의심한 자리와 실제로 걸린 자리가 다르다. ⓔ **교체 관문 실사에서 기준 2만 안 선다** — `smoke-mcp.mjs:76`·`conformance-server-gates.mjs:73`이 `interactive/server/server.bundle.cjs`를 **하드코딩**하고 대상 override 인자가 없다(argv는 각각 `--update`/`--exposition`/`--surface`와 `--verbose`뿐이며 `--surface`는 스냅샷 override지 대상 override가 아니다). 추가 장애물로 `conformance-server-gates.mjs:480`이 번들을 **단일 파일 텍스트**로 읽어 테이블 리터럴을 찾는다. **배선하지 않았다**(새 코드는 범위 밖). 기준 1은 문서 3종 실측 90/79/15=**184** ↔ 등록점 186, 차 2종은 `GetTableContents`·`GetSqlQuery`의 **의도적 제외**라 실질 diff 0. 기준 3은 안전 게이트 13 + 음성시험 44 + jest 4,153 통과이나 **MCP 왕복 실데이터 검사가 `GetSqlQuery` 단독**이고 `GetTableContents`는 단위 시험만이다(기준 2 배선이 끝나면 자동 해소). 기준 4는 판6.1 C3 기록 대조로 성립. ⓕ **`--env=<name>` 확인은 절반만 섰다** — 그 통로는 `~/.sapkit/profiles/`가 아니라 `<home>/Documents/mcp-abap-adt/sessions/<name>.env`를 보고(`src/profile/destination.ts:76-124,136-141,196-213`) 이 머신엔 그 디렉터리가 없어 `ENV_DESTINATION_NOT_FOUND`로 끝난다. **같은 해석기**를 `--env-path`로 태운 실접속은 성립했다(`connection=yes · tier=DEV · systemType=onprem` · `GetAdtTypes` 성공). 세션 파일을 스테이징하는 것은 **자격증명 복제**라 사용자가 하지 않기로 정했다. 우회하지 않았다. ⓖ **JWT 축 20종 미노출 측정은 「배포 축에서」이지 「JWT 접속에서」가 아니다** — 노출은 `SAP_SYSTEM_TYPE` 하나만 보고 `authType`을 보지 않는다(`src/safety/exposition.ts:72-75,177-187,190-195` — 파일 내 `authType` 출현 **0회**). cloud에서 0/20, onprem/legacy에서 20/20 복귀. **JWT 접속이더라도 `SAP_SYSTEM_TYPE=onprem`이면 20종은 뜬다** — 장부가 적어 둔 갈래는 **미확인으로 남는다**. 안 적으면 다음 사람이 닫힌 줄 안다(D-082에서 실제로 겪은 오해다). ⓗ **판6.1 독립 리뷰가 넘긴 구조적 이월 셋을 이 판도 손대지 않았다**(D-092 정직 유보 ⓕ) — ① 행 데이터 픽스처 하나가 배치 재생을 통째로 봉쇄 ② `substituteEvidenceFromLedger`가 경로 실재만 보고 통과를 찍음 ③ 판정 파일 ↔ 픽스처 대조 게이트 부재. 셋 다 **판정 기계를 고치는 일이라 별도 D-결정이 필요**하고 이 판의 성격(새 코드 없음)에 맞지 않는다. **명시 이월**한다. ⓘ **문서가 낡은 자리 둘을 실사가 부수적으로 잡았다** — tool-catalog 문서 3종의 실제 위치는 `interactive/server/tool-catalog/`이고(3-doc이 `interactive/core/knowledge/`로 적었다), BLUEPRINT가 인용하는 jest 수 **4,001**은 현재 **4,153**이다. 후자는 이 판이 고치지 않았다(BLUEPRINT의 배정 세 자리 밖).
- **영향**: **신설** = 루트 `.gitattributes`(`*.abap text eol=lf` — 도구가 **작업 트리 바이트**를 읽어 SAP에 보내므로 체크아웃이 만든 CR이 실려 가는 것을 막는다. 커밋 내용은 이미 LF였고 위험은 「레포가 깨져 있다」가 아니었다) · DIVERGENCES 「판6.2 실측」 절(**append** — D15 `--env` · D21·D22·`gateway` 신규 등재 · D91·D112 실측) · SAP `$TMP` 객체 **10종**(`ZSAPKIT_OOP_EX` + 인클루드 9 — **레포 밖 · 판 종료 시 삭제**). **수정** = 템플릿 `zsapkit_oop_extst.*` → `zsapkit_oop_ex_tst.*` 개명(참조 6자리: 메인 `INCLUDE` · 개명 파일 머리글 · `.prog.xml` `<NAME>` · `zsapkit_oop_exc` 주석 · `clean-code-oop.md` · **`oop-pattern.md` 접미 열거 2자리** — 마지막은 문자열 `extst`를 담지 않아 **어떤 기계도 grep으로도 안 잡는 자리**다) · `zsapkit_oop_ext.prog.abap`(중복 선언 2줄 제거 + 왜 선언하지 않는지 주석) · `BLUEPRINT.md` **세 자리** · `RUN-PLAN.md` **다섯 자리 + 후속 판 재배치** · `HANDOFF.md` 재개점. **삭제** = 옛 템플릿 **20파일**(`zrsc4sap_oop_ex*`). **불변** = **`sapkit-cli/fixtures/corpus/templates/` 11파일**(구 vsp 판정의 유일 잔존 기준선 — **낡아 보이는 것이 정상이고 「동기화」하면 영구 소실된다** · D-090 ⓔ) · `sapkit-cli/fixtures/baseline/*.json` · **게이트 스크립트 전량**(D-091 ⓐ — 이 판은 게이트 편집을 배정받지 않았다) · **보호 자산 8종**(`ZSAPKIT_M1_DEMO`·`ZCL_SAPKIT_M1_DEMO`·`ZSAPKIT_M1_INCMAIN`·`ZSAPKIT_M1_INC01`·`ZSAPKIT_M1_TAB`·`ZSAPKIT_M1_STR`·`ZSAPKIT_M1_FG`·`Z_SAPKIT_M1_FM` — **이름 규칙 `ZSAPKIT_M1_*`로 거르면 뒤 둘을 놓친다**; 도출 규칙은 「`evidence/replay/`의 판정 파일들이 부르는 이름 전량」이고 이 판이 실측으로 다시 떴다) · **대장 수치**(증거 대기 126 — 이 판은 도구 증거를 태우지 않았다) · P4 **0건**(패키지 생성·이송 없음) · P2 **0건**(행 데이터 추출 없음).

## D-094 · 2026-08-19 · 판7-a ⑴ 교체 관문 배선 — **제품 게이트 2종에 대상 이름표**(구 번들 경로 바이트 불변) · **대조 기준은 구·신 공용 하나**(`engine+update` 금지) · **B2p 대상별 등재 칸**(D6를 게이트가 표현) · CI 상설화 · **판7 → 판7-a / 판7-b 재명명**

- **맥락**: 판6.2 실사(D-093 정직 유보 ⓔ)가 남긴 결론은 「교체까지 남은 것은 **오프라인 배선 하나**」였다. `smoke-mcp.mjs`와 `conformance-server-gates.mjs`가 구 번들을 하드코딩하고 대상 override 인자가 없어 **검증 기준 2를 물리적으로 잴 수 없는** 상태였다. 이 판은 그 배선을 놓고, 신 엔진을 실제로 겨눠 재고, 그 실행을 CI에 상설화한다. **교체는 하지 않는다.** 배선을 놓는 내내 제약이 하나 지배했다: 「제품 게이트 전종 여전히 green」이 사다리 ⑴의 **구 부품 무접촉 기계 증명**이므로(CLAUDE.md · BLUEPRINT 전 M 공통 요건 2), 구 번들 대상 경로가 한 글자라도 흔들리면 배선이 증명을 무너뜨린다.
- **결정** (2026-08-19 · 사용자 확정. 되돌리는 방법: 정정 append + 아래 네 자리를 되돌린다):
  ⓐ **대상 지정은 이름표다 — `--target=bundle|engine`, 기본 `bundle`.** 대상 하나가 「기동 파일 + NODE_PATH + 내장 문자열 검사 범위 + 헤더 표기」를 **한 묶음으로** 갖는다. 두 스크립트가 **같은 이름·같은 의미**를 쓰고, 없는 이름은 즉시 exit 1이며 **`Object.hasOwn`으로 받는다**(`TARGETS['constructor']` 같은 프로토타입 상속 값이 대상으로 살아나면 없는 이름이 조용히 통과한다 — 실제로 한쪽에서 났고 중간 리뷰가 잡았다). **무인자 = `bundle`이고 그때의 출력·판정·exit는 배선 전과 바이트 동일**임을 매 단계 기준선 채록본과 대조해 확인했다.
  ⓑ **대조 기준(`interactive/provenance/mcp-surface.json`)은 두 대상 공용 하나다.** 대상별로 가르지 않으며, 특히 신 엔진이 제 채록본(`sapkit-engine/harness/old-surface/m1-tools.json`)으로 자기를 채점하는 갈래를 만들지 않는다. 그 귀결로 **`--target=engine`과 `--update`의 조합을 금지**한다 — 허용하면 신 엔진이 제품 계약 파일을 제 실측으로 덮어쓸 수 있고, 그 순간 이 검사가 묻는 질문(「신 엔진이 제품이 약속한 표면과 같은가」)이 사라진다.
  ⓒ **B0(보호 테이블 내장 확인)은 질문을 유지한 채 대상 모양만 가른다.** 묻는 것은 「그 이름들이 **배포물 자체**에 있는가 = 바깥에서 주입된 게 아닌가」이고, `bundle`은 단일 파일 텍스트 · `engine`은 `dist/` 재귀 훑기다. 통과 조건은 여전히 **네 이름 전부**이고 `.d.ts`·`.js.map`은 대상 밖이다. **실호출 거부(B1)로 대체하지 않는다** — 주입된 목록으로도 B1은 통과하므로 질문이 사라진다.
  ⓓ **B2p에 대상별 등재 칸(`byTarget`)을 연다.** `checkRecordedGap`이 `want` → `recorded` 다음으로 `byTarget[대상].observed`를 보고 **정확히 같을 때만** 기록된 격차로 통과시킨다. 신 엔진의 등재값은 `REACHED_SAP, REACHED_SAP`이고 근거는 **장부 D6**(분류: 수리 — blocklist 노브를 프로세스 env로도 받는다)다. **기대값을 낮춘 것이 아니다**: 이 단언은 푸는 노브(`MCP_BLOCKLIST_PROFILE=off`)와 조이는 노브(`MCP_BLOCKLIST_EXTEND`)를 **한 주입에** 넣는데 `off`가 EXTEND 검사보다 먼저 단락하고(구 `engine/src/lib/policy/tableBlocklist.ts:503` · 신 `sapkit-engine/src/safety/blocklist.ts:272` — **구·신 공통**), 그래서 `want`(`REACHED_SAP, BLOCKLIST_DENY`)는 **노브를 받는 어떤 구현으로도 만족할 수 없다**. 구 번들이 세 노브를 통째로 버리기 때문에 그 모순이 여태 드러나지 않았을 뿐이다. **등재되지 않은 값은 그대로 FAIL**이며 사보타주로 확인했다.
  ⓔ **신 엔진 대상 실행을 CI `sapkit-engine` 잡에 상설화한다.** 그 잡이 이미 `dist/`를 빌드하므로 산출물이 있고 다른 잡에 넣으면 빌드가 중복된다. **제품 게이트가 이사 온 것이 아니다** — `node-gates`·`win-gates`의 구 번들 대상 실행은 무접촉이고, 여기 있는 둘은 그 게이트로 **신 엔진을 재는 증거**다. 「기준 2가 선다」가 매 푸시마다 갱신되는 기계 사실이 되어 교체 판이 그것을 다시 증명하지 않는다.
  ⓕ **판7을 `판7-a`(관문 배선 · 오프라인)와 `판7-b`(교체)로 가른다.** 판7의 정의가 「교체(swap)만」이고 전제가 「검증 기준 1~4」인데, 기준 2를 **세우는** 일을 판7 안에 넣으면 전제를 만드는 일이 전제를 요구하는 판 안에 있게 되어 순환한다. 큐에 이미 있는 `판M2-a`/`판M2-b`가 같은 모양(오프라인 배선 판 → 그것이 여는 판)이라 그 관례를 따랐다. **D-093 ⓐ가 말하는 「판7」은 이제 `판7-b`를 가리킨다.**
- **대안·기각**: (a) **경로를 직접 받는 인자**(`--target=<기동파일 경로>`) — 유연하다. 그러나 묶음의 나머지 셋(NODE_PATH·검사 범위·표기)을 전달할 길이 없어 인자가 넷으로 불어나고, 그때부터 **부르는 쪽이 대상의 내부 사정을 알아야** 하며 짝이 어긋난 조합이 생긴다. 기각 — 이름표가 그 지식을 스크립트 안에 가둔다. (b) **신 엔진 대상일 때 `old-surface/m1-tools.json`을 기준으로 삼는다** — 엔진 자체 게이트와 기준이 같아진다. 그러나 신 엔진이 제 채록본으로 자기를 채점하는 꼴이라 제품 계약과의 대조가 사라진다. 기각. (c) **B0을 실호출 거부로 대체** — 다중 파일 문제가 사라진다. 그러나 바깥에서 주입된 목록으로도 통과하므로 B0이 묻던 질문이 없어진다. 기각. (d) **B2p 단언 자체를 바로 세운다**(`off`를 빼고 푸는·조이는 노브를 나눠 잰다) — 가장 정직하고 「조이는 노브가 프로세스 env로 먹는가」도 진짜로 증명된다. 그러나 **구 번들 대상 출력의 건수·문구가 바뀌어** 이 판의 하드 불변(무인자 바이트 동일 = 무접촉 기계 증명)이 깨진다. 기각 — **별건으로 남긴다**. (e) **B2p를 손대지 않고 판을 닫는다** — 게이트 무접촉이 가장 확실하다. 그러나 기준 2가 「21/22」로 남아 교체 판이 같은 자리를 다시 만난다. 기각. (f) **CI 미편입** — 판이 가볍게 끝난다. 그러나 기준 2 성립이 사람이 그때그때 돌려 본 기록으로만 남는다. 기각. (g) **CI의 `node-gates` 잡에 넣는다** — 제품 게이트가 모여 있는 자리라 자연스럽다. 그러나 그 잡은 신 엔진을 빌드하지 않아 `npm ci` + `npm run build`(약 2분 45초)를 중복해야 한다. 기각.
- **정직 유보**: ⓐ **B2p의 대상별 등재는 「조이는 노브가 프로세스 env로 실제 먹는가」를 증명하지 않는다** — 같은 주입의 `off`가 그것을 가리기 때문이다. 등재 노트에 그 한계를 함께 적었다. 증명하려면 `off` 없이 `EXTEND`만 주입하는 별도 단언이 필요하고, 그건 구 번들 대상 출력을 바꾸므로 별건이다. **「D6가 확인됐다」로 읽으면 안 된다** — 확인된 것은 「푸는 노브가 프로세스 env로 먹는다」까지다. ⓑ **`conformance-server-gates.mjs`에는 음성시험 묶음이 원래 없다**(레포 음성시험 9종 목록에 부재). 이 판이 만들지 않았다 — 배정 밖이고, 그래서 이 스크립트의 새 갈래는 `test-smoke-mcp.mjs` 같은 상설 음성시험이 아니라 **이 판의 1회 사보타주**로만 검증됐다. ⓒ **`tool-catalog` 문서 3종(184)의 자동 대조 게이트는 여전히 없다**(RUN-PLAN 「판7에 남은 것」 4번 · 선택 항목). 지금 정합하나 구·신 어느 쪽이 바뀌어도 조용히 낡는다. ⓓ **기준 2가 섰다는 것이 「교체해도 된다」는 뜻은 아니다** — 관문은 기준 1~4 전체이고(D-093 ⓐ), 나머지 셋의 성립 근거는 판6.2 실사 기록이지 이 판의 재실측이 아니다. ⓔ **판6.1 구조적 이월 셋**(행 데이터 픽스처의 배치 재생 봉쇄 · `substituteEvidenceFromLedger`가 경로 실재만으로 통과 · 판정 파일 ↔ 픽스처 대조 게이트 부재)과 **꼬리 기준 인하 집행**(D-092 ⓐ)은 이 판도 손대지 않았다. **명시 이월**한다.
- **영향**: **수정** = `interactive/scripts/smoke-mcp.mjs`(대상표 + 인자 + 세 갈래 사전 검사) · `interactive/scripts/conformance-server-gates.mjs`(대상표 + 인자 + B0 재설계 + `byTarget`) · `interactive/scripts/test-smoke-mcp.mjs`(음성시험 **20 → 24**) · `interactive/core/procedures/verify-applied.md`(되읽기 1순위 교정 — D-093 정직 유보 ⓒ **해소**) · `.github/workflows/offline-gates.yml`(`sapkit-engine` 잡에 2스텝 **순수 추가**) · `docs/BLUEPRINT.md`(낡은 jest 수에 현행 병기 — D-093 정직 유보 ⓘ 해소) · `docs/RUN-PLAN.md` · `HANDOFF.md`. **불변** = **구 번들 대상 경로**(무인자 출력 바이트 동일 — 두 게이트 모두 착수 기준선과 대조 확인) · `interactive/provenance/mcp-surface.json` · `sapkit-engine/` 전량(게이트 스크립트 포함 — D-091 ⓐ) · `sapkit-cli/` 전량 · **대장 수치**(증거 대기 126 — 이 판은 도구 증거를 태우지 않았다) · P4 **0건** · P2 **0건** · **SAP 접속 0회**(전 구간 P0).

## D-095 · 2026-08-19 · 판7-b ⑴ **교체(swap) 실행** — 제품 번들이 자체 저작 `sapkit-engine` 1.0.0이 됐다 · 번들러·판 스탬프 신설 · **안전 노브 통로 확대의 파급 판정**(프로파일 우선 + 배선 노브 0) · GAP 기구 은퇴 · **서버 결부 copy 39 판정(3 해소 · 36 잔존)**

- **맥락**: D-093 ⓐ가 교체의 관문을 BLUEPRINT 「검증 기준」 1~4로 확정했고, 판7-a가 마지막으로 남았던 기준 2를 세웠다(D-094). 넷이 다 선 상태에서 이 판이 실제로 갈아끼운다. 착수 시점에 물리적으로 없던 것이 하나 있었다 — **`sapkit-engine`에는 번들러가 없었다.** 제품은 플러그인을 통째로 내려받고 설치 중 `npm install`을 돌리지 않으므로(설치 완전 오프라인) 엔진은 `node_modules`를 동반하지 않는 **파일 하나**로 실려야 하는데, 그때까지 산출물은 tsc `dist/` 트리뿐이었다. 판7-a 최종 리뷰가 넘긴 이월 둘(**교체가 제품 문서 한 줄을 거짓으로 만든다** · **게이트 `recorded` 갈래가 대상 범위 밖이다**)도 이 판이 함께 판정해야 했다.
- **결정** (2026-08-19. 되돌리는 방법: **이 판의 제품 커밋을 revert**한다 — 번들 바이트·VERSION·`integrity.json`·게이트 기대값·문서가 한 커밋에 묶여 있어 함께 돌아간다. 구 엔진 소스 `engine/`은 그 목적으로 레포에 남아 있고 CI가 「롤백 번들이 여전히 지어진다」를 매 푸시 확인한다):
  ⓐ **교체를 실행한다 — `interactive/server/server.bundle.cjs`는 이제 `sapkit-engine` 1.0.0의 산출물이다.** 8,304,513 → **3,812,231 바이트(46%)**. 그에 필요한 것 셋을 신설했다: **번들러**(`sapkit-engine/tools/bundle.mjs` — esbuild · external 2종 `node-rfc`·`@napi-rs/keyring`은 네이티브·선택 의존이라 인라인 불가 · 구 external의 `pino`·`pino-pretty`는 이 엔진이 안 쓴다) · **판 빌드 스탬프**(`__SAPKIT_ENGINE_VERSION__`) · **번들 스모크**(`gates/bundle-smoke.mjs`). 판은 **0.1.0 → 1.0.0**(제품 자리에 서는 판)이고 **npm 레지스트리 발행은 하지 않는다**(`private: true` 유지) — 레지스트리를 끼우면 「설치가 완전 오프라인」이 깨진다. `verify`를 `build:bundle && typecheck && test`로 바꿨다: 실려 나가는 물건을 만들지 않는 verify는 이름값을 못 한다.
  ⓑ **스탬프는 장식이 아니라 필수다 — 없으면 제품 배포 형태에서 무조건 `0.0.0`이다.** `readEngineVersion()`은 `__dirname`에서 위로 훑어 `name === 'sapkit-engine'`인 package.json을 찾는데, 번들이 놓이는 `interactive/server/` 위에는 그런 파일이 없다. 구 엔진이 같은 이유로 `__ENGINE_VERSION__`을 박았다. **그래서 번들 스모크는 번들을 임시 디렉터리로 복사해 거기서 띄운다** — `dist/`에 둔 채 띄우면 스탬프가 빠져도 폴백이 `sapkit-engine/package.json`을 만나 같은 값을 내어 단언이 공허해진다(사보타주로 실측: define을 지우고 빌드해도 통과했다. 임시 디렉터리로 옮긴 뒤에는 `serverInfo.version=0.0.0`으로 검출 exit 1).
  ⓒ **안전 파급 — D6(프로세스 env 통로)를 존치하고, 넓어진 만큼을 세 겹으로 막는다.** 교체는 문서 한 줄을 거짓으로 만든다: `adapters/claude/hooks/README.md`가 「blocklist 노브 3종은 활성 프로파일 `sap.env`에만 유효하고 셸 export·`.mcp.json`의 `env`는 조용히 무시된다」고 실측 근거와 함께 단언했는데, 신 엔진의 `resolveSafetyEnv`는 `{...processEnv, ...profileEnv}`라 두 통로가 다 산다. **그 자체는 수리다** — 이 레포의 게이트가 그것을 옛 **GAP-2**로, 즉 *닫아야 할 격차*로 등재해 두었고 설계 §7-2 ③의 평문 독해가 그쪽이다. 그러나 `off`와 `MCP_ALLOW_TABLE`은 **푸는** 노브이므로 「누가 서버측 바닥선을 낮출 수 있는가」가 넓어지고, **D-043의 소유자 머신 예외가 실데이터 호출별 사람 승인을 바로 그 바닥선으로 대체**했으므로 가벼운 변화가 아니다. 지키는 것 셋: ① **기본값은 잠긴 채**(노브 0개면 `standard`, 알 수 없는 값은 `standard` 폴백 — 오타는 조일 수만 있다) ② **같은 키가 겹치면 활성 프로파일이 이긴다** — 새 단언 **B2p3**가 실호출로 매 CI 단언한다 ③ **제품이 발행하는 MCP 배선에 노브 0개** — `smoke-mcp.mjs`에 검사 ⑦을 신설했다. ③이 별도 단언인 이유가 중요하다: `gen-plugin-manifests.mjs --check`는 「생성물 == 생성기 출력」만 보므로 **생성기 자체에** 노브가 들어가면 그대로 초록이다. 남는 통로는 사람이 자기 셸·클라이언트 설정에 직접 적는 것이고 그것이 D-043 ③의 "여는 쪽이 옵트인"이다.
  ⓓ **게이트의 「기록된 격차」 기구를 은퇴시킨다 — 남은 격차가 0이 됐기 때문이다.** 판7-a 이월 ②(「`recorded`가 대상 범위 밖이라 신 엔진이 D6 수리를 도로 잃어도 조용히 초록이 된다」)는 교체로 **선택이 아니라 강제**가 됐다: 교체 직후 무인자(`bundle`) 실행에서 B2p가 실제로 FAIL했다(22건 중 유일). `byTarget.bundle`로 옮기는 대신 **더 나아갔다** — GAP-1은 엔진 4.14.1에서, GAP-2는 이 교체로 닫혔으므로 `checkRecordedGap`·GAP 배너·승격 안내가 전부 사용자를 잃는다. 대신 B2p를 **셋으로 갈랐다**: **B2p**(푸는 노브가 프로세스 env로 든다) · **B2p2**(조이는 노브 `EXTEND`만 주입 — `off`가 가리지 않는 자리 · **판7-a 정직 유보 ⓐ가 「별건」으로 남긴 증명이고 이 판이 세웠다**) · **B2p3**(같은 키면 프로파일이 이긴다). 셋이 다 필요한 이유: B2p만 두면 「노브가 든다」와 「blocklist가 통째로 죽었다」가 둘 다 `REACHED_SAP`이라 구별되지 않는다. **사보타주 2회로 증명했다** — 번들의 `resolveSafetyEnv`를 `{...profileEnv}`로 바꾸면 B2p·B2p2가 FAIL(B2p3은 통과), `{...profileEnv, ...processEnv}`로 바꾸면 B2p3만 FAIL. 게이트 총계는 22 → **24건 · PASS 24 · FAIL 0**이고 GAP 칸이 사라졌다.
  ⓔ **⑶-b 「서버 결부 copy 39건」 판정 — 3 해소 · 36 잔존.** ⑴ 교체가 대체한 것은 **번들 계열 3**(`server.bundle.cjs`·`VERSION`·`integrity.json`)뿐이다. **`sap-assets/` 30은 존치 확정** — D-079 ⑥이 이미 「신 엔진도 기설치 `ZMCP_ADT_*`를 그대로 호출한다」로 정했고, SAP 오브젝트 재생성은 곧 SAP 측 재설치라 무접촉 원칙에 걸린다. **`tool-catalog/` 4와 유틸 2**(`verify-engine.mjs`·`bundle-keyring.mjs`)는 교체가 대체하지 않는다 — 이월. ⚠ **그 결과가 판8(⑷)의 목표를 바꾼다**: 루트 `LICENSE`의 상류 고지 표는 `interactive/LICENSE`를 **`interactive/` 서브트리 전체**에 걸어 두었으므로(BLUEPRINT §1.3의 「`interactive/core/**` 차용 지식」 표기가 그보다 좁았다 — 이 판이 정정했다), 36건이 그 아래 남아 있는 한 **고지를 은퇴시키면 사실과 어긋난다.** 판8은 「고지 2 → 0」이 아니라 셋 중 하나를 고르는 판이 됐다: ① 36건 재저작·재생성(sap-assets는 D-079 ⑥과 충돌) ② 고지를 은퇴시키지 않고 범위를 좁혀 다시 적는다 ③ ⑷의 완료 정의를 「지식 차용분 0」으로 고쳐 적고 **포크 0 미달을 명시**한다. **판7-b는 재료만 넘긴다 — 고르는 것은 판8이다.**
  ⓕ **provenance·CI를 소스 이동에 맞춰 옮긴다.** `check-engine-provenance.mjs`의 `ENGINE`·`ENGINE_SOURCE_PATHS`를 `engine/` → `sapkit-engine/`으로 옮겼다(옮기지 않으면 **신 엔진 소스를 고치고 재핀하지 않아도 초록**이 된다). 아울러 `--rebuild`가 **npm을 거치지 않고 node로 직접** 빌드하게 바꿨다 — Windows에서 `execFileSync`가 `npm.cmd`를 띄우지 못해(`spawnSync npm.cmd EINVAL`) 이 판정이 소유자 머신에서 줄곧 실행 불가였고, 그래서 구 VERSION에 "기계 재현 판정의 정본은 CI뿐"이라는 단서가 붙어 있었다. **이 판에서 처음으로 소유자 머신에서 재현 판정이 섰다**(번들을 치우고 재빌드 → 바이트 일치). 드리프트 위험은 package.json의 빌드 명령 3종과 **대조**해 막는다. CI: `--rebuild`를 `engine-tests` → `sapkit-engine` 잡으로 옮기고(그쪽에 devDeps가 있다) 그 잡에 `fetch-depth: 0`을 켰다. **`engine-tests` 잡의 성격이 「제품 엔진 검사」에서 「롤백 소스 건강 확인」으로 바뀌었다** — 되돌릴 수 없는 롤백 자산은 롤백 자산이 아니므로 「번들이 여전히 지어진다」까지 확인한다. **「구 번들 발행 표면 표류 확인」 스텝은 내렸다** — 그 질문은 구 번들이 현역일 때만 뜻이 있었고, 지금 `engine/`은 아무도 고치지 않는 자산이라 동어반복이다. `capture.mjs`도 제품 경로가 아니라 `engine/dist/server.bundle.cjs`를 가리키게 바꿨다(그대로 두면 **신 엔진으로 「구 번들」 채록본을 덮어써** 기준이 자기 자신이 된다).
- **대안·기각**: (a) **`dist/` 트리를 `node_modules`와 함께 싣는다**(번들러 없이 교체) — 새 코드가 0이다. 그러나 설치물이 파일 수천 개로 불어나고 무결성 핀이 파일 수만큼 필요해지며, 무엇보다 **「설치가 완전 오프라인」의 형태**(단일 파일 + `.gitattributes` `-text` 보호 + `integrity.json` 바이트 핀)를 통째로 갈아야 한다. 기각 — 번들러가 훨씬 싸다. (b) **판을 0.1.0에서 안 올린다** — 아무것도 안 해도 된다. 그러나 제품에 실리는 물건이 `0.1.0`이면 판 번호가 상태를 말하지 않는다. 기각. (c) **npm 레지스트리에 발행한다**(포크 0 끝그림 ②의 "정식 의존성" 형태) — 끝그림 ②의 문자에 가장 가깝다. 그러나 ②의 뜻은 **남의 코드를 우리 레포에서 개작하지 않는다**이지 우리 코드를 레지스트리로 돌리라는 것이 아니고, 돌리는 순간 설치에 네트워크가 끼어 오프라인 성질이 깨진다. 기각. (d) **D6를 되돌려 푸는 노브를 프로파일 전용으로 되돌린다** — D-043의 바닥선 소유권이 그대로 유지된다. 그러나 이 레포의 게이트가 GAP-2를 **닫아야 할 격차**로 등재해 두었으므로 되돌리는 것은 설계 §7-2 ③에 반하고, 구도 신도 아닌 **제3의 동작**을 새로 만드는 일이다. 기각 — 대신 ⓒ의 세 겹으로 막는다. (e) **`recorded`를 `byTarget.bundle`로 옮기기만 한다**(판7-a 이월 ②의 문자 그대로) — 변경이 가장 작다. 그러나 옮기면 **닫힌 격차를 열린 것처럼 계속 기록**하게 되고, 배너가 「§14-3 해당 여부 미판정」을 매번 출력한다. 기각 — 닫혔으면 닫혔다고 적는다. (f) **B2p를 셋으로 가르지 않고 하나로 둔다** — 단언이 안 는다. 그러나 「노브가 든다」와 「blocklist가 죽었다」가 구별되지 않는다. 기각. (g) **`capture.mjs`를 그대로 두고 CI 표류 스텝만 내린다** — 손이 덜 간다. 그러나 다음에 누가 그 스크립트를 돌리면 **제품 경로의 신 엔진으로 채록본을 덮어쓴다.** 조용한 오염이라 더 나쁘다. 기각.
- **정직 유보**: ⓐ **「검증 기준 1·3·4가 선다」의 근거는 판6.2·판6.1의 기록이지 이 판의 재실측이 아니다**(D-094 정직 유보 ⓓ가 이미 적었다). 이 판이 실측한 것은 기준 2(두 게이트 exit 0)와, 교체 뒤 **제품 게이트 전종·음성시험 전종이 신 엔진에 대해 초록**이라는 사실이다. ⓑ **`--rebuild`의 드리프트 가드는 끝까지 실행되지 않았다** — 그 갈래는 작업 트리가 clean일 때만 도달하는데, package.json을 고쳐 시험하면 그 순간 트리가 dirty가 되어 앞 분기에서 걸린다. 커밋된 상태를 바꾸지 않고는 재현할 수 없어 **논리 검토로만 두었다**. ⓒ **번들 스모크의 external 검사 ④는 게이트까지 도달하지 못했다** — external 목록에서 `@napi-rs/keyring`을 빼고 빌드하면 esbuild가 `.node` 로더 부재로 **빌드에서 먼저 죽는다**(그쪽이 더 이른 방어다). ④가 남아 있는 이유는 require 호출점 자체가 코드에서 사라지는 경우이고, 그 갈래는 사보타주하지 않았다. ⓓ **「조이는 노브가 프로세스 env로 먹는다」는 이제 증명됐지만**(B2p2), 그 증명은 **`MCP_BLOCKLIST_EXTEND` 하나**에 대한 것이다. `MCP_ALLOW_TABLE`이 프로세스 env로 드는지는 B2p가 `off`와 함께 주입하므로 여전히 가려져 있다 — 다만 방향이 **푸는 쪽**이라 미증명이 안전한 쪽으로 남는다. ⓔ **실 SAP 접속 0회.** 이 판은 전 구간 P0이고, 신 엔진이 제품 자리에서 **실제 SAP 업무를 한 번도 수행하지 않았다**. 대장의 `증거 대기` 126은 그대로다(이 판은 도구 증거를 태우지 않았다). 「교체했으니 검증됐다」로 읽으면 안 된다 — 관문이 요구한 것은 기준 1~4였고 그 넷은 대표 절차 1건 외에는 오프라인이다. ⓕ **판6.1 구조적 이월 셋**(행 데이터 픽스처의 배치 재생 봉쇄 · `substituteEvidenceFromLedger`가 경로 실재만으로 통과 · 판정 파일 ↔ 픽스처 대조 게이트 부재) · **꼬리 기준 인하 집행**(D-092 ⓐ) · **`conformance-server-gates.mjs`의 상설 음성시험 부재**(D-094 정직 유보 ⓑ) · **tool-catalog 자동 대조 게이트 부재**(D-094 ⓒ)는 이 판도 손대지 않았다. **명시 이월**한다. ⓖ **`interactive/DESIGN.md`·`docs/ARCHITECTURE.md`는 최소 수정만 했다** — 엔진 관련 줄만 고쳤고, 두 문서에 남은 R1 이전 서술(`phases/`·`src/`·`packs/` 등)은 이 판의 범위가 아니다.
- **영향**: **신설** = `sapkit-engine/tools/bundle.mjs` · `sapkit-engine/gates/bundle-smoke.mjs` · `interactive/provenance/mcp-surface.json`의 `mcp_wiring` 계약. **수정** = `interactive/server/server.bundle.cjs`(**교체**) · `VERSION` · `integrity.json` · `verify-engine.mjs`(문서·라벨) · `interactive/scripts/check-engine-provenance.mjs`(소스 트리 이동 + npm 탈피 재현 빌드) · `conformance-server-gates.mjs`(GAP 기구 은퇴 + B2p 3분할 · **22 → 24건**) · `smoke-mcp.mjs`(검사 ⑦ 신설) · `test-smoke-mcp.mjs`(**24 → 29건**) · `interactive/plugin-metadata.json`(**0.7.1 → 0.8.0**) + 생성물 7종 · `interactive/server/UPDATE-RUNBOOK.md`(전면 재작성) · `interactive/THIRD_PARTY_NOTICES.md` · `interactive/adapters/claude/hooks/README.md`(층별 한계 표 정정 + 파급 문단) · `sapkit-engine/`(package.json 1.0.0 · core.ts 스탬프 · README · `harness/old-surface/capture.mjs`) · `.github/workflows/offline-gates.yml` · `CLAUDE.md` · `docs/BLUEPRINT.md` · `docs/ARCHITECTURE.md` · `interactive/DESIGN.md` · `docs/reference/copy-baseline.md` · `docs/RUN-PLAN.md` · `HANDOFF.md`. **불변** = `engine/` 전량(롤백 자산 · 무접촉) · `sapkit-cli/` 전량 · `sapkit-engine/harness/old-surface/m1-tools.json`(재채록 결과 **바이트 동일** — 롤백 소스에서 지은 번들로 확인) · **대장 수치**(증거 대기 126) · 도구 이름 186종·인자·응답 형태 · `launch.cjs` 셰임 계약 · NODE_PATH keyring 배선 · SAP 측 `ZMCP_ADT_*`(D-079 ⑥) · P4 **0건** · P2 **0건** · **SAP 접속 0회**(전 구간 P0).

## D-096 · 2026-08-19 · 판7-b 리뷰 회수 — **D-095 ⓒ 정정**: 프로세스 env는 **조일 수는 있어도 풀 수는 없다** · 같은 거짓 문장이 남아 있던 자리 전수 정리 · 판7.5 앞에 **실사용 사이클(판6.3)**을 세운다

- **맥락**: 판7-b(D-095)를 닫기 전 독립 새-컨텍스트 리뷰 2건(안전·게이트 / 문서 정직성)을 돌렸고, 둘이 각각 **차단**을 냈다. 두 차단 모두 **D-095 자신의 판단을 뒤집는 것**이라 정정을 새 항목으로 남긴다(이 장부는 append-only이며 정정도 새 항목이다 — CLAUDE.md 문서 계약). 회수는 전부 오프라인이고 **SAP 접속 0회**다.
- **결정** (2026-08-19. 되돌리는 방법: 정정 append + `sapkit-engine/src/safety/blocklist.ts`의 `resolveSafetyEnv`를 단순 병합으로 되돌린 뒤 재번들·재핀):
  ⓐ **D-095 ⓒ를 정정한다 — 「세 겹으로 막았다」는 `MCP_ALLOW_TABLE`에 대해 성립하지 않았다.** D-095 ⓒ ②는 「같은 키가 겹치면 활성 프로파일이 이긴다」를 방어로 셌는데, `{...processEnv, ...profileEnv}` 병합은 **프로파일이 그 키를 실제로 적었을 때만** 이긴다. 그런데 제품 마법사(`interactive/scripts/setup-state.mjs`의 `ENV_KEYS`)는 셋 중 **`MCP_BLOCKLIST_PROFILE` 하나만** 쓴다. 그러므로 **마법사가 만든 어떤 프로파일도 `MCP_ALLOW_TABLE`을 막지 못했다.** 죽은 루프백(`http://127.0.0.1:1`) 대상 실측 — blocklist 키가 없는 프로파일에 대해: 프로세스 env `MCP_ALLOW_TABLE=BNKA` → `BNKA`(`minimal`층 deny · 은행 계좌) **REACHED_SAP** · 프로세스 env `MCP_BLOCKLIST_PROFILE=off` → **REACHED_SAP** · 노브 없음 → BLOCKLIST_DENY(정상). **D-043(소유자 머신 예외)이 실데이터 호출별 사람 승인을 이 바닥선으로 대체했으므로** 이것은 문서 결함이 아니라 **바닥선의 구멍**이다.
  ⓑ **노브를 방향별로 합성한다 — 「프로세스 env는 조일 수는 있어도 풀 수는 없다」.** `resolveSafetyEnv`를 고쳤다: `MCP_ALLOW_TABLE`은 **활성 프로파일 파일에서만** 읽는다(푸는 노브) · `MCP_BLOCKLIST_PROFILE`은 프로파일이 바닥을 정하고 프로세스 env는 **더 조일 때만** 그 위로 올린다(양방향 노브 · 프로파일이 침묵하면 바닥은 배포 기본값 `standard`) · `MCP_BLOCKLIST_EXTEND`는 두 통로의 **합집합**이다(조이는 노브 · 어느 쪽도 상대를 지우지 못한다). **D6를 통째로 되돌리는 것이 아니다** — 옛 GAP-2가 요구한 수리(env 노브를 버리지 않는다)는 **조이는 방향으로 그대로 산다**. 장부에 방향 변경을 append했다(`sapkit-engine/harness/DIVERGENCES.md` 「판7-b 회수」).
  ⓒ **게이트를 그 규칙에 맞춰 넷으로 세운다.** `conformance-server-gates.mjs`: **B2p**(푸는 노브를 프로세스 env로 줘도 바닥선이 안 내려간다 — **프로파일이 그 키에 침묵해도**) · **B2p2**(조이는 노브는 프로세스 env로 들고 실제로 조인다 · 목록 밖은 나간다) · **B2p3**(여는 권한은 파일에만 — 파일이 연 `BNKA`는 열리고 프로세스 env가 열려는 `KNA1`은 안 열린다) · **B2p4**(EXTEND 합집합). 24 → **25건 · PASS 25 · FAIL 0**. **사보타주 4회로 넷이 각각 load-bearing임을 확인했다** — 번들의 `resolveSafetyEnv`를 단순 병합으로 되돌리면 B2p FAIL · 층 합성만 되돌리면 B2p FAIL · 합집합만 되돌리면 B2p+B2p4 FAIL · `MCP_ALLOW_TABLE`을 프로세스 env에서 읽게 뒤집으면 B3·B3b·B2p·B2p3 FAIL.
  ⓓ **같은 거짓 문장이 남아 있던 자리를 전수 정리한다.** D-095 ⓒ는 「교체는 제품 문서 **한 줄**을 거짓으로 만든다」고 적고 `adapters/claude/hooks/README.md` 하나만 고쳤는데, **같은 단언이 둘 더 있었다**: ① `interactive/core/procedures/setup.md`(제품 온보딩 절차 — 그것도 `Tell the user plainly:` 아래라 **에이전트가 사용자에게 소리 내어 읽는** 문구였다) ② `HANDOFF.md` §8 불변 규칙 4(**안전 정본** — CLAUDE.md가 "불변 규칙 전체는 HANDOFF §8"이라고 지목하는 자리). 셋 다 「노브 3종은 `sap.env` 안에서만 유효」였고 방향이 **푸는 쪽**이라 — 그 문장을 믿는 사용자는 자기 셸·클라이언트 env를 감사할 이유가 없다고 판단한다. `troubleshooting.md`의 불완전 서술 2곳과 `tool-catalog` 귀속 문구도 함께 고쳤다.
  ⓔ **판7.5 앞에 실사용 사이클을 세운다 — 다음은 `판6.3`이다.** BLUEPRINT §3.1 ③이 「교체는 되돌릴 수 있어야 한다. 전환 후 **최소 1회의 실사용 사이클** 동안 구 부품을 남겨 두고, 그 사이클이 무사하면 ④(은퇴)로 간다」고 못 박는데, **판7-b는 SAP에 한 번도 접속하지 않았다**(D-095 정직 유보 ⓔ). 그러므로 판7.5(`engine/` 은퇴)의 전제가 서지 않는다. `판6.3`(attended 실기 46종 — `$TMP`에서 `Create*`→`Delete*` 왕복)이 그 사이클의 자리이고 대장도 함께 줄어든다. **판 큐의 `다음`을 판6.3으로 옮겼고 HANDOFF 재개점을 그에 맞췄다.**
- **대안·기각**: (a) **문서만 고치고 코드는 두기**(리뷰어의 선택지 ⓒ) — 이 판의 성격(교체)에 가장 맞고 새 코드가 0이다. 그러나 고쳐야 할 문장이 「환경변수로는 못 연다」가 아니라 「**열 수 있으니 조심하라**」가 되어, 소유자 머신에서 **유일한 벽**이 문서 경고로 대체된다. 기각. (b) **마법사 `ENV_KEYS`에 두 키를 추가**(리뷰어의 선택지 ⓐ) — 코드 변경이 더 작다. 그러나 방어가 **빈 값도 존재하는 키로 취급하는 `parseEnvText`의 부수 효과**에 얹히고(문서화도 고정도 안 된 동작), 사용자가 그 빈 줄을 지우면 구멍이 도로 열리며, **마법사를 안 쓰고 손으로 쓴 프로파일은 여전히 무방비**다. 기각. (c) **D6를 통째로 되돌려 세 노브 전부 프로파일 전용으로** — 가장 단순하고 구 번들과 동일해진다. 그러나 이 레포의 게이트가 GAP-2를 **닫아야 할 격차**로 등재해 뒀고(설계 §7-2 ③), 조이는 통로까지 함께 버리는 것은 안전과 무관한 손실이다. 기각 — 방향만 가른다. (d) **`MCP_BLOCKLIST_PROFILE`도 프로파일 전용으로** — 규칙이 「푸는 노브 둘은 파일만」으로 더 짧아진다. 그러나 그 노브는 **양방향**이라 `strict`로 조이는 통로까지 막게 된다. 기각 — 층 비교(`PROFILE_DEPTH`)로 조이는 쪽만 통과시킨다. (e) **판7.5를 오프라인 증거만으로 진행** — 판이 하나 줄고 게이트는 전종 초록이다. 그러나 §3.1 ③의 「되돌릴 수 있어야 한다」가 **되돌릴 일이 가장 많은 구간**을 겨눈 조항이고, 실사용 0회에서 되돌릴 자리를 없애는 것은 그 조항을 정면으로 무는 것이다. 기각.
- **정직 유보**: ⓐ **이 정정은 D-095를 지우지 않는다.** D-095 ⓒ의 「세 겹」 서술과 정직 유보 ⓓ(「`MCP_ALLOW_TABLE`이 프로세스 env로 드는지는 미증명이나 방향이 푸는 쪽이라 안전한 쪽으로 남는다」)는 **틀린 채로 장부에 남는다** — append-only이기 때문이다. **틀린 부분은 정확히 둘**이다: 「프로파일이 이긴다」가 그 키에 대해 성립하지 않았다는 것, 그리고 **푸는 노브에서 「미증명」은 안전한 쪽이 아니라 모르는 쪽**이라는 것. 인용할 때 이 항목을 함께 볼 것. ⓑ **막힌 것은 「제품이 스스로 여는 자리」까지다.** 사람이 자기 셸이나 OS 환경변수에 직접 적는 통로는 그대로 남고, 그것이 D-043 ③의 "여는 쪽이 옵트인"이다. 다만 **이제 그 통로로는 `MCP_ALLOW_TABLE`이 아예 먹지 않으므로** 옵트인의 유일한 자리가 프로파일 파일이 됐다. ⓒ **「오타는 조일 수만 있다」는 부정확했고 고쳤다.** `readProfileName`의 폴백은 **항상 `standard`**라 `strict` 오타는 standard로 **내려온다**. 정확한 문장은 「오타가 기본값 **아래로** 파고들지는 못한다」다(리뷰어 지적). ⓓ **D-095 정직 유보 ⓗ(작성 중 추가)는 사실이 틀렸었다** — 「런처 셰임 + 실 번들 조합을 재는 상시 게이트가 없다」고 적었으나 `conformance-runtime-dir.mjs:616-648`이 **진짜 번들**을 `launch.cjs`로 띄워 `initialize`를 단언한다. 그 문장은 커밋 전에 회수했고 HANDOFF에는 정확한 형태(「없는 게 아니라 **얇다**」 — 판·도구 수·강등 문구를 안 본다 · `--case`/`--consumer-root`에서는 생략)로 적었다. **없는 결손을 만들어 적는 것은 있는 결손을 감추는 것과 같은 등급의 오류다.** ⓔ **`--rebuild`의 빌드 명령 드리프트 가드는 여전히 끝까지 실행되지 않았다**(D-095 정직 유보 ⓑ 그대로). 다만 이 회수에서 **실패 갈래가 「✅ 재현」을 찍던 결함**은 고쳤다 — 빌드를 돌리지 않았으면 이전 산출물과 비교하지 않는다. ⓕ **SAP 접속 0회 · P2 0건 · P4 0건.** 회수 전 구간 P0이고 실측은 전부 죽은 루프백 대상이다.
- **영향**: **수정** = `sapkit-engine/src/safety/blocklist.ts`(`resolveSafetyEnv` + `tightestLevel`·`unionNames` 신설) · `sapkit-engine/src/safety/__tests__/blocklist.test.ts`(`resolveSafetyEnv` describe **8종 재작성**) · `sapkit-engine/src/server/__tests__/startup.test.ts`(「안전 노브」 **3종 신설** · jest 4,153 → **4,161**) · `sapkit-engine/harness/DIVERGENCES.md`(**append** — D6 방향 변경) · `sapkit-engine/gates/run-all.mjs`(낡은 주석) · `interactive/server/server.bundle.cjs`(재번들) · `VERSION`·`integrity.json`(재핀) · `interactive/scripts/conformance-server-gates.mjs`(B2p 4분할 · **24 → 25건** · A3 증거를 관측값으로) · `interactive/scripts/smoke-mcp.mjs`(검사 ⑦에 `command` 요구 — 얕은 경로의 공허한 통과 차단) · `interactive/scripts/test-smoke-mcp.mjs`(**29 → 30건**) · `interactive/scripts/check-engine-provenance.mjs`(빌드 실패·드리프트 갈래에서 「✅ 재현」 금지 · `ENGINE_SOURCE_PATHS`의 `tools/bundle.mjs` → `tools`) · `interactive/core/procedures/setup.md` · `interactive/core/procedures/troubleshooting.md` · `interactive/adapters/claude/hooks/README.md` · `interactive/server/UPDATE-RUNBOOK.md`(+`MCP_UNSAFE` 실측 결론 복원) · `interactive/server/tool-catalog/sc4sap-mcp-tools.md` · `interactive/THIRD_PARTY_NOTICES.md` · `docs/BLUEPRINT.md` · `docs/RUN-PLAN.md`(판 큐 `다음` = 판6.3) · `HANDOFF.md`(§7 지도 · §8 불변 규칙 4 · 재개점) · `.github/workflows/offline-gates.yml`(주석 2곳). **불변** = `engine/` 전량 · `sapkit-cli/` 전량 · 도구 이름 186종·인자·응답 형태 · `launch.cjs` 셰임 · 대장 수치(증거 대기 126) · P4 0건 · P2 0건.

> **D-096 집행 추가** (같은 판 안에서 항목 커밋 뒤에 덧붙임 — 판단은 바뀌지 않았고
> **영향 목록만** 늘었다. 본문은 손대지 않는다): ⓑ의 통로 규칙이 `sapkit-engine`
> **자체 안전 게이트의 픽스처 하나**도 무효화했다 — `gates/safety.mjs`의 허용 목록
> 우회 시험이 `MCP_ALLOW_TABLE`을 **프로세스 env로** 주고 있어서, 통로가 닫히자 우회가
> 아예 일어나지 않아 「거부 판정에서도 감사 줄이 남는다」가 빨개졌다. **게이트가 제 몫을
> 한 것이지 회귀가 아니다.** 픽스처를 프로파일 파일로 옮기고, 그 자리에 **「프로세스
> env의 허용 목록은 가드를 열지 못한다」**를 신설했다(열지도 않고 열었다고 적지도
> 않는다 — 감사줄 0건까지 단언). 엔진 안전 게이트 **13 → 14건**. 번들 산출에는 영향이
> 없다(`gates/`는 `ENGINE_SOURCE_PATHS` 밖 — 재핀 불요).

> **D-096 집행 추가 ②** (2차 독립 리뷰 회수 · 같은 판 · 본문 무수정 — **판단은 그대로이고
> 증거와 한계 기술만 늘었다**): 두 리뷰어가 회수분을 재검증해 **차단 0**을 확인했고
> (C1·C2·R1~R7 / B1~B5·R1~R10 전부 닫힘 · C2는 리뷰어가 직접 재현), 넷을 더 짚었다.
> ⑴ **ⓑ의 규칙은 파일의 「내용」에 대한 것이지 「어느 파일인가」에 대한 것이 아니다** —
> `MCP_ENV_PATH`·`SAPKIT_HOME_DIR`은 여전히 프로세스 env가 정하므로 자기가 쓴 `sap.env`를
> 고르게 만들면 바닥선이 열린다(리뷰어 실측 L13·L14). **레포가 발행하는 배선**에 대해서는
> `smoke-mcp` 검사 ⑦의 금지 목록을 **3종 → 5종**으로 넓혀 막았고, 셸·argv 쪽 절반은
> D-043 ③의 "여는 쪽이 옵트인" 그대로 남긴다. 「프로파일 파일에만」을 **절대문으로 읽지
> 말 것** — `setup.md`·`troubleshooting.md`·hooks README에 그 한계를 명시했다.
> ⑵ **ⓒ의 게이트 넷 중 「층을 올리는」 절반이 무증거였다** — `tightestLevel`의 승격 갈래를
> 죽여도 25건이 전부 초록이었다. **B2p5** 신설(프로파일 침묵 + 프로세스 `strict` → strict층
> 거부 · 목록 밖 통과)로 닫았고 사보타주로 확인했다. **26건 · PASS 26 · FAIL 0.**
> ⑶ **엔진 자체 게이트의 새 부정 단언이 공허하게 초록일 수 있었다** — `boot()`의 `env:`
> 배선이 끊기면 주입이 사라져 「안 열린다」가 당연해진다. 같은 통로로 **긍정 단언**을 붙여
> 배선을 붙들었다(안전 게이트 **14 → 15건**). 판정은 `isError`가 아니라 **거부 문구 + 접속
> 시도 횟수**로 가른다 — 목록 밖 테이블도 게이트 통과 뒤 접속 공장이 던져 `isError`가 참이
> 되기 때문이다(첫 시도가 실제로 그 함정에 빠졌다).
> ⑷ **`src/safety/rowData.ts`의 `readBlocklistConfig()` 기본값이 원시 `process.env`를
> 읽었다** — ⓑ가 없앤 무방향 합성이 되살아날 자리다. **오늘은 도달 불가**(`GateContext.blocklist`
> 필수 · 디스패치가 항상 넘김 — 두 리뷰어가 각각 도달성부터 확인했다)라 결함이 아니라
> **되열릴 자리**이고, `server/session.ts`와 같은 잠긴 기본값 `readBlocklistConfig({})`로 맞췄다.
> 소스가 바뀌었으므로 재번들·재핀했다(`3,813,328` → `3,813,330` 바이트).

## D-097 · 2026-08-19 · 판 큐 정리 — **M6의 트리거가 지나갔다**: D8 관찰 → 판6.3 · 꼬리 49종 재평가 → **판9 신설** · 브리프 없던 세 판(6.3·M2-a·M2-b) 작성

- **맥락**: 판7-b 마감 뒤 남은 판을 훑다가 큐의 공백 둘이 드러났다. ⓐ **큐 행만 있고 브리프가 없는 판이 셋**(`판6.3`·`판M2-a`·`판M2-b`)이었고 그중 `판6.3`이 **바로 다음 판**이었다 — 착수 세션이 범위를 스스로 다시 세워야 하는 상태다. ⓑ **M6이 「교체 직전 관문」인데 교체가 판7-b에서 끝났다.** M6에 매달려 있던 것 중 ⓑ D18은 판5에서, ⓓ 검증 기준 1~4는 판7-b에서 이미 닫혔고, **ⓐ D8 관찰 판정과 ⓒ 꼬리 49종 재평가만 미처리로 남아 열릴 조건을 잃었다.** D-093 ⓐ가 M-표를 교체 관문에서 supersede하면서 생긴 잔여다.
- **결정** (2026-08-19. 되돌리는 방법: 정정 append + RUN-PLAN 판 큐와 BLUEPRINT M6 행을 되돌린다):
  ⓐ **D8 관찰 판정 → `판6.3`.** D8 자신이 판정 조건을 「**C1 녹화에서 발동이 관찰되는가**」로 적어 두었고(「판정은 마일스톤이 아니라 아래 관찰 조건이 연다」), 판6.3이 attended 실기 46종을 태우며 그 녹화를 대량으로 낸다. 마일스톤에 묶어 두는 것보다 **관찰이 실제로 일어나는 자리**에 두는 것이 D8의 원래 서술에 맞는다. 관찰되면 결함으로 승격하고, 안 되면 **「관찰되지 않았다」로 적는다**(「없다」가 아니라).
  ⓑ **꼬리 49종 재평가 → `판9`(표면 재평가) 신설, 전제는 판6.3 뒤.** 이 「1회」는 D-079 ⑧이 두고 D-083 ⓑ가 남겨 둔 것인데 그 트리거(「최종 교체 직전」)가 지나갔다. **판6.3 뒤**로 두는 이유는 그 판이 실사용 분포를 갱신해 **이 판단의 유일한 재료**를 만들기 때문이다 — 지금 물으면 재료 없이 묻는 것이다. ⚠ **묻는 무게가 달라졌음을 함께 못박는다**: 교체 전이라면 아직 아무에게도 안 나간 표면을 줄이는 일이었으나, 지금은 **이미 배포된 제품에서 도구를 빼는 일**이고 **검증 기준 1(표면 186 동일 이름·호출 계약)과 정면으로 부딪힌다.** 빼기로 정하면 스냅샷·tool-catalog·어댑터 프리셋·권한 정책이 함께 움직이며 그 자체가 새 D-결정이다. **결과가 「전량 유지」여도 판은 성립한다** — 이 판이 내야 하는 것은 줄인 표면이 아니라 **근거를 가진 1회 판정**이다.
  ⓒ **브리프 셋을 쓴다.** `판6.3`·`판M2-a`·`판M2-b`. 특히 판6.3 브리프에는 대장에서 기계로 뽑은 **대상 46종 전량**(`Create*` 21 + `Delete*` 25)과 **착수 전에 알아야 할 함정 넷**을 싣는다: ① **`CreateTransport`·`CreatePackage`는 P4**라 `$TMP`에서 끝나지 않는다(묻는 자리 ② — 판 착수 시 사용자에게 먼저 묻고, 승인하면 D-093 ⓕ가 기각했던 「전용 패키지가 서는 판」이 거기서 열린다) ② **화면·GUI 상태 4종은 판6.2가 0/4로 실패한 바로 그 경로**이고 원인은 `ZMCP_ADT_SRV` Dispatch 고장이다(**「미설치」로 오귀인하지 말 것** — 다음 걸음은 Gateway 에러로그 + `ZMCP_ADT_FLUSH_CACHE`) ③ **`DeleteLocal*` 4종은 숙주 클래스가 있어야** 왕복이 성립한다 ④ **RAP/CDS 계열 6짝은 온프렘 지원 여부가 미확인**이라 배치 전 정찰 1회가 필요하다. 아울러 **꼬리 기준 인하 집행**(D-092 ⓐ)을 판6.3에 명시 배정한다 — 그 판이 46종을 태워 수치를 움직이므로 인하와 함께 한 번에 집행하고 전후를 같이 적는 편이 정확하다.
- **대안·기각**: (a) **M6을 그대로 두고 「교체 직전」만 「교체 후」로 고친다** — 가장 작은 수정이다. 그러나 M6은 **관문**이고 관문은 「무엇을 열기 위한 것인가」로 정의되는데, 그것이 열던 교체가 이미 일어났다. 이름만 바꾸면 **아무것도 열지 않는 관문**이 남는다. 기각 — 항목을 실제 판정 자리로 옮긴다. (b) **꼬리 재평가를 판8에 얹는다** — 판이 안 는다. 그러나 판8은 **고지·차용분**의 판이고 표면 축소는 **제품 도구면**의 판이라 성격이 다르며, 무엇보다 판8의 전제(⑶ 소진)와 이 판의 전제(실사용 분포 갱신)가 서로 무관하다. 묶으면 한쪽이 다른 쪽을 기다린다. 기각. (c) **꼬리 재평가를 판6.3에 얹는다** — 재료가 나오는 바로 그 판이다. 그러나 판6.3은 **attended SAP 판**이라 사용자가 붙어 있는 시간이 희소 자원이고, 표면 축소 판정은 **오프라인 문서·게이트 작업**이라 그 시간을 쓸 이유가 없다. 기각 — 재료만 넘긴다. (d) **브리프를 안 쓰고 큐 행만 둔다** — 다음 세션이 알아서 짠다. 그러나 판6.3의 함정 넷은 **대장·판6.2 기록을 훑어야 나오는 것**이고, 브리프 없이 착수하면 하나씩 부딪히며 attended 시간을 태운다. 기각.
- **정직 유보**: ⓐ **판6.3 브리프의 함정 ②·④는 「막힐 것이다」가 아니라 「막힐 공산이 크다·미확인이다」**로 적었다. ②는 판6.2가 **화면·GUI 상태 4종**에 대해 실측한 실패이고 `Create/DeleteScreen`·`Create/DeleteGuiStatus`가 **같은 경로일 것**이라는 추론이 한 칸 들어 있다. ④는 이 레포에 **실측 기록이 아예 없다** — 그래서 「정찰 1회 먼저」로 적었다. ⓑ **함정 ①의 P4 판정은 AGENTS.md 정의를 그대로 적용한 것**이고, `CreatePackage`가 `$TMP` 아래 로컬 패키지를 만들 때도 P4인지는 **이 판이 따로 재지 않았다**. 판6.3이 착수 시 확인할 자리다. ⓒ **이 결정은 판 순서를 바꾸지 않는다** — 큐의 `다음`은 여전히 판6.3이고, 판9는 큐 끝에 선다. ⓓ **SAP 접속 0회 · 문서만** — 코드·게이트·번들 무접촉.
- **영향**: **수정** = `docs/RUN-PLAN.md`(판 큐에 **판9** 행 추가 · 브리프 **넷 신설** — 판6.3·판M2-a·판M2-b·판9) · `docs/BLUEPRINT.md`(M6 행 재배치 + D-083 ⓑ 문단에 「트리거가 지나갔다」 주석) · `HANDOFF.md`(재개점 포인터). **불변** = 판 순서(`다음` = 판6.3) · 대장 수치 · 코드·게이트·번들 전량 · D-079 ⑧과 D-083의 본문(트리거만 옮겼고 「1회」의 존재와 성격은 그대로다).

## D-098 · 2026-08-20 · 판6.3 **attended 실기 46종** — 34종이 서고 12종이 이유와 함께 갈렸다 · **실사용 사이클 1회 성립**(판7.5 전제) · **꼬리 기준 인하 집행 62종** · 채록기 재조준(교체가 만든 부채) · **P4 흔적 2건 잔존** · 픽스처 신원 가리기 신설

- **맥락**: 판7-b가 제품 번들을 자체 저작 엔진으로 갈아끼웠으나 **SAP에 한 번도 접속하지 않았다**(D-096 ⓔ). BLUEPRINT §3.1 ③이 `engine/` 은퇴(판7.5)의 전제로 「전환 후 **최소 1회의 실사용 사이클**」을 요구하므로 그 자리가 필요했고, 겸해서 증거 급 `attended 실기`인 **46종**(`Create*` 21 + `Delete*` 25 — 실사용 축적으로 **절대 안 줄어든다**, D-093 ⓒ)을 태울 판이었다. 착수 질의 셋은 사용자가 닫았다: 연습 시스템 **KR-DEV** · **P4 두 종 승인** · **꼬리 인하 이번 판 집행**.
- **결정** (2026-08-20. 되돌리는 방법: 정정 append + 아래 「영향」의 파일들을 되돌린다):
  ⓐ **채록기를 재조준했다 — 규칙을 「엔진 이름」이 아니라 「저장 자리」로 가른다.** 교체 전 `record-attended.mjs`는 `fixture.engine.name === 'sapkit-engine'`이면 저장을 거부했다(「대조 기준이 되어야 할 구 번들이 아니다」). 교체 뒤 제품 번들이 곧 신 엔진이라 **그 규칙이 모든 녹화를 거부했다 — 증거를 한 건도 만들 수 없는 상태였다.** 3분기로 갈랐다: `fixtures/attended-only/`는 **제품 엔진 이름을 요구**(실기 기록이므로 신 엔진이 맞다) · 재생 기준선 `fixtures/`는 **무조건 거부**(교체 뒤 그 자리의 새 픽스처는 신 엔진이 제 응답을 제 기준으로 삼는 **자기 대조**라 증거가 아니다) · 그 밖의 자리는 **막지 않되 커밋 대상이 아님을 알린다**. 기본 저장 자리를 `attended-only`로 옮기고(기본값이 막힌 곳을 향하면 실수의 대가를 SAP write가 치른다), 상대 `--out`을 **cwd가 아니라 엔진 루트 기준**으로 푼다(레포 루트에서 주면 엉뚱한 자리가 **거부 없이** 생기던 구멍). 무접속 판정은 제품 게이트의 어휘 정본을 **긁어 와** 구·신 두 어휘를 다 문다(상수 복제 금지). **귀결: 교체 뒤 새 재생 픽스처를 만들 경로는 이제 없다** — 의도된 것이고, 필요해지면 별도 결정이 필요하다.
  ⓑ **P4 두 종은 승인받아 태웠고, 되돌릴 수 없는 흔적 2건이 남았다.** D-093 ⓕ가 기각했던 「전용 패키지가 서는 판」이 여기서 열렸다. `CreateTransport`는 **섰다**(`DEVK901065` · target `LOCAL` · **미해제** · 객체 0건) — 그 응답에 **번호가 실렸다는 것이 D81 수리가 실제로 먹는다는 관측**이다(구 엔진은 번호를 응답에서 잃었다). `CreatePackage`는 **못 섰다** — 세 갈래가 다 거부됐다(`software_component=LOCAL`을 SAP이 거부 → 인자를 빼자 **도구가** 「필수」로 막음 → 이송 갈래도 오류). **그런데 패키지 `ZSAPKIT_63_PKG`는 반쯤 만들어진 채 남았다**: 이름 검증은 「이미 있다」로 답하고 `GetPackageContents`는 빈 목록을 오류 없이 주는데 `GetPackage`·`SearchObject`는 못 찾는다. **우리 도구로 지울 수 없다**(표면 186종에 `DeleteTransport`·`DeletePackage`가 없다) — 정리는 사용자가 **SE01**·**SE80/SE21**에서 한다. `ReleaseTransport`는 승인 밖이라 **하지 않았다**.
  ⓒ **꼬리 기준 인하(D-092 ⓐ)를 「요구 급 `replay` 전체」로 읽고 62종을 인하했다.** 항목 제목의 「꼬리」는 오독을 부르는 이름이다 — 꼬리 묶음(`tail` 49종)에 `replay` 급이 **0종**이라 좁게 읽으면 집행이 **공전한다.** 문언(「판6이 끝나는 시점까지 한 번도 쓰이지 않은 재생 대상」)대로 읽었다. **인코딩의 핵심은 관측을 얼린 것이다**: 산식이 매 실행마다 `fixtures/`를 다시 훑으면 **증거를 못 만들수록 요구가 저절로 낮아지는 자기충족 구조**가 되므로, `harness/phase6-exercised.json`으로 한 번 뽑아 얼리고 산식은 그 파일만 읽는다. 다시 얼리는 것은 사람이 스크립트를 부르는 행위이고 커밋에 남는다. 없거나 비었거나 깨졌으면 **fail-closed**(빈 목록 = 전량 인하의 극단이라 거부). `--check`는 **알려만 주고 자동 재동결하지 않으며, 게이트에 일부러 걸지 않았다**(게이트로 걸면 빨간 불을 끄는 가장 쉬운 길이 「다시 얼리기」라 그것이 자기충족의 상시 통로가 된다).
  ⓓ **`DeleteUnitTest`와 `CreateCdsUnitTest`는 이 판 뒤에도 「증거 대기」로 남는다 — 원리상 그렇다.** 전자는 ADT가 지원하지 않아 벤더가 즉시 던지고, 후자는 벤더의 생성 갈래가 요구하는 `classTemplate`·`testClassSource`가 **발행 스키마에 없어** 언제나 시험-실행 갈래로 떨어진다. **둘 다 SAP 호출이 0회**다. 엔진 소스가 이미 그 사연을 적어 두었고, 요구 급이 `attended 실기`인 이유가 「사람이 한 번 눈으로 확인하라」였다 — **이 판이 그 확인이다.** 요구 급을 손보면 대장 산식에 예외 통로가 열리고 그 값보다 비용이 크므로 **고치지 않는다.**
  ⓔ **실사용 사이클 1회의 근거를 이름으로 적는다.** `sapkit-engine/fixtures/attended-only/zsapkit63-domain-dataelement.json`의 **0번 단계 `CreateDomain`** — `engine.name: "sapkit-engine"` · `version: "1.0.0"`으로 `$TMP`에 `ZSAPKIT_63_DOM`을 만들었고(`status: "active"`), 1번 단계가 되읽고 6번 단계가 지웠다. **「돌았다」는 근거가 아니다** — 이 파일의 이 단계다. 픽스처 9편·107단계가 전부 같은 엔진이므로 근거는 넉넉하나, 하나를 이름으로 못 박아 둔다.
  ⓕ **교체 판이 놓친 자리를 적는다 — 자기변호 없이.** 판7-b가 번들을 갈아끼우면서 **C1 녹화 경로가 조용히 막혔고, 아무 게이트도 그것을 잡지 못했다.** 제품 게이트 9종·음성시험 전종·엔진 자체 게이트 전종이 교체 후에도 전부 초록이었는데, 증거를 만드는 유일한 경로는 죽어 있었다. 이유는 단순하다 — **`record-attended.mjs`를 재는 게이트가 없었다.** 그 스크립트는 실 SAP에 붙어야 도는 attended 전용 도구라 CI에 걸 수 없고, 그래서 아무도 안 쟀다. 이 판이 신설한 `gates/test-attended-guard.mjs`(72단언)가 그 자리의 **판정 로직**을 오프라인으로 재지만, **「진입점이 실제로 SAP을 태워 저장까지 간다」는 여전히 attended에서만 확인된다.** 그 한계를 여기 적어 둔다.
  ⓖ **픽스처에서 접속 사용자의 SAP 로그인 아이디를 가린다 — 사용자 판단.** 실기 픽스처 9편 중 **4편에 22군데** 들어갔다(SAP이 객체 메타데이터에 작성자를 박는다 — `adtcore:responsible`·`changedBy`·`createdBy`, `CreateTransport`의 `owner`). **마스킹 검사기가 이것을 못 잡았다** — 그 규칙은 자격증명·호스트·쿠키·JWT·대량 행 데이터를 보고 **개인 계정 ID 규칙이 없다.** 레포는 PUBLIC이다. 사용자에게 물어 **「가리는 규칙을 넣고 다시 녹화한다」**를 골랐다. 마스킹처럼 **거부**하지 않고 정규화로 **치환**하는 이유는 증거는 남겨야 하기 때문이다(종류 `principal` · `<<PRINCIPAL_n>>`). 채록기가 `--env-path`의 프로파일에서 이름을 스스로 읽고, 정규화가 놓친 것이 남으면 **저장을 거부**한다(뒷문은 정규화기보다 **넓게** 짰다 — 규칙을 베낀 뒷문은 그 규칙과 함께 틀린다).
- **대안·기각**: (a) **채록기 규칙을 그냥 지운다**(ⓐ) — 가장 짧다. 그러나 재생 기준선 `fixtures/`에 신 엔진 응답을 새로 채록해 넣으면 신 엔진이 맞추는 기준이 **자기 자신**이 되어 재생 대조가 동어반복이 된다. 기각 — 자리로 가른다. (b) **판7-a처럼 `--target` 이름표를 단다**(ⓐ) — 선례가 있다. 그러나 여기서는 **태울 대상이 하나뿐**(제품 번들)이고 구 번들 파일이 레포에 없다. 이름표가 가릴 축이 존재하지 않는다. 기각. (c) **화면·GUI 6종의 근본 수리** — `ZMCP_ADT_SRV` Dispatch 고장은 **SAP 측 오브젝트 문제**이고 이 판의 배정 밖이다. 정찰 1회(Gateway 에러로그 + 캐시 플러시)까지만 하고 넘겼다 — 플러시 뒤에도 HTTP 500이 그대로였다. 기각. (d) **`CreateUnitTest`·`CreateCdsUnitTest`의 요구 급을 낮춘다**(ⓓ) — 「원리상 못 서는 것을 영원히 증거 대기로 두는 것」이 이상해 보인다. 그러나 급을 손보면 **대장 산식에 예외 통로**가 열리고, 그 통로는 다음에 「이건 원래 안 되는 거야」로 남용된다. 기각 — 완료 기준 ⓐ가 요구하는 「못 선 것을 이유와 함께 가른다」의 칸이 정확히 이 자리다. (e) **인하를 「꼬리 49종」으로 좁게 읽는다**(ⓒ) — 항목 제목에 충실하다. 그러나 그 묶음에 `replay` 급이 0종이라 **집행이 아무것도 하지 않는다.** 기각 — 문언을 따른다. (f) **얼린 관측 없이 매번 스캔한다**(ⓒ) — 코드가 짧다. 그러나 자기충족 구조다. 기각. (g) **아이디가 든 픽스처 4편을 빼고 커밋한다**(ⓖ) — 가장 안전하다. 그러나 되돌릴 수 없는 P4로 얻은 이송요청 기록까지 사라진다. 사용자가 기각. (h) **그대로 커밋한다**(ⓖ) — 기계 관문이 통과시켰고 호스트·비밀번호는 없다. 사용자가 기각.
- **정직 유보**: ⓐ **인하는 증거가 아니다.** 대장이 `증거 대기 126 → 92 → 30` · `증거 있음 60 → 94 → 156`으로 움직였는데 **앞의 +34만 증거이고 뒤의 +62는 요구를 낮춘 것**이다. 그 62종은 실 SAP에서 검증된 적이 **없다**. 대장 머리말이 인하 전 수치를 병기하지만, **수치만 인용하는 문서는 이 사실을 잃는다.** ⓑ **M1의 attended 증거 2건은 여전히 구 엔진 기록이다**(`engine.name: mcp-abap-adt`) — 신 엔진의 attended 칸이 구 엔진의 실기를 세고 있다. 이 판의 9편은 신 엔진 기록이라 그 점에서 더 강하지만, **장부가 그 비대칭을 표시하지 않는다는 사실은 그대로다**(고치는 것은 범위 밖). ⓒ **D8은 「관찰되지 않았다」이지 「없다」가 아니다.** 관찰 범위는 픽스처의 **응답 본문**과 자식 stderr인데, **stderr에는 기동 배너 2줄뿐이라 HTTP 수준 로그가 없다.** 셋 중 `406`/`415`만 관측 가능했고(로컬 인클루드 되읽기 4회로 그 코드 경로를 밟았으나 406 문구는 안 나왔다), **리다이렉트·`skipSessionType`은 현재 채록 설비로 원리상 관측되지 않는다.** 판정 조건을 그대로 두면 다음 사람이 「몇 판 더 돌리면 판정이 난다」로 읽는데 **실제로는 설비를 먼저 고쳐야 한다.** ⓓ **`zsapkit63-p4-transport.json` 한 편은 엔드투엔드 채록물이 아니다** — 신원 가리기를 넣은 뒤 재녹화하면 이송요청이 한 벌 더 생기므로, 레포 자신의 `normalizeFixture`·`saveSequenceFixture`를 그대로 불러 **같은 기계 규칙을 사후 적용**했다. 손으로 글자를 고친 것이 아니고 저장 경로가 같아 마스킹·형식 검사도 그대로 돌았으나, **이 한 편만 성질이 다르다는 사실은 남는다.** ⓔ **부수 발견 셋을 고치지 않았다** — ① `ActivateObjects`가 `BDEF/BDO`를 **틀린 ADT 주소**로 푼다(`ddic/bdef/sources` ↔ 실제 `bo/behaviordefinitions`). **구·신 공통이라 교체가 만든 회귀가 아니다**(`engine/src/lib/resolveAdtUri.ts:117`). `src/` 수정은 재번들까지 한 커밋이라 배정 밖이고, 시나리오가 `uri` 명시로 우회하며 그 대가(러너의 네임스페이스 사전 검사 우회)를 단계 note에 적었다. ② **엔진이 실패를 접을 때 요청 URL을 문구에 싣는 경로**가 있어 그 문구가 마스킹에 걸리면 **한 단계가 시퀀스 전체의 증거를 날린다** — 이 판에서 세 번 겪었다. ③ `CreatePackage`의 발행 설명이 `software_component`를 「안 주면 SAP이 기본값을 정한다」고 적는데 **실제로는 도구가 필수로 막는다.** ⓕ **`build-plan.mjs --check`는 `npm run gates`에도 CI에도 없다**(이 판이 만든 회귀는 아니다) — 이 판이 fail-closed를 그 스크립트 안에 두면서 **자동으로 안 돌아가는 자리에 안전장치를 놓은** 셈이 됐다. 다만 얼린 파일이 사라지면 CI에 있는 `render-ledger --check`가 입력 표 「없음」으로 잡는다 — **우연한 이중 방어**다. ⓖ **판6.1 구조적 이월 셋을 이 판도 손대지 않았다**(D-092 정직 유보 ⓕ · D-093 ⓗ) — 행 데이터 픽스처의 배치 재생 봉쇄 · `substituteEvidenceFromLedger`가 경로 실재만 보고 통과 · 판정 파일 ↔ 픽스처 대조 게이트 부재. **명시 이월.** ⓗ **`conformance-server-gates.mjs` 상설 음성시험 부재**와 **tool-catalog 자동 대조 게이트 부재**도 이월이다.
- **영향**: **신설** = `sapkit-engine/harness/attended-guard.mjs`(저장 자리·무접속 어휘·신원 누출 판정) · `harness/phase6-exercised.json`(얼린 관측) · `harness/phase6-exercised.mjs`(뽑는 스크립트) · `harness/ledger/grade.ts`(사다리 정본) · `gates/test-attended-guard.mjs`(음성시험 **72단언** · CI 등재) · `harness/scenarios/zsapkit63-*.json` **11편** · `fixtures/attended-only/zsapkit63-*.json` **9편** · `docs/reference/audits/2026-08-20-phase63-attended-record.md`. **수정** = `harness/record-attended.mjs` · `harness/recorder/{normalize,record,types,index}.ts` · `harness/ledger/{plan,collect,render}.ts` · `harness/build-plan.{mjs,json}` · `harness/BUILD-PLAN.md` · `harness/replay/{coverage.ts,README.md}` · `TOOL-LEDGER.md`(생성물) · `.github/workflows/offline-gates.yml` · `CLAUDE.md`(게이트 절 + 대장 수치) · `HANDOFF.md` · `docs/RUN-PLAN.md`. **불변** = `sapkit-engine/src/` 전량 · 제품 번들 `interactive/server/server.bundle.cjs`·`VERSION`·`integrity.json`(이 판은 `harness/`·`gates/`만 건드려 **재번들이 필요 없었다** — `check-engine-provenance`의 `ENGINE_SOURCE_PATHS`가 그 둘을 명시 제외한다) · `engine/`(롤백 자산) · `sapkit-cli/` 전량 · `harness/usage-census.json` · `harness/DIVERGENCES.md`(D8 승격 없음) · 보호 자산 8종.

## D-099 · 2026-08-20 · 판6.3 최종 독립 리뷰 회수 — **D-098 정직 유보 ⓑ 정정**(M1 비대칭은 이 판이 절반 해소했다) · 집계 방법 서술 정정 · 시나리오 카탈로그가 실물과 어긋난 자리 · **손으로 고친 제작 계획이 CI를 통과하던 구멍**을 닫는다

- **맥락**: 판6.3의 최종 독립 리뷰(read-only · 새 컨텍스트)가 차단 **2건**과 권고 **7건**을 냈다. 리뷰어는 대장 수치 세 지점·인하 62종·분포·얼린 관측 78종을 **자기 스크립트로 다시 세어 전건 일치**를 확인했고, 채록 관문을 **사보타주 22종**으로 흔들어 전건에서 빨개지는 것을 확인했으며(그 과정에서 **CRLF 때문에 앵커 5개가 조용히 안 물린 것**을 「변형 적용 확인」 단언으로 잡아냈다 — 이 레포에서 같은 함정이 세 번째다), 게이트 전종을 직접 돌렸다. **차단 둘은 수치가 아니라 서술이었다.**
- **결정** (2026-08-20. 되돌리는 방법: 정정 append + 아래 파일들을 되돌린다):
  ⓐ **D-098 정직 유보 ⓑ를 정정한다.** 그 유보는 「M1의 attended 증거 2건은 **여전히** 구 엔진 기록이다 — 신 엔진의 attended 칸이 구 엔진의 실기를 세고 있다」고 적었다. **대장 실물은 그렇지 않다.** 이 판의 `zsapkit63-include` 시퀀스가 `CreateProgram`·`CreateInclude`를 **신 엔진으로 다시 태웠고**, `attendedEvidenceFromFixtures`가 디렉터리 전량을 세므로 대장이 둘 다 `attended 통과(2)`로 적는다(`TOOL-LEDGER.md:128,144`). 즉 **그 비대칭은 이 판이 절반 해소했다** — 남은 것은 그 두 도구의 **구 엔진 기록이 여전히 함께 세어진다**는 것이지, 「신 엔진 기록이 없다」가 아니다. **장부가 기록의 엔진을 구별해 표시하지 않는다**는 원래 지적은 그대로 유효하다(고치는 것은 여전히 범위 밖).
  ⓑ **「34종」의 집계 방법 서술을 정정한다.** 판 기록과 RUN-PLAN이 「픽스처의 도구별 `isError`를 세어 낸 기계 집계」라고 적었는데, **그 방법을 그대로 돌리면 36이 나온다.** 늘어나는 둘은 `CreateProgram`·`CreateInclude`이고 **이 판의 대상 46종이 아니다**(판6.1에서 닫혔고 여기서는 숙주 준비로 쓰였다). 정확한 방법은 **「대상 46종 안에서 `isError`를 센다」**이다. **수치 34는 옳다** — 대장 델타 `+34`가 맞는 이유도 같다(그 둘은 이미 「증거 있음」이었다). 재현되지 않는 방법 서술은 **다음 사람이 다른 수를 얻고 어느 쪽이 틀렸는지 모르게 만든다.**
  ⓒ **`harness/scenarios/README.md`가 실물과 어긋난 자리를 고친다.** 그 카탈로그는 11편이 **46종**을 덮는다고 적었으나 실제로는 **45종**이다 — `CreateUnitTest`를 시나리오 3에서 뺐기 때문이다(엔드포인트 404 + 그 오류 문구에 실호스트가 실려 21단계 전체가 저장 거부됨). 표 행도 「Create/Delete UnitTest」로 남아 있었다. **시나리오 README는 「무엇을 태우면 무엇이 덮이는가」의 카탈로그**라, 이 어긋남은 다음 사람이 대장과 표를 서로 반박하는 상태로 읽게 만든다. 아울러 **어느 시나리오가 픽스처를 냈고 어느 것이 못 냈는지**를 표 아래 명시했다(11편 중 9편).
  ⓓ **`build-plan.mjs --check`를 CI에 넣는다 — 실측으로 드러난 구멍이다.** 리뷰어가 `build-plan.json`을 손으로 고쳐 인하를 한 종 늘리고 대장을 재생성했더니 **대장 게이트·`render-ledger --check`·표면 게이트가 전부 초록**이었다(사보타주 S26). D-098 ⓕ가 이 `--check`의 부재를 정직하게 적었고 「얼린 파일이 사라지면 `render-ledger --check`가 잡는다」는 우연한 이중 방어도 적었으나, **그 이중 방어가 이 갈래를 덮지 않는다.** 인하는 「증거가 아니라 요구를 낮춘 것」이라 **손으로 늘리면 수치가 조용히 좋아진다** — 판6.3이 인하를 물질적 의미를 갖는 것으로 만들었으므로 그 위험도 이 판이 만든 것이다. `sapkit-engine` 잡에 스텝 하나로 닫는다(무접속·`dist/`는 앞 스텝이 이미 짓는다). **`CLAUDE.md`의 엔진 게이트 목록에는 이미 있었으므로 문서와 CI가 갈려 있던 것을 맞춘 것이기도 하다.**
  ⓔ **D8의 관측 가능성 한계를 장부에 적는다.** D-098 ⓒ가 「셋 중 `406`/`415`만 C1으로 관측 가능하고 나머지 둘은 현재 설비로 원리상 관측되지 않는다」를 적었으나 **그것이 결정 기록에만 있었다.** 리뷰어의 지적이 옳다 — **다음 사람이 실제로 가는 자리는 장부다.** `harness/DIVERGENCES.md`의 D8에 관측 항목을 **append**했다(기존 문언은 손대지 않았다). 승격은 없다.
  ⓕ **레포에 증거물이 없는 6종을 표에 표시한다.** 텍스트·화면·GUI 6종의 「HTTP 500」은 실측이지만 **그 실측을 뒷받침하는 파일이 레포에 하나도 없다**(마스킹이 거부해 픽스처가 안 남았다). 판 기록의 네 부류 표에 그 사실을 붙였다 — 30줄 뒤 절에서 간접적으로만 읽히던 것을 표 옆으로 올렸다.
  ⓖ **보호 자산 세 지점의 명부를 기록에 남긴다.** 표가 세 시점 모두 `6/1/1`을 적었으나 **이름·타입·패키지 명부는 T1에만** 있었다 — 「같은 수의 다른 객체」를 기록만으로 배제할 수 없는 상태였다. 세션 안에서 세 번 다 명부를 봤으므로 그것을 기록에 옮기고, **다음 attended 판은 처음부터 세 시점 모두 명부를 남긴다**는 메모를 붙였다.
- **대안·기각**: (a) **ⓐ를 D-098 본문 수정으로 처리한다** — 짧다. 그러나 `DECISIONS.md`는 **append-only이고 정정도 새 항목**이라는 것이 이 레포의 규칙이다. 기각. (b) **ⓑ를 「34가 맞으니 그냥 둔다」** — 수치는 맞다. 그러나 **재현되지 않는 방법 서술은 다음 사람에게 36을 주고 어느 쪽이 틀렸는지 알려 주지 않는다.** 이 판의 완료 기준 ⓐ가 요구한 것은 수치가 아니라 **갈림의 근거**다. 기각. (c) **ⓓ를 다음 판으로 미룬다** — 이 판의 배정 밖으로 볼 수 있다. 그러나 **구멍을 만든 것이 이 판**이고(인하를 물질화했다), 닫는 비용이 스텝 한 줄이다. 기각 — 지금 닫는다. (d) **ⓔ에서 D8을 결함으로 승격한다** — 관측 불가를 결함으로 볼 여지가 있다. 그러나 **관측되지 않은 것과 결함인 것은 다르고**, 승격 근거는 「발동이 관찰되는가」다. 기각 — 관측 한계만 적는다.
- **정직 유보**: ⓐ **리뷰는 100% 오프라인이었다** — SAP 접속 0회. 그래서 **보호 자산이 지금도 무사한지 · `ZSAPKIT_63_PKG`가 정말 반쯤 만들어진 상태인지 · 이송요청이 미해제인지 · 연습 잔재가 0인지는 기록으로만 확인됐고 독립 재현이 없다.** 확정은 사용자의 SE80/SE21·SE01에서만 난다. ⓑ **텍스트·화면·GUI 6종의 「같은 서비스를 탄다」는 인과는 소스 수준으로 확인되지 않았다** — 실행 관찰과 시나리오 배치의 정합성뿐이다. ⓒ **`zsapkit63-p4-transport.json`의 사후 정규화 절차는 오프라인으로 재현할 수 없다**(결과물 형태만 정합적이다). ⓓ **ⓓ의 CI 스텝은 실제 러너에서 돌려 보지 못했다** — 이 가지는 feature 브랜치라 워크플로 트리거(main 푸시·PR) 밖이다. 로컬 등가 실행과 YAML 파싱으로만 확인했다. ⓔ **리뷰어의 권고 하나(A7)는 확인만 하고 닫지 않았다** — attended-only에 **손으로 넣은** 픽스처를 잡는 게이트는 없다(관문은 녹화 시점에만 돈다). D-098 ⓖ의 이월 「판정 파일 ↔ 픽스처 대조 게이트 부재」와 같은 자리이고 **새로 생긴 구멍은 아니다.** 명시 이월.
- **영향**: **수정** = `sapkit-engine/harness/scenarios/README.md`(ⓒ) · `harness/DIVERGENCES.md`(ⓔ · **append**) · `.github/workflows/offline-gates.yml`(ⓓ) · `docs/reference/audits/2026-08-20-phase63-attended-record.md`(ⓑ·ⓕ·ⓖ) · `docs/RUN-PLAN.md`(ⓑ). **불변** = 대장 수치(30/156 · 인하 62 — 리뷰가 전건 재계산으로 확인했다) · 픽스처 9편 · 시나리오 JSON 11편 · `sapkit-engine/src/` · 제품 번들 3자 · `engine/` · `sapkit-cli/` · D-098 본문(정정은 이 항목이 진다).

## D-100 · 2026-08-20 · **D-098 ⓑ 정정** — 패키지는 「반쯤 만들어진」 것이 아니라 **애초에 만들어지지 않았다** · `CreatePackage`의 「이미 있다」는 **거짓 판정**이었다 · 판6.3이 남긴 흔적 **0건**

- **맥락**: 사용자가 SAP에서 직접 확인했다 — **이송요청 `DEVK901065`는 삭제했고, 패키지 `ZSAPKIT_63_PKG`는 애초에 없다.** D-098 ⓑ와 판 기록은 그 패키지를 **「반쯤 만들어졌다」**로 판정했다. 근거는 읽기 경로 다섯이 2:3으로 갈렸다는 것이었고, 「확정은 사용자가 SE80/SE21에서 해야 한다」고 적은 것까지는 맞았으나 **판정을 존재 쪽으로 기울인 것이 틀렸다.**
- **결정** (2026-08-20. 되돌리는 방법: 정정 append):
  ⓐ **`CreatePackage`는 세 갈래 모두에서 완전히 실패했고 아무것도 만들지 않았다.** `GetPackage`·`SearchObject`가 옳았고 `CreatePackage`의 「이미 있다」·`GetPackageContents`의 빈 목록·`ReadPackage`의 `success: true`가 오도했다. **46종의 갈림(34 섰다 / 12 못 섰다)과 대장 수치는 불변**이다 — `CreatePackage`는 그때도 「못 섰다」였다. 바뀐 것은 **흔적의 유무**뿐이고, **판6.3이 SAP에 남긴 흔적은 0건**이다. 「정리까지가 이 판이다」가 성립한다.
  ⓑ **`CreatePackage`의 「이미 있다」는 거짓 판정이었다 — 그러나 원인은 확정하지 못한다.** 그 판정을 내는 코드 경로는 `src/tools/write/createPackage.ts:435-448`이고 **응답 본문에 `already exists`가 들어 있기만 하면**(또는 status 409) 그렇게 접는다 — 그 문자열이 **무엇에 대한 것인지 보지 않는다.** ⚠ **그 판정을 만든 SAP 응답의 원문을 보지 못했다**(녹화 경로는 마스킹이 막았고 — 실호스트 포함 — 세션 호출은 접힌 문구만 준다). 그러므로 확정된 것은 **⑴ 판정이 거짓이었다**(지상 진실)와 **⑵ 그 판정 조건이 매우 넓다**(본문 부분 문자열 하나)까지이고, **그 둘이 같은 사건인지는 미확인**이다. 넓은 조건을 좁히는 것은 별건이다.
  ⓒ **없는 객체에 성공 모양으로 답하는 읽기 도구 둘을 백로그에 등재한다.** 대상이 없다는 것이 **지상 진실로 확정된 상태**에서 다시 떠서 얻은 실측이라 재현 가능하다: `GetPackageContents` → **`[]`**(「있는데 비었다」와 구별되지 않는다) · `ReadPackage` → **`success: true` · `metadata: null`**. 같은 자리에서 `GetPackage`는 HTTP 400, `SearchObject`는 0건으로 **부재를 옳게 말한다** — 즉 같은 대상에 대해 읽기 도구 넷이 갈린다.
  ⓓ **이것은 「거짓 성공」의 반대편이고 같은 부류의 손해다.** 이 프로젝트가 반복해 겪은 것은 **「없는 성공을 있다고 보고한다」**였다(`UpdateClass` 활성화 · `CreateProgram` 검사 · 활성화 후 inactive 오류 폐기 · 판6.3의 `ActivateObjects` BDEF). 이번 것은 **「없는 객체를 있다고 보고한다」**이다. 결과는 같다 — 사람이 「지워야 할 것이 남았다」고 믿고 SE80을 열게 만들고, 그 믿음이 문서에 박히면 다음 사람도 같은 것을 찾는다. **판정 근거가 갈릴 때는 「갈렸다」로 적되, 어느 쪽으로도 기울이지 않는 것이 옳았다.**
- **대안·기각**: (a) **D-098 ⓑ를 고친다** — `DECISIONS.md`는 append-only이고 정정도 새 항목이다. 기각. (b) **「읽기 경로가 갈렸으니 그때 판단으로는 최선이었다」로 적고 넘어간다** — 사실이긴 하다. 그러나 **판정을 존재 쪽으로 기울인 것은 선택이었고 그 선택이 틀렸다.** 자기변호는 다음 사람에게 아무것도 주지 않는다. 기각 — 무엇을 어느 근거로 잘못 기울였는지 적는다. (c) **`createPackage.ts`의 판정 조건을 지금 좁힌다** — `src/` 수정은 재번들까지 한 커밋이고, **원인을 확정하지 못한 상태**에서 좁히면 다른 갈래를 깨뜨릴 수 있다. 기각 — 백로그로 넘긴다.
- **정직 유보**: ⓐ **거짓 판정의 원인은 미확정이다**(ⓑ). ⓑ **`GetTransport`가 삭제된 이송요청에 대해 릴리즈 오류 문구로 답한다**(`오브젝트가 없기 때문에 태스크/요청을 릴리즈할 수 없습니다 [HTTP 400]`) — SAP 자신의 문구일 수 있어 엔진의 잘못인지 가리지 않았다. 관측만 적는다. ⓒ **판 기록의 다른 판정들은 이 정정의 영향을 받지 않는다** — 46종 갈림은 픽스처의 `isError`에서 기계로 나왔고, 대장 수치는 그 픽스처에서 계산됐다. 이번에 틀린 것은 **픽스처에 담기지 못한 자리**(저장이 거부된 `CreatePackage`)의 사후 추정이다. **증거가 있는 자리와 추정한 자리의 신뢰도가 다르다는 것**이 이 정정의 교훈이다.
- **영향**: **수정** = `HANDOFF.md`(재개점의 「사용자 숙제」 표 → 해소 · 백로그 +1) · `docs/RUN-PLAN.md`(판6.3 도달점의 P4 항) · `docs/reference/audits/2026-08-20-phase63-attended-record.md`(후일담 절 append). **불변** = 46종 갈림 34/12 · 대장 30/156 · 인하 62종 · 픽스처 9편 · 시나리오 11편 · `sapkit-engine/src/` · 제품 번들 3자 · D-098 본문(정정은 이 항목이 진다).

## D-101 · 2026-08-22 · 판7.5 ⑴ **`engine/` 은퇴** — 구 포크가 레포를 떠났다 · 상류 고지 **2 → 1** · **롤백이 한 걸음에서 두 걸음이 됐다** · 구 트리를 채록본 둘로 얼린다 · 장부 무결성 방어는 없애지 않고 **좁혔다**

- **맥락**: 판7-b(D-095)가 제품 번들을 자체 저작 `sapkit-engine` 1.0.0으로 갈아끼우면서 구 포크 `engine/`을 **롤백 자산**으로 남겼다. BLUEPRINT §3.1 ③이 은퇴(④)의 전제를 「전환 후 **최소 1회의 실사용 사이클**」로 못 박았고, 판7-b는 SAP에 한 번도 접속하지 않아 그것을 재지 못했다(D-095 정직 유보 ⓔ · D-096 ⓔ가 그래서 판6.3을 판7.5 앞에 세웠다). **판6.3이 그 사이클을 세웠다** — 신 엔진으로 실 SAP에서 attended 왕복 46종을 태웠고(D-098), 그 판이 SAP에 남긴 흔적은 **0건**임이 사용자 확인으로 닫혔다(D-100). 그래서 이 판의 브리프가 남겨 둔 숙제 「실사용 사이클을 먼저 돌릴 것인가, 오프라인 증거만으로 은퇴할 것인가」는 **착수 시점에 이미 답이 나 있었다** — 고를 것이 없었다. **SAP 접속 0회 · P2 0건 · P4 0건**(전 구간 P0).
- **결정** (2026-08-22. 되돌리는 방법은 ⓑ 자체가 이 판의 결정 사항이다):
  ⓐ **`engine/`을 은퇴시킨다 — 추적 파일 1,604개가 레포를 떠나고 상류 고지가 2 → 1이 된다.** 남는 1건은 `interactive/LICENSE`이고, 그 은퇴는 이 판의 소관이 아니다(판8). ⚠ **「고지 1건 달성」으로 읽지 말 것** — 그 1건이 0이 되지 못하는 이유가 이미 판정돼 있다: `interactive/server/` 아래 차용 **36파일**이 남는 한 고지를 지우면 사실과 어긋난다(D-095 ⓔ). 루트 `LICENSE` 표에서 행을 지우는 방식은 **vsp 은퇴 선례**(`bd826187`)를 그대로 따랐다 — 취소선 없이 행 삭제.
  ⓑ **롤백 경로를 다시 적는다 — 한 걸음이 두 걸음이 됐고, 상시 기계 확인은 사라졌다.** 판7-b의 「**교체 커밋 revert** 한 번」은 더 이상 성립하지 않는다: 그 revert는 이제 **소스 없는 번들**을 되살린다. 지금의 롤백은 ① `engine/`이 온전한 마지막 커밋 **`2264f89d`**에서 그 트리를 되뜨고 ② 그 위에서 교체분을 되돌리는 두 걸음이다. 그리고 「롤백 번들이 여전히 지어진다」를 매 푸시 확인하던 CI `engine-tests` 잡이 함께 제거됐으므로 **롤백 가능성은 이제 기계가 상시로 확인하지 않는다.** 이것이 은퇴의 **대가**이고, 이 판은 그 대가를 알고 치른다 — BLUEPRINT §3.1 ③이 요구한 것은 「되돌릴 수 있는 상태로 한 사이클을 나는 것」이지 「영원히 되돌릴 수 있게 두는 것」이 아니다. 되돌릴 자리를 영원히 남기면 ④가 존재할 수 없다.
  ⓒ **구 트리를 채록본 둘로 얼린다 — 이 판의 실질 작업량 대부분이 여기였다.** `engine/`을 **라이브로 읽던** 소비자가 넷 있었고 삭제하면 그대로 깨졌다: `harness/build-plan.mjs`(핸들러 폴더 → 묶음 단위 · 없으면 `exit 2`) · `harness/ledger/collect.ts`(위임형 판정 · 없으면 **조용히 빈 표**를 내어 대장의 그 열이 「미상」이 된다) · `harness/ledger/__tests__/delegation.test.ts`(구 엔진 실물 스캔 단언) · `interactive/scripts/conformance-runtime-dir.mjs`(fixture가 `engine/__tests__/` 아래 · **레포 유일본**). 신설한 채록본은 **`harness/old-surface/handler-tree.json`**(도구 339종 → 폴더 30 + `scanDelegation` 산출 전량)과 **`harness/replay/retired-evidence-paths.json`**(장부가 인용하는 `engine/` 근거 경로 **40종**)이고, 둘 다 **만드는 스크립트를 함께 남겼다**(`capture-handler-tree.mjs` · `capture-retired-evidence-paths.mjs` — 손으로 만든 목록은 이 레포 관행에 어긋난다). 얼리기가 값을 바꾸지 않았다는 **기계 증명**: `harness/build-plan.json` **바이트 무변경** · 대장의 위임형 판정 **직접 46 · 간접 140 · 없음 0 불변**(대장에서 바뀐 것은 근거 경로 표기 한 줄뿐이고, 그 변경은 **정직한 쪽**이다 — 값이 어디서 나왔는지를 사실대로 적는다).
  ⓓ **장부 무결성 방어를 없애지 않고 좁힌다.** `harness/replay/__tests__/divergences.test.ts`의 「근거 경로가 전부 실재한다」 계열 3건이 `M1_DIVERGENCES`의 `evidence`·`substituteTest` 경로를 `fs.existsSync`로 검증하는데, 장부에는 `engine/` 인용이 **152곳** 있다. 「`engine/`으로 시작하면 통과」로 열면 **장부에 아무 허구나 적을 수 있게 된다.** 그래서 **은퇴 전에 실재를 확인해 얼린 40종만** 면제하고, 목록 밖의 `engine/` 경로(앞으로 새로 등재될 것)는 종전대로 떨어진다. 면제 건수는 시험 이름에 그대로 찍힌다 — 조용한 면제를 만들지 않는다.
  ⓔ **fixture를 제품 트리로 옮긴다.** `runtime-dir-selection.json`을 `engine/__tests__/fixtures/` → `interactive/scripts/__tests__/fixtures/`로 옮겼다 — 그것을 읽는 것이 제품 게이트이므로 제품 트리가 소유자다. 함께 사라지는 엔진 Jest 전용 기대값(`consumers.engine`)도 걷어냈다. **assert 138건은 그대로다** — 그 기대값은 이 러너의 assert에 세어지지 않고 있었다.
  ⓕ **유일본 하나를 옮기지 않기로 정한다.** `engine/abap/`의 ABAP 3파일 중 둘(`zmcp_adt_dispatch`·`zmcp_adt_textpool`)은 `interactive/server/sap-assets/`에 **해시까지 동일한 사본**이 있으나, `zcl_mcp_rfc_http_handler.abap`은 **레포 유일본**이다. 그럼에도 신 트리로 옮기지 않는다: ① 제품은 **이미 그것을 동봉하지 않는다**(`install-sap-assets.md` Step 5가 "not bundled in this distribution"이라 명시하고 상류에서 구하라고 안내한다 — 은퇴가 제품 기능을 빼앗지 않는다) ② 그것은 **상류 저작물**이므로 신 트리로 들이면 방금 지운 고지를 신 트리에 다시 지는 꼴이고, 판7-b가 판정한 「서버 결부 잔존 36」과 같은 문제를 새로 만든다. 대신 그 파일을 **행 번호까지 붙여 인용하던** `src/rfc/zrfc.ts`·`src/rfc/__tests__/zrfc.test.ts`의 계보 블록에 **일괄 규칙 한 줄**을 얹었다 — 「아래 `engine/…`는 전부 판7.5에서 은퇴했고 `2264f89d`에서 되뜬다」. 한 줄만 고치면 나머지가 살아 있는 것처럼 읽힌다.
  ⓖ **`docs/ARCHITECTURE.md`의 선행 결함을 함께 닫는다.** 그 문서 §도구 표면 절과 핵심 의존 표는 **판7-b 시점부터 이미 틀려 있었다** — 소스 정본을 아직 `engine/`으로 서술했다(정본은 2026-08-19부터 `sapkit-engine/`). 은퇴 전에는 「낡은 표기」였지만 은퇴 후에는 **존재하지 않는 경로를 정본이라 주장**하는 문장이 되므로 이 판에서 고친다.
- **대안·기각**: (a) **오프라인 증거만으로 판7-b 직후 은퇴한다** — 판이 하나 줄었다. 그러나 BLUEPRINT §3.1 ③이 실사용 사이클을 명시 전제로 두었고, D-096 ⓔ가 그래서 판6.3을 앞에 세웠다. 기각 — 이미 결정된 순서다. (b) **`engine/`을 영구 보존한다**(은퇴하지 않음) — 롤백이 언제나 한 걸음이다. 그러나 그러면 ④(구부품·고지 은퇴)가 영원히 오지 않고 **끝그림 「포크 0」이 정의상 도달 불가**가 된다. 기각. (c) **위임형 판정을 「미상」으로 낮춘다**(채록하지 않고 열을 비운다) — `delegation.ts`가 이미 그 길을 예비해 두었고(구 소스 부재 시 빈 표) 작업이 거의 없다. 그러나 그 열의 존재 이유가 「**재생 대조를 미룬 도구에게는 참조 원본의 깊이가 유일한 정확성 근거**」이고 **증거 대기 30종이 아직 남아 있다.** 그것을 지을 사람에게서 유일한 근거를 빼앗는 셈이다. 기각 — 얼린다. (d) **`build-plan.mjs`가 「`engine/`이 있으면 라이브, 없으면 채록본」 두 갈래를 갖게 한다** — 이행기에 안전하다. 그러나 두 경로를 남기면 **어느 쪽이 진짜인지 흐려지고** 원본은 곧 사라진다. 기각 — 채록본만 읽는다. (e) **`divergences.test.ts`의 실재 단언을 지운다** — 3건이 즉시 초록이 된다. 그러나 그 단언이 막던 것은 「장부가 없는 파일을 근거로 댄다」이고, 그 위험은 은퇴와 무관하게 남는다. 기각 — 좁힌다. (f) **`scanDelegation()`을 지운다**(대장이 안 부르므로) — 죽은 코드가 안 남는다. 그러나 채록기와 합성 픽스처 단위시험이 계속 부른다. 기각 — 부르는 곳이 있으므로 남긴다. (g) **`zcl_mcp_rfc_http_handler.abap`을 `sapkit-engine/`으로 옮겨 보존한다** — 유일본이 사라지지 않는다. 기각 — ⓕ의 두 근거.
- **정직 유보**: ⓐ **롤백을 실제로 해 보지 않았다.** ⓑ의 두 걸음은 **논리로만 세운 경로**다 — `2264f89d`에서 트리를 되뜨고 교체분을 되돌리는 왕복을 이 판이 실행해 보지 않았고, 그 결과 번들이 다시 서는지도 재지 않았다. 그리고 그것을 상시로 재던 CI 잡을 이 판이 없앴으므로, **이 유보는 앞으로도 자동으로 해소되지 않는다.** ⓑ **은퇴가 데려간 것 둘의 지위가 바뀌었다** — `m1-tools.json`(표면 채록본)과 새 `handler-tree.json`은 이제 **재채록 수단이 없는 기준**이다(`capture.mjs`는 `engine/dist/`의 구 번들을, `capture-handler-tree.mjs`는 `engine/src/`를 필요로 한다). `sapkit-cli/fixtures/baseline/`과 같은 지위이고, 틀린 값이 들어 있어도 **원본과 대조해 발견할 길이 없다.** 두 스크립트는 지우지 않고 「원본이 은퇴했다」로 명확히 끝나게 고쳐 두었다. ⓒ **`sapkit-engine/src/**`의 JSDoc 계보 인용(425파일)은 손대지 않았다** — 이 판이 고친 것은 `src/rfc/` 두 파일의 계보 블록뿐이다. 나머지의 `engine/...` 인용은 이제 전부 죽은 경로를 가리키지만, 425파일 기계 편집은 위험 대비 이득이 적어 **명시 이월**한다. ⓓ **저작권자 불일치는 해소된 것이 아니라 소멸했다** — `engine/LICENSE`(백승현 단독)와 `engine/README.md`(백승현 & Oleksii Kyslytsia)가 서로 다른 저작권자를 주장하던 미규명 건(`HANDOFF.md`)은 두 파일이 함께 떠나며 물음 자체가 사라졌다. **규명된 적은 없다.** ⓔ **실 SAP 접속 0회.** 이 판은 전 구간 P0이고 도구 증거를 한 건도 태우지 않았다 — 대장의 `증거 대기` **30**은 그대로다. ⓕ **판6.1 구조적 이월 셋 · `conformance-server-gates.mjs` 상설 음성시험 부재 · tool-catalog 자동 대조 게이트 부재**는 이 판도 손대지 않았다. 명시 이월.
- **영향**: **삭제** = `engine/` 추적 파일 **1,604개**(소스 570 · 빌드 산출물 878 · 문서 85 · 그 밖) + `engine/LICENSE` · CI `engine-tests` 잡. **신설** = `sapkit-engine/harness/old-surface/handler-tree.json`(40KB) · `capture-handler-tree.mjs` · `harness/replay/retired-evidence-paths.json` · `capture-retired-evidence-paths.mjs`. **이동** = `engine/__tests__/fixtures/runtime-dir-selection.json` → `interactive/scripts/__tests__/fixtures/`. **수정** = 루트 `LICENSE`(고지 표 2행 → **1행**) · `.gitattributes` · `.github/workflows/offline-gates.yml` · `sapkit-engine/harness/build-plan.mjs` · `harness/ledger/collect.ts`·`delegation.ts`·그 시험 2종 · `harness/replay/__tests__/divergences.test.ts` · `harness/old-surface/capture.mjs` · `src/rfc/zrfc.ts`·그 시험 · `TOOL-LEDGER.md`(근거 경로 한 줄 · **판정 수치 불변**) · `interactive/scripts/conformance-runtime-dir.mjs`·`check-runtime-path-rename.mjs`·`test-check-runtime-path-rename.mjs` · `interactive/THIRD_PARTY_NOTICES.md` · `interactive/DESIGN.md` · `docs/BLUEPRINT.md` · `docs/ARCHITECTURE.md` · `CLAUDE.md` · `docs/RUN-PLAN.md` · `HANDOFF.md`. **불변** = 제품 번들 `server.bundle.cjs` 3자(바이트·VERSION·`integrity.json`) · 도구 **186종** 이름·인자·응답 형태 · `sapkit-engine/src/` 런타임 코드(계보 주석 2파일 외) · `sapkit-cli/` 전량 · `interactive/server/sap-assets/` 30 · 대장 수치(증거 대기 **30** · 증거 있음 **156**) · `build-plan.json` **바이트 무변경** · `conformance-runtime-dir` assert **138** · **SAP 접속 0회 · P2 0건 · P4 0건**.

## D-102 · 2026-08-22 · 판7.5 독립 리뷰 회수 — **차단 0 · 권고 3 전부 채택** · `BUILD-PLAN.md`가 은퇴한 메커니즘을 사람에게 가르치고 있었다 · **죽은 예외를 절반만 지웠던 것을 마저 지운다**(음성시험 13 → 14) · 계수 서술 정정

- **맥락**: 판7.5(D-101)를 커밋·push한 뒤 독립 새-컨텍스트 리뷰를 돌렸다. 리뷰어는 게이트 전종을 **직접 재실행**하고 기계 증명 둘(`build-plan.json` 바이트 무변경 · 대장 46/140/0)을 재현했으며 사보타주도 **자기 손으로** 한 번 더 했다(얼린 목록 밖 경로를 넣어 FAIL 확인 → 원복 → 115/115). **차단은 나오지 않았고 주장 6개가 전부 검증됐다.** 권고 3건은 셋 다 실질적이라 전부 채택한다. 이 회수도 **SAP 접속 0회 · 전 구간 P0**.
- **결정** (2026-08-22):
  ⓐ **`sapkit-engine/harness/BUILD-PLAN.md`를 채록본 기준으로 고친다 — 이것이 이 회수의 실질이다.** 그 문서는 판7.5에서 갱신되지 않아 **여전히 「`../engine/src/handlers/**` 의 `TOOL_DEFINITION` 이름을 읽는다」**고 서술하고 있었다. 정작 같은 판이 고친 `build-plan.mjs`의 머리주석은 정반대(「구 핸들러 트리는 읽지 않는다 — 채록본을 읽는다」)를 말하고, 그 코드가 **「사람이 읽을 근거는 `harness/BUILD-PLAN.md`가 갖는다」며 독자를 그 문서로 보낸다.** 즉 **보내는 곳이 틀린 메커니즘을 가르치고 있었다.** 어떤 게이트도 이 파일을 검증하지 않으므로(`check-links`는 `interactive/` 범위) 기계로는 영원히 안 걸렸을 자리다. 3곳을 고쳤다 — 입력 표 · compact 22종 서술 · 재현 절차(이제 채록본에 대고 재현한다).
  ⓑ **죽은 예외를 마저 지운다 — 원칙을 절반만 적용했던 것을 바로잡는다.** 판7.5는 `check-runtime-path-rename.mjs`의 `HISTORY`에서 `engine/__tests__/`·`engine/tests/` 둘을 **「`engine/`이 삭제되면 자동으로 무해해질 죽은 예외를 남겨 두지 않는다」**는 이유로 뺐으면서, **정확히 같은 처지의 넷**(`engine/CHANGELOG.md`·`engine/UPSTREAM-FIX-HANDOFF.md`·`engine/dist/`·`engine/src/__tests__/`)은 남겨 두었다. 기능적 해는 없었으나(스캔 대상이 없으므로) **방금 스스로 세운 원칙을 부분 적용한 상태**였다. 넷을 마저 지웠다. ⚠ **그 예외에 매달려 있던 음성시험 2건은 지우지 않고 살아 있는 예외로 옮겼다** — 그 케이스가 지키는 것은 경로가 아니라 **범주**이기 때문이다(「시험 자산의 구 토큰은 PASS」·「빌드 산출물의 구 토큰은 PASS」). 그리고 **케이스를 하나 신설했다**: 은퇴한 `engine/dist/` 경로에 구 토큰을 넣으면 **이제는 exit 1로 떨어진다**. 이것이 없으면 「지웠다」가 실제로 효력이 있는지 아무도 재지 않는다. 음성시험 **13 → 14건**.
  ⓒ **계수 서술을 정정한다 — 「1,605 삭제」는 틀렸다.** 정확히는 **삭제 1,604 + 이관 1**(fixture)이고 합이 1,605다. 두 수가 갈리는 이유는 **rename 탐지**다: 경로를 `engine/`으로 제한해 세면 이관분의 목적지가 필터 밖이라 rename이 성립하지 않아 삭제로 잡힌다. 리뷰어가 `--diff-filter=D`로 1,604를 실측해 짚었다. `docs/RUN-PLAN.md`·`HANDOFF.md`를 고치고 **왜 두 수가 갈리는지까지 적었다** — 다음 사람이 같은 자리에서 다시 헷갈리지 않게. ⚠ **커밋 `843a6aba`의 메시지 본문은 「1,605개」로 남아 있고 git 이력은 고칠 수 없다** — 이 수를 인용할 때는 커밋 메시지가 아니라 이 항목과 RUN-PLAN을 따를 것.
- **대안·기각**: (a) **권고 3건을 다음 판으로 넘긴다** — 차단이 아니므로 미룰 수 있다. 그러나 ⓐ는 **사람이 읽는 정본이 틀린 메커니즘을 가르치는 것**이고 기계가 영원히 안 잡는 자리라 미루면 그대로 굳는다. ⓑ는 **같은 판이 세운 원칙의 부분 적용**이라 미루면 다음 사람이 「이건 아직 뭔가를 막고 있나」를 다시 조사한다. 기각. (b) **ⓑ에서 음성시험 2건을 그냥 지운다** — 대상 경로가 없으니 시험도 없앨 수 있다. 그러나 그 케이스가 지키는 것은 경로가 아니라 범주이고, 지우면 「시험 자산의 구 토큰은 봐준다」는 규칙이 **아무 시험도 지키지 않는 규칙**이 된다. 기각 — 살아 있는 예외로 옮긴다. (c) **ⓒ에서 D-101 본문의 수를 고친다** — `DECISIONS.md`는 append-only이고 정정도 새 항목이다(CLAUDE.md 문서 계약). 기각 — 이 항목이 정정을 진다. ⚠ **다만 D-101 본문은 원래 「1,605」가 아니라 「1,604」였다** — 틀린 것은 커밋 메시지와, 그 뒤 판 마감에서 SHA를 채우며 `RUN-PLAN`·`HANDOFF`를 1,605로 **고쳐 쓴 자리**였다. 즉 이 정정은 D-101을 뒤집지 않고 그 뒤에 생긴 오류를 되돌린다.
- **정직 유보**: ⓐ **D-101의 정직 유보 목록이 완전하지 않았다.** 그 항목 ⓒ는 `sapkit-engine/src/**`의 JSDoc 계보 인용 425파일을 명시 이월로 밝혔으나, **같은 범주의 `BUILD-PLAN.md` 드리프트는 아예 언급하지 않았다.** 리뷰어의 지적이 옳다 — 「이월을 밝혔다」는 주장이 그 한 파일에 대해서는 성립하지 않았다. 이 회수가 그 파일을 고쳐 해소했으나, **유보 목록을 짤 때 「내가 안 본 같은 범주가 또 있는가」를 묻지 않았다**는 사실 자체는 남는다. ⓑ **425파일 계보 인용은 여전히 이월이다** — 이 회수도 손대지 않았다. ⓒ **롤백 두 걸음은 여전히 미시연이다**(D-101 정직 유보 ⓐ). 리뷰도 그것을 「정직하게 적혔다」고만 확인했지 시연하지 않았다.
- **영향**: **수정** = `sapkit-engine/harness/BUILD-PLAN.md`(3곳) · `interactive/scripts/check-runtime-path-rename.mjs`(HISTORY에서 `engine/` 예외 4종 제거) · `interactive/scripts/test-check-runtime-path-rename.mjs`(케이스 2건 이설 + **1건 신설** · 13 → **14건**) · `docs/RUN-PLAN.md` · `HANDOFF.md`. **불변** = 제품 번들 3자 · 도구 186종 · 대장 수치 · `build-plan.json` · 채록본 3종 · 고지 1건 · **SAP 접속 0회 · P2 0건 · P4 0건**.

## D-103 · 2026-08-22 · 판8 — ⑷ 잔존 차용 36건 판정: **③을 본안 · ②를 집행으로 채택 · ① 기각** · 「고지 0건」을 은퇴 목표에서 내린다 · **git 이력이 36을 동결 30 / 활성 6으로 갈랐다**

- **맥락**: 판7-b(D-095 ⓔ)가 「서버 결부 copy 39 중 3 해소 · **36 잔존**」을 판정하며 판8의 목표를 바꿔 놓았다 — 「고지 2 → 0」이 아니라 **셋 중 하나를 고르는 판**이 됐다(① 36건 재저작·재생성 · ② 고지 범위를 좁혀 다시 적는다 · ③ ⑷의 완료 정의를 고친다). 판7-b는 재료만 넘겼고 고르는 것은 이 판이다. 착수에서 **명부 §4 레시피를 다시 돌려 수치를 재현**했다(인벤토리 **487** · 미매칭 **0** · copy 원본 **282** · `server/` 결부 **60** = keyring 21(끝그림 ② 소관) + 번들 계열 3(대체 완료) + **잔존 36**). 그리고 **재료에 없던 사실 하나를 git 이력에서 새로 얻었다** — 36은 한 덩어리가 아니다. `sap-assets/` **30파일은 이식 커밋 `038085c2` 이후 변경 커밋이 0**이고(우리가 한 번도 손대지 않았다), `tool-catalog/` 4 · `verify-engine.mjs` · `bundle-keyring.mjs`는 각각 **6 · 3 · 3 커밋**으로 계속 개작해 왔다. 이 갈림이 이 판의 판정을 정한다.
- **결정** (2026-08-22):
  ⓐ **①을 기각한다 — 36건 전량 재저작·재생성은 하지 않는다.** `sap-assets/` 30은 **D-079 ⑥의 존치 결정과 정면으로 충돌**한다(「신 엔진도 기설치 `ZMCP_ADT_*`를 그대로 호출한다 · SAP 오브젝트 무접촉 · 추가 SAP 작업 0」). 재생성은 곧 SAP 측 재설치이고, 그 30은 [`install-sap-assets.md`](../../interactive/core/procedures/install-sap-assets.md)가 설치 소스로 직접 링크하는 **절차의 필수 자산**이라 빼는 길도 없다. 무엇보다 **법적으로 불필요하다** — 상류가 MIT이고 유일한 의무는 고지 유지다(D-067 — 루트 라이선스 정본화의 실사 ⑶).
  ⓑ **③을 본안으로 채택한다 — ⑷의 완료 정의를 「고지 0건」에서 「활성 차용분 0 + 고지가 덮는 범위가 실제 잔존물과 일치」로 고친다.** 근거는 끝그림 ②가 이미 갖고 있던 정의다: **「포크 0은 남의 코드를 안 쓴다는 뜻이 아니라, 남의 코드를 우리 레포 안에서 개작·유지보수하지 않는다는 뜻」**(BLUEPRINT §1.1). 그 정의로 재면 **`sap-assets/` 30은 이미 조건을 만족한다** — 이식 이후 변경 0이고 유지보수 부채가 0이다. 미달인 것은 30이 아니라 **활성 6**(`tool-catalog/` 4 + 유틸 2)이며, 그것이 ⑷가 실제로 겨눠야 할 과녁이다. **차용의 무게를 파일 수가 아니라 「우리가 그것을 떠안고 있는가」로 잰다.**
  ⓒ **②를 그 집행으로 채택한다 — 고지를 은퇴시키지 않고 범위를 실제 잔존 경로로 좁혀 다시 적는다.** 지금 루트 `LICENSE` 표는 `interactive/LICENSE`를 **`interactive/` 서브트리 전체**에 걸어 두었는데, 지식 갈래 170이 재저작으로 소진된 뒤로 그 범위는 **실제보다 넓다**. 좁힌 범위 = `interactive/server/sap-assets/`(30) · `interactive/server/tool-catalog/`(4) · `interactive/server/verify-engine.mjs` · `interactive/server/bundle-keyring.mjs` — **합 36파일**. 「고지는 실제로 배포되는 것에 붙어야 한다」는 `THIRD_PARTY_NOTICES.md` 자신의 머리말 규범이고, 이 판이 그것을 집행한다. **`interactive/LICENSE`의 MIT 전문과 상류 저작권 문구는 한 글자도 고치지 않는다** — 파일 머리에 「무엇을 덮는가」만 덧붙인다.
  ⓓ **끝그림 ③(계보성 고지 **최종 0건**)은 도달 불가임을 명시한다 — 목표에서 내린다.** 이유는 미완이 아니라 **D-079 ⑥의 존치 결정**이다: `sap-assets/` 30이 제품에 동봉되는 한 그 출처 표시는 남아야 하고, 그것은 부채가 아니라 **정직한 귀속**이다. 그러므로 「포크 0」의 도달 형태를 **「고지 0」에서 「활성 포크 0」으로** 고쳐 적고, 남는 고지 1건이 무엇을 덮는지를 끝그림 표에 못 박는다.
  ⓔ **활성 6의 은퇴 경로를 새 판(판10)으로 세운다 — 이 판은 짓지 않는다.** `tool-catalog/` 4는 **엔진 등록점에서 생성**하는 것이 대체안이고, 그러면 판6.1부터 이월돼 온 「**tool-catalog 자동 대조 게이트 부재**」도 함께 닫힌다(하나로 둘을 갚는다). `verify-engine.mjs`(81줄)는 골격 재저작. `bundle-keyring.mjs`(277줄)의 처분은 **정하지 않고 판10에 연다**.
  ⓕ **낡은 계보 서술 둘을 정정한다 — 고지 정합과 같은 범주다.** `interactive/server/verify-engine.mjs`의 머리주석이 여전히 **미래형**으로 「그 트리(`engine/`)는 판7.5에서 은퇴할 때까지 롤백 소스로 레포에 남는다」고 말한다 — 판7.5는 **2026-08-22에 끝났고**(D-101) `engine/`은 레포에 없다. `HANDOFF.md` 🔙 절 끝의 「되돌리는 법 = 교체 커밋 revert **한 번** · CI `engine-tests` 잡이 확인한다」 문단도 **같은 문서 위쪽이 이미 무효화한 서술**이 지워지지 않고 남은 것이다(그 잡은 제거됐고 롤백은 두 걸음이다).
- **대안·기각**: (a) **①의 실행 가능분(활성 6)을 이 판에서 함께 재저작한다** — 36 → 30이 되고 판이 하나 준다. 그러나 `tool-catalog/` 재저작의 실체는 **「등록점에서 생성」이라는 코드 작업 + 새 대조 게이트**이고, 그것은 판정판인 판8의 정의를 넘는다. 그리고 6을 갚아도 **고지는 그대로 남는다**(30 때문에) — 즉 이 판의 결론을 바꾸지 못한다. 기각 — 판10으로. (b) **②만 하고 ③을 하지 않는다** — 배포되는 고지는 정확해진다. 그러나 계획 정본이 여전히 「언젠가 0」을 약속한 채라 **⑷가 영원히 닫히지 않고**, 다음 판이 같은 질문을 처음부터 다시 조사한다. 기각. (c) **③만 하고 ②를 하지 않는다** — 계획서는 사실에 맞는다. 그러나 **배포되는 고지가 실제보다 넓게 걸린 채 남는다**(`interactive/` 전체 vs 실제 `server/` 4경로). 기각 — 넓은 고지는 좁은 고지만큼이나 부정확하다. (d) **`interactive/LICENSE`를 `interactive/server/LICENSE`로 옮긴다** — 고지가 덮는 것 바로 옆에 선다. 그러나 링크·매니페스트·`interactive/README.md` 참조가 함께 움직이는 데 비해, 얻는 정확성은 **범위 문장으로 이미 전부 얻는다.** 기각. (e) **`sap-assets/` 30을 제품에서 빼고 상류에서 받게 한다** — D-101 ⓕ의 `zcl_mcp_rfc_http_handler.abap` 선례가 있고 고지가 0이 된다. 그러나 그 선례는 **제품이 이미 동봉하지 않던 파일**이었고, 이 30은 `install-sap-assets.md`가 설치 소스로 링크하는 필수 자산이라 빼면 **완전 오프라인 설치가 깨진다**(CLAUDE.md의 제품 성질). 기각. (f) **고지를 은퇴시키고 36을 무시한다** — BLUEPRINT §3.2의 명시 금지(「검증 없는 고지 은퇴 — 고지 은퇴는 **차용분 소진의 선언**이다」). 기각.
- **정직 유보**: ⓐ **「지금도 차용분인가」를 파일 단위로 원본과 대조하지 않았다.** 36건의 분류는 **명부의 `class: copy` + 계수 규칙**(부분 편집은 체크 아님)을 그대로 받은 것이다. 대조하려면 동결 레포 `sc4sap-custom`을 읽어야 하고 이 판은 그 길을 가지 않았다. ⚠ 그래서 **`tool-catalog/` 4와 `verify-engine.mjs`는 보수적으로 분류돼 있다** — 판7-b와 D-096이 그 문장을 상당히 고쳤음에도(전자는 서술 대상이 `sapkit-engine` 표면으로 바뀌었고 후자는 「문서·라벨·대상 전면 갱신」) 여전히 차용으로 센다. **실제 잔존 차용 문장은 36파일보다 적을 수 있다.** ⓑ **활성/동결의 구분은 git 이력이라는 대리 지표다.** 「우리가 안 고쳤다」는 「상류 저작물 그대로다」를 함의하지만, 그 역인 **「우리가 고쳤다」가 「자체 저작이 됐다」를 함의하지는 않는다.** 그래서 활성 6은 여전히 차용으로 세고, ⓑ의 완료 정의도 그 6을 **갚아야 할 것**으로 둔다. ⓒ **끝그림 ③의 「0건」을 내리는 것은 목표의 하향이다 — 그렇지 않다고 강변하지 않는다.** 다만 그 0은 애초에 D-079 ⑥과 양립할 수 없었고(2026-08-10에 이미 그랬다), 판7-b가 2026-08-19에 그 모순을 발견했으며, 이 판은 **계획서를 사실 쪽으로 옮긴 것**이다. 판6.3의 「요구 급 인하 62종」과 같은 종류의 사건이므로 **같은 방식으로 병기해 남긴다** — 끝그림 표가 옛 목표와 새 목표를 함께 보인다. ⓓ **`bundle-keyring.mjs`의 처분은 정하지 않았다** — 판10에 연다. ⓔ **SAP 접속 0회 · P2 0건 · P4 0건** (전 구간 P0). 대장의 `증거 대기` **30**은 그대로다. ⓕ **롤백 두 걸음은 여전히 미시연이다**(D-101 ⓐ · D-102 ⓒ) — 이 판이 ⓕ에서 고치는 것은 그 경로를 **서술한 문장**이지 경로 자체의 검증이 아니다.
- **영향**: **수정** = 루트 `LICENSE`(상류 고지 표의 대상 서브트리를 실제 4경로로 좁힘) · `interactive/LICENSE`(**범위 머리말 신설 — MIT 전문·저작권 문구 불변**) · `interactive/THIRD_PARTY_NOTICES.md`(지식 갈래 행을 「재저작 소진 + 계보 각주」로 전환 · 36파일 행 정밀화) · `interactive/README.md`(라이선스 줄 — 제품 라이선스와 상류 고지를 갈라 적음) · `interactive/server/verify-engine.mjs`(머리주석 계보 서술 · **동작 불변**) · `docs/BLUEPRINT.md`(§1.1 ③ 끝그림 · §1.3 원장 · §⑷ 절 · §3.3 표 ⑷ 행) · `docs/reference/copy-baseline.md`(§3.2 판8 판정 반영) · `docs/RUN-PLAN.md`(판8 완료 + **판10 브리프 신설** + 판 큐) · `HANDOFF.md`(재개점 + 🔙 절 낡은 문단 정정). **불변** = 제품 번들 3자(바이트·`VERSION`·`integrity.json`) · 도구 **186종** 이름·인자·응답 형태 · `interactive/server/sap-assets/` **30파일 무접촉** · `tool-catalog/` 4 · `bundle-keyring.mjs` · 대장 수치(증거 대기 **30** · 증거 있음 **156**) · 명부 총계 **170**·잔량 **0** · 게이트·CI 배선 · **SAP 접속 0회 · P2 0건 · P4 0건**.

## D-104 · 2026-08-23 · 판8 독립 리뷰 회수 — **R-FAIL · 차단 2 전부 인정** · ②(고지 범위 좁히기)를 **철회**한다 · `class: transform` 42건이 소관 없이 방치돼 있었고 그중 38파일에 상류 문장 **1,326행**이 살아 있다

- **맥락**: 판8(D-103)을 커밋(`0a1b7f53`)한 뒤 독립 새-컨텍스트 리뷰를 돌렸다. 리뷰어는 기계 주장 A·B·C를 **전부 재현**했고(레시피 487/0/282/60=21+3+36 완전 일치 · `interactive/LICENSE` 26추가/0삭제 · 게이트 10/10 exit 0) 판정 논리·기각 근거·목표 하향의 정직성도 근거가 선다고 확인했으나, **판정이 아니라 집행에서 R-FAIL**을 냈다. 차단 둘 다 인정한다.
- **결정** (2026-08-23):
  ⓐ **차단 2를 인정하고 ②(고지 범위 좁히기)를 철회한다 — 이것이 이 회수의 실질이다.** 판8은 `class: copy`만 보고 고지 범위를 `interactive/` 전체에서 `interactive/server/` 36파일로 좁혔는데, **`class: transform` 범주를 아무도 보지 않았다.** 실측: transform 규칙 33종(그중 `targets` 보유 23) → 목적지 **유니크 42건이 현존**한다(`core/personas` **26 전량** · `core/procedures` 5 · `core/knowledge/modules` 3 · `tools/extract` 2 · 훅 2 · 정책 2 · 그 밖). 동결 원본과 기계 대조(**읽기 전용 · `private/` 무접촉**)하면 **38파일에 60자 초과 동일 행이 총 1,326행** 남아 있다 — `core/personas/sap-architect.md`는 자기 60자 행 61개 중 **58개(95%)**, `sap-critic.md`는 76개 중 **69개(91%)**가 원본과 같고, 페르소나 26 중 25파일이 **54~95%**대다. `tools/extract/extract-customizations.mjs` 111/217 · `adapters/claude/hooks/transport-validator.mjs` 25/29도 같은 자리다. 그러므로 새 `interactive/LICENSE`가 적은 「Everything else under `interactive/` is the repository owner's own work: knowledge, **personas**, **procedures**, policies, skills, adapters, scripts」는 **사실이 아니다.** 루트 `LICENSE` 표의 Scope 칸을 **`interactive/` 서브트리 전체로 되돌리고**, `interactive/LICENSE`의 「Scope of this notice」는 **범위를 한정하는 절이 아니라 「무엇이 알려졌는지」를 적는 사실 기록**으로 다시 쓴다. `interactive/README.md`의 라이선스 줄도 되돌린다.
  ⓑ **차단 1을 인정한다 — 같은 파일 안의 모순 문장.** `interactive/THIRD_PARTY_NOTICES.md`의 「`assets/spec/template_base.xlsx`·ABAP 템플릿·샘플은 sc4sap-custom 저작물로 MIT 승계 대상이다」가 판8의 새 머리말(「고지가 덮는 범위는 `server/` 아래 36파일」)과 정면으로 어긋난 채 남아 있었다. **그리고 그 문장 자체가 이미 사실이 아니었다** — `template_base.xlsx`는 판3.6에서 생성 스크립트째 재제작됐고(커밋 `4d7e8ce5`), ABAP 견본 5는 명부 1부에서 체크됐으며 oop 20은 판6.2에서 재생성됐다(D-093 ⓓ). 정정한다.
  ⓒ **뿌리를 명기한다 — D-087을 뒤집는 것이 아니라, D-087이 다루지 않은 자리가 드러난 것이다.** D-087 ①은 명부의 **잔량 계수 범위**를 copy로 한정하며 「transform 분류도 copy가 아니므로 셈 밖」이라 적었다. 그것은 **계수 범위의 결정**으로서 정당하다. 문제는 [`copy-baseline.md`](copy-baseline.md) §3.2 표가 그 문장을 **「차용분이 아님」**으로 옮겨 적으면서 **저작권 귀속 판정으로 격상**시킨 것이다. `MIGRATION-MANIFEST.md`의 정의는 `copy`(무변환 이식)·`transform`(**형태 변환 이식**)이고 **둘 다 이식**이다 — transform은 재저작이 아니다. D-087 ③이 「셈 밖 3군의 소관을 명기한다 — 잊히면 ⑷ 착수 전제가 헐거워지므로」라며 못박은 그 목록에 **transform이 없었고**, 그래서 이 범주는 **소관 없이** 판8까지 왔다.
  ⓓ **⑷의 완료 정의(③)는 유지하되 ㉮를 「완료」에서 「미완」으로 되돌린다.** 「범위 정합 + 활성 차용분 0」이라는 정의 자체는 리뷰가 차단하지 않았고 목표 하향의 병기도 「잘 처리됐다」로 확인됐다. 바뀌는 것은 **㉮ 범위 정합의 조건**이다 — 이제 copy 36만이 아니라 **transform 잔존까지 판정돼야** 범위를 적을 수 있다. **동결 30 / 활성 6 갈림과 ① 기각은 그대로 선다**(리뷰가 둘 다 근거 확인).
  ⓔ **transform 재저작을 `판3.7`로 등재한다 — 새 판이 아니라 ⑶-b 갈래의 세지 않은 배치다.** 번호를 판3.x 계열에 붙이는 이유가 그것이다: 이 일은 판8이 만들어 낸 것이 아니라 **명부가 처음부터 세지 않은 것**이고, 성격도 판3.1~3.6과 같은 재집필이다. 1차 대상은 **페르소나 26 중 잔존이 확인된 25파일**(각 54~95% · `sap-doc-specialist.md`만 0%)이고, `tools/extract` 2 · 훅 2 · 정책 2 · 절차 4 · `core/knowledge/modules` 3이 뒤따른다. ⚠ **명부 총계 170은 고치지 않는다** — 그것은 copy 갈래의 완주 기록이고 사실이다. transform은 **별도 명부**로 센다(§3.4 신설).
  ⓕ **권고 3건 전부 채택.** ① **「6·3·3」에 셈법을 명시한다** — 그 수는 이식 커밋 `038085c2`를 **포함한 총계**이고 「이식 이후」로 세면 **5·2·2**다. 같은 칸에서 sap-assets 행(0)만 「이식 이후」였다 — 한 열 안에 두 셈법이 섞였다. 「이식 포함 총계 1 / 6 / 3 / 3」으로 통일한다. ② **루트 `LICENSE`의 `tool-catalog/ (4)`가 폴더 실파일 5와 어긋난다** — `README.md`는 copy 분류가 아니다. 글롭 `sc4sap-mcp-tools*.md`로 못박는다. ③ **D-067 ③이 조용히 뒤집혔다** — 그 항목은 「하위 LICENSE 3종·`interactive/README.md`·THIRD_PARTY_NOTICES 본문 **무접촉**」이었고 판8이 셋을 다 고쳤다. 실질(MIT 전문·저작권 문구 불변)은 지켰으나 supersede를 밝히지 않았다. **D-103 ⓒ와 이 항목이 D-067 ③의 「무접촉」 조항을 supersede한다** — 무접촉의 목적이 고지 의무 보전이었고, 고지를 **더 정확하게 적는 편집**은 그 목적에 반하지 않는다. MIT 전문과 상류 저작권 문구는 앞으로도 불변이다.
- **대안·기각**: (a) **범위를 좁힌 채로 두고 transform을 예외로 덧붙인다** — 판8의 산출물이 살아남는다. 그러나 transform 67의 **파일별 잔존 정도가 제각각**(0행 ~ 91%)이라 지금 경계를 그으면 또 틀린 경계를 배포물에 박는다. 기각 — 판정이 설 때까지 **넓은 쪽**에 둔다. (b) **transform도 「형태 변환이니 자체 저작」으로 보고 판8을 유지한다** — `MIGRATION-MANIFEST` 정의(「형태 변환 **이식**」)와 실측(1,326행 동일)이 정면으로 반박한다. 기각. (c) **페르소나 25파일을 이 회수에서 바로 재저작한다** — 고지가 즉시 정확해진다. 그러나 판3.1~3.6이 170파일에 여섯 판을 썼고 재저작은 **독립 리뷰 통과까지가 한 단위**다(D-087 ⑤). 회수에 끼워 넣으면 그 품질 기준이 무너진다. 기각 — 판3.7. (d) **`copy-baseline.md` §3.2의 「차용분이 아님」만 고치고 고지는 그대로 둔다** — 최소 수정이다. 그러나 **배포되는 고지가 틀린 채로 남는다.** 기각.
- **정직 유보**: ⓐ **「1,326행 동일」은 잔존의 상한도 하한도 아니다.** 60자 초과 행의 **정규화 후 완전 일치**만 셌다 — 부분 일치·문장 재배열·짧은 실질 행은 안 잡히고(과소), 표·머리말·정형 문구가 섞여 들어간다(과대). **파일별 판정은 사람이 해야 하고 판3.7의 일이다.** ⓑ **나머지 두 분류는 이 회수가 확인했다 — 여기서 더 나올 것은 없다.** `class`는 4종(copy 282 · transform 131 · obsolete 49 · archive 25)이고, `obsolete`(17규칙)·`archive`(7규칙)는 **`targets`가 아예 없다** — 목적지가 정의된 적이 없고 현존도 **0건**이다(「이식 안 함」 분류대로다). 그러므로 소관 없이 남은 범주는 **transform 하나뿐**이었다. ⚠ 다만 이것은 **분류 장부가 아는 범위 안에서의 전수**다 — 장부 자체가 놓친 이식이 있다면 이 셈 밖이고, 그것을 잡는 수단은 이 레포에 없다(스냅샷 게이트는 renew 1차에서 은퇴했다). ⓒ **D-102 ⓐ의 교훈이 판8에서 다시 반복됐다.** 그 항목은 「유보를 짤 때 **내가 안 본 같은 범주가 또 있는가**를 물어라」였고, 판8의 재개점이 그것을 인용까지 해 두었는데도 같은 자리에서 걸렸다. D-103 정직 유보 ⓐ가 불확실성을 **한 방향으로만**(「36보다 **적을** 수 있다」) 열어 둔 것이 그 증상이다 — **많을 수 있는가를 묻지 않았다.** ⓓ **동결 원본 대조는 이 회수에서 처음 했다** — 읽기 전용 · `private/` 경로는 대조 대상에서 제외했다(안전 규칙). 그전까지 판3.x의 「누락 0 · 추가 0」 리뷰는 대상 파일에 한해 같은 대조를 했으나 **transform 범주는 그 리뷰를 한 번도 받은 적이 없다.** ⓔ **SAP 접속 0회 · P2 0건 · P4 0건** (전 구간 P0).
- **영향**: **수정** = 루트 `LICENSE`(Scope 칸을 `interactive/` 전체로 **복원** + 알려진 내역 주석) · `interactive/LICENSE`(Scope 절을 **사실 기록**으로 재작성 — 「나머지는 전부 자작」 문장 삭제) · `interactive/README.md`(라이선스 줄 복원) · `interactive/THIRD_PARTY_NOTICES.md`(모순 문장 정정 + transform 행 신설 + 지식 갈래 행에서 「페르소나·절차」 분리) · `docs/reference/copy-baseline.md`(§3.2 「차용분이 아님」 정정 · §3.3 회수 기록 · **§3.4 transform 명부 신설**) · `docs/BLUEPRINT.md`(⑷ ㉮ 미완 복귀 · §1.3 원장 · §3.3 표) · `docs/RUN-PLAN.md`(판8 회수 기록 · **판3.7 등재** · 판 큐) · `HANDOFF.md`(재개점). **불변** = 제품 번들 3자 · 도구 **186종** · `interactive/server/sap-assets/` 30 · 명부 총계 **170**·잔량 **0**(copy 갈래의 사실) · 대장 수치 · 게이트·CI 배선 · **MIT 전문과 상류 저작권 문구** · **SAP 접속 0회**.

## D-105 · 2026-08-23 · 판9 — 꼬리 49종 재평가 **1회 소진**: **전량 유지 · 표면에서 빼지 않는다** · 「세션이 무겁다」의 과녁은 꼬리가 아니라 **기본 표면 74종의 설명문 밀도**였다

- **맥락**: D-079 ⑧(2026-08-10)이 「꼬리 49종은 계약에 포함하되 **최종 교체 직전 재평가 1회**」를 예약했고, D-083(08-14)이 **짓기 직전** 관문에서 「전량 유지·전부 짓는다」로 답하며 **그 1회를 남겨 두었다**(「그때 묻는 것은 "짓지 말자"가 아니라 **"표면에서 뺄 것인가"**」). 그 자리는 M6이었는데 **판7-b가 교체를 끝내면서 트리거가 지나갔고**, D-097(08-19)이 갈 곳 잃은 항목을 판9로 옮겼다. **판6.3이 판단 재료를 채웠다**(실기 46종 갈림 · 얼린 관측 78 · 인하 62). 이 판은 **전 구간 오프라인**이고 SAP에 접속하지 않았다.
- **결정** (2026-08-23):
  ⓐ **꼬리 49종을 전량 유지한다 — 제품 표면에서 빼지 않는다. D-079 ⑧이 예약한 「1회」는 이 항목으로 소진된다.** 근거 다섯:
    **① 묻는 무게가 달라졌다.** 그 「1회」는 **교체 직전**을 상정했다 — 아직 아무에게도 안 나간 표면을 줄이는 일이었다. 트리거는 2026-08-19에 지나갔고, 지금 빼는 것은 **이미 배포된 제품에서 도구를 없애는 파괴적 변경**이다. 같은 질문이 아니다.
    **② 검증 기준 1과 정면으로 부딪힌다.** 「표면 186 동일 이름·호출 계약」은 교체를 연 관문 넷 중 하나이고 지금도 `smoke-mcp`가 **이름 집합**으로 붙들고 있다. 빼면 교체를 정당화한 근거를 **사후에 스스로 무너뜨린다.**
    **③ 「꼬리」의 근거가 약하다.** 실사용 축은 **소유자 1인 · 머신 1대 · 1개월**의 기록이고 D-079 정직 유보 ⓔ가 이미 그 한계를 적어 두었다. **「호출 0」은 「필요 없다」가 아니라 「이 표본에서 안 쓰였다」**이다. 특히 `Delete*` 25종은 **드물게 쓰이는 것이 정상 상태**인 부류다.
    **④ 저울이 뒤집혔다.** D-083의 관문에서는 **「짓는 공수」**가 저울 한쪽이었으나 지금 그것은 **0**이다(이미 다 지어졌고 계약 시험도 전부 통과). 반대쪽 제거 비용은 실측으로 **제품 `interactive/` 7파일**(안전 훅 `transport-validator.mjs` — 빼면 분기가 죽은 코드가 된다 · 스냅샷 `mcp-surface.json` · 게이트 `smoke-mcp.mjs` · 음성시험 · tool-catalog 3) **+ 엔진 135파일 + D-079 ②를 뒤집는 새 D-결정 + 배포 제품의 breaking change**다.
    **⑤ 실측이 「세션이 무겁다」라는 유일한 찬성 논거를 무너뜨렸다** — 아래 ⓑ.
  ⓑ **「가볍지만 강력하게」(끝그림 ⑤ · 무게의 척도 = 세션 토큰)의 과녁은 꼬리가 아니다 — 실측으로 확인했다.** 번들을 stdio로 띄워 `tools/list` 응답 바이트를 쟀다(**이 머신은 프로파일 활성이라 connected 표면**이다 · 토큰은 바이트÷4 근사):

  | 프리셋 | 도구 | `tools/list` | ≈토큰 | 그중 꼬리 |
  |---|---:|---:|---:|---|
  | `readonly` (**기본값**) | **74** | 54,763 B | ~13.7k | **11종** · 10,351 B (18.9%) |
  | `readonly,high` (`toolSurface: development`) | **186** | 159,627 B | ~39.9k | 49종 · 40,068 B (25.1%) |

  **`Delete*` 25종(16,228 B)은 기본 프리셋에 한 종도 뜨지 않는다** — write 세션에서만 노출되고, 그런 세션은 애초에 write를 하러 연 것이다. 그러므로 **일상 세션에서 꼬리를 전부 빼도 절감은 ~2.6k 토큰**이고, 그 대가가 위 ⓐ④다. **겨눌 곳은 따로 있다** — 기본 표면 74종의 평균 설명문이 **740 B/도구**이고, 상위 10 중 꼬리는 4개뿐이며 나머지는 `GrepPackages`(1,683 B) · `CheckSyntax`(1,547 B) · `GrepObjects` · `ReadFunctionModule` 같은 **실사용 상위 도구**다. **설명문을 다듬는 것이 표면을 깎는 것보다 효과가 크고 파괴적이지 않다.**
  ⓒ **그러므로 「도구 설명문 밀도 축소」를 백로그(`HANDOFF.md` §5-16)에 별개 항목으로 등재한다 — 꼬리 문제와 섞지 않는다.** 둘을 섞으면 **잘못된 해법에 도달한다**: 꼬리를 다 빼도 137종이 남아 세션 무게는 그대로다. 이 항목은 표면을 바꾸지 않으므로 검증 기준 1과 충돌하지 않고, 도구 이름·인자·응답 형태도 건드리지 않는다(설명문만).
  ⓓ **D-079 ②(표면 186종 전량 승계)는 이 판정으로 흔들리지 않는다** — 오히려 재확인된다. D-083 ④가 세운 구분(관문이 묻는 것은 *범위*가 아니다)이 여기서도 그대로다.
  ⓔ **실측 방법을 재현 가능하게 남긴다**: 번들 `interactive/server/server.bundle.cjs`를 `node`로 spawn → `initialize` → `notifications/initialized` → `tools/list` → `result.tools`의 `JSON.stringify` 바이트. `--exposition=<값>`으로 프리셋을 가른다. ⚠ **`development`는 번들이 모르는 값이다** — `launch.cjs`가 `toolSurface: "development"`를 **`readonly,high`로 번역**해 넘긴다(상수 `SURFACE_DEVELOPMENT`). 그것을 모르고 `--exposition=development`를 주면 **도구 0종**이 돌아온다(이 판의 첫 실측이 실제로 그랬고, 유효 값으로 다시 쟀다).
- **대안·기각**: (a) **`Delete*` 25종만 뺀다** — 가장 흔한 절충안이고 write 표면이 16.2k B 가벼워진다. 그러나 **기본 프리셋에는 원래 0종**이라 일상 세션 이득이 **정확히 0**이고, `transport-validator.mjs`의 분류 분기와 권한 정책이 그 이름들을 알고 있어 제거 비용은 그대로 든다. 기각. (b) **표면은 유지하되 꼬리만 감추는 제3의 프리셋을 만든다** — 파괴적이지 않고 세션도 가벼워진다. 그러나 지금 exposition은 **`readonly` / `readonly,high` 두 값뿐**이라 **새 설비**가 필요하고, 그렇게 얻는 것이 일상 세션 기준 **~2.6k 토큰**이다. 기각 — 같은 노력을 ⓒ에 쓰는 편이 낫다. (c) **판단을 다시 미룬다**(실사용 표본이 더 쌓일 때까지) — D-079 ⑧의 「1회」가 **또 열린 채로 남고**, 그 사이 표면은 계속 배포된다. 미룰수록 빼기는 더 파괴적이 된다. 기각 — **이 판정으로 소진한다.** (d) **자산참조만 22종까지 범위를 넓혀 함께 판정한다** — 「표면 재평가」라는 이름은 그것도 담을 수 있다. 그러나 D-079 ⑧이 지목한 것은 **양쪽 증거가 0인 49종**이고, 22종은 **한쪽 증거(자산 참조)가 있다.** 기각 — 예약된 질문의 범위를 넓히지 않는다.
- **정직 유보**: ⓐ **토큰 수치는 근사다** — 바이트÷4이고 실제 토크나이저를 돌리지 않았다. 비교(꼬리 몫의 **비율**)는 그 근사에 영향받지 않지만 절대값은 그렇지 않다. ⓑ **실측은 이 머신의 connected 표면(186/74)이다** — 프로파일이 없는 환경의 inspection-only는 **155/65**이고(스냅샷 `mcp-surface.json`), 그쪽에서는 꼬리 몫이 이 판의 수치와 다르다. **재현할 때 프로파일 상태를 함께 적을 것.** ⓒ **「지식·절차·스킬 `.md`에서 꼬리 도구를 부르는 곳이 0건」은 유지 결정에 불리한 사실이고, 그대로 적는다** — 빼도 절차는 깨지지 않는다. 그럼에도 ⓐ④의 비용이 그 이득을 넘는다고 판단했다. ⓓ **판6.3이 남긴 꼬리 7종의 「증거 대기」는 이 판이 해소하지 않는다** — 그중 둘(`DeleteUnitTest`·`CreateCdsUnitTest`)은 **원리상 못 서는 것**으로 이미 판정돼 있다(D-098 ⓓ). ⓔ **ⓒ의 항목은 등재만 하고 짓지 않았다** — 설명문을 줄이면 도구 선택 정확도가 떨어질 수 있고, 그 균형은 실사용으로만 잰다. **줄이는 것 자체가 품질 위험**이라는 점을 그 판이 먼저 물어야 한다. ⓕ **SAP 접속 0회 · P2 0건 · P4 0건** (전 구간 P0).
- **영향**: **수정** = `docs/BLUEPRINT.md`(§4.7에 실측 표 · M6 ⓒ 항목 소진 표기) · `docs/RUN-PLAN.md`(판9 완료 · 판 큐) · `HANDOFF.md`(재개점 · **§5-16 「도구 설명문 밀도」 신설**). **불변** = 도구 **186종** 이름·인자·응답 형태 · 제품 번들 3자 · `mcp-surface.json` 스냅샷 · tool-catalog · 어댑터 프리셋 · 권한 정책 · 안전 훅 · 게이트·CI 배선 · 대장 수치 · **SAP 접속 0회**.

## D-106 · 2026-08-23 · 회수+판9 독립 리뷰 회수 — **R-FAIL · 차단 2 인정** · §3.4 명부가 미달이었다(42 → **56**) · **장부에서 목적지를 도출하는 방향 자체가 결함이었고, 역방향 스캔을 절차로 세운다**

- **맥락**: D-104(판8 회수)와 D-105(판9)를 커밋한 뒤 독립 리뷰를 돌렸다. 리뷰어는 R1(transform 42 · 38파일 · 1,326행 · §3.4 표 42행의 개별 수치까지) · R2(obsolete·archive 현존 0) · R3(`interactive/LICENSE` 27추가 0삭제) · P2 · P3 · P4를 **전부 재현**했고, D-104의 방향(고지 철회)과 D-105의 판정(꼬리 전량 유지)이 **둘 다 근거가 선다**고 확인했다. 그런데 **차단 2를 냈다.** 둘 다 인정한다. 이 회수도 **전 구간 P0 · SAP 접속 0회**이며 동결 원본은 **읽기 전용 · `private/` 무접촉**이다.
- **결정** (2026-08-23):
  ⓐ **차단 1 인정 — §3.4 명부 42는 미달이었다. 56으로 고친다.** 빠진 것의 핵심은 **절차 12파일**이고, 그중 넷은 상류 문장을 54~65% 이고 있었다(`program-to-spec.md` **90/138 = 65%** · `compare-programs.md` 88/141 = 62% · `analyze-symptom.md` 69/113 = 61% · `analyze-cbo-obj.md` 37/69 = 54%). **원인은 §4 레시피의 목적지 도출이다** — 규칙 `skills/**` → `core/procedures/`에 레시피를 적용하면 `core/procedures/<스킬>/SKILL.md` 꼴이 나오는데 **그런 파일은 존재한 적이 없다.** 이식이 스킬 폴더를 `core/procedures/<스킬>.md` **한 파일로 납작하게** 만들었기 때문이고, 그래서 그 목적지들이 전부 「현존 아님」으로 떨어져 어느 명부에도 오르지 못했다. 같은 결함의 둘째 갈래로 **`targets`가 없는 transform 규칙 10종**의 목적지도 도출된 적이 없다(실증: `adapters/claude/lib/profile-resolve.mjs` 19/66). 함께 드러난 셋째 — **`core/knowledge/abap/conventions/`의 「이식 후 신설된 자체분」 3편 중 둘**(`source-repair-protocol.md` **7/7 = 100%** · `abapgit-roundtrip-rule.md` 11/14 = 79%)**이 동결 원본과 겹친다** — D-087 ①의 그 분류가 사실과 다르다.
  ⓑ **방법을 바꾼다 — §3.4는 이제 「역방향 스캔」으로 만든다.** 장부(`migration-map`)에서 목적지를 도출하는 방향은 **도출 규칙의 결함에 그대로 취약하고**, 위 셋이 정확히 그 결함이었다. 새 방법은 반대로 간다: **레포 파일에서 출발해** 동결 원본의 긴 행(정규화 후 60자 초과) 역인덱스에 조회하고, 원본을 **파일뿐 아니라 상위 디렉터리 2단계까지 묶어** 최선 매칭을 찾는다. **디렉터리 묶음이 핵심이다** — 여러 파일이 한 파일로 납작해진 이식은 파일 단위 비교로는 과소 계상된다(`program-to-spec.md`가 파일 단위로는 36/138 = 26%, 폴더 단위로는 **90/138 = 65%**로 잡힌다). 대상은 **`copy` 명부 170과 server 결부 36을 뺀 나머지**이고, 문턱은 **3행 이상**이다. 결과 **56건**.
  ⓒ **이 방법을 회수·판정 절차에 못박는다** — 게이트로 만들지는 않는다(명부 §1의 「검사 게이트는 만들지 않는다」와 충돌한다). **차용 범위를 판정하거나 고지를 좁히려는 판은 착수 시 역방향 스캔을 1회 돌린다.** 장부 방향만으로 판정하면 장부의 도출 결함을 그대로 물려받는다 — 이 프로젝트에서 **세 번 연속으로 그렇게 걸렸다**(D-102 ⓐ → D-104 ⓒ → 이 항목).
  ⓓ **차단 2 인정 — 배포 고지가 D-104 자신의 결론과 어긋났다.** `THIRD_PARTY_NOTICES.md`가 「**이식 이후** 각각 6·3·3 커밋」이라 적었는데, D-104 ⓕ①이 「6·3·3은 이식 **포함** 총계이고 이식 이후면 5·2·2」로 정하고 「통일한다」고 해 놓고 **그 파일에 오지 않았다.** 그리고 「`core/procedures/` **5**」는 실측 **4**이며 D-104 안에서도 ⓐ는 5, ⓔ는 4로 갈렸다(**4가 맞다**). 같은 오기가 `BLUEPRINT`·`RUN-PLAN` 큐 행에 전파됐다. 셋 다 고친다.
  ⓔ **권고 4건 채택.** ① §3.4의 유보를 **「수치」에서 「파일 집합」으로** 넓힌다 — 위험은 잔존 행 수가 아니라 **목록 자체의 완전성**에 있었다. ② 역방향 스캔을 절차로(= ⓒ). ③ D-105 ⓐ④의 「엔진 135파일」은 제거 **비용**이 아니라 **참조 수**다 — 표면에서 감추는 것과 엔진에서 지우는 것은 다르고 135파일이 전부 편집 대상은 아니다. **판정은 그대로 선다**(기각 (b)가 「감추기」 경로를 따로 값 매겨 기각했다). 문장만 정정한다. ④ **inspection-only 실측치를 병기**한다 — connected 186/74는 실접속 없이 재현되지 않는다(더미 `sap.env` + `MCP_ENV_PATH`로도 안 열린다). 리뷰어 실측 **`readonly` 65종 48,925 B(꼬리 10종 18.7%) · `readonly,high` 155종 130,741 B(꼬리 43종 26.8% · `Delete*` 20종)**를 함께 적어 프로파일 없는 사람도 숫자를 재현할 수 있게 한다. **핵심 주장(「`readonly`에 `Delete*` 0종」·비율 ~19%)은 두 표면에서 모두 성립한다.**
  ⓕ **새로 드러났으나 이 회수가 판정하지 않는 것 — 명시 이월.** 역방향 스캔은 **`copy` 명부에서 이미 재저작 체크가 끝난 파일 128건에서도 겹침을 본다.** 대부분은 D-088 ②의 **「순수 참조표 = 검증 체크(무변경)」**라 100%가 정상이지만(`*/tcodes.md`·`tables.md`), **`spro.md` 85~92% · `enhancements.md` 85% · `conventions/` 12편 12~100%는 재저작 커밋으로 체크된 것들**이다. 표·코드 예시·SAP 사실 문장은 재저작해도 같아질 수 있으므로 **이것만으로 「체크가 틀렸다」고 단정하지 않는다.** 그러나 **확인되지 않은 채로 두지도 않는다** — **판3.7이 착수 시 표본을 떠서 판정**하고, 그 결과가 「체크 기준을 다시 봐야 한다」면 새 D-항목을 낸다. 리뷰어가 권고 5로 지목한 `core/knowledge/modules/SD/enhancements.md`(재저작 커밋 `f57e1d8b`로 체크 · 64/75 = 85%)가 첫 표본이다.
- **대안·기각**: (a) **§3.4에 절차 12만 더하고 방법은 그대로 둔다** — 이번 차단은 닫힌다. 그러나 **도출 결함이 남아** 다음에 또 다른 누락이 나온다(이미 `targets` 없는 규칙 10종·conventions 2편이라는 **두 갈래**가 더 있었다). 기각 — 방법을 바꾼다. (b) **역방향 스캔을 게이트로 만든다** — 상시 확인된다. 그러나 명부 §1이 「진척은 사람의 판단이 세고, 검사 게이트를 만들면 은퇴한 장부와 같은 물건이 된다」로 못박았고, 겹침 수치는 **판정이 아니라 재료**라 자동 판정에 맞지 않는다. 기각 — 절차로 둔다. (c) **문턱을 10%로 올린다**(3행 이상 대신) — 표가 짧아진다. 그러나 `install-sap-assets.md`(11/119 = 9%)처럼 **행 수는 적지 않은데 파일이 커서 비율이 낮은 것**이 떨어져 나간다. 기각 — **3행**으로 둔다. (d) **ⓕ의 128건까지 이번에 판정한다** — 명부의 신뢰가 한 번에 회복된다. 그러나 그것은 **`copy` 갈래 전체의 재검증**이고 판3.1~3.6이 여섯 판에 걸쳐 한 일을 되짚는 규모다. 기각 — 판3.7이 표본부터.
- **정직 유보**: ⓐ **56이 전수라는 보장은 이번에도 없다.** 이 스캔은 **정규화 후 60자 초과 행의 완전 일치**만 본다 — 문장을 쪼개거나 어순을 바꾼 잔존, 60자 이하의 실질 문장, 번역된 문장은 **잡히지 않는다.** 반대로 표 행·정형 문구·코드 관용구는 **과대 계상**된다. **이 표는 판정이 아니라 판3.7의 착수 재료다.** ⓑ **`obsolete`·`archive`는 여전히 목적지 도출로만 확인했다**(현존 0). 역방향 스캔은 그 둘을 따로 가리지 않으므로, 만약 그 분류의 원본이 어딘가 이식돼 있다면 **56 안에 이미 들어와 있다** — 즉 방향이 바뀌어 이 구멍은 자동으로 닫혔다. ⓒ **동결 원본 대조는 `private/`를 제외한다**(안전 규칙). 그 하위에서 온 이식이 있다면 이 방법으로는 영원히 안 보인다. **규칙이 그렇게 정해져 있고 뒤집지 않는다.** ⓓ **D-102 ⓐ의 교훈이 세 번째로 같은 자리에서 걸렸다** — 이번엔 「안 본 범주」가 아니라 **「같은 범주 안의 도출 누락」**이었다. 유보를 넓게 쓰는 것만으로는 부족했고, **방법 자체를 바꾸는 것**이 답이었다. ⓔ **SAP 접속 0회 · P2 0건 · P4 0건.**
- **영향**: **수정** = `docs/reference/copy-baseline.md`(**§3.4 전면 재작성 — 42 → 56 · 도출 방법을 역방향으로** · §3.2 conventions 3편 분류 정정 · §3.3-R 보강) · `interactive/THIRD_PARTY_NOTICES.md`(6·3·3 셈법 · `core/procedures/` 5 → 4 · 42 → 56) · `interactive/LICENSE`(42 → 56) · 루트 `LICENSE`(42 → 56) · `docs/BLUEPRINT.md`(§1.1 ① · §1.3 표 · ⑷ ㉰ · §4.7 실측 병기) · `docs/RUN-PLAN.md`(판 큐 · 판3.7 브리프 범위 · 판9 브리프 실측 병기) · `HANDOFF.md`(재개점 · §5-16). **불변** = 제품 번들 3자 · 도구 **186종** · `sap-assets/` 30 · `copy` 명부 총계 **170**·잔량 **0** · 대장 수치 · 게이트·CI 배선 · **MIT 전문과 상류 저작권 문구** · **SAP 접속 0회**.

## D-107 · 2026-08-23 · 판10 — ⑷ ㉯ **활성 차용 6 소진**: tool-catalog가 등록점 생성물이 됐다(대조 게이트 신설 — 판6.1 이월 폐쇄) · 유틸 2종 골격 재저작 · `bundle-keyring` 처분 = **재저작** · 재저작 검증은 역방향 스캔으로

- **맥락**: 판8(D-103)이 잔존 copy 36을 **동결 30 / 활성 6**으로 갈랐고, 활성 6(`tool-catalog/sc4sap-mcp-tools*.md` 4 + `verify-engine.mjs` + `bundle-keyring.mjs`)의 소진을 판10에 걸었다. 이 판이 그것을 집행했다. **전 구간 P0 · SAP 접속 0회.** 구현은 워커 2(모델 지정 위임 · 병렬)가 했고 판정·검수·통합은 메인이 했다.
- **결정** (2026-08-23):
  ⓐ **`tool-catalog/` 4파일은 이제 기계 생성물이다 — 등록점이 유일한 입력이다.** 생성기 `sapkit-engine/harness/render-tool-catalog.mjs`(신설 · 280줄)가 `dist/src/tools/registry.js`의 `TOOL_REGISTRY` 186종에서 4파일을 만든다. **번들 `tools/list`가 아니라 등록점인 이유**: 실행 표면은 프로파일 유무로 155/186이 갈리지만 등록점은 정적 전량이라 **프로파일 없는 CI에서도 같은 답**이 나온다 — 이것이 「자동 대조 게이트 부재」가 여태 남아 있던 실제 원인이었고, 입력을 바꾸자 게이트가 성립했다. 분류는 전부 이름 규칙(read 3절 · write 7절 · runtime 3절)이고 **행 데이터 2종은 섹션에서 빼고 인덱스에 사유와 함께 남긴다**(구 카탈로그의 제외 정책 계승 — 내용은 같고 문장은 새로). **생성 목록은 구 카탈로그와 diff 0**(read 90 · write 79 · runtime 15)이었다 — 즉 이 전환은 표면을 1종도 움직이지 않았다.
  ⓑ **대조 게이트가 섰다 — 판6.1부터 이월돼 온 「tool-catalog 자동 대조 게이트 부재」 폐쇄.** `gates/catalog.mjs`(신설 · 102줄)가 생성기의 `build()`를 그대로 import해 「커밋된 4파일 == 생성 결과」를 재고, `run-all.mjs`에 등록돼 **엔진 게이트가 5종 → 6종**이 됐다. 음성시험 5종 신설(도구 줄 제거 → FAIL · 이름 변경 → FAIL · 파일 부재 → FAIL · CRLF 사본 → PASS · 현 상태 → PASS) — `test-gates` **43 → 52건**. CI는 `sapkit-engine` 잡이 `npm run gates`·`test-gates`를 이미 돌리므로 **워크플로 수정 0으로 배선**됐다. 손으로 고치면 게이트가 거부한다 — `TOOL-LEDGER.md`와 같은 지위가 됐다.
  ⓒ **`verify-engine.mjs` 골격 재저작 (84 → 90줄 · 한국어 머리주석 포함 실측) + 강화 1건.** 계약(인자 없음 = 대조 exit 0/1 · `--refresh` = 재핀 · `integrity.json` 필드·형식 · `[verify-engine]` 접두어) 불변. **강화**: `VERSION`에 `commit <sha>`가 없으면 FAIL — 옛 판은 `sourceCommit: null`을 만들고 핀도 null이면 `String(null)===String(null)`로 **조용히 통과**했다(대조축 하나가 빈 채 초록). 현행 VERSION에는 commit이 있어 즉시 영향 0. 부수 개선: 어긋난 축을 첫 불일치에서 끊지 않고 **전부 모아 한 번에** 보고.
  ⓓ **`bundle-keyring.mjs` 처분 = 재저작 (277 → 226줄 · 실측).** 판단 근거는 역방향 스캔 **46/51 = 90%** — 셋 중 「존치 확정」은 그 90%를 영구 차용으로 굳히는 것이고, 「정식 의존성 이관」은 keyring 동봉 구조(D-043 계열) 자체를 다시 여는 과잉이다. 계약 = 4모드의 exit 코드 표(기본 populate 0~3 · `--check` 0/1 · `--refresh-integrity` 0/4~6 · `--verify` 0/7~8)와 핀 형식(`schema:1` · npm sha512 + 디스크 sha256 이중 축) 전부 보존. 부수 정정: 에러 힌트의 **낡은 경로**(`node scripts/bundle-keyring.mjs` — 이식 전 위치) 교정.
  ⓔ **재저작 검증 = 역방향 스캔 (D-106 ⓒ 절차의 첫 이행).** 마감 스캔에서 6파일 전부 **겹침 3행 미만**: `verify-engine.mjs` 1/17 · `bundle-keyring.mjs` 1/35 · tool-catalog 4파일 0. 잔여 2행의 정체까지 확인했다 — Node 표준 import 관용구 1(`import { existsSync, … } from 'node:fs'`)과 핀 형식 **계약 문자열** 1(`source:` 필드 값 — 형식을 유지하는 한 같을 수밖에 없다). **차용 산문 잔존 0으로 판정한다.**
  ⓕ **고지를 갱신하되 루트 `LICENSE`의 범위는 좁히지 않는다.** 활성 6은 소진됐으나 **§3.4의 상류 잔존 56이 남아 있으므로** 고지는 여전히 `interactive/` 서브트리 전체에 걸린다(D-104 ⓐ · D-106의 「판정이 설 때까지 넓은 쪽」). 바뀌는 것은 **알려진 내역**이다 — 갚을 것이 「활성 6 + 56」에서 **「56」**으로 줄었다.
- **대안·기각**: (a) **파일명 `sc4sap-mcp-tools*.md`도 함께 개명** — 브랜드 단일화(끝그림 ④)에 다가간다. 그러나 참조자가 **12파일**(역사 설계 문서 포함)이고, `check-runtime-path-rename.mjs`가 점 없는 `sc4sap` 토큰을 **명시적으로 범위 밖**(D-041 소관)으로 두었다. 판10의 목적은 차용 산문 제거이지 개명이 아니다. 기각 — **명시 이월**(끝그림 ④ 소관). (b) **게이트가 생성 로직을 자체 재구현해 이중 검증** — 생성기 버그가 게이트도 속이는 것을 막는다. 그러나 같은 규칙을 두 벌 유지하면 **둘이 어긋날 때 어느 쪽이 정본인지**가 새 문제가 되고, 등록점 → 카탈로그는 순수 변환이라 이중화의 이득이 없다. 기각 — `build()` 단일 정본. (c) **`bundle-keyring.mjs` 존치 확정(동결 재분류)** — 작업이 0이다. 그러나 90% 겹침은 「우리가 떠안은 것」이고(git 이력 3커밋), 동결의 정의(변경 0)에 맞지 않는다. 기각.
- **정직 유보**: ⓐ **독립 새-컨텍스트 리뷰 전이다** — 이 판의 체크는 리뷰 통과 후에 확정된다(§2 정신). 커밋 뒤 리뷰를 돌린다. ⓑ **`bundle-keyring.mjs`는 어떤 게이트·CI·runbook에도 물려 있지 않다**(워커 실측 — 레포 전체 grep에서 자기 참조뿐). 재저작해도 「자동으로 지켜지는가」는 여전히 아무도 재지 않는다 — **손으로 도는 도구**라는 성격 자체는 존치하고, 게이트化는 하지 않는다(populate 모드가 런타임 의존을 다시 쓰므로 CI에 넣을 물건이 아니다). ⓒ **populate 모드는 실행하지 않았다** — 이 머신에 소스(`server/node_modules/@napi-rs`)가 없어 설계대로 exit 1인 상태고, 실행하면 런타임 의존 바이트가 움직인다. 코드 리뷰로만 확인했다. ⓓ **생성기·게이트·재저작본 자체가 새 코드다** — 새 결함을 품었을 수 있고, 그 검증은 음성시험 9종 + 사보타주 실측 + 독립 리뷰가 나눠 진다. ⓔ **SAP 접속 0회 · P2 0건 · P4 0건.**
- **영향**: **신설** = `sapkit-engine/harness/render-tool-catalog.mjs` · `sapkit-engine/gates/catalog.mjs`. **수정** = `sapkit-engine/gates/run-all.mjs`(게이트 6종) · `gates/test-gates.mjs`(43 → 52) · `interactive/server/tool-catalog/` 4파일(**생성물로 전환**) + `README.md`(재작성 71줄) · `interactive/server/verify-engine.mjs`(재저작 90줄) · `interactive/server/bundle-keyring.mjs`(재저작 226줄) · 고지·명부·계획 문서(별도 목록 — 이 커밋). **불변** = 제품 번들 3자(바이트·`VERSION`·`integrity.json`) · `runtime-deps/` 전량 · 도구 **186종**(생성 목록 diff 0) · `sap-assets/` 30 · 대장 수치 · **SAP 접속 0회**.

## D-108 · 2026-08-23 · 판10 독립 리뷰 회수 — **차단 1(2곳) 인정** · 「생성물」 지위를 절차 정본에 전파한다: **`ADDING-A-TOOL`의 한 커밋에 카탈로그 재생성을 편입** · runbook의 「고친다」를 「재생성한다」로

- **맥락**: 판10(D-107 · `54453db5`)의 독립 리뷰가 R-FAIL을 냈다. **엔지니어링은 전부 재현·통과다** — 표면 diff 0(90/79/15) · 사보타주에서 게이트가 행 단위로 짚음 · 강화 1건을 구판과 나란히 실증(같은 입력에서 신판 exit 1 / 구판 조용히 통과) · 재저작 진위(구판 46/51 = 90% → 신판 1/35 · 식별자·제어 흐름 전면 교체) · 수치 전부 실측 일치 · **clean 트리에서 `--rebuild` 재현 빌드까지 일치**. 차단은 코드가 아니라 **문서 계약**이다: 판10이 카탈로그에 부여한 「기계 생성물」 지위(D-107 ⓐ — `TOOL-LEDGER.md`와 같은 지위)가 **절차 정본 2곳에 전파되지 않았다.** 인정한다.
- **결정** (2026-08-23):
  ⓐ **`interactive/server/UPDATE-RUNBOOK.md`의 카탈로그 서술을 고친다 — 이것이 차단의 핵심이다.** 4단계 capability diff가 여전히 「`server/tool-catalog/`…를 함께 **고친다**」라고 지시했다 — 같은 커밋의 CLAUDE.md(「손으로 고치면 게이트가 거부한다」)와 정면으로 어긋나는, **금지된 행위의 능동 지시**다. 「재생성한다」로 바꾸고 올바른 명령(`cd sapkit-engine && npm run build && node harness/render-tool-catalog.mjs`)을 적으며, 「닫는 법」 게이트 목록에 엔진 카탈로그 게이트를 넣는다. 이 파일은 제품 서브트리에 실려 배포된다.
  ⓑ **`sapkit-engine/ADDING-A-TOOL.md`에 카탈로그 재생성을 「한 커밋」에 편입한다** — README를 사실로 끌어내리는 쪽이 아니라 **정본을 README 말대로 만드는 쪽**을 택한다. 이유: 도구를 하나 지으면 등록점이 바뀌고, 등록점이 바뀌면 카탈로그도 바뀌어야 하며, 그것이 같은 커밋에 없으면 **CI가 빨개질 때까지 반쪽 상태**다 — 정확히 그 반쪽 상태를 막으려고 「한 커밋」 규약이 있다(등록점 배선을 편입한 것과 같은 논리). §7(다시 만드는 것) · §9(한 커밋 파일 목록) · §8 주석(`npm run gates` 열거)을 갱신한다. `tool-catalog/README.md:35`의 인용은 이로써 사실이 된다.
  ⓒ **권고 4건 전부 채택.** ① **「tool-catalog 4파일 겹침 0행」은 전환의 효과가 아니다** — 리뷰어가 구판으로 같은 스캔을 돌려 **이미 0**이었음을 보였다(도구 이름 줄은 60자 미만이라 애초에 측정 밖). 실제 delta 증거는 `bundle-keyring.mjs`(46/51 → 1/35) **하나**다. `copy-baseline` §3.3의 「6파일 전부 떨어졌다」 서술에 그 구분을 병기한다 — 다음 판이 「전환이 잔존을 없앴다」로 재인용하지 않게. ② **`interactive/DESIGN.md`의 카탈로그 서술 갱신** — 「`data/` 4파일 이식물 · read 81/write 76」은 두 겹으로 낡았다(수치는 이전부터 · 산출 방식은 이번에). 산출 방식 변경은 설계 변경이므로 DESIGN.md 갱신 사유가 맞다. ③ 게이트 목록 주석 2곳(`offline-gates.yml` 스텝 이름 · `ADDING-A-TOOL.md` 주석)이 6종 중 3종을 빠뜨린다 — 함께 고친다(ⓑ와 같은 파일). ④ **생성 파일에 대한 행 번호 인용은 구조적으로 부서진다** — 도구를 하나 지을 때마다 행이 밀린다. 이후 인용은 행 번호가 아니라 **도구 이름**으로 한다(규칙으로 기록만 — 기존 죽은 인용은 HANDOFF의 명시 이월 범주).
  ⓓ² **부수 정정 2건 — 워커가 발견했고 D-103 ⓕ와 같은 유형(판7.5로 무효화된 서술)이라 함께 담는다.** ① `sapkit-engine/ADDING-A-TOOL.md` §2가 `engine/src/handlers/`·`engine/node_modules/@babamba2`를 **참조 원본으로 지시**하고 있었다 — 그 트리는 판7.5(D-101)에 레포를 떠났으므로 **지금 그대로는 실행 불가**한 절차였다. 채록본 2종의 자리와 「구 소스가 정말 필요하면 `2264f89d`에서 되뜬다」를 적고 절차 자체는 역사 기록으로 남겼다(지금 「안 지음」이 0이라 즉시 수요는 없다). ② `interactive/server/UPDATE-RUNBOOK.md`의 「이력」 인용문이 「`engine/`은 되돌릴 자리로 남아 있고 롤백은 revert 한 번」이라 말하고 있었다 — 현행 두 걸음 롤백으로 정정하고 정본(`HANDOFF.md` 🔙 절)을 가리키게 했다.
  ⓓ **재리뷰는 돌리지 않는다** — D-102 선례(회수 커밋은 재리뷰 없이 닫고 다음 판 리뷰가 자연히 본다)를 따른다. 이 회수는 문서 두 문단 + 권고 반영이고 코드 변경이 없다.
- **대안·기각**: (a) **README:35의 문장을 지워 ADDING-A-TOOL을 그대로 둔다** — 수정이 한 줄이다. 그러나 그러면 「도구 추가 → 카탈로그 낡음」의 반쪽 상태가 **규약 밖**에 남고, CI가 잡을 때까지 아무 문서도 그 일을 시키지 않는다. 기각 — 편입이 맞다(ⓑ). (b) **카탈로그 재생성을 `npm run build`에 훅으로 묶는다** — 잊을 수 없게 된다. 그러나 빌드가 제품 트리(`interactive/`)를 쓰게 되면 **빌드의 부수효과가 레포를 더럽히고**, 게이트와 생성이 한 몸이 돼 「생성물이 낡았다」를 재는 자리가 사라진다. 기각 — 절차 + 게이트 분리 유지.
- **정직 유보**: ⓐ **같은 범주에서 네 번째다** — D-102 ⓐ(문서 드리프트) · D-104(고지 전파) · D-106(셈법 전파) · 이 항목(절차 전파). 이번 것의 새 점은 **「지위 변경」이 전파 대상 문서를 만든다**는 것 — 파일의 성격이 바뀌면(수동 → 생성물) 그 파일을 만지라고 말하는 **모든 절차 문서**가 갱신 대상이 된다. 판10은 CLAUDE.md와 새 README는 챙겼지만 **그 파일을 언급하는 기존 절차 2곳**을 grep하지 않았다. ⓑ **리뷰어의 원복 방식 고지를 확인했다** — 사보타주 시험 후 HEAD 블롭 바이트로 직접 복원했고 최종 `git status` clean · 스테이징 블롭 SHA가 HEAD와 동일함을 스스로 검증해 보고했다. 레포 상태에 이상 없다. ⓒ **SAP 접속 0회 · P2 0건 · P4 0건.**
- **영향**: **수정** = `interactive/server/UPDATE-RUNBOOK.md`(4단계 · 닫는 법) · `sapkit-engine/ADDING-A-TOOL.md`(§7 · §9 · §8 주석) · `docs/reference/copy-baseline.md`(§3.3 병기) · `interactive/DESIGN.md`(카탈로그 행) · `.github/workflows/offline-gates.yml`(스텝 이름 문자열만) · `docs/RUN-PLAN.md`(판10 브리프에 회수 한 줄) · `HANDOFF.md`(재개점 한 줄). **불변** = 코드 전부 · 제품 번들 3자 · 도구 186종 · 게이트 판정 로직 · **SAP 접속 0회**.

## D-109 · 2026-08-23 · 판3.7 배치1 + §3.5 표본 판정 — **표본 2건 「체크 정당(ⓐ)」** · §3.5의 spro 띠 서술은 사실 오류였다(그 띠는 전부 검증 체크) · 진짜 의심 자리(enhancements 서술행 11행)는 **회수 재저작으로 갚았다** · 페르소나 5편 재저작(리뷰 1 FAIL → 두 단어 복원으로 해소) · **26편 공통 문장 부채 등재**

- **맥락**: 판3.7(상류 잔존 56 재저작 — D-106 ⓔ)의 첫 배치다. 병렬 셋으로 돌렸다 — §3.5 표본 판정 재료 수집(read-only) · 페르소나 상위 잔존 5편 재저작 · (재료가 온 뒤) 잔존 서술행 집행. 재저작 본체는 **`b1df26e2`**로 커밋됐고 이 항목이 판정·체크를 기록한다. **전 구간 P0 · SAP 접속 0회** · 동결 원본 대조는 읽기 전용 · `private/` 무접촉.
- **결정** (2026-08-23):
  ⓐ **§3.5 표본 판정 = 체크 정당(ⓐ) — 「재저작 체크가 과대 인정됐다」는 가설을 기각한다.** 첫 표본 `SD/enhancements.md`(재저작 커밋 `f57e1d8b` · 겹침 85%)의 겹침 64행을 전수 분류하니 **표 60 · 헤딩 2 · 명칭 열거 2 · 산문 0**이고, 60자 이하까지 훑어도 산문 잔존 0이며, 동일 표 셀 302개 중 **정동사를 가진 셀이 0개**다(전부 SAP 공식 short text — D-088 ①의 보존 대상 그대로). 재저작 커밋은 파일의 산문 20행 **전량**을 실제로 바꿨다. 높은 겹침은 은폐가 아니라 **§2 계약(「표현·구성만 바꾼다 · 더하는 것도 범위 밖」)의 이행**이다.
  ⓑ **§3.5 본문의 사실 오류를 정정한다 — spro 띠는 의심 자리가 아니었다.** §3.5(D-106 ⓕ)는 「재저작 커밋으로 체크된 것 중에도 높은 겹침: `*/spro.md` 85~92%」라 적었는데, **실측하면 그 띠 13편은 전부 「검증 체크(무변경)」**(D-088 ②가 100%를 정상으로 인정한 범주)다. 재저작 체크 spro는 둘뿐이고 띠 밖이다(`PS` 83% · `common` 0%). §3.5가 정상 범주를 틀린 편에 놓았다.
  ⓒ **진짜 의심 자리는 enhancements의 「명칭 — 성격 규정」 서술행이었고, 회수 재저작으로 갚았다** (`b1df26e2` · 판3.4 회수 `d24e18a4` 선례 — **체크 취소가 아니라 잔존 갚기**). 재저작 커밋이 위아래 산문은 바꾸면서 바이트 동일로 남긴 서술부 **11행**(PP 8 · PM 1 · HCM 1 · FI 1 · QM 0)이다 — 표적은 각 재저작 커밋 ↔ 이식 원본 diff로 **git 확정**했고, 볼드 명칭·기술 식별자·CDS 글로스(식별자를 푸는 명사구)·명칭 대응쌍은 서술이 아니므로 무접촉으로 뒀다.
  ⓓ **페르소나 5편 재저작 — 독립 리뷰 4 PASS · 1 FAIL(해소) · §3.4 체크 5건 기입.** `sap-critic`의 차단 1건은 MAJOR 예외 조항의 `explicitly` 소실(형제 불릿과 비대칭 발생 — 발견 억제 기준의 입증 수준이 낮아지는 자리)이었고 **한 단어 복원**으로 해소, 권고의 `alone` 소실(「직관 **단독** 금지」가 「직관 금지」로 읽힘)도 복원했다. 리뷰는 구판 전행 1:1 매핑 + **상류 원본 대조**(워커는 원본을 읽지 않았다)로 돌았고 잔존이 58/56/39/69/55 → **11/7/2/10/3**으로 내려갔음을 실측했다. 남은 것은 명사구·출력 템플릿·식별자 지배 행·**강도를 지는 축자 지시 소수**(환언하다 눅어지느니 두는 쪽 — 리뷰어도 방어 가능하다고 판정)다.
  ⓔ **26편 공통 문장을 배치 전역 부채로 등재한다** (리뷰 권고 2 채택). `.sapkit/config.json` MUST 문장은 상류 축자(정규화 246자 · 동결 원본에 `.sc4sap/` 경로로 그대로 존재 · 정확 장문형 10편 + 변형 2종)이나, **파일마다 달리 환언하면 제품 문자열이 갈라진다** — ABAP 릴리스 호환이라는 하드 MUST가 26가지 표현을 갖게 된다. **26편 일괄 1회 재저작**으로만 처리하며, 이번 5편의 체크에 그 조건이 달린다. 반면 `<Knowledge_Loading>` 블록은 동결 원본에 **0회** — sapkit 자작 구조물이라 재저작 대상 자체가 아니다(**종결**).
- **대안·기각**: (a) **sap-critic을 재리뷰에 돌린다** — 원칙적이다. 그러나 리뷰어가 「수정은 한 단어 복원」을 해소 조건으로 명시했고, 복원 후 해당 행이 구판과 의미 동일함은 기계 확인(explicitly 계수 3 = 5 − 적법 치환 2)으로 선다. 기각 — 다음 배치 리뷰가 자연히 재확인한다. (b) **잔존 축자 지시 ~8문장(debugger Constraints 등)도 마저 환언한다** — 계수가 더 내려간다. 그러나 그 행들은 **강도를 지는 지시**라 환언 실익보다 눅음 위험이 크고, 리뷰가 실증한 사고 유형이 정확히 그것이다(1차 초고에서 6군데 눅음 → 복원). 기각 — 명부 비고에 성격을 적고 둔다. (c) **공통 문장을 이번 5편에서만 먼저 재저작** — 5편 체크가 깔끔해진다. 그러나 21편과 갈라져 제품 문자열이 쪼개진다. 기각 — 26편 일괄(ⓔ).
- **정직 유보**: ⓐ **표본 2건으로 128건을 일반화하지 않는다** — 특히 판3.4 행(2026-08-17)은 리뷰 근거가 「양방향」 한 줄뿐이고 보존 내역 기재가 없어 **감사 추적이 판3.5보다 얇다.** 표본 1이 그 판3.4 행인데도 깨끗했다는 것은 유리한 신호이지 보장이 아니다. ⓑ **잔존 서술행 11행의 재저작은 이 배치의 독립 리뷰를 거치지 않았다** — 소규모 회수(선례 `d24e18a4`)로 처리했고 다음 배치 리뷰가 본다. ⓒ **환언 수준 잔존은 겹침 수치에 안 잡힌다** — `SD/enhancements.md` §8의 볼드 선두구(36~64자 연속 동일)가 실증이다. 명부가 「볼드 라벨 보존」을 의도된 정책으로 기재해 왔으므로 은폐는 아니나, **그 정책이 §2를 만족하는가는 열린 질문**으로 남긴다. ⓓ **SAP 접속 0회 · P2 0건 · P4 0건.**
- **영향**: **수정**(재저작 본체 = `b1df26e2`) = `interactive/core/personas/` 5파일 · `interactive/core/knowledge/modules/{PP,PM,HCM,FI}/enhancements.md`. **수정**(이 커밋) = `docs/reference/copy-baseline.md`(§3.4 체크 5 + 잔량 51 · §3.5 정정·판정 기록) · `docs/RUN-PLAN.md`(판3.7 진행) · `HANDOFF.md`(재개점). **불변** = frontmatter `source:` 계보 · 페르소나 26 계수(`gen-plugin-manifests --check` 통과) · 제품 번들 3자 · **SAP 접속 0회**.

## D-110 · 2026-08-23 · 판3.7 배치2 — 페르소나 20편 재저작(리뷰 2명 **20/20 PASS**) · 공유 블록 6종 **3차 일괄**로 4갈래 조각을 한 벌 정본으로 · 잔존 명부 **31 / 체크 25** · **페르소나 갈래 소진**

- **맥락**: 배치1(D-109)에 이어 §3.4의 페르소나 나머지 20편을 소진하는 배치다. 실행 구조 = 공통 문장 부채 선커밋(`19484515` — 순서 의존) → 재저작 워커 4 병렬(각 5편) → 독립 리뷰어 2 병렬(각 10편 · 한쪽은 **공유 블록 상류 판별** 겸임) → 3차 일괄+통일 패스 → 본체 커밋 **`03992a7d`**. **전 구간 P0 · SAP 접속 0회** · 동결 원본은 리뷰어만 읽기 전용 접근(`private/` 무접촉).
- **결정** (2026-08-23):
  ⓐ **체크 20건 기입 — 잔량 31 · 체크 25. 페르소나 갈래(26편)가 소진됐다**(`sap-doc-specialist`는 겹침 3행 미만이라 명부 밖 · 자작 확인 3종은 종결). 리뷰 20/20 PASS — 배치1을 차단시킨 유형(한정어 소실·강도 저하)은 20편 전부 0건이었고, 워커 셋은 1차 초안의 회귀(explicit · such as · BAPI/FM 토큰 · 소문자 do not)를 **자기 검증에서 스스로 잡아 복원**했다 — 배치1의 교훈을 프롬프트에 박은 것이 실제로 먹혔다.
  ⓑ **공유 블록 6종을 3차 일괄로 통일했다 — 이 배치가 만든 문제를 이 배치가 닫았다.** 4워커가 병렬로 돌면서 26편 공유 블록이 **4갈래로 조각났다**(무접촉/부분 개작 3종). 리뷰가 그것을 잡았고(R1 권고 ①), 상류 판별(축자 6종 · 자작 3종)을 받아 **새 정본 한 벌로 전부 덮어썼다** — 적용 후 블록별 md5 1종(가변 슬롯 = 모듈 토큰·산업/국가 목록·hcm HR trigger). **병렬 재저작의 규칙이 하나 남는다**: 여러 파일이 공유하는 문자열은 워커에게 나누지 말고 **일괄 패스로만** 다룬다 — 나누는 순간 제품 문자열이 워커 수만큼 갈라진다.
  ⓒ **명부 기입은 수치가 아니라 분류로 한다**(R1 권고 ② 채택). 「ariba 잔존 32」를 수치로만 남기면 다음 판이 같은 질문을 다시 연다 — 「표 15 · 명사구 9 · **축자 산문 0**」이 판정을 보존하는 형태다. §3.4 체크 행 전부에 정체 분류를 병기했다.
  ⓓ **거짓 지칭 정정을 일반화했다** — 「the/that config file」 14곳 → 「that file」. 그 문구가 가리키는 것은 방금 지명된 지식 md이지 `.sapkit/config.json`이 아니다(워커 J의 판단을 리뷰가 검증했고 전 편에 적용). 참조 동사 3중(`Refer to`/`see`/`consult` 84행)은 **`See`** 한 벌로, MANDATORY 행 2중도 한 벌로.
- **대안·기각**: (a) **조각난 개작들을 각 워커 결과로 되돌린 뒤 일괄** — 중간 상태가 깨끗하다. 그러나 일괄이 어차피 전부 덮어쓰므로 되돌리기는 낭비다. 기각. (b) **참조 동사를 HEAD 다수설(`Refer to`)로 통일** — 변경이 최소다. 그러나 그 표기가 정확히 상류 축자라 재저작 취지에 반한다. 기각 — `See`. (c) **bc의 `full`을 그대로 복원** — 원문 충실. 그러나 그 문두가 상류 축자를 되살린다. 기각 — 등가 한정어 `complete`(강도만 복원).
- **정직 유보**: ⓐ **3차 일괄 자체는 이 배치의 독립 리뷰를 거치지 않았다** — 리뷰(20/20 PASS)는 일괄 **전** 상태를 재쟀고, 일괄은 그 리뷰의 판별·권고를 집행한 것이다. 강도 어휘 26편 HEAD 완전 일치·md5 1종·경로 목록 보존은 기계 확인됐으나 **일괄 문장의 품질 자체는 다음 배치 리뷰가 본다.** ⓑ **워커 초안의 회귀 2건을 일괄 워커가 자기 검증에서 잡았다**(소문자 do not 소실 · U+2019 혼입) — 잡혔으니 좋은 신호이지만, **자기 검증이 놓친 같은 유형이 있을 수 있다.** ⓒ **executor의 깨진 문장(BLOCKED 뒤 재전환 지시)은 결함 보존이 맞다** — 원문부터 깨져 있었고 재저작은 내용 보존이 계약이다. 수리는 별건 결정으로 이월. ⓓ **SAP 접속 0회 · P2 0건 · P4 0건.**
- **영향**: **수정**(본체 = `03992a7d`) = `interactive/core/personas/` 20파일 + 공유 블록 보유 편 전체. **수정**(이 커밋) = `docs/reference/copy-baseline.md`(§3.4 체크 20 · 잔량 31) · `docs/RUN-PLAN.md` · `HANDOFF.md`. **불변** = frontmatter `source:` 계보 · 페르소나 26 계수 · 강도 어휘 계수(26편 HEAD 일치) · 제품 번들 3자 · **SAP 접속 0회**.

## D-111 · 2026-08-23 · 판3.7 배치3 — §3.4 잔여 31건 소진 · **명부 56/56 완주** · 리뷰 30/31 PASS(차단 1 = 또 한 단어 — `and`→`or`로 금지가 좁아진 자리) · 코드 재저작은 계약 실증으로

- **맥락**: 배치1(D-109 · 5) · 배치2(D-110 · 20)에 이어 §3.4의 남은 세 갈래 — 절차 16 · 코드 8 · 지식·정책 7 — 를 갈래별 규칙의 워커 4 병렬로 재저작하고 리뷰어 2가 검증했다. 본체 커밋 **`6e3f5837`**. **전 구간 P0 · SAP 접속 0회** · 동결 원본은 리뷰어만 읽기 전용(`private/` 무접촉).
- **결정** (2026-08-23):
  ⓐ **체크 31건 기입 — §3.4 명부 56/56 완주 · 잔량 0.** 리뷰 판정 30 PASS / 1 FAIL — 차단은 `analyze-symptom.md`의 **`without a concrete checklist and evidence` → `or`**: 드모르간으로 「둘 다 없어야 안티패턴」이 되어 **금지가 좁아진** 자리(체크리스트만 내밀면 회피가 허용 범위로 들어온다 — 파일 자신의 Evidence over assumption 원칙과 충돌). **한 단어 복원**으로 해소. 배치1 차단(`explicitly`) · 배치3 차단(`and`) — **차단 두 건이 전부 논리 연산자·한정어 한 단어**였다는 사실이 이 판형의 위험 지형을 정확히 그린다.
  ⓑ **코드 재저작의 완료 정의 = 계약 실증.** md는 계수 대조가 증거지만 코드는 **동작이 증거**다 — 훅 음성시험 74/74·13/13 · extract 2종 오프라인 13케이스 **stdout/stderr/exit 바이트 동일**(리뷰어가 구판을 미러로 복원해 재현) · 파서 전문 대조 457항목 43,553B 동일 · 안전 등가성 정독(47종 도구 집합 diff 0 · namespace 가드 · `$TMP`/`LOCAL` 대소문자 비대칭 보존 — 넓히면 미확인 패키지명에 advisory가 침묵하므로 의도적 동결). **`NEW_DIR` 리터럴 원복 사례를 규칙으로 남긴다**: 음성시험이 소스 리터럴에 주입하는 구조라면 그 리터럴은 계약이다 — 개명하면 시험이 조용히 no-op가 된다(실측 13/14).
  ⓒ **참조표는 재저작하지 않는다 — 문장형 산문만 갚는다** (D-088 ② 준용의 §3.4 집행). `transaction-codes.md` 표 26행 · `diagnostic-flows.md` 진단 스텝 57개는 **바이트 동일**로 보존하고 문장형 산문 1행씩만 재저작했다. 전신문(telegraphic) 스텝 2개도 참조 항목으로 무변경 — 산문화하면 SAP 인과 단언을 건드릴 위험만 있다(리뷰 검증).
  ⓓ **`data-extraction-policy.md`(안전 정본)의 경계 무이동을 리뷰가 항목별로 정독 확인** — deny/warn 우선 규칙 · `acknowledge_risk` 6규칙 · Accept/Reject 키워드 9종 목록 · L1~L4 · 어댑터 P2 매트릭스 전부 불변.
  ⓔ **RA 권고 4건 채택 집행**(`6e3f5837`에 포함): `release` 「Mark out」→「Flag」(제외로 오독 가능) · `install-sap-assets` 「Pick one of three paths」(배타 선택 복원) · `spro-lookup` 「Any procedure」(자매 파일과 병렬) · spro-lookup Help Portal 절의 상류 축자 산문 2행 재저작(이 배치에서 유일하게 안 건드린 산문 절).
- **대안·기각**: (a) **review-checklist §7 하위 블록 24항도 마저 재저작** — 완주 수치가 깨끗해진다. 그러나 밀도 높은 기술 단정문(OOP 8 · Procedural 10 등)은 패러프레이즈 자체가 의미 표류 위험이고 리뷰도 보존 판단을 옹호했다. 기각 — **의도적 보류**로 명부 비고에 명시. (b) **compare-programs 템플릿 펜스 안 예시 산문 12행 재저작** — 잔존이 28 줄어든다. 그러나 예시 간 정합성(ZMMR=MSEG 계열이 §1·§4·§6·§8에 반복)이 깨질 위험 대비 이득이 없다. 기각. (c) **`[SC4SAP …]` 훅 태그 3건 개명** — 모델이 보는 마커라 곧 제품 동작 변경이고, install-hooks 재저작 때의 「브랜드 표기 정리는 별건」 선례를 따른다. 기각 — 별건.
- **정직 유보**: ⓐ **잔존 수치의 계수 방식이 측정자마다 ±수 건 흔들린다**(active-modules 48 vs 64 · extract-customizations 111 vs 109 — 정규화·distinct 처리 차이). 명부에는 리뷰어 실측을 실었고, **수치가 아니라 정체 분류가 판정을 지는 구조**(D-110 ⓒ)라 판정에는 영향이 없다. ⓑ **차단 해소(1단어)와 권고 집행(산문 2행 포함)은 리뷰 후 반영이라 그 자체의 재리뷰는 없다** — 소규모 회수 선례(`d24e18a4`)를 따르고 다음 판 리뷰가 자연히 본다. ⓒ **명부 완주 ≠ 상류 문장 0** — 잔존 총계는 계약행(펜스·표·인용·print-verbatim·식별자·체크박스 규범항)이며, 그것이 계약이라는 판정까지가 이 판의 산출물이다. 역방향 스캔의 한계(D-106 유보 ⓐ — 쪼갠 문장·60자 이하·번역은 안 잡힘)도 그대로 승계된다. ⓓ **별건 등재 3**: `atomic-write.mjs` 레포 내 소비자 0(선존 미사용 — 배선 여부 확인) · `data-access-approval` 파일명 **3자 불일치**(거부 템플릿 `{YYYYMMDD}` · Authorization Override `{YYYYMMDD-HHMM}` · `table_exception.md` 무접미 — 안전 정본이라 별도 판에서 통일) · executor 깨진 문장(D-110 ⓒ 승계). ⓔ **SAP 접속 0회 · P2 0건 · P4 0건.**
- **영향**: **수정**(본체 = `6e3f5837`) = 절차 16 · 코드 8 · 지식·정책 7 = **31파일**. **수정**(이 커밋) = `docs/reference/copy-baseline.md`(§3.4 체크 31 · **잔량 0 · 완주**) · `docs/RUN-PLAN.md` · `HANDOFF.md`. **불변** = 훅 응답 스키마·extract CLI 계약·표 26행·진단 스텝 57 · 승인 경계 · 제품 번들 3자 · **SAP 접속 0회**.

## D-112 · 2026-08-23 · 판11 — ⑷ ㉮ 고지 범위 정합 **성립**: 답은 「좁히기」가 아니라 **「서브트리 유지 + 내역의 정확성」**이었다 · 사다리 ⑷ 완료 · **끝그림 ①~③ 도달 · ④(브랜드)는 미완으로 명시**

- **맥락**: 판3.7 완주(D-111)로 ⑷ ㉮(고지 범위 정합) 재시도가 열렸다. ㉮는 D-103(파일 36으로 좁힘)→D-104(철회)에서 한 번, D-106(42→56 재계수)에서 또 한 번 데인 자리다. 착수 선행인 **역방향 스캔 1회**(D-106 ⓒ)를 마감 실측으로 돌렸다: 겹침 잔존 **40파일 · ~598행**(페르소나 21 · 절차 13 · 지식 3 · 정책 1 · 도구 2), 성격은 배치1~3의 리뷰 4회가 파일별로 판정한 **계약행**(참조표·펜스 템플릿·print-verbatim·사용자 노출 문구·승인 키워드·공유 라벨) — 재저작 전 §3.4 시점의 파일 56 · 페르소나 54~95% 밀도에서 40 · 28~50%로 내려온 값이다.
- **결정** (2026-08-23):
  ⓐ **㉮의 답을 확정한다 — 고지 범위는 `interactive/` 서브트리 전체에 유지하고, 「알려진 내역」을 완주 상태로 갱신한다.** 두 번의 실패가 가리키던 것이 이제 보인다: 상류 저작물로 남는 것은 **파일이 아니라 산재한 계약행**이라 **파일 목록이라는 형태 자체가 틀린 답**이었다. ㉮의 완료 정의(BLUEPRINT — 「고지 4곳이 같은 내역을 말하고 그것이 실제 잔존물과 일치」)는 범위 축소를 요구한 적이 없다 — **내역의 정확성**을 요구했고, 그것이 이제 성립한다: 파일 단위 차용 = `server/sap-assets/` 30(영구 · D-079 ⑥)뿐 · 명부 3개 완주(copy 170/170 · server 결부 판정 · §3.4 56/56) · 잔존 = 산재 계약행 ~600행/40파일. **고지 4곳**(루트 `LICENSE` · `interactive/LICENSE` · `THIRD_PARTY_NOTICES.md` · `interactive/README.md`)을 그 내역으로 갱신했다 — MIT 전문·상류 저작권 문구는 여전히 불변.
  ⓑ **사다리 ⑷를 완료로 판정한다** — ㉮ 정합(이 판) · ㉯ 활성 6 소진(판10) · ㉰ 상류 잔존 56 재저작(판3.7) 셋 다 섰다. **⑷는 「고지 은퇴」가 아니라 「고지가 정직해지는 것」으로 끝난다** — D-103 ⓓ가 재정의한 그대로, 남는 고지 1건은 부채의 표시가 아니라 **SAP 측 자산의 정직한 귀속**이다.
  ⓒ **끝그림 도달을 항목별로 판정한다** — ① 몸통 전부 자작: **도달**(활성 차용분 0 — 개작·유지보수하는 남의 파일이 레포에 없다 · sap-assets 30은 무접촉 동봉 자산) ② 외부는 정식 의존성만: **도달**(레포 내 개작 상류 코드 0) ③ 계보성 고지: **도달**(D-103 재정의 기준 — 범위·내역 일치 · 영구 1건 명시) ④ 브랜드 단일: **미완으로 명시** — `sc4sap-mcp-tools*.md` 파일명(참조자 12) · `[SC4SAP …]` 훅 태그 3건 · keyring 21의 정식 패키지 귀속(끝그림 ② 각주)이 남아 있고, 이것은 저작권이 아니라 **이름**의 문제라 ⑷와 무관하게 별건이다. ⑤ 무게: 상시 원칙. **「포크 0」의 도달 형태 = ①~③ — 2026-08-10 D-079가 착수한 사다리가 여기서 닫힌다.**
  ⓓ **잔존 계약행의 지위를 못박는다** — 그것은 갚을 부채가 아니라 **의도된 보존**이다(재저작하면 제품 동작·데이터 정합이 깨지는 행들 — 배치3 리뷰가 근거를 파일별로 세웠다). 다만 **저작물성이 있을 수 있으므로 고지가 그것을 명시적으로 커버한다** — 그래서 고지가 서브트리 전체에 남는 것이 정확하다.
- **대안·기각**: (a) **「sap-assets 30 + 계약행 보유 40파일」 목록으로 좁힌다** — 세 번째 좁히기 시도다. 계약행 40파일은 **행 단위** 잔존이라 파일을 목록에 올리면 「그 파일이 차용물」이라는 과대 서술이 되고, 다음 재저작·리팩터마다 목록이 낡는다. 기각 — 두 번 데인 자리에서 같은 형태를 반복하지 않는다. (b) **고지를 은퇴시키고 THIRD_PARTY_NOTICES만 남긴다** — sap-assets 30이 통째 상류 저작물인 한 MIT 고지 의무가 남는다(D-067). 기각. (c) **계약행 ~600행도 마저 재저작해 0을 만든다** — 참조표·템플릿·인용문 재저작은 데이터 오염·동작 변경이고(배치3 리뷰 실증) 그 「0」은 D-103이 이미 도달 불가로 판정한 목표의 변형이다. 기각.
- **정직 유보**: ⓐ **이 판정의 독립 리뷰는 이 커밋 뒤에 돈다** — ㉮가 두 번 데인 자리이므로 리뷰 통과 전까지 잠정이다. ⓑ **~598행·40파일은 역방향 스캔의 측정치**이고 그 도구의 한계(60자 이하·쪼갠 문장·번역 미포착 — 과소 / 정형 문구 — 과대)를 그대로 진다. **성격 판정은 스캔이 아니라 리뷰 4회의 파일별 정독**이 근거다. ⓒ **끝그림 ①의 「도달」은 파일 단위 기준**이다 — 행 단위로는 계약행이 남고, 그것을 ⓓ가 의도된 보존으로 판정했다. 이 구분을 흐리면 「전부 자작」이 과대 주장이 된다 — 고지 4곳이 그 구분을 명시한다. ⓓ **판3.1~3.6의 copy 170 체크는 §3.5 표본 2건만 재검증했다**(D-109 ⓐ — 전수 아님). ⓔ **SAP 접속 0회 · P2 0건 · P4 0건.**
- **영향**: **수정** = 루트 `LICENSE` · `interactive/LICENSE`(Scope 절 완주 판) · `interactive/THIRD_PARTY_NOTICES.md`(머리말 + §3.4 행 해소) · `interactive/README.md` · `docs/BLUEPRINT.md`(⑷ ㉮ 완료 · §1.1 ①~④ · §1.3) · `docs/RUN-PLAN.md`(판11) · `HANDOFF.md`. **불변** = MIT 전문·상류 저작권 문구 · `sap-assets/` 30 · 제품 번들 3자 · 게이트·CI · **SAP 접속 0회**.

## D-113 · 2026-08-23 · 판11 독립 리뷰 회수 — **차단 2 인정** · 잔존 총계는 40/~600이 아니라 **`server/` 밖 129파일/~2,200행**이었다(§3.4 갈래만 세고 `copy` 갈래를 뺀 채 전체로 공표) · 「전부 재저작」은 **무변경 검증 27파일에 대해 거짓**

- **맥락**: 판11(D-112 · `010c3efb`)의 독립 리뷰가 R-FAIL을 냈다. 기계 재현은 전부 섰고(마감 스캔 40/603 재현 · 명부 56/56·170/170 · MIT 전문 불변 · 게이트 10/10 + `--rebuild` 바이트 일치) **판정의 방향(서브트리 유지 + 내역의 정확성)도 옳다**고 확인됐다. 무너진 것은 **내역의 완전성**이다 — 두 번 데인 실패(한 갈래를 세지 않음)와 같은 계열의 **세 번째**. 차단 2 전부 인정한다.
- **결정** (2026-08-23):
  ⓐ **차단 ① 인정 — 잔존 총계를 고친다.** 공표한 「~600행/40파일」은 §3.4 도출 절차 4단계가 **설계상 `copy` 명부 170의 목적지를 빼므로** §3.4 갈래만의 값이다. 리뷰어가 같은 스캔·같은 임계값을 `copy` 170 목적지에 돌린 실측(방법 동일성은 D-109 표본 `SD/enhancements.md` 64행의 재현 일치로 검증됨): **재저작 체크분에도 64파일/953행 · 무변경 검증(D-088 ②) 25파일/660행**이 남아, **`server/` 밖 실제 총계 = 129파일/~2,216행** — 공표치의 3.2~3.7배다. **고지가 「장부」로 가리키는 `copy-baseline.md` §3.5 자신이 「128건에서도 겹침을 본다」고 이미 적고 있었다** — 고지와 장부가 어긋난 채 배포될 뻔했다. 고지 4곳의 수치를 **「`server/` 밖 ~130파일/~2,200행 — 그중 §3.4 갈래 40/~600 · `copy` 재저작 체크분 64/~950 · 무변경 참조표 25/~660」**으로 고친다. 성격 판정(계약행·참조표)은 `copy` 갈래에도 들어맞음이 리뷰로 확인됐으므로(`cloud-abap-constraints.md` 40행 전량이 매핑표) **⑷ 완료 판정 자체는 유지된다** — 리뷰어의 결론이기도 하다.
  ⓑ **차단 ② 인정 — 「전부 재저작」 서술을 고친다.** `copy` 명부 226 중 **27파일은 D-088 ②의 「검증 체크(무변경)」** — 바이트 동일 상류 콘텐츠를 문장형 산문 0 확인으로 닫은 것이지 재저작이 아니다. 「every borrowed file … has been re-authored」(루트 LICENSE) · 「Re-authored in full」(interactive/LICENSE) · 「재저작은 끝났고」(README)를 **「re-authored, or — for pure reference tables — verified unchanged (D-088 ②)」** 취지로 고친다. BLUEPRINT §1.3이 세운 규칙(「나머지는 우리 것」이라 적지 않는다)의 정확히 그 방향 위반이었다.
  ⓒ **권고 5건 전부 채택.** ① 「Prose that merely explains is no longer upstream」 완화 — `create-program.md:263` 등 규범 산문 ~7행이 바이트 동일로 실재하고 **§3.4 명부 자신이 「자유산문5」로 적어 둔 것**과 고지가 어긋났다. ② `copy-baseline.md`의 낡은 문장 3곳(「남은 것은 56뿐」류) 마킹. ③ §3.4 비고 합(670) vs 마감 스캔(598~603)의 계통 오차 — 비고는 배치 시점 실측이고 스캔은 마감 실측이라 시점이 다름을 명부에 주석. ④ BLUEPRINT §1.1 ②의 「전부 패키지 매니저로」 문구와 **vendored keyring 21**(레포에 커밋된 채 실림)의 충돌에 각주 — 그리고 **D-112 ⓒ가 keyring을 ④(브랜드 · 「이름의 문제」)로 분류한 것은 오분류였다: 그것은 귀속·의존성 형태 문제로 ② 소관이다.** ⑤ D-111의 「의도적 보류」(review-checklist 체크박스 24 — 미룬 일)를 D-112 ⓓ가 「의도된 보존」으로 흡수하며 성격을 바꾼 것 정정 — **보류는 보류로** 남기고, 고지의 잔존 범주에 「체크박스 규범항」을 추가한다.
  ⓓ **회수 후 경량 재리뷰를 돌린다** — 회수 커밋 무재리뷰 선례(D-102·D-104…)와 달리, 이 판은 **고지 판의 세 번째 FAIL**이고 다음 판(판M2-a)은 코드 판이라 고지를 자연히 보지 않는다. 고지 4곳 + 장부 정합만 겨눈 경량 리뷰 1회.
- **대안·기각**: (a) **㉮ 성립 판정을 철회하고 ⑷를 미완으로 되돌린다** — 보수적이다. 그러나 리뷰가 확인한 것은 「방향 옳음 · 성격 판정 옹호 · 수치 두 개와 문장 두 개가 문제」이고, ㉮의 정의(내역 일치)는 **정정된 내역**으로 성립한다. 기각 — 완료 유지·내역 정정. (b) **`copy` 갈래 잔존 64파일/953행을 재저작 부채로 §3.4에 편입** — 수치가 줄어든다. 그러나 그 잔존의 성격이 §3.4 갈래와 같은 계약행임이 리뷰로 확인됐고, 재저작 체크는 이미 독립 리뷰를 통과한 완료 상태다. 다시 열면 **완료의 정의가 소급 불안정**해진다. 기각 — 고지가 정직하게 세면 된다.
- **정직 유보**: ⓐ **129파일/2,216행은 리뷰어 실측이고 메인이 독립 재재현하지는 않았다** — 방법 동일성(표본 64행 일치)과 §3.5의 선행 기록이 근거다. ⓑ **같은 계열 세 번째**다(D-104 transform 누락 · D-106 도출 누락 · 이번 `copy` 갈래 제외). 역방향 스캔조차 「무엇을 빼고 세는가」가 틀리면 틀린 총계를 낸다 — **총계를 공표할 때는 제외 집합을 문장에 같이 적는 것**을 규칙으로 남긴다. ⓒ **SAP 접속 0회.**
- **영향**: **수정** = 고지 4곳(수치·문장) · `docs/reference/copy-baseline.md`(낡은 문장 3 마킹 · §3.4 비고 시점 주석) · `docs/BLUEPRINT.md`(② 각주 · keyring 분류 정정 반영) · `docs/RUN-PLAN.md`(판11 브리프 회수 절) · `HANDOFF.md`. **불변** = ⑷ 완료 판정 · MIT 전문 · 명부 체크 상태 · 제품 번들 3자 · **SAP 접속 0회**.

## D-114 · 2026-08-23 · 판M2-a 착수 결정 — 기동의 토큰 취득은 **그랜트 성격으로 가른다**: `client_credentials`는 기동 자동 시작 허용 · `authorization_code`는 정지선 유지(사람 개시) — D-091 ⓑ를 뒤집지 않고 **좁힌다**

- **맥락**: 판5(D-091)가 auth 계층(`src/auth/` 6종 · `ConnectionConfig` 4필드 · `AdtClient` Basic/Bearer 분기 · `planServiceKeyConnection`)을 다 지어 놓고 **기동에 잇지 않았다** — 의도된 정지선이다(D-091 ⓑ: 토큰 취득은 UAA로 나가는 실왕복이고 `authorization_code`는 **사람이 브라우저 앞에 있어야** 끝나므로, 기동 한복판에서 말없이 시작하지 않는다). 그래서 `MCP_DESTINATION_TOKEN_PENDING`의 뜻이 「아직 안 받았다」로 좁혀져 있고, destination 프로파일은 inspection-only로 강등된다. RUN-PLAN 판M2-a가 「이 판의 첫 일은 코드가 아니라 결정」으로 못박은 그 결정이다.
- **결정** (2026-08-23):
  ⓐ **정지선의 근거를 그랜트별로 다시 읽는다.** D-091 ⓑ의 근거 문장은 두 갈래였다 — ① 실왕복(네트워크로 나간다) ② `authorization_code`는 사람이 브라우저 앞에 있어야 한다. ②는 **`client_credentials`에 적용되지 않는다** — 그 그랜트는 service key의 clientid/clientsecret만으로 완결되는 서버 간 왕복이고, 사람이 개입할 자리도 브라우저도 없다. ①만으로는 정지선이 성립하지 않는다 — **Basic 인증 기동도 자격증명을 들고 SAP로 실왕복한다**는 점에서 대칭이고, attended 명시성이 금하는 것은 「사람 몫의 상호작용을 기동이 숨기는 것」이지 왕복 자체가 아니다.
  ⓑ **그러므로: `client_credentials` 그랜트는 기동이 자동으로 토큰을 취득해도 된다.** destination/UAA 프로파일이 그 그랜트로 해석되면 기동 경로가 `tokenSource`를 배선해 첫 토큰을 받고, 실패하면 **그 자리에서 읽을 만한 진단으로 끝난다**(fail-closed — D-080의 fail-closed 계보). `authorization_code`는 **정지선 유지** — 기동은 시작하지 않고, 진단이 인가 URL(엔진은 브라우저를 열지 않는다 — 승계 제약 ③)과 다음 걸음을 사람에게 안내한다. `MCP_DESTINATION_TOKEN_PENDING`은 그쪽 그랜트 전용 의미로 좁아진다.
  ⓒ **승계 제약 셋은 그대로다**(D-091 — 뒤집으려면 각각 근거 필요): ① 토큰 무상태(프로세스 메모리 + `exp` 60초 버퍼 · 파일·키체인 안 씀) ② 갱신 실패는 거기서 끝(`UAA_REFRESH_FAILED` · 조용한 전체 재로그인 폴백 없음) ③ 엔진이 브라우저를 열지 않는다.
  ⓓ **진단 품질을 완료 기준에 넣는다** — D-091 정직 유보의 「던짐이 기동 자리에서 읽을 만한 진단으로 보이는지 확인되지 않았다」를 이 판이 닫는다: 오프라인 시험으로 실패 경로들(UAA 미도달·잘못된 비밀·`authorization_code` 프로파일)의 기동 출력을 실제로 확인한다.
- **대안·기각**: (a) **명시 플래그로만 시작**(`--auth-connect`류) — 명시성이 가장 강하다. 그러나 `client_credentials`에는 숨길 사람 몫이 없어 플래그가 지키는 것이 없고, 매 기동의 마찰만 는다(Basic 기동에는 그런 플래그가 없다 — 비대칭). 기각. (b) **전용 도구로만 취득**(기동 불변) — 정지선을 안 건드린다. 그러나 매 세션 도구 호출이 선행돼야 연결이 서는 UX이고, `TOKEN_PENDING`의 「아직 안 받았다」 상태가 상시화된다. 기각 — `authorization_code` 쪽에만 그 모양이 남는다(사람 개시). (c) **둘 다 자동** — `authorization_code`는 사람 없이 완결이 불가능해 자동의 뜻 자체가 없다. 기각.
- **정직 유보**: ⓐ **이 결정은 오프라인 반쪽이다** — 실 UAA 왕복은 BTP 계정(판M2-b · 사용자 결정)이 있어야 하고, 이 판의 증거는 전부 오프라인 시험이다. M-표 M2 승격 기준 ⓐ(실접속)는 이 판이 채우지 않는다. ⓑ **D-091 ⓑ를 좁힌 해석이 원 결정자의 의도와 같은지는 원문 해석이다** — 원문이 그랜트를 구분하지 않고 정지선을 그었다면 이 항목이 그것을 **명시적으로 개정**하는 것이고, 그래서 D-결정으로 남긴다. ⓒ **SAP 접속 0회 예정**(전 구간 P0).
- **영향**: 이 항목 자체는 결정 기록이다. 구현(기동 배선 · 진단 정리 · 오프라인 시험)은 판M2-a 본체가 하며 `sapkit-engine/src/server/startup.ts`·`src/auth/`·`src/profile/` 계열과 그 시험이 움직인다. **불변** = Basic 경로(회귀 0이 완료 기준) · 도구 186종 · 제품 번들(재번들은 검증 후) · unattended=sealed.

## D-115 · 2026-08-23 · 판M2-b 실측 — **`client_credentials`로는 ABAP ADT에 닿을 수 없다**(401 · 사용자 신원 없음) · `authorization_code` 사용자 토큰은 **ADT를 전면 개방**(200) · 그러므로 M2를 막는 것은 **배선이 아니라 정지선 하나**로 좁혀졌다 · **결함 1: `MCP_DESTINATION_CONNECTED`가 과대 주장**

- **맥락**: 사용자가 BTP trial 계정을 개설하고 ABAP 인스턴스 service key(systemid `TRL` · us10 · `credential-type: binding-secret`)를 발급했다. 판M2-a(D-114)가 배선한 `client_credentials` 자동 취득이 **실제로 SAP에 닿는가**를 처음으로 실기동으로 재는 판이다. 착수 기준선 **33/33 exit 0**(제품 게이트 10 · 음성시험 9 · `sapkit-engine` 10 · `sapkit-cli` 4 — `--rebuild`는 마감에서).
- **실측** (전부 이 판의 기계 근거 · 제품 번들 `interactive/server/server.bundle.cjs` 1.1.0으로 기동):
  - **Run A — 선언 없는 키**: `MCP_DESTINATION_TOKEN_PENDING` · `connection=none` · 도구 155종 · **실 네트워크 왕복 0회**. 진단이 키 경로·인가 엔드포인트·다음 걸음(`granttype` 추가)을 모두 말한다 — **D-114 ⓓ(진단 품질)가 실기동에서 확인됐다.**
  - **Run B — `client_credentials` 선언 키**: `MCP_DESTINATION_TOKEN_REQUIRED` → **`MCP_DESTINATION_CONNECTED`** · `connection=yes` · Bearer 수립. **실 UAA 왕복 1회 성공** — D-114 ⓑ의 자동 취득이 설계대로 돈다.
  - **그러나 SAP에는 닿지 않았다**: `GetSystemInfo` → `{"supported":false}`. 엔진 밖 독립 HTTP 프로브로 갈랐다 — UAA 토큰 발급은 **200**이지만 그 토큰에 **`user_name`이 없고**(scope는 `uaa.resource` 1종뿐), ADT 4경로(`/sap/bc/adt/discovery` · `core/http/systeminformation` · `repository/informationsystem/objecttypes` · `compatibility/graph`)가 **전부 401** · `sap-authenticated: false` · `www-authenticate: Basic realm="SAP NetWeaver Application Server [TRL/100][alias]"`. **Bearer를 실어 보내나 안 보내나 응답이 동일하다** — 신원 없는 토큰을 ABAP이 매핑하지 못해 익명과 같이 취급한다. 시스템 자체는 살아 있다(`sap-system: TRL` · `sap-server: true`).
  - **`authorization_code`는 열린다**(사람 브라우저 로그인 1회 · 엔진 밖 프로브): 토큰 교환 **200** · `user_name` **있음** · `refresh_token` **발급** · ADT 3경로 **전부 200** · `sap-authenticated: true` · `{"systemID":"TRL","client":"100","language":"EN"}`. **redirect_uri는 `http://localhost:8080/callback`이 등록돼 있다**(8123은 콜백 미도달 — XSUAA 화이트리스트).
- **결정** (2026-08-23):
  ⓐ **M-표 M2를 승격하지 않는다.** `짓기 완료` 기준 ⓐ는 **실접속**이고, 이 판이 세운 실접속은 **엔진 기동이 아니라 프로브**가 세웠다. 엔진 기동으로 선 것은 **토큰 취득까지**다. 「ADT가 열리는 것을 봤다」를 「엔진이 붙었다」로 읽지 않는다.
  ⓑ **막고 있는 것을 정지선 하나로 좁힌다.** D-114 ⓑ의 배선에는 결함이 없다 — 그 통로가 여는 그랜트로는 **ABAP ADT가 원리적으로 열리지 않는다**(사용자 신원을 요구하므로). 그러므로 M2는 **`authorization_code` 배선 없이는 서지 않으며**, 그것은 D-091 ⓑ 정지선이 유일하게 막고 있는 것이다. **엔진에는 사용자 토큰을 받을 입구가 아예 없다**(실측: 프로파일 계층이 읽는 환경변수에 JWT 계열 0 · `authType:'jwt'` 접속을 만드는 곳은 `connectDestination.ts` 하나뿐) — 그래서 우회로 M2를 세울 수도 없다.
  ⓒ **D-114의 기본값 판단이 경험적으로 확증됐다.** 「선언 없는 키 = `authorization_code`」는 넘겨짚기를 막으려는 보수적 기본값이었는데, **이 키에 대해 실제로 참이었다**. `client_credentials`로 넘겨짚었다면 사용자는 `CONNECTED`를 보고도 모든 도구가 실패하는 상태를 만났을 것이다.
  ⓓ **결함 1건 인정 — `MCP_DESTINATION_CONNECTED`를 고친다.** 그 진단은 「the connection stands as Bearer on <url>」이라 단언하고 이어서 「tier=UNKNOWN이라 **write와 실행이** 거부된다」고만 말해, **read는 되는 상태**로 읽힌다. 실측에서 그 문구를 낸 바로 그 접속이 ADT 전 경로 401이었다. 토큰 취득은 **접속 성립이 아니다** — 대상 시스템이 그 토큰을 받는지는 첫 요청이 말한다. 문구를 그 사실에 맞게 고친다(동작 불변 · 문구 계층).
  ⓔ **다음 판을 판M2-c로 세운다** — `authorization_code` 기동 배선. 정지선(D-091 ⓑ → D-114 ⓑ가 좁힌 그것)을 **그 판의 착수 결정으로 다시 연다**. 이 판은 그 재검토의 **근거를 실측으로 만들었지 결정을 대신하지 않는다.**
- **대안·기각**: (a) **이 판 안에서 `authorization_code`를 배선해 M2를 세운다** — 가장 빠르다. 그러나 루프백 바인딩·포트 선택(8080이 등록돼 있다는 사실 자체가 설계 입력이다)·attended 한정·토큰 수명·`refresh_token` 취급이 전부 설계 판단이고, 무엇보다 **정지선을 뒤집는 것은 새 D-결정 사안**이다. 판M2-b의 브리프는 「실접속 확인」이지 「새 인증 통로 개설」이 아니다. 기각 — 판을 가른다. (b) **통신 사용자(Communication User) Basic 통로로 우회한다** — 엔진의 기존 Basic 경로를 그대로 쓰므로 새 배선이 0이고 401 챌린지가 실제로 Basic을 제안한다. 그러나 ABAP Environment에서 ADT 전 표면이 통신 사용자로 열리는지는 **확인되지 않았고**, 사용자에게 Fiori 설정 작업을 지우며, 무엇보다 **`--mcp` 통로가 존재하는 이유(service key로 BTP에 붙는다)를 비켜간다.** 보류 — 판M2-c가 막히면 그때 잰다. (c) **`MCP_DESTINATION_CONNECTED`에서 기동이 ADT를 한 번 왕복해 확인한다** — 진단이 정직해진다. 그러나 매 기동에 네트워크 왕복 1회가 붙고, 실패 시 처리(무접속 강등? 그대로?)가 새 설계 판단이다. 기각 — 이 판은 **문구만** 고친다.
- **정직 유보**: ⓐ **`authorization_code`가 엔진에서도 통한다는 보장은 아니다** — 프로브가 확인한 것은 「사용자 토큰이면 ADT가 200을 낸다」이고, 엔진의 `AdtClient`가 그 토큰으로 실제 도구를 돌리는 것은 판M2-c가 잰다. ⓑ **redirect_uri 화이트리스트의 전체 내용을 모른다** — 8080이 되고 8123이 안 된다는 두 점만 실측했다. 판M2-c가 포트를 고를 때 이 불확실성을 진다. ⓒ **`client_credentials` 토큰이 다른 BTP 서비스(비-ADT)에는 유효할 수 있다** — 이 판정은 **ABAP ADT 표면에 한정**이다. ⓓ **결함 ⓓ의 수정은 문구뿐이므로 「접속이 실제로 서는가」를 기계로 재지 않는다** — 그 자리는 여전히 비어 있고, (c)를 기각한 대가다. ⓔ **SAP 접속: P1 read만**(ADT 메타데이터 · 시스템 정보). **P2 0건 · P3 0건 · P4 0건.**
- **영향**: **수정** = `sapkit-engine/src/server/connectDestination.ts`(성공 진단 문구) + 그 시험 · 버전 범프 · 재번들 · `docs/RUN-PLAN.md`(판M2-b 마감 · 판M2-c 신설) · `HANDOFF.md`. **불변** = 도구 186종 · Basic 경로 · 기동 동작(문구 외) · `authorization_code` 정지선(판M2-c가 연다) · unattended=sealed.

## D-116 · 2026-08-23 · 판M2-b 독립 리뷰 회수 — **차단 2 인정**(장부 append-only 위반 · 계획 정본이 아직 판M2-b를 「실접속 판」으로 가리킴) · 「입구가 아예 없다」는 **덜 말했다**(기구는 있고 없는 것은 진입점) · 콜백은 **포트만이 아니라 호스트도 설계 입력**

- **맥락**: 판M2-b(D-115 · `6823129a`+`7e275c7e`+`0eea19f1`)의 독립 새-컨텍스트 리뷰가 **R-FAIL**을 냈다. **코드 쪽은 옹호됐다** — 리뷰어가 `src`를 복제해 문구를 옛 것으로 되돌리는 **돌연변이 시험**을 돌렸고 **정확히 신설 시험 1건만 FAIL · 나머지 18건 PASS**로, 「문구만 고쳤다」와 「시험이 회귀를 잡는다」가 한 번에 증명됐다. 게이트도 전량 재현됐다(제품 9+음성 9 · `--target=engine` 2 · **재현 빌드 바이트 일치** · jest 4,225 · 엔진 8종 · cli 4). **비밀정보 0 · P2/P3/P4 흔적 0**도 확인됐다. 무너진 것은 **문서 계약과 장부 규약**이다.
- **결정** (2026-08-23):
  ⓐ **차단 ① 인정 — `DIVERGENCES.md` append-only 위반을 되돌린다.** 판M2-b가 D15 **3차 갱신 표**의 「남은 것」 칸을 고쳤는데, **그 표를 여는 문장이 「위 D15 본문도, 1차·2차 갱신 표도 고치지 않는다. 이 장부는 append로만 자란다」**였다. 선례도 둘 있다(2차가 1차 표를 고치는 대신 새 절을 붙였고, 판7-b 회수도 D6 본문 대신 새 절을 붙였다). 게다가 그 편집은 **판M2-a의 기록이 판M2-a가 알지 못했던 사실을 말하게** 만들었다. 원문으로 되돌리고 **「D15 4차」 절을 append**한다. — **함께 정정**: 판M2-b가 「엔진에는 사용자 토큰을 받을 **입구가 아예 없다**」고 적은 것은 **덜 말한 것**이다. 참인 부분은 「**운영자가 건네줄** 입구가 없다」이고(프로파일 env에 JWT 계열 0 · `authType:'jwt'` 생성점은 `connectDestination.ts` 하나 — 리뷰어가 직접 확인), **기구는 이미 지어져 있다**: `src/auth/callback.ts`의 `startCallbackServer`·`acquireByAuthorizationCode`, `src/auth/uaa.ts`의 `exchangeCode`·`refresh`·`authorizeUrl`, 그리고 `src/auth/__tests__/callback.test.ts`. **없는 것은 기동이 그것을 부르는 진입점이다.** 이 과장은 판M2-c를 실제보다 크게 보이게 하고 **이미 있는 것을 다시 짓게 만들 위험**을 만든다.
  ⓑ **차단 ② 인정 — `docs/BLUEPRINT.md`의 M2 행을 갱신한다.** 그 행이 여전히 **「실접속은 판M2-b」**라고 적고 있었다. 단순 낡음이 아니다 — **이 판이 가장 애써 막으려는 오독을 계획 정본이 만든다**: BLUEPRINT만 읽는 다음 세션은 「실접속 = 판M2-b」 → RUN-PLAN에서 **완료** 확인 → M2가 섰다고 읽는다. 각주 ¹에 판마다 붙여 온 `⚠ 갱신` 블록의 선례대로 **판M2-b 블록을 추가**하고 M2 행을 판M2-c로 옮긴다. — **함께 정정**: D-115 머리말의 **「`authorization_code` 사용자 토큰은 ADT를 전면 개방」**은 본문보다 세다. 본문·RUN-PLAN·HANDOFF는 전부 **「3경로 200」**이라 적고 401 쪽은 **4경로**였다 — `compatibility/graph`를 `authorization_code`로는 **안 쟀다**. 3 대 4의 비대칭이 어디에도 없었다. **「잰 3경로 200」**이 정확한 서술이다.
  ⓒ **권고 1을 채택하고 판M2-c의 설계 입력으로 못박는다 — 콜백은 포트만이 아니라 호스트도다.** 실측 화이트리스트는 **`http://localhost:8080/callback`**을 받았는데 이 엔진의 `src/auth/callback.ts`는 `DEFAULT_CALLBACK_HOST = '127.0.0.1'`이라 기본 조립 결과가 **`http://127.0.0.1:8080/callback`**이다. **XSUAA는 문자열·패턴으로 대조하므로 `127.0.0.1 ≠ localhost`이고, 포트만 맞추면 여전히 실패한다.** 경로는 `DEFAULT_CALLBACK_PATH = '/callback'`으로 이미 일치한다. D-115가 **포트만** 적은 것이 이 판의 가장 실질적인 누락이었다.
  ⓓ **권고 9를 채택한다 — 측정의 재현 수단을 남긴다.** 이 판의 산출물은 코드가 아니라 **측정**인데 401/200·헤더·`user_name` 유무·`refresh_token`·화이트리스트가 **전부 산문으로만** 남아, 판M2-c가 실패해도 그 숫자를 다시 뜰 방법이 없었다. **attended 전용 프로브** `sapkit-engine/harness/probe-destination.mjs`(**게이트 아님** — `record-attended.mjs`와 같은 지위 · P1 read만 · 비밀 무출력)와 **채록본** `docs/reference/audits/2026-08-23-btp-abap-trial-grant-probe.md`를 남긴다.
  ⓔ **권고 4는 판M2-c로 넘긴다 — 이름은 그때 옮긴다.** `MCP_DESTINATION_CONNECTED`의 본문이 **다섯 문장을 자기 이름을 취소하는 데** 쓴다. 지금 두는 근거는 있다(그 코드가 이름 붙이는 상태 변화는 실재하고, Basic 기동도 첫 요청 전까지는 똑같이 미검증이며, 1.1.0으로 이미 나간 이름을 D-114·DIVERGENCES·VERSION이 인용한다). **그럼에도 옮겨야 한다** — 판M2-c가 **진짜로 붙은 상태**를 만들 텐데 그때 쓸 이름이 남아 있지 않고, 두 상태가 같은 접두어를 쓰면 이번 회수가 되돌아온다. 그 판이 `MCP_DESTINATION_TOKEN_ACQUIRED`류로 옮기고 **`CONNECTED`를 실접속 자리에 예약**한다.
  ⓕ **권고 5·6·7·8 채택**(전부 이 회수에서 처리) — 시험 단언 강화(`toContain('401')`은 세 글자라 충돌하기 쉽고, 옛 문구의 **정확한 철자**에만 거는 부정 단언은 「stands as a Bearer」류로 조용히 통과한다 → `'answer 401 on every path'` + `/connection stands/`) · 낡은 `1.1.0` 2건(`CLAUDE.md` 게이트 주석 · `HANDOFF.md` 레포 트리 주석 — **둘 다 직전 판이 갱신했던 자리**) · HANDOFF 재개점 blockquote가 `>` 없는 빈 줄로 끊긴 것 · **두 「33/33」의 구성이 달랐던 것**(착수 33 = 제품 10+음성 9+엔진 10+cli 4 · 마감은 cli 4가 빠진 셈이라 우연히 합이 같았다 → 마감을 **37/37**로 다시 세고 구성을 병기).
- **대안·기각**: (a) **차단 ①에서 「남은 것」 칸은 미래 칸이라 예외로 본다** — 절 제목이 `상태 갱신 (append)`이고 표 자체가 **판별 스냅샷**(1차·2차·3차가 각각 전체 표를 새로 적는다)이라 예외가 성립하지 않는다. 기각. (b) **차단 ②를 판M2-c 착수 시 갱신으로 미룬다** — 그 사이 BLUEPRINT만 읽는 세션이 M2를 섰다고 읽는다. 이 판이 만든 오독 위험을 이 판이 진다. 기각. (c) **ⓔ를 이번에 처리한다**(이름 즉시 개명) — 정직해지는 것은 맞으나 「이 판은 문구만 고친다」는 D-115 ⓓ 결정과 어긋나고, 이름 이동은 인용처(D-114·DIVERGENCES·VERSION) 파급이 있어 **회수의 범위를 넘는다**. 기각 — 판M2-c로.
- **정직 유보**: ⓐ **리뷰어는 SAP 측 실측을 재현하지 못했다** — 401/200·헤더·`user_name`·`refresh_token`·`{"systemID":"TRL",…}`·화이트리스트 전부 **판의 보고에만 근거**한다(리뷰어는 SAP에 접속하지 않았고, 그때는 레포에 기계 흔적이 없었다). ⓓ가 그 재현 수단을 남기지만 **이 판의 숫자 자체는 여전히 한 번의 측정**이다. ⓑ **화이트리스트의 전체 내용은 모른다** — 두 점(8080 O · 8123 X)만 실측했고 `127.0.0.1` 갈래는 **코드 기본값과 실측치의 대조**이지 화이트리스트 실측이 아니다. ⓒ **Run A/B의 실기동 관측치**(155종 · `connection=none` · 왕복 0 · 실 UAA 왕복 1회)도 리뷰어가 재현하지 않았다(목 기반 단위시험이 같은 갈래를 덮는 것까지만 확인). ⓓ **세 커밋은 push되지 않았고 CI가 그 SHA에서 돌지 않았다.** ⓔ **회수 자체의 재리뷰는 돌리지 않는다** — 차단 2가 문서·장부이고 기계 재현은 이미 전량 섰다. 다만 **판M2-c가 이 파일들을 자연히 다시 연다.** ⓕ **SAP 접속 0회**(회수는 전 구간 P0).
- **영향**: **수정** = `sapkit-engine/harness/DIVERGENCES.md`(3차 표 원복 + **4차 절 append**) · `docs/BLUEPRINT.md`(M2 행 · 각주 ¹ 블록) · `sapkit-engine/src/server/__tests__/connectDestination.test.ts`(단언 2) · `docs/RUN-PLAN.md`(판M2-b 마감 정정 · 판M2-c 브리프에 ⓒⓔ 편입) · `HANDOFF.md` · `CLAUDE.md`(1.1.0→1.1.1). **신설** = `sapkit-engine/harness/probe-destination.mjs` · `docs/reference/audits/2026-08-23-btp-abap-trial-grant-probe.md`. **불변** = D-115의 판정(M2 미승격 · 정지선이 유일한 장애물) · 제품 동작 · 번들 바이트 이전의 소스 판정 · **SAP 접속 0회**.

## D-117 · 2026-08-23 · 판M2-c 착수 결정 — `authorization_code` 정지선을 **명시 옵트인 플래그로 연다**(`--auth-interactive`) · 기동이 기다리되 **부르지 않으면 오늘 그대로** · 도구는 새로 짓지 않는다 · 콜백 주소는 **`localhost:8080` 기본**(실측 화이트리스트)

- **맥락**: 판M2-b(D-115)가 실측으로 세운 것 — `client_credentials` 토큰은 `user_name`이 없어 ABAP ADT가 401을 내고, `authorization_code` 사용자 토큰이라야 열린다(잰 3경로 200). 그러므로 M2 `짓기 완료` 기준 ⓐ에 도달하는 경로는 그 그랜트 하나이고, **막고 있는 것은 D-091 ⓑ → D-114 ⓑ가 좁힌 정지선**이다. 착수 실사(이 판 · 읽기 전용)가 확인한 것: **기구는 전부 지어져 있고 export까지 돼 있다** — `startCallbackServer`·`acquireByAuthorizationCode`(`src/auth/callback.ts`) · `authorizeUrl`·`exchangeCode`·`refresh`(`src/auth/uaa.ts`) · **`TokenSource`의 `acquire` 훅**(`tokenSource.ts:44` — 주석이 「갱신 실패의 폴백으로는 쓰이지 않는다」고 적어 둔 바로 그 자리) · auth 시험 **85건**(실 네트워크 0). **없는 것은 기동이 그것을 부르는 진입점 하나다.**
- **결정** (2026-08-23):
  ⓐ **정지선을 열되, 여는 열쇠는 명시 옵트인 플래그 `--auth-interactive`다.** 그 플래그가 없으면 `authorization_code` destination은 **오늘과 한 글자도 다르지 않다**(`MCP_DESTINATION_TOKEN_PENDING` · 무접속 기동 · 네트워크 왕복 0). 플래그가 있을 때만 기동이 콜백을 열고 인가 URL을 stderr로 건네고 **사람을 기다린다**. — **D-114 ⓐ가 기각한 논리가 여기서 뒤집힌다**: 그때 「명시 플래그」(대안 a)를 기각한 근거는 **「`client_credentials`에는 숨길 사람 몫이 없어 플래그가 지키는 것이 없다」**였다. `authorization_code`에는 **사람 몫이 존재**하므로 플래그가 실제로 무언가를 지킨다 — 그 비대칭은 D-114가 스스로 적어 둔 것이고, 이 항목은 그것을 뒤집는 것이 아니라 **그 문장을 그대로 적용**한 것이다.
  ⓑ **기동이 기다리는 것은 허용된다 — 「브라우저를 열지 않는다」는 창을 띄우지 말라는 뜻이지 기다리지 말라는 뜻이 아니다.** 실사 근거: `callback.ts:19-21`(「브라우저를 열지 않는다. 인가 URL은 호출부에 건네고 끝이다 … 사람이 무엇을 승인하는지 모른 채 창이 뜬다」) · `openAuthorizeUrl` 주석 `callback.ts:236-240`(「붙여넣기용으로 찍든 브라우저를 열든 **호출부가 정한다** — 이 계층은 창을 띄우지 않는다」) · `uaa.ts:5-6`. 승계 제약 ③은 **지켜진다**: 이 판도 브라우저를 여는 호출을 넣지 않는다(레포 전량 grep 히트 0 — 실사 ⓔ). URL은 **stderr**로 간다(stdout은 프로토콜 채널).
  ⓒ **도구를 새로 짓지 않는다.** 「전용 도구로 사람이 개시」(D-114가 `authorization_code` 몫으로 예고한 모양)가 UX로는 더 낫지만, 이 레포에서는 **구조적 대가가 크다**: `harness/build-plan.mjs`가 **되뜰 수 없는 채록본** `old-surface/m1-tools.json`의 `tools`를 **186종의 정본**으로 삼고(`build-plan.mjs:20`·`:77`·`:179`) 대장이 그 계획에서 생성되므로, **채록본에 없는 187번째 도구**는 그 기계에 존재하지 않는 개념이다. 그것을 만들려면 「구 엔진에 없던 도구」라는 범주를 계획·대장에 새로 세워야 하고, 그것은 이 판의 목표(M2 실접속)와 무관한 별개 설계다. **플래그 경로는 도구 표면을 한 종도 건드리지 않는다**(실사 ⓖ: 노출은 `sets × systemType`의 함수이고 접속 유무는 노출 축이 아니다 — `--mcp`는 cloud 축이라 토큰을 받든 못 받든 155에 머문다).
  ⓓ **진입점은 `connectDestination.ts`의 갈래 하나로 단다**(실사 ⓓ의 ㉠). 배선점이 이미 하나뿐이고(`bootstrap.ts:88`), 접속 조립(`:104-121`)·`replace()`·요약 줄 재작성을 **그대로 재사용**한다. 대가는 그 파일 머리말 3곳의 개정이고, 그것은 정직한 비용이다 — 「이 갈래는 이 모듈에 오지 않는다」가 더는 참이 아니게 되므로. 사람-이음매(`openAuthorizeUrl`·콜백 주소·시한)는 `DestinationConnectOptions`를 넓혀 **시험이 주입**할 수 있게 한다.
  ⓔ **콜백 주소의 기본값은 `localhost:8080`이고 노브를 연다.** D-115 실측: XSUAA 화이트리스트가 받은 것은 **`http://localhost:8080/callback`**이고 `:8123`은 콜백이 오지 않았다. 그런데 auth 계층의 `DEFAULT_CALLBACK_HOST`는 **`127.0.0.1`**(`callback.ts:34`)이라 기본 조립이 `http://127.0.0.1:8080/callback`이 된다 — **문자열이 다르면 XSUAA가 거부하므로 포트만 맞추면 실패한다**(D-116 ⓒ). **auth 계층의 상수는 건드리지 않는다**(그 계층의 바인딩 기본값이고 시험 2곳이 글자로 잰다). 기동 계층이 **자기 기본값 `localhost`를 명시적으로 넘긴다.** 노브 이름은 **`--callback-host`·`--callback-port`** — `--host`/`--port`는 HTTP/SSE 전송이 이미 쓴다(`transport/config.ts:9-11`).
  ⓕ **갱신은 이 판의 범위가 아니다.** `refresh_token`이 발급되고 재료도 다 있지만(`TokenSet.refreshToken`·`UaaClient.refresh`·`TokenSource`의 갱신 갈래·`AdtClient.setBearerToken`), **「누가 언제 갈아 끼우는가」**는 별개 설계다. D-114 ⓒ②(갱신 실패는 거기서 끝)가 그대로 선다.
  ⓖ **진단 어휘를 정리한다**(D-116 ⓔ 집행) — `MCP_DESTINATION_CONNECTED` → **`MCP_DESTINATION_TOKEN_ACQUIRED`**로 옮기고, **`CONNECTED`는 「대상이 그 토큰을 실제로 받는 것을 확인한 자리」에 예약한다.** 이 판은 그 확인을 하지 않으므로 **`CONNECTED`를 방출하지 않는다** — 쓰이지 않는 어휘로 남는 것이 맞다(D-115가 데인 자리가 정확히 「확인하지 않은 것을 확인했다고 부른 것」이다). `TOKEN_PENDING` 본문의 「Startup does not begin that flow」는 **플래그가 없을 때만 참**이므로 그 조건과 다음 걸음(플래그 이름)을 함께 적는다.
  ⓗ **D-115 머리말 정정**(D-116 ⓑ 배정분) — 「`authorization_code` 사용자 토큰은 **ADT를 전면 개방**」은 실측보다 세다. **잰 것은 3경로 200**이고 401 쪽은 4경로였다(`compatibility/graph`를 이 그랜트로는 안 쟀다). 정확한 서술은 **「잰 3경로 200」**이다.
- **대안·기각**: (a) **전용 도구로 사람이 개시** — UX가 가장 낫고 D-114가 예고한 모양이다. 그러나 ⓒ의 구조적 대가(채록본 186 기준의 계획·대장에 187번째 개념이 없다) + `ProfileSession`에 상태 갱신 이음매가 없다는 사실(공개 표면이 `startup`·`getConnection()`·`reload()`뿐이고 `reload()`는 `resolveStartup`만 다시 돈다 — `session.ts:138-204`)이 겹쳐, **이 판의 목표와 무관한 설계를 둘 열어야 한다**. 기각 — 다만 **영구 기각이 아니다**: 갱신 배선(ⓕ)이나 토큰 보존을 다루는 판이 열리면 그때 다시 잰다. (b) **플래그 없이 기동이 항상 기다린다** — 옵트인의 마찰이 없다. 그러나 `--mcp` destination을 쓰는 모든 기동이 **사람이 없으면 시한만큼 멈춘다**. MCP 핸드셰이크가 그만큼 지연되고(실사 ⓒ: `bootstrap.ts:88`이 transport 연결 `:139`/`:182`보다 **앞**이다) 사람이 자리에 없는 기동은 전부 느려진다. 기각 — **부르지 않으면 오늘 그대로**가 회귀 0의 가장 싼 정의다. (c) **콜백 기본 호스트를 `127.0.0.1`로 두고 사람이 매번 `--callback-host=localhost`를 준다** — auth 계층 상수와 일관된다. 그러나 **실측으로 아는 유일한 성공 조합을 기본값에서 빼는 것**이고, 첫 시도가 반드시 실패한다. 기각 — 아는 것을 기본값으로 둔다. (d) **`DEFAULT_CALLBACK_HOST` 자체를 `localhost`로 바꾼다** — 기본값이 하나로 준다. 그러나 그 상수는 **바인딩 안전**에 관한 auth 계층의 결정이고(루프백 IP 고정), 시험 2곳이 글자로 잰다. 기각 — 계층의 기본값과 통로의 기본값은 다른 것이다.
- **정직 유보**: ⓐ **매 기동마다 브라우저 로그인이 필요하다.** 토큰은 프로세스 메모리에만 살고(D-091 ⓒ①) 갱신도 안 배선하므로(ⓕ), 서버를 다시 띄우면 다시 로그인이다. **세션마다 로그인**이라는 뜻이고, 실사용 UX로는 무겁다. 이 판은 **「한 번은 된다」를 세우고**, 그 무게를 덜 것인가(갱신 배선 · 키체인 보존 — 후자는 D-091 ⓒ①을 뒤집는 새 결정이 필요하다)는 뒤 판이 정한다. ⓑ **엔진이 그 토큰으로 도구를 실제로 돌리는 것은 이 판이 처음 잰다** — 프로브가 확인한 것은 원시 HTTP 왕복까지다. ⓒ **PKCE가 없다**(`authorizeUrl`에 `code_challenge` 없음 — `uaa.ts:132-141`). 이 키에는 불요임이 D-115 실측으로 드러났으나 **다른 XSUAA 클라이언트가 요구할 수 있고, 그때 이 통로는 실패한다.** ⓓ **redirect_uri 화이트리스트의 전체 내용을 모른다**(두 점만 실측). 기본값이 안 맞는 테넌트에서는 노브로 맞춰야 하고, **무엇으로 맞춰야 하는지는 사람이 BTP에서 봐야 안다.** ⓔ **MCP 핸드셰이크가 로그인 시간만큼 지연된다** — 옵트인이라 부르지 않으면 안 겪지만, 부른 사람은 겪는다. 클라이언트 쪽 기동 시한(예: `MCP_TIMEOUT`)이 그보다 짧으면 **기동이 실패로 처리될 수 있다** — 진단이 그 사실을 미리 말해야 한다. ⓕ **SAP 접속: 배선은 P0 · 확인은 attended P1.**
- **영향**: **수정 예정** = `sapkit-engine/src/server/startup.ts`(플래그·노브 파싱 · `TOKEN_PENDING` 문면) · `src/server/connectDestination.ts`(갈래 신설 · 머리말 3곳 · 진단 개명) · 그 시험들 · `harness/DIVERGENCES.md`(**D15 5차 append**) · 버전·재번들 · `docs/RUN-PLAN.md` · `HANDOFF.md`. **불변** = 도구 표면 186(등록 총수)·노출 155 · `src/auth/**`(**한 줄도 안 고친다** — 기구는 이미 완성이다) · Basic 경로 · `--env` 경로 · 브로커 경로 · `client_credentials` 경로의 동작(진단 이름만) · 승계 제약 셋 · unattended=sealed.

## D-118 · 2026-08-23 · 판M2-c attended 확인 — **엔진이 SAP와 직접 대화했다** · `GetSystemInfo` → `{"supported":true,"system_id":"TRL",…}` · **M-표 M2 `짓기 완료` 승격 · D15 해소**

- **맥락**: 판M2-c 배선(D-117)이 오프라인 검증 37/37을 통과한 뒤, 그 통로가 **실제로 SAP를 여는가**를 attended로 쟀다. 판M2-b(D-115)의 프로브가 확인한 것은 **엔진 밖 원시 HTTP 왕복까지**였고(D-117 정직 유보 ⓑ), 「엔진이 그 토큰으로 도구를 실제로 돌리는 것」은 이 확인이 처음 잰다.
- **실측** (2026-08-23 · 제품 번들 `interactive/server/server.bundle.cjs` **1.2.0** · BTP ABAP trial `TRL`):
  - **기동**: `--mcp=TRIAL --auth-interactive --auth-broker-path=~/.sapkit --exposition=readonly`. 키는 **`granttype` 선언이 없는 원본**이라 기본값 `authorization_code`로 갈렸다 — **이 판이 겨눈 바로 그 갈래다.**
  - **`MCP_DESTINATION_AUTHORIZE_URL`**이 stderr로 나왔고 문면이 **「Nothing opens on its own」**이라 적었다 — 승계 제약 ③이 문구와 동작 양쪽에서 지켜졌다. redirect_uri는 **`http://localhost:8080/callback`**으로 조립됐다(D-117 ⓔ의 기본값이 실제로 그렇게 나온다).
  - **`MCP_DESTINATION_TOKEN_REQUIRED`**가 갈래를 밝히고(플래그가 켜졌으므로 `TOKEN_PENDING`이 아니다 — 구현자 판단 ①이 실기동에서 확인됐다), 사람이 로그인한 뒤 **`MCP_DESTINATION_TOKEN_ACQUIRED`**가 떴다. 그 문면이 **「This token came from a person signing in, so it carries a user identity」**라고 적는다 — D-115가 401의 원인으로 지목한 **바로 그 결핍이 메워졌다는 진술**이고, 아래 도구 응답이 그것을 뒷받침한다.
  - **`connection=yes` · tier=UNKNOWN · systemType=cloud · 노출 65종**(`--exposition=readonly` 축 그대로 · 접속은 노출 축이 아니다).
  - **`GetSystemInfo` → `{"supported":true,"system_id":"TRL","client":"100","language":"EN","user_name":"CB9980000836","user_full_name":"1613acb7-…","adt_stack_type":"modern"}`.** 판M2-b에서 `client_credentials`로 같은 도구가 `{"supported":false}`를 냈던 **바로 그 자리**다.
  - **핸드셰이크 지연 경고가 실제로 나왔다** — 「Startup blocked on that sign-in (up to 180s) … a client whose own startup timeout is shorter can score this launch as a failure even though the token arrived」. D-117 정직 유보 ⓔ가 진단으로 서 있음이 실기동에서 확인됐다.
- **결정** (2026-08-23):
  ⓐ **M-표 M2를 `짓기 완료`로 승격한다.** 그 기준 셋이 다 섰다 — ⓐ **destination 프로파일로 실접속 성공**(inspection-only 강등이 아니다: `connection=yes` + 도구가 SAP 응답을 냈다) ⓑ **`MCP_DESTINATION_UNSUPPORTED`가 나오지 않는다** ⓒ **Basic 경로 회귀 0**(오프라인 시험 4갈래가 `toBe(startup)`으로 잰다 · 마감 검증 37/37). **D-079가 2026-08-10에 연 사다리 ⑴의 M2가 2026-08-23에 닫힌다.**
  ⓑ **D15를 해소로 판정한다** — 장부의 `축소` 분류가 해소 마일스톤으로 지목한 M2가 섰다. 다만 **장부에는 append로 적는다**(D-116 ⓐ의 규약 · 기존 표 무수정).
  ⓒ **`증거 완료`는 주장하지 않는다**(D-082 ①). 이 확인이 세운 것은 **M2 통로 하나의 실왕복**이고, M-표의 `증거` 칸은 **M2도 여전히 열려 있다** — 그 칸은 도구별 증거 급의 문제다(대장 증거 대기 30종). **「접속이 된다」와 「도구들이 증명됐다」는 다른 사실이다.**
  ⓓ **`MCP_DESTINATION_CONNECTED`의 예약을 유지한다**(D-117 ⓖ). 이 확인이 「대상이 토큰을 받는다」를 실증했지만, **그 확인을 하는 것은 기동이 아니라 사람이 부른 도구**다. 기동이 스스로 왕복해 확인하는 코드는 여전히 없으므로 그 이름의 자리도 그대로 빈다. **실증됐다고 해서 코드가 그것을 아는 것은 아니다** — D-115가 데인 자리가 정확히 이 구분이다.
- **대안·기각**: (a) **이 확인으로 `증거 완료`까지 올린다** — 「실접속이 되니 도구들도 된다」는 추론이다. 그러나 D-082 ①이 갈라 둔 두 눈금이 정확히 그 추론을 막는 장치이고, 대장의 증거 대기 30종은 각자의 요구 급(재생 대조 등)을 따로 채워야 한다. 기각. (b) **`CONNECTED`를 이제 방출한다** — 실증됐으니 이름을 쓰자는 것. 그러나 방출 주체는 기동이고 기동은 여전히 확인하지 않는다. 기각 — ⓓ. (c) **확인을 리뷰 뒤로 미룬다** — 순서로는 그쪽이 깔끔하다. 그러나 사용자 시간이 이 프로젝트의 희소 자원이고(CLAUDE.md 판 실행 규약) 사용자가 마침 붙어 있었다. 기각 — **리뷰는 코드·문서를 보지 이 실측을 무효화하지 않으며**, 리뷰가 차단을 내면 그때 재확인한다.
- **정직 유보**: ⓐ **잰 것은 `GetSystemInfo` 하나다.** 「엔진의 도구가 SAP와 대화한다」는 그 한 도구로 성립했고, **나머지 185종이 이 접속에서 도는지는 재지 않았다**(그것이 증거 판의 몫이다). ⓑ **`--exposition=readonly`로 띄웠다** — write 축은 애초에 tier=UNKNOWN fail-closed라 이 확인의 범위 밖이다. ⓒ **세션마다 로그인이다**(D-117 정직 유보 ⓐ) — 이 확인 자체가 그 마찰을 실증했다. 토큰은 15:50:55Z 만료이고 갱신 배선은 없다. ⓓ **redirect_uri 화이트리스트는 여전히 두 점만 안다** — 이 확인이 `localhost:8080`을 **세 번째로** 재확인했을 뿐 전체 목록은 모른다. ⓔ **독립 리뷰가 이 커밋 뒤에 온다**(대안 c). ⓕ **SAP 접속: P1 read 1건**(`GetSystemInfo`) · **P2 0건 · P3 0건 · P4 0건.**
- **영향**: **수정** = `docs/BLUEPRINT.md`(M-표 M2 `짓기 완료` 승격 · 각주 ¹ 갱신) · `sapkit-engine/harness/DIVERGENCES.md`(**D15 6차 append — 해소**) · `docs/RUN-PLAN.md`(판M2-c 완료) · `HANDOFF.md`. **불변** = 코드·번들(**이 확인은 아무것도 고치지 않는다**) · 도구 표면 186/155 · M-표의 **증거 칸**(M2 포함 · 여전히 열림) · `CONNECTED` 예약 · unattended=sealed.

## D-119 · 2026-08-23 · 판M2-c 독립 리뷰 회수 — **차단 1 인정**: `--callback-host`가 검증 없이 **비-loopback 바인딩을 연다**(인가 코드가 평문 HTTP로 랜에 나가는 자리) · 권고 5건 전건 채택

- **맥락**: 판M2-c 배선(D-117 · `2d988203`+`a126f6a8`+`092eace8`+`8f448ba5`)의 독립 리뷰가 **R-FAIL**을 냈다. **주장 7개 중 6개가 참으로 확인**됐고 승계 제약 셋도 전부 지켜졌다 — 특히 리뷰어가 **돌연변이 시험**을 원본에 넣고 돌려(그 뒤 `git checkout`으로 원복) 플래그 가드를 지우면 **2건**, `enabled: true` 고정이면 **7건**이 red가 되는 것을 실측했다: **「플래그 없으면 동일」이 실제로 기계에 물려 있다.** 게이트도 전량 재현됐다(제품 10 · 음성 9 · 엔진 전종 · `--target=engine` 2 · **재현 빌드 바이트 일치**). 무너진 것은 **새로 연 노브의 입력 검증** 하나다.
- **결정** (2026-08-23):
  ⓐ **차단 인정 — `--callback-host`를 loopback으로 조인다.** 지금 `startup.ts:163`은 호스트를 **`.trim()`만 하고 통과**시키고(포트는 `1..65535`로 조이면서), 그 값이 `connectDestination.ts` → `acquireByAuthorizationCode({host})` → `startCallbackServer` → `server.listen(port, host)`로 그대로 내려간다. 리뷰어 실측: **`--callback-host=0.0.0.0`과 `=192.168.1.50`이 그대로 실린다.** 그런데 `src/auth/callback.ts:10-12`가 그 모듈이 **「지키는 것」 ①**로 적어 둔 문장이 정확히 이것을 금한다 — **「loopback에만 바인딩한다 … 랜 어디서나 닿는 자리에 열면 같은 망의 다른 프로세스가 코드를 가로챌 수 있다」**. 판M2-c 이전에는 그 인자를 넘기는 프로덕션 호출부가 없어 보장이 사실상 성립했고 **이 판이 그것을 argv에 처음 노출했다.** 콜백은 **평문 http만** 서빙하므로 비-loopback 값에는 이 통로에 **정당한 용처가 없다** — D-117 ⓔ가 연 노브의 목적은 **`localhost` vs `127.0.0.1` 문자열 선택**(XSUAA 화이트리스트 대조)이지 임의 인터페이스 바인딩이 아니었다. **허용 집합을 loopback 리터럴로 못박고**(`localhost` · `127.0.0.1` · `::1`), 그 밖은 **포트 갈래와 같은 모양으로** 거부하고 기본값으로 되돌리며 그 사실을 말한다. **코드는 열려 있는데 문서는 닫혀 있다고 말하는 상태**가 통과시킬 수 없는 자리였다는 리뷰어의 판정을 그대로 받는다.
  ⓑ **권고 1 채택 — 핸드셰이크 지연 경고를 「미리」 낸다.** D-117 정직 유보 ⓔ가 「진단이 **미리** 말해야 한다」고 적었는데 그 문장은 **성공 진단에만** 있었다. `bootstrap.ts:88-95`가 `connectDestination`을 **stderr 싱크를 만들기도 전에** await 하므로 대기 중 사람이 보는 유일한 출력은 `printAuthorizeUrl` 두 줄이고 거기엔 그 얘기가 없다. **`printAuthorizeUrl`에 한 절을 넣는다** — 위험 구간 안에서 보이는 유일한 자리다. D-118의 attended 실행이 성공해 실해는 없었으나 **요구는 미충족이었다.**
  ⓒ **권고 2 채택 — `CALLBACK_PORT_INVALID`를 `enabled`로 게이트한다.** 지금은 플래그 없이 `--callback-port=xxx`만 줘도 진단이 늘어 **「플래그 없으면 한 글자도 다르지 않다」의 문자 그대로의 반례**가 된다(기존 기동은 그 인자를 안 주므로 실질 회귀는 0). 게다가 그 상태의 문면 「the loopback callback stays on 8080」은 **거짓**이다 — 아무것도 바인딩되지 않는다. 같은 이유로 **호스트 거부 진단도 같이 게이트한다.**
  ⓓ **권고 3 채택 — `UAA_REJECTED` 안내에 PKCE를 넣는다.** D-117 정직 유보 ⓒ가 **스스로 예고한 실패 모드**(다른 XSUAA 클라이언트가 PKCE를 요구하면 이 통로는 실패한다)가 정확히 그 코드로 떨어지는데 안내는 사람을 화이트리스트로만 보낸다.
  ⓔ **권고 4 채택 — `OPAQUE_CAUSE`를 2종 넓힌다.** `UAA_RESPONSE_INVALID`·`AUTH_NO_REFRESH_MATERIAL`도 em-dash 뒤가 한국어이고 **두 그랜트 모두에서 도달 가능**하다(선재 결함이지만 기구를 세운 판이 두 줄로 닫을 수 있다).
  ⓕ **권고 5 채택 — 시험 공백 2를 메운다.** ⑴ **플래그 없이** 잘못된 포트 갈래 ⑵ `CALLBACK_FAILED` 갈래의 한글 미포함 단언.
  ⓖ **`callback.ts`의 보장 ①은 고치지 않는다** — 리뷰어가 제시한 두 길(⑴ 코드를 조인다 / ⑵ 문서를 「기본값이 loopback이다」로 정정) 중 **⑴을 택한다.** 그 문장은 **지켜야 할 보장**이지 완화할 서술이 아니다. 인가 코드를 평문으로 랜에 노출하는 갈래를 열어 두고 문서를 낮추는 것은 방향이 반대다. **`src/auth/**` 무수정 원칙도 그대로 유지된다.**
- **대안·기각**: (a) **`127.0.0.0/8` 전체를 허용한다** — `127.0.0.2` 같은 정당한 변형을 막지 않는다. 그러나 이 통로의 목적은 **XSUAA 화이트리스트 문자열 대조**이고 그 목록에 오를 값은 실질적으로 `localhost`와 `127.0.0.1`뿐이다. 허용 집합이 넓을수록 **거부 진단이 사람에게 덜 유용해진다**(무엇을 쓰라고 말해야 하는가). 기각 — 좁게 열고 진단이 허용 집합을 이름으로 말한다. (b) **비-loopback을 거부하지 말고 경고만 낸다** — 유연하다. 그러나 경고는 **이미 바인딩된 뒤** 읽히고, 인가 코드는 **일회용이라 되돌릴 수 없다**. 이 레포의 관용구도 「미지원 값은 조용히 열지 않고 폴백」이다. 기각. (c) **호스트 노브 자체를 없앤다**(기본값 `localhost` 고정) — 가장 안전하다. 그러나 D-115 정직 유보 ⓓ가 **화이트리스트 전체를 모른다**고 적었고, `127.0.0.1`만 등록된 테넌트에서 통로가 통째로 막힌다. 기각 — 노브는 남기고 집합을 조인다.
- **정직 유보**: ⓐ **리뷰어는 attended 실측(D-118)을 재현하지 못했다** — SAP·UAA에 붙지 않았고, `GetSystemInfo` 응답·콜백 실왕복·`connection=yes`는 **그 판의 보고에만 근거**한다. **D-118은 별도 리뷰 대상으로 남는다.** ⓑ **리뷰 중 대상이 두 번 움직였다** — 지정 3커밋 외 `8f448ba5`가 도중에 착지해 함께 판정됐고, `65ed3f0f`(D-118)와 그 문서 편집은 **판정 밖**이다. 판을 닫으며 리뷰를 돌리는 순서가 겹친 결과이고, **다음 판은 리뷰 대상 커밋을 고정한 뒤 돌린다**를 규칙으로 남긴다. ⓒ **`--auth-interactive` 실기동은 리뷰어가 하지 않았다**(코드 판독 + 목 시험까지). ⓓ **PKCE 부재가 무해하다는 것은 이 키에서만 실측**됐다(D-117 ⓒ 유보 유지). ⓔ **회수 자체의 재리뷰는 돌리지 않는다** — 차단이 입력 검증 한 자리이고 새 시험이 그것을 잰다. 다만 **D-118과 이 회수를 함께 보는 리뷰가 다음 판 몫으로 남는다.** ⓕ **SAP 접속 0회**(회수는 전 구간 P0).
- **영향**: **수정** = `sapkit-engine/src/server/startup.ts`(호스트 허용 집합 · 진단 게이트) · `src/server/connectDestination.ts`(`printAuthorizeUrl` 경고 절 · PKCE 안내 · `OPAQUE_CAUSE` 2종) · 그 시험들 · 버전·재번들 · `harness/DIVERGENCES.md`(**append**) · `docs/RUN-PLAN.md` · `HANDOFF.md`. **불변** = `src/auth/**`(**여전히 무수정**) · `callback.ts`의 보장 ①(**고치지 않는다 — 코드를 그 문장에 맞춘다**) · 도구 표면 186/155 · M-표 M2 승격(D-118) · D15 해소 · `CONNECTED` 예약.

## D-120 · 2026-08-23 · 완주의 잣대를 확정한다 — **요구 급 인하 62종을 되돌리지 않는다** · 완주는 **「증거 대기 30」 기준**으로 잰다 · 남은 것은 **판 4개**

- **맥락**: 판M2-c 마감에서 완주 로드맵을 쓰며 **「요구 급 인하 62종을 어느 기준으로 잴 것인가는 아직 아무도 결정하지 않았다」**를 열어 둔 채 남겼다. 그것이 **사용자에게 「30인가 92인가 · 끝이 있기는 한가」로 읽혔다** — 열어 둔 질문이 남은 일의 규모를 두 배 이상으로 보이게 만들었고, 그것은 기록의 잘못이다. **정직하려고 병기한 수가 불확실성으로 전가된 자리**이므로 여기서 닫는다.
- **사실 정리**(오해가 되풀이되지 않게 못박는다): **92는 「더 생긴 일」이 아니다.** 도구 **186종은 그대로**이고, 각 도구에 걸린 **요구 증거 급**을 어느 잣대로 보느냐의 차이일 뿐이다. D-092 ⓐ가 **판6 종료 시점까지 한 번도 쓰이지 않은 재생 대상 62종의 요구 급을 `재생 대조` → `계약 시험`으로 인하**했고(집행은 판6.3 · `build-plan.mjs` 산식 변경 + 대장 재생성), 그 62종은 **계약 시험을 이미 통과한 상태**라 인하와 동시에 `증거 있음`으로 넘어갔다. **증거 대기 92 → 30**은 그렇게 났다. 대장 머리말이 두 수를 병기하는 이유는 **인하가 증거를 만든 것이 아님을 숨기지 않기 위해서**이지 「둘 중 무엇이 참인지 모른다」는 뜻이 아니다.
- **결정** (2026-08-23):
  ⓐ **인하를 되돌리지 않는다.** D-092 ⓐ의 근거가 여전히 참이기 때문이다 — **「실제 업무 흐름에서 밟히는 도구의 재생 증거는 그 흐름이 다시 깨지는 것을 막지만, 아무도 부르지 않는 도구의 재생 증거는 한 번 세우고 아무도 다시 보지 않는다. 그 둘에 같은 노동을 배정하는 것이 계획의 잘못이다.」** 그 62종은 **판6 전 구간에서 한 번도 호출되지 않은 꼬리**이고, 그것을 실 SAP에서 다시 전부 돌리는 것은 **아무도 다시 보지 않을 증거를 만들려고 attended 판을 몇 개 더 여는 일**이다. 그 노동은 **판E2의 12종**(실제로 막혀 있고 원인이 규명돼야 하는 것들)에 쓰는 편이 낫다.
  ⓑ **그러므로 완주는 「증거 대기 30」 기준으로 잰다.** M-표 `증거` 칸의 판정도 그 기준이다. **인하 전 수치 92는 대장 머리말에 병기된 채로 남되, 완주 판정의 잣대는 아니다.**
  ⓒ **완주의 규모를 못박는다 — 남은 것은 판 4개다.** ① **판R**(이월 리뷰 · 짧음) ② **판E1**(재생 18종 · 기계적) ③ **판E2**(attended 12종 · **대부분 「이유와 함께 못 섰다」로 닫힌다**) ④ **판Z**(잡무 + 브랜드 · 반나절). **이 넷이 끝나면 완주다.** 로드맵이 그 순서와 판정 기준을 이미 적고 있다.
  ⓓ **「이유와 함께 못 섰다」가 완료 형태임을 재확인한다**(D-098 선례). 판E2의 12종 중 **ⓒ 부류 6종은 SAP 시스템 측 고장**(`ZMCP_ADT_SRV` HTTP 500)이라 **우리 레포에서 못 고칠 수 있다.** 그것을 억지로 ✅로 만들려고 판을 늘리지 않는다 — **원인이 규명되고 기록되면 닫힌 것**이다.
- **대안·기각**: (a) **인하를 되돌려 92 기준으로 완주한다** — 가장 엄격하다. 그러나 D-092 ⓐ가 기각한 바로 그 노동 배분으로 되돌아가는 것이고, **한 번 내린 설계 판단을 근거 없이 재개봉**하는 것이다. 새 근거가 없다 — 그 62종이 그 뒤로 쓰이기 시작했다는 관측도 없다. 기각. (b) **열어 둔 채 다음 세션에 넘긴다** — 「사용자만 답을 가진 사실」이면 그것이 맞다. 그러나 이것은 **비용·계약이 걸린 것도 제품 방향의 선택도 아니고**, 근거는 이미 D-092 ⓐ에 다 있다. CLAUDE.md 판 실행 규약이 「양자택일에 내 권장안이 있으면 정하고 근거를 적는다」로 정한 자리다. 기각 — **열어 둔 것 자체가 이 항목이 고치는 잘못이다.** (c) **62종을 부분적으로 되돌린다**(일부만 재생 대조로 승격) — 절충안이다. 그러나 「어느 것을 올릴 것인가」의 기준이 없고, 있다면 그것이 곧 D-092 ⓐ의 기준(실사용 여부)이며 그 기준으로 재면 62종 전부가 인하 대상이다. 기각.
- **정직 유보**: ⓐ **인하는 여전히 증거가 아니다.** 이 항목은 **잣대를 정한 것**이지 그 62종이 실 SAP에서 검증됐다고 말하는 것이 아니다. 대장 머리말의 병기는 **그대로 유지**되며, 「전량 검증됐다」로 읽는 것은 과대 주장이다. ⓑ **그 62종이 나중에 실사용에 들어오면 근거가 바뀐다** — D-092 ⓐ의 기준이 「실사용 여부」이므로, 어떤 도구가 실제 흐름에서 밟히기 시작하면 **그때 그 도구만 승격하는 것이 같은 기준의 적용**이다. 이 항목은 그 갈래를 막지 않는다. ⓒ **판 4개라는 규모는 판E2가 부류별로 갈릴 수 있어 ±1이다.** ⓓ **SAP 접속 0회**(이 결정은 전 구간 P0).
- **영향**: **수정** = `HANDOFF.md`(완주 로드맵의 열린 질문을 닫는다) · `docs/RUN-PLAN.md`. **불변** = 대장 머리말의 병기 · `build-plan.mjs` 산식 · 도구 186종 · M-표 · 인하 62종의 실제 증거 상태(**변하지 않는다 — 잣대만 정했다**).

## D-121 · 2026-08-23 · 판R 이월 리뷰 회수 — **D-119 ⓐ의 허용 집합 정정**(`::1`은 실제로 거부된다) · 권고 7건 판정(**4 채택 · 3 판Z 이월**)

- **맥락**: 판M2-c의 독립 리뷰는 **D-118(attended 확인)과 D-119(회수)를 보지 못했다** — 리뷰가 도는 중에 그 커밋들이 착지해 대상이 두 번 움직였고, 리뷰어 자신이 「내 판정 밖 · 별도 리뷰 필요」라고 적었다(D-119 정직 유보 ⓑ). 그 부채를 갚는 것이 이 판이다. **리뷰 대상을 먼저 5커밋으로 고정하고 돌렸다**(`65ed3f0f` `8bcb2c88` `b8a315f3` `9f69479c` `4706e0f7` = `8f448ba5..4706e0f7`) — 판M2-c가 데인 자리라 같은 실수를 막았다. 판정은 **R-FAIL · 차단 1 · 권고 7**이고, **차단은 코드가 아니라 결정문 한 줄**이다. 축별로는 ⓐ 실측 주장 일관성 PASS(부풀림 없음 — 다섯 문서가 「잰 것은 `GetSystemInfo` 하나」를 전부 적는다) · ⓑ 회수 완전성 **FAIL**(코드·시험은 완전 · 결정문이 어긋남) · ⓒ 문서 계약 PASS(장부 6차 `40 0` · 7차 `30 0` · D-119 `15 0` — 전부 추가 0삭제) · ⓓ M2 승격 정직성 PASS(`짓기 완료`만 올리고 `증거` 칸은 열린 채). 제품 게이트 7종 재현 전부 exit 0.
- **결정** (2026-08-23):
  ⓐ **차단 인정 — D-119 ⓐ의 허용 집합에서 `::1`을 뺀다.** D-119 ⓐ는 「허용 집합을 loopback 리터럴로 못박고(`localhost` · `127.0.0.1` · **`::1`**)」라고 적었으나, **집행된 코드·시험·제품 번들은 `::1`을 거부한다** — `src/server/startup.ts`의 `LOOPBACK_CALLBACK_HOSTS = ['localhost', '127.0.0.1']`, 번들도 같고, `src/server/__tests__/startup.test.ts:1260`이 「`::1`은 loopback이어도 거부한다」로 **거부를 못박아** 두었다. 제외 근거는 **URL 조립**이다: 이 통로는 `http://${host}:${port}${path}`로 잇는데 IPv6는 대괄호를 요구하므로 `::1`을 실으면 `http://::1:8080/callback`이라는 **깨진 주소**가 XSUAA로 나간다. 조립을 고치려면 D-119 ⓖ가 지키기로 한 **`src/auth/**` 무수정**을 깨야 한다. 그 근거는 커밋 메시지 · `HANDOFF.md` · `docs/RUN-PLAN.md` · 장부 · `interactive/server/VERSION` **다섯 곳에 적혀 있는데 `DECISIONS.md`에만 없었다.** `CLAUDE.md`가 「D-번호를 인용·재해석하기 전 원문을 확인한다」를 세션 시작 규약으로 세웠으므로, **원문이 출하물과 다른 계약을 말하는 상태**는 통과시킬 수 없다 — 다음 세션이 ⑴ 「회수가 반쪽」이라 오판하거나 ⑵ 「결정대로 맞춘다」며 `::1`을 되넣으면 그 통로는 깨진 `redirect_uri`를 보낸다. **정정은 이 항목의 append로 하고**(append-only · 원 항목 무수정) **코드·시험·번들은 고치지 않는다 — 지금 상태가 옳다.**
  ⓑ **권고 4건 채택(문서).** **R1** 회수 **전** 번들 수치·소스 핀이 `HANDOFF.md`(2곳)와 `docs/RUN-PLAN.md` 판 큐 행에 남아 있다(`3,856,996 B`·`a126f6a8` ↔ 출하물 `3,858,719 B`·`9f69479c`) — 회수 커밋이 그 두 값을 바꾸면서 요약 자리를 안 건드렸다. **판 큐 행은 D-084가 정한 단일 정본**이라 그것만 읽는 세션은 R-FAIL 회수가 있었다는 사실 자체를 못 본다. 갱신한다. **R2** D-118의 실측에 **채록본이 없고**, 장부 6차가 지목한 재현 수단 둘(`probe-destination.mjs`·프로브 채록본)은 **그 실왕복을 재현하지 못한다** — 채록본이 스스로 「엔진 `AdtClient`가 사용자 토큰으로 도구를 돌리는지는 판M2-c 몫」이라 적어 두었다. 장부에 **재현 경로를 정확히 고쳐 append**한다(채록본 1편 신설은 실접속 재현이 필요해 이 판 범위 밖). **R4** 장부 7차의 「돌연변이 무력화 시 **4건** red」가 **변이 형태를 안 적었고**, 리뷰어 판독으로는 허용 판정을 통과 처리하면 **5건**, 진단만 지우면 3건이다 — 변이를 명시하지 않은 돌연변이 수치는 재현 불가라 증거가 아니다. 형태와 함께 append한다. **R5** 회수 두 커밋의 **마감 검증 집계가 어디에도 없다**(커밋 메시지의 `4,260`은 「예상」이고 문서 어디에도 없다) — 실측해 기록한다.
  ⓒ **권고 3건은 판Z로 이월한다 — 재번들을 한 번으로 모으기 위해서다.** **R3**(`AUTH_NO_REFRESH_MATERIAL`의 `OPAQUE_CAUSE` 편입에 대응 시험 0 — 그 줄을 지워도 red가 없다) · **R6**(`DestinationConnectOptions.callbackHost`가 무검증 이음매로 남았다 — 지금 프로덕션 호출부는 `bootstrap.ts:88` 하나뿐이라 무해하나 exported 인터페이스다) · **R7**(`--auth-interactive=true`처럼 쓰면 정확 일치 실패로 **노브 오류가 침묵**한다). 셋 다 **엔진 소스 변경**이고, 이 레포는 소스가 바뀌면 번들 바이트가 불변이어도 **재핀이 필요하다**(선례 `ed02e521` — 「번들 바이트 불변」인데도 재핀 커밋이 섰다). 판R에서 한 번, 판Z에서 또 한 번 재번들·재핀하는 것은 같은 절차를 두 번 태우는 것이므로 **판Z의 코드 갈래에 합류시킨다.** 셋 다 **실해 0**이라는 리뷰어 판정이 이월의 안전 근거다(R3는 미래 회귀 · R6은 두 번째 호출부가 생길 때 · R7은 안내가 막다른 길은 아님).
  ⓓ **이 판은 코드를 고치지 않는다.** 브리프가 예상한 그대로다 — 차단이 문서 한 줄이었고, 코드 권고는 전부 이월했다.
- **대안·기각**: (a) **D-119 원 항목의 `::1`을 지운다** — 가장 짧다. 그러나 `DECISIONS.md`는 **append-only이고 정정도 새 항목**이 문서 계약이다(D112가 같은 이유로 D91에 얹지 않았다). 원문을 고치면 「그때 무엇을 결정했고 무엇이 틀렸는가」가 사라진다. 기각. (b) **코드에 `::1`을 넣어 결정문에 맞춘다** — 결정문을 정본으로 존중하는 길이다. 그러나 그러면 깨진 `redirect_uri`를 조립하거나 `src/auth/**`를 열어야 하고, 후자는 D-119 ⓖ가 명시적으로 지키기로 한 제약이다. **틀린 것은 코드가 아니라 결정문**이라는 리뷰어 판정이 옳다. 기각. (c) **R3·R6·R7을 이 판에서 함께 고친다** — 부채를 안 남긴다. 그러나 판R은 「짧다 · 코드 변경 없을 가능성이 높다」로 규모가 잡힌 판이고, 셋을 넣으면 **재번들·재핀·게이트 전종·독립 리뷰**가 따라붙어 판 성격이 바뀐다. 그 비용을 판Z가 어차피 치른다. 기각 — 이월. (d) **R2를 채록본 1편 신설로 닫는다** — 리뷰어의 1순위 처방이다. 그러나 그 채록에는 **실 BTP 왕복 재실행**이 필요하고(브라우저 인가 · 콜백 바인딩), 이 판은 P0다. 리뷰어가 제시한 차선(장부 문장 정정)을 택한다. 기각 — 다만 **부채로 남는다**(정직 유보 ⓑ).
- **정직 유보**: ⓐ **이 리뷰도 SAP에 접속하지 않았다.** `GetSystemInfo` 응답 · 콜백 실왕복 · `connection=yes`는 **전부 D-118의 자기 보고에 근거**하며, 리뷰어가 잰 것은 보고들끼리의 정합과 게이트뿐이다. **B1을 고쳐도 D-118의 실측 자체는 여전히 한 판의 자기 보고다** — 독립 재현은 R2의 채록본 부채와 같은 자리에 남는다. ⓑ **R2를 경량으로 닫았으므로 채록본 부채는 존속한다.** 「장부 문장이 정확해졌다」는 「재현 가능해졌다」가 아니다. ⓒ **리뷰어의 돌연변이 판정은 시험을 실제로 돌린 것이 아니라 읽고 추론한 것**이다(엔진 게이트 동시 실행 금지 지시 때문). R4의 「5건」도 같은 지위이므로 장부에는 **판독임을 명시**해 적는다. ⓓ **`check-engine-provenance --rebuild`(재현 빌드 바이트 일치)는 이 리뷰에서 안 돌았다** — `npm ci`가 동시 실행 금지에 걸린다. CI의 `sapkit-engine` 잡이 그것을 돌린다는 사실만 워크플로 원문으로 확인됐다. ⓔ **회수 범위 밖 4커밋**(`c5a192ff`·`009c15d4`·`a73a236f`·`3b632c4a` — 완주 로드맵과 D-120)은 **판정되지 않았다.** ⓕ **SAP 접속 0회**(이 결정은 전 구간 P0).
- **영향**: **수정** = `HANDOFF.md`(요약 2곳의 번들 수치·소스 핀) · `docs/RUN-PLAN.md`(판 큐 행 · 판R 완료 기록) · `sapkit-engine/harness/DIVERGENCES.md`(**append** — 재현 경로 정정 · 돌연변이 변이 형태 · 마감 집계). **불변** = `src/**` 전부 · 시험 · 제품 번들 · 소스 핀 · 도구 표면 186/155 · M-표 · 대장.

## D-122 · 2026-08-23 · 판E1·판E2 **「이유와 함께 못 섰다」로 닫는다** — 재생 대조는 **수집 단위와 배정 단위가 달라 도달 불가**했고, attended는 **접속 3곳이 전부 막혔다** · 재생 러너의 keyring 미배선 **신규 결함 등재**

- **맥락**: 완주 로드맵(D-120 ⓒ)이 남은 증거 30종을 **A 재생 대조 18** · **B attended 실기 12**로 갈라 판E1·판E2를 세웠다. 판E1 착수에서 **브리프의 전제가 무너진 것을 실측으로 확인**했다 — 브리프는 「판6.1이 9종으로 한 것과 같다 · 형식을 그대로 따른다」고 적었는데, **판6.1(2026-08-18)과 지금 사이에 판7.5의 `engine/` 은퇴(2026-08-22 · D-101)가 있었고 그것이 재생 기준선을 만들 수단을 데려갔다.** 사용자 판단으로 **SAP 접속 없이 완주를 마무리**하기로 했다(2026-08-23 세션 · 선택지 3중 「접속 없이 끝낸다」).
- **실측** (이 판이 새로 잰 것):
  ① **재생기는 최상위만 수집한다.** `harness/replay-attended.mjs:138`이 `fs.readdirSync(FIXTURE_DIR)`로 **`fixtures/*.json` 최상위 8건만** 모은다 — 재귀가 없다. 대상 18종은 그 8건이 **한 번도 태우지 않는다**.
  ② **요구 급 산식은 재귀로 배정한다.** `harness/build-plan.mjs` 사다리 ②가 「호출>0 **이고** 얼린 관측(`phase6-exercised.json`)에 있으면 `replay`」인데, 그 얼린 관측은 **`fixtures/` 아래를 재귀로 훑은 78종**이라 `attended-only/`에서만 태워진 도구까지 포함한다. **18종 전부가 그 78종 안에 있다**(대조 완료). ⇒ **배정 단위(재귀)와 수집 단위(최상위)가 달라, 「요구 급은 재생인데 재생 대상이 될 수 없는」 18종이 생겼다.** 대장 머리말이 두 수의 단위 차이를 이미 적어 두었으나(「서로 안 맞는 것이 정상이다」), **그 불일치가 요구 급 배정까지 흘러든 것은 적혀 있지 않았다.**
  ③ **새 기준선을 만들 수 없다.** `harness/attended-guard.mjs`가 저장 자리 3분기로 `<engine>/fixtures/`(재생 기준선)를 **무조건 거부**한다 — 「신 엔진이 제 응답을 제 기준으로 삼는 자기 대조라 증거가 아니다」. 그 거부를 우회할 정당한 길은 **구 엔진으로 녹화**하는 것뿐인데 **`engine/`은 판7.5에서 레포를 떠났다**(되뜨려면 `2264f89d`에서 트리 복원 + 빌드 = 은퇴 결정을 뒤집는 일).
  ④ **실행 자체가 막혔다.** 이 머신의 프로파일 3종은 전부 `SAP_TIER=DEV`이나(로드맵이 잰 것은 여기까지다) **닿지 않는다**: **KR-DEV**(`192.168.1.225` · 판6.3이 픽스처를 찍은 시스템)는 **이 머신의 대역이 달라 TCP 연결 자체가 실패**(HTTP 000 · connect 0.000s · 이 머신은 `192.168.75.x`)하고, **IDES-DEV**는 서버가 살아 있으나(`401`) 재생이 **`AUTH_ABORT`로 첫 401에서 중단**했다 — 자격증명이 평문이라 keychain 문제가 아닌 **진짜 인증 실패**다. 러너의 잠금 경고(`login/fails_to_user_lock`)를 따라 **1회에서 멈췄다.** IDEA-JNC는 사용자 판단으로 시도하지 않았다.
  ⑤ **신규 결함 — 재생 러너에 keyring 배선이 없다.** `harness/record-attended.mjs`는 `--node-path`(기본 `interactive/server/runtime-deps/keyring/node_modules`)를 물리며 그 머리주석이 **「이 경로를 안 물리면 해석이 실패해 녹화가 인증 오류로 무너진다 — 원인이 드러나지 않는 자리라 기본으로 문다」**고 적는다. **`harness/replay-attended.mjs`에는 `node-path`/`NODE_PATH`가 0건이다.** ⇒ **`SAP_PASSWORD`가 `keychain:<service>/<account>` 참조인 프로파일은 재생이 도달해도 인증 오류로 무너진다.** 이 머신에서 그 형식은 **KR-DEV** — 즉 **네트워크가 닿았더라도 판E1은 이 결함에 걸렸다.** 녹화와 재생이 같은 짝인데 한쪽에만 있는 배선이고, 실기로 확인된 적이 없어 지금까지 드러나지 않았다.
- **결정** (2026-08-23):
  ⓐ **판E1·판E2를 「이유와 함께 못 섰다」로 닫는다.** D-098이 12종을 그렇게 닫았고 **D-120 ⓓ가 그것을 완료 형태로 재확인**했다. 위 ①~⑤가 그 이유이고, **원인이 규명되고 기록되면 닫힌 것**이다. **증거 대기 30종은 대장에 그대로 남는다** — 이 결정은 그 수를 줄이지 않는다.
  ⓑ **요구 급 산식을 고치지 않는다.** ②의 단위 불일치를 「`attended-only`에서만 태워진 도구는 재생 원리상 불가 → `attended` 급」으로 고치면 18종이 **그 자리에서 `증거 있음`으로 넘어간다**(attended 열이 이미 전부 통과다). 산식 ①에 이미 같은 논리가 있어(「`Create*`·`Delete*` → `attended`(재생은 원리상 불가)」) **형식상 정당해 보이지만**, 그 결과물은 **D-120 ⓐ가 경계한 「요구를 낮춰 증거를 만드는」 모양과 구별되지 않는다.** 잣대를 확정한 지 하루 만에 잣대를 움직이는 것이므로 **기각한다.** 대신 **불일치의 존재를 기록**해 다음 사람이 「대장이 왜 도달 불가한 요구를 매기는가」를 다시 발견하지 않게 한다.
  ⓒ **⑤의 결함은 등재하되 이 판에서 고치지 않는다.** 한 줄로 고칠 수 있는 결함이나(`record-attended.mjs`의 `KEYRING_NODE_PATH`를 재생 쪽에도 물린다) **고쳤는지 확인할 수단이 지금 없다** — 확인은 keychain 참조 프로파일로 실접속하는 것이고 그것이 막혀 있다. **검증 없는 수리를 제품 번들에 싣지 않는다**(이 레포의 「write 성공 보고를 그대로 믿지 않는다」와 같은 정신). 장부·문서에 등재하고, **접속이 살아나는 날 판E1과 함께 연다.**
  ⓓ **판E2 ⓑ 부류(거짓 음성 2종 — `CreateMetadataExtension`·`CreateServiceDefinition`)의 엔진 수리도 하지 않는다.** 처방은 「진짜 결함이다 · 고치면 증거가 따라온다」였으나, **그 진단은 판6.3 실기 1회의 가설**(사슬이 생성→잠금→검사)이고 **SAP로 재현할 수 없는 지금 수리하면 맞는지 증명할 수 없다.** ⓒ와 같은 이유로 이월한다 — **다음 사람이 무엇을 보면 되는지**는 D-098과 이 항목이 적어 둔다.
  ⓔ **완주 판정에서 증거 칸은 닫힌 것으로 본다**(D-120 완주 기준 ⓐ의 후자). 남은 것은 판Z뿐이다.
- **대안·기각**: (a) **구 엔진 `engine/`을 `2264f89d`에서 되떠 기준선을 새로 찍는다** — 재생 대조를 원래 의미대로 성립시키는 유일한 길이다. 그러나 ⑴ 판7.5(D-101)의 은퇴 결정을 뒤집는 일이고 ⑵ 1,604파일 복원 + `npm ci` + 빌드 + 녹화 + 재삭제라는 비용을 치르며 ⑶ **그러고도 SAP에 닿지 않아 아무것도 못 찍는다**(④). 기각 — 접속이 살아나도 ⑴⑵는 그대로다. (b) **`attended-only/` 픽스처를 재생 대상으로 편입한다** — 코드 변경이 `--fixture` 경로 하나라 값싸고, 그 픽스처는 **엔진 1.0.0에 찍혔고 지금은 1.2.0**이라 **자기 대조가 아니라 버전 간 회귀 대조**로서 실질 가치가 있다(18종 전부가 픽스처 6편 안에 있음을 확인했다). 그러나 ⑴ `attended-guard`가 세운 「자기 대조는 증거가 아니다」의 경계를 **재생 쪽에서 우회하는 모양**이라 새 D-결정과 게이트 정합이 필요하고 ⑵ **무엇보다 SAP에 닿지 않아 이 판에서 시험할 수 없다**(실제로 시도해 ④를 얻었다). 기각 — **다만 이 갈래는 살아 있다.** 접속이 돌아오면 **가장 먼저 시험할 길**이고, 그때 성립하면 18종이 진짜 재생 증거를 얻는다. (c) **요구 급을 인하해 30을 12로 줄인다** — ⓑ에서 기각. (d) **접속이 살아날 때까지 판을 열어 둔다** — 정직하지만 **완주가 사용자의 네트워크 상태에 무기한 인질**이 된다. D-092 ⓐ가 「사다리 ⑴이 사용자의 외부 계약 행위에 인질이 되는 것」을 같은 이유로 기각했다. 기각.
- **정직 유보**: ⓐ **증거 대기 30종은 여전히 실 SAP에서 요구 급 증거가 없다.** 이 항목은 **증거를 만들지 않았고** 왜 못 만드는지를 기록했을 뿐이다. 「닫혔다」는 **판이 닫혔다**는 뜻이지 **도구가 검증됐다**는 뜻이 아니다 — 그 둘을 섞어 읽으면 D-082에서 실제로 난 오해를 되풀이한다. ⓑ **(b) 갈래는 시험되지 않았다.** 「버전 간 회귀 대조로 성립할 것」은 **설계 판단이지 실측이 아니다** — 정규화가 시스템 차이를 어디까지 흡수하는지 재 본 적이 없다. 실패한 두 재생은 **인증·네트워크에서 끊겨 대조 단계에 닿지도 못했다.** ⓒ **⑤의 결함은 코드 판독으로만 확인했다** — `replay-attended.mjs`에 `NODE_PATH`가 없다는 사실은 확실하나, **그것이 KR-DEV 실패의 원인이었는지는 재현하지 못했다**(네트워크가 먼저 끊겼다). 두 원인이 겹쳐 있고 순서를 못 가렸다. ⓓ **IDEA-JNC는 시도하지 않았다** — 계정 잠금 위험 대비 기대값이 낮다는 판단이고, **되는지 안 되는지는 모른다.** ⓔ **판E2 12종의 부류별 처방은 하나도 집행되지 않았다** — ⓐ 면제 2종의 재분류조차 하지 않았다(대장이 기계 생성물이라 산식을 고쳐야 하고, 그것이 ⓑ의 기각 사유에 걸린다). ⓕ **SAP 접속 시도 2회**(KR-DEV 재생 1 · IDES-DEV 재생 1) — 둘 다 **P3 write 표면으로 기동했으나 실제 write는 0건**이다: KR-DEV는 TCP 연결 실패로 SAP에 닿지 않았고, IDES-DEV는 첫 읽기(`GetDomain`)의 401에서 `AUTH_ABORT`가 중단시켰다. **DEV tier · `$TMP` 대상 · attended**였고 안전 규칙 위반은 없다.
- **영향**: **수정** = `docs/BLUEPRINT.md`(M-표 증거 칸) · `HANDOFF.md` · `docs/RUN-PLAN.md`(판E1·판E2 상태). **append** = `sapkit-engine/harness/DIVERGENCES.md`(재생 러너 keyring 미배선 · 단위 불일치). **불변** = `src/**` · 시험 · 제품 번들 · 소스 핀 · 대장(**증거 대기 30 그대로**) · `build-plan.mjs` 산식 · 도구 표면 186/155.

## D-123 · 2026-08-23 · 판Z 착수 — **끝그림 ④ 브랜드 단일 집행**(D-111의 「별건」을 연다) · 잡무 5건 판정 · 판R 이월 3건 합류(**재번들 1회**)

- **맥락**: 완주에 남은 **마지막 판**이다(D-120 ⓒ). 판R은 D-121로, 판E1·E2는 D-122로 닫혔다. 이 판은 **오프라인 · SAP 접속 0회**이고, 착수 전 실사로 각 항목의 실측 현황·함정·규모를 잡았다. 실사가 **기존 문서의 수치 하나를 정정**했다 — `sc4sap-mcp-tools` 참조자는 「12파일」이 아니라 **20파일**이다(4개 자기 파일 제외 · grep 실측).
- **결정** (2026-08-23):
  ⓐ **훅 태그를 개명한다 — D-111의 기각을 연다.** D-111은 「`[SC4SAP …]` 훅 태그 3건 개명 — 모델이 보는 마커라 곧 제품 동작 변경이고, install-hooks 재저작 때의 「브랜드 표기 정리는 별건」 선례를 따른다. **기각 — 별건.**」이라고 적었다. **「별건」은 영구 보존이 아니라 미룬 자리이고, 판Z가 그 별건이다**(RUN-PLAN 판Z 브리프가 이 3건을 명시적으로 배정한다). 대상은 `syntax-checker.mjs`의 `[SC4SAP SYNTAX CHECK]`·`[SC4SAP ERROR]`와 `transport-validator.mjs`의 `[SC4SAP TRANSPORT CHECK]`. **여기에 실사가 새로 찾은 훅 메시지 접두어 9줄을 더한다** — `block-forbidden-tables.mjs`의 `sc4sap blocklist —`·`sc4sap policy —` 7회 등으로, **태그가 아닐 뿐 성격이 같다**(모델이 읽는 출력). 3건만 고치고 9줄을 남기면 브랜드가 **반쪽으로 단일**해진다.
  ⓑ **`tool-catalog` 4파일을 개명한다** — `sc4sap-mcp-tools*.md` → `sapkit-mcp-tools*.md`. ⚠ **내용은 이미 기계 생성물**이라(판10 · D-107 ⓐ) 이름만의 문제이나, **생성기·게이트 상수·물리 파일·참조자가 한 커밋으로 움직여야 한다**: `sapkit-engine/harness/render-tool-catalog.mjs`(파일명 key 4 + 본문 링크 4 = **8곳**) · `gates/test-gates.mjs`(음성시험이 겨누는 상수 1) · `harness/usage-census.mjs`(경로 조립 1) · 물리 rename 4 + 기능 참조 문서. 게이트 `catalog.mjs`는 생성기의 `build()`를 그대로 import하므로 **파일명을 재구현하지 않는다** — 생성기만 고치면 따라온다.
  ⓒ **`atomic-write.mjs`를 배선한다 — 폐기하지 않는다.** 레포 내 소비자가 0인데, 같은 일을 하는 **자체 구현이 `interactive/scripts/setup-state.mjs`에 따로 있고 그쪽은 `fsync`도 모드 지정도 없다.** 그 함수가 쓰는 것은 `<home>/profiles/<alias>/sap.env`·`active-profile.txt`·`config.json`이고 **첫째가 자격증명을 담는다.** 완성된 안전 코드가 놀고 있고 약한 복제본이 민감한 파일을 쓰는 상태라, **죽은 코드를 지우는 것보다 살리는 쪽이 옳다.** `install-hooks.mjs:171`의 무보호 `writeFileSync`(Claude Code `settings.json`)도 같이 조인다.
  ⓓ **`data-access-approval` 파일명은 `{YYYYMMDD-HHMM}`으로 통일하되 디렉터리 구조 차이는 보존한다.** 세 자리 중 둘(`data-extraction-policy.md`의 거부 템플릿 `{YYYYMMDD}` · Authorization Override `{YYYYMMDD-HHMM}`)은 **같은 파일 안의 불일치**라 정보량이 많은 쪽으로 맞춘다. 셋째(`table_exception.md`의 `.sapkit/program/{PROG}/data-access-approval.md`)는 **접미사만 맞추고 자리는 그대로 둔다** — 프로그램별 예외가 프로그램 디렉터리 밑에 사는 것은 불일치가 아니라 **의도**로 읽는 것이 자연스럽고, 안전 정본에서 근거 없이 자리를 옮기지 않는다. 실사 확인: **런타임 코드가 이 이름을 파싱하는 곳은 0곳**이라 기계적 파손 위험은 없다.
  ⓔ **executor 깨진 문장을 수리한다** — `interactive/core/personas/sap-executor.md:46`. `BLOCKED — requires deep-scrutiny`로 STOP하라고 해 놓고 마침표 뒤에 소문자 파편이 「deep-scrutiny 모드로 전환하라」고 이어 붙는다. **D-110 ⓒ가 「원문부터 깨져 있었고 재저작은 내용 보존이 계약이므로 수리는 별건 결정으로 이월」**이라 적어 판Z로 넘긴 것이다. **보존 원칙을 어기는 것이 아니라 승계한 수리다.**
  ⓕ **체크박스 규범항(review-checklist 24 · troubleshooting 10)은 재저작하지 않는다.** D-111이 「밀도 높은 기술 단정문은 패러프레이즈 자체가 의미 표류 위험」으로 보류했고 D-113 ⓒ⑤가 **「보류는 보류로」** 못박았다. 이 판이 할 일은 **상태 서술이 「보존 판정」으로 다시 잘못 적히지 않았는지 대조**하는 것뿐이다.
  ⓖ **판R 이월 3건이 여기 합류한다**(D-121 ⓒ) — R3(`AUTH_NO_REFRESH_MATERIAL` 시험 공백) · R6(`DestinationConnectOptions.callbackHost` 무검증 이음매에 소유 주석) · R7(`--auth-interactive=true` 형태의 침묵). ⓐⓑ와 함께 **엔진 소스를 건드리므로 재번들·재핀을 한 번으로 모은다**(`interactive/server/UPDATE-RUNBOOK.md` 절차 · 소스 커밋과 번들 커밋을 **가른다**).
  ⓗ **제품 표면의 자기지칭 브랜드 잔재도 함께 고친다** — 실사가 「범위 확장 후보」로 올린 문서 본문의 "sc4sap agent/skill/session" 류. **끝그림 ④가 「브랜드 단일」이므로 제품이 자기를 옛 이름으로 부르는 자리가 남으면 단일이 아니다.** ⚠ **고지·계보·이력은 손대지 않는다** — 프론트매터 `source: sc4sap-custom/…` 80줄 · `LICENSE`·`THIRD_PARTY_NOTICES`·`MIGRATION-MANIFEST`·`provenance/` (차용 출처 고지이고 「갱신하지 않는 문서」 계약이다) · `DECISIONS.md`(append-only) · 날짜 박힌 설계 문서.
- **대안·기각**: (a) **훅 태그를 계속 미룬다** — D-111의 「제품 동작 변경」 우려를 존중하는 길이다. 그러나 그 우려의 실체는 **모델이 읽는 출력 접두어가 바뀐다**는 것이고, 태그는 계약이 아니라 **사람·모델이 출처를 알아보는 표지**다. 미루면 끝그림 ④가 닫히지 않는데, **닫히지 않는 완료 조건은 계획이 아니라 정지다**(D-092 ⓒ가 M3에 대해 쓴 표현). 기각. (b) **`atomic-write.mjs`를 지운다** — 「소비자 0」의 가장 짧은 해소다. 그러나 그러면 **자격증명 파일을 약한 복제본이 계속 쓴다.** 죽은 코드가 문제가 아니라 **안 쓰이는 안전장치**가 문제다. 기각. (c) **`table_exception.md`의 자리까지 `.sapkit/` 직속으로 통일한다** — 완전한 통일이다. 그러나 **안전 정본의 저장 구조를 근거 없이 바꾸는 것**이고, 프로그램별 승인이 프로그램 디렉터리에 사는 것은 그 자체로 합리적이다. 기각 — 접미사만. (d) **ⓖ를 판R에서 이미 고친다** — 부채가 안 남는다. D-121 ⓒ에서 기각했다(재번들 2회). (e) **체크박스 규범항까지 재저작해 ⑶-b를 완전히 닫는다** — 잔량 0이 된다. 그러나 D-111·D-113이 두 번 판단한 자리이고 **새 근거가 없다.** 기각.
- **정직 유보**: ⓐ **훅 태그 개명은 제품 동작 변경이다** — D-111의 판단이 틀렸다는 것이 아니라 **그 별건을 지금 여는 것**이다. 훅 출력을 읽는 모델의 반응이 달라질 가능성은 **시험으로 재지 못한다**(훅 음성시험은 판정 로직을 재지 출력 문자열의 모델 효과를 재지 않는다). ⓑ **ⓒ의 배선은 원자성을 「더 강하게」 만들지만 그 강화가 실제로 필요했던 사고는 관측된 적이 없다** — 예방이지 회귀 수리가 아니다. ⓒ **ⓗ의 범위는 이 판이 스스로 넓힌 것**이다(원 브리프는 파일명 + 훅 태그였다). 넓힌 근거는 끝그림 ④의 문면이고, **어디까지가 「제품 표면」인지는 판단이 들어간다** — 경계는 「고지·계보·이력은 불가침」으로 그었다. ⓓ **참조자 수치 정정(12 → 20)은 이 판의 실사 결과**이고, 이전 문서들이 왜 12로 적었는지는 추적하지 않았다. ⓔ **SAP 접속 0회**(전 구간 P0).
- **영향**: **수정** = `sapkit-engine/`(생성기·게이트 상수·census·src 3자리) · `interactive/adapters/claude/hooks/`(태그·접두어) · `interactive/core/`(정책 3줄·페르소나 1줄·본문 잔재) · `interactive/scripts/setup-state.mjs` · `interactive/server/tool-catalog/`(**rename 4**) · 문서 참조자 · **제품 번들 + VERSION + integrity.json**(재번들·재핀). **불변** = 도구 표면 **186/155** · 대장 · 요구 급 산식 · 고지·계보·이력 문서 · 체크박스 규범항.

## D-124 · 2026-08-23 · 완주 최종 리뷰 회수 — **차단 1 인정**: 잣대 문서가 표와 문단으로 반대말을 했다 · **D-081 순서 고정과 D-120 ⓓ 닫힘의 관계를 못박는다**(두 눈금은 다르다 · 순서 고정은 **존속**) · 권고 9건 판정

- **맥락**: 완주를 선언한 8커밋(`8ba7c92e..c4d02537`)에 대한 **최종 독립 리뷰**가 **R-FAIL**을 냈다. **대상을 먼저 고정하고 돌렸다**(판M2-c가 데인 자리 · D-121 ⓐ의 교훈). 리뷰어는 **과대 주장을 찾지 못했다** — 「완주 ≠ 검증됨」이 HANDOFF 최상단·RUN-PLAN·M-표 네 칸 전부에 박혀 있고, 대장은 손대지 않았으며(증거 대기 **30** 그대로), **D-122 ⓑ의 자기억제가 기계로 확인됐다**(`build-plan.mjs`·`harness/ledger/grade.ts`·`TOOL-LEDGER.md` 셋 다 이 범위에서 **diff 비었음**). 게이트도 전종 재현됐다(제품 9 · 음성 9 · 엔진 전종 · jest **4,262 total / 4,261 passed / 1 skipped**). **차단은 그 반대편에서 나왔다.**
- **결정** (2026-08-23):
  ⓐ **차단 인정 — M-표 아래 문단이 표를 정면으로 부정하고 있었다.** `docs/BLUEPRINT.md`의 그 문단은 「**나머지 다섯은 열려 있고**, M2가 **BTP 부재로 봉쇄**돼 있어 순서 고정(D-081)상 그 뒤 전부가 그 앞에 묶여 있다」고 말하는데, **같은 커밋(`b76de866`)이 바로 위 4행을 `⬜ 열려 있다` → `🔒 이유와 함께 닫힘`으로 바꿨다.** 표만 고치고 문단을 두었다. 세 가지가 동시에 어긋난다: ⑴ 표와 문단이 **반대말** ⑵ 「BTP 부재로 봉쇄」는 **이미 거짓**(D-115가 계정을 얻었고 D-118이 실왕복을 세웠다) ⑶ **순서 고정을 아무도 다루지 않았다.** D-120 완주 기준 ⓐ가 재는 대상이 바로 이 표이고 HANDOFF가 「§1.1 ④ 행이 정본」이라 지목한 문서이므로, **다음 세션이 확인하러 가는 가장 자연스러운 자리에서 정본이 자기모순**이다. 선례상 차단이 맞다 — **D-116 차단 2가 같은 모양**(계획 정본의 낡은 문장이 오독을 만든다)이었다.
  ⓑ **D-081 순서 고정과 D-120 ⓓ 닫힘의 관계를 못박는다 — 두 눈금은 다르고, 순서 고정은 존속한다.** 리뷰어가 「어느 D-항목도 답하지 않는다」고 지적한 질문에 여기서 답한다. **D-081의 순서 고정(M1→M6 불변)은 「증거를 태우는 순서」에 걸리는 규칙**이고, 그 규칙이 지키는 눈금은 **M-표의 `증거 완료`**다. **그 눈금은 여전히 M1 하나만 섰다** — 이 세션은 증거를 **한 건도 만들지 않았고**(대장 30 불변) 그 사실을 D-122가 명시했다. 반면 **D-120 ⓓ의 「이유와 함께 못 섰다」는 「판이 닫혔다」는 완주 판정의 눈금**이지 `증거 완료`가 아니다. ⇒ **순서 고정은 깨지지 않았다. 깨진 것은 표기다** — M-표의 **증거 칸**에 완주 판정의 어휘(「이유와 함께 닫힘」)를 적어 **두 눈금을 한 칸에 섞은 것**이 이 사고의 원인이다. **표기를 고쳐 둘을 갈라 보이게 한다**(칸 이름 옆에 그 칸이 재는 눈금이 무엇인지 박고, 「`증거 완료`는 서지 않았다」를 각 칸이 스스로 말하게 한다). **증거 작업을 재개하면 그 순서는 여전히 M2부터다.**
  ⓒ **권고 R6 채택 — M3는 과대가 아니라 과소 주장이었다.** 그 칸은 「RFC 3경로 실동작은 D-093 ⓑ가 이미 이월」을 근거로 닫았는데, **같은 ⓑ가 「M3의 완료 = 전송 3종」으로 완료 기준을 재정의**했고 그 3종은 엔진 게이트가 **매 실행 확인**한다(이번에도 stdio·HTTP 7·SSE 11 전부 exit 0). 인용은 정확한데 **거기서 반대 결론을 냈다.** 문면을 고친다. ⚠ **그럼에도 `증거 완료`로 올리지는 않는다** — M-표의 완료 판정은 「**전 M 공통 요건**에 더해」이고 그 공통 요건에 **CI green**이 있는데(BLUEPRINT §M1 각주가 그렇게 적는다), **이 8커밋은 아직 push되지 않아 CI가 돌지 않았다.** push 후 green이 확인되면 그때 올릴 수 있다 — **그 조건을 칸에 적어 둔다.**
  ⓓ **권고 6건 더 채택(문서·수치).** **R1** RUN-PLAN 판별 브리프 헤딩 3개(판R·판E1·판E2)가 아직 「다음 ①②③」이다 — 판 큐 표는 정확하나 같은 파일에서 상태가 갈린다. **R2** jest 표기의 기준선과 귀속이 **이 세션의 장부와 어긋난다** — 장부 8차가 판R 마감을 `4,259 total`로 적었으므로 **이 판의 실제 증분은 +3**(R3 1 + R7 2)이고 「4,251 → +10」의 나머지 7은 **이미 push된 D-119 회수분**이다. 게다가 **basis가 섞여 있다**(장부는 total, 나머지는 passed). **R3** 「자기지칭 16곳」은 **과소계수** — 실측 20줄 / 14파일. **R4** 「접두어 11줄 = 모델이 읽는 출력」은 **11 중 9에만 참**이고 2는 JSDoc 파일 헤더다(D-123 ⓐ가 원래 센 9가 출력 접두어의 정확한 수다). **R5** BLUEPRINT §3.4의 판10 기록이 **반쪽만 고쳐졌다** — 파일명 토큰만 새 이름이 되고 「하지 않았다·명시 이월」 상태와 「참조자 12파일」이 남았다. **R7** `25ecc4a9`의 깨짐은 **자기 신고보다 넓다** — 본문 6줄뿐 아니라 **생성기 8곳·게이트 상수·census까지** 옛 이름이어서 그 커밋에 서면 카탈로그 게이트가 실패한다(HEAD는 정합하므로 **실해 0**이나 bisect·cherry-pick이 설 수 있다).
  ⓔ **권고 R8의 실결함 1건은 고친다.** `interactive/scripts/setup-state.mjs`의 **롤백 경로가 raw `writeFileSync` + `renameSync`**라, POSIX에서 `apply` 실패 시 `sap.env`를 **0644로 되돌려 성공 경로가 세운 0600을 조용히 푼다.** D-123 ⓒ가 배선한 이유(자격증명 파일)와 정면으로 어긋나므로 **같은 함수로 넘긴다.** ⚠ **넘기는 과정에서 정본을 한 줄 고쳤는데, 그것은 결함 수리가 아니라 방어다** — 롤백이 넘기는 것은 **Buffer**인데(`readBytesOrNull`이 인코딩 없이 읽는다) `atomicWriteFileSync`의 `writeSync(fd, content, 0, 'utf-8')`는 **문자열 시그니처**다(`(fd, string, position, encoding)` ↔ `(fd, buffer, offset, length)`). 깨질 것으로 보고 재 봤으나 **실측에서는 온전히 쓰였다**(Node 24 · 19B 동일) — 잘못된 타입의 `length`를 런타임이 관대하게 처리했다. **그것은 문서화된 계약이 아니므로** 타입 분기를 명시했고, 양 경로를 직접 쟀다(Buffer 바이트 동일 · 문자열 · 없던 디렉터리 생성). **「결함을 고쳤다」로 적으면 거짓이다.** ⚠ **나머지 둘은 등재만 한다** — **Windows에서 0600이 무효**(Node/Windows가 read-only 비트만 매핑해 실측 `666` · **회귀가 아니라 선재 한계**이므로 「보호 주장은 POSIX 한정」을 적는다) · **계층 섞임**(하네스 중립 `interactive/scripts/`가 `adapters/claude/lib/`를 import — 트리 전체가 동봉돼 오늘 깨지는 것은 없으나 Codex·Antigravity 경로에 Claude 어댑터 모듈이 들어왔다). 후자는 **모듈을 중립 자리로 옮기는 별건**이고 이 판에서 열지 않는다.
  ⓕ **권고 R9는 절반 채택.** `docs/BLUEPRINT.md`의 `../engine/LICENSE` 상대 링크가 판7.5 은퇴 이후 **깨져 있다**(선재 · `check-links.mjs`는 `interactive`만 훑어 못 잡는다) — 취소선 안의 역사 표기이므로 **링크를 코드 스팬으로 낮춰** 의미를 보존한 채 깨짐을 없앤다. ⚠ **`docs/reference/designs/2026-07-15-track-a-rebase-v2.md`의 죽은 `file:line` 인용 2건은 고치지 않는다** — **날짜 박힌 실측 기록**이고 D-123 ⓗ가 불가침으로 그은 자리다. **`AGENTS.md`가 그 문서를 트랙 A 라우팅의 controlling source로 지목**하므로 살아 있는 권위가 죽은 경로로 이어지는 것은 사실이나, **그 인용이 가리키던 시점의 파일명이 실제로 그것이었다** — 고치면 기록이 거짓이 된다. **등재만 한다.**
- **대안·기각**: (a) **M-표 증거 칸을 원래대로 `⬜ 열려 있다`로 되돌리고 완주 선언을 철회한다** — 표와 문단이 다시 일치한다. 그러나 D-120 ⓓ가 「이유와 함께 못 섰다도 완료 형태」를 이미 정했고 **D-122가 그 이유를 실측으로 세웠다.** 표기가 섞인 것이 문제이지 판정이 틀린 것이 아니다. 기각. (b) **D-081 순서 고정을 명시적으로 supersede 한다**(D-093 ⓐ 선례처럼) — 리뷰어가 제시한 갈래다. 그러나 **supersede가 필요 없다** — 순서 고정과 완주 판정은 **서로 다른 눈금을 재므로 충돌하지 않는다.** 충돌한다고 읽힌 것은 M-표 표기 탓이고, 없는 충돌을 해소하겠다고 살아 있는 규칙을 내리면 **증거 재개 시 순서가 사라진다.** 기각 — ⓑ의 방식으로 닫는다. (c) **M3를 `증거 완료` ✅로 올린다** — D-093 ⓑ 기준으로는 설 수 있다. 그러나 **공통 요건(CI green)이 이 커밋에서 확인되지 않았다.** 기각 — 조건을 칸에 적고 push 후로 미룬다. (d) **`25ecc4a9`를 rebase로 갈라 원자성을 되살린다** — 이력이 깨끗해진다. 그러나 **이력 재작성**이고 HEAD는 이미 정합하며 **실해가 0**이다. 기각 — 서술을 정확히 하는 쪽으로 닫는다.
- **정직 유보**: ⓐ **이 리뷰도 SAP에 접속하지 않았다** — D-118 채록본 부채는 **세 판 연속 존속**한다(D-121 유보 ⓑ). ⓑ **재현 빌드(`--rebuild`)는 이번에도 안 돌았다**(엔진 동시 실행 금지) — 바이트가 소스에서 재현되는가는 **CI에 맡긴다.** ⓒ **돌연변이 검사는 이번에도 판독이다** — 리뷰어가 시험을 변조해 돌리지 않았다(read-only 지시). R3 1건·R7 2건은 판R의 「5건/3건」과 **같은 지위**다. ⓓ **Windows 0600 무효는 서브에이전트 보고에 근거**하고 리뷰어가 직접 재현하지 않았다. ⓔ **M3를 올릴 조건(CI green)은 이 판이 충족시킬 수 없다** — push가 사용자 소관이기 때문이다. **그래서 완주 판정에 CI 확인이 매달려 있다는 사실을 HANDOFF에 적는다.** ⓕ **SAP 접속 0회**(이 결정은 전 구간 P0).
- **영향**: **수정** = `docs/BLUEPRINT.md`(M-표 아래 문단 · 증거 칸 표기 4 · M3 문면 · §3.4 판10 기록 · 깨진 링크 1) · `docs/RUN-PLAN.md`(브리프 헤딩 3 · 수치) · `HANDOFF.md`(수치 · `25ecc4a9` 서술 · CI 조건) · `interactive/scripts/setup-state.mjs`(롤백 경로). **불변** = `sapkit-engine/**` 전부 · 제품 번들·VERSION·핀(**엔진 소스 무변경이므로 재번들 없음**) · 대장 · 요구 급 산식 · 도구 표면 186/155 · D-081 순서 고정(**존속**).

## D-125 · 2026-08-23 · **D-124 ⓒ 정정** — 「전 M 공통 요건 = CI green」은 오독이었다(요건은 **6개**이고 6번이 **실 SAP attended 확인**이다) · CI green은 확인됐으나 **M3는 올리지 않는다**

- **맥락**: D-124 ⓒ가 「M3는 D-093 ⓑ 기준으로는 섰고 **전 M 공통 요건인 CI green**만 미확인이니 **push 후 green이면 올릴 수 있다**」고 적었고, 그 조건을 M-표 M3 칸과 `HANDOFF.md`에 박았다. **push했고 CI는 green이다** — `782e3e3c` · `offline-gates` · `completed | success` (run `32627288013`). 그런데 **올리려고 전제를 다시 재는 과정에서 D-124 ⓒ 자신이 틀렸음이 드러났다.**
- **무엇이 틀렸나**: `docs/BLUEPRINT.md`의 **「전 M 공통 완료 요건」은 여섯 항목**이다(M1 잔여~M6 전부에 적용) — ① jest + `sapkit-engine` CI 잡 green ② 제품 게이트 전종 green ③ 안전 게이트 + 음성시험 ④ 노출 제어 회귀 0 ⑤ 커버리지 표 기록 ⑥ **마일스톤별 실 SAP attended 확인 1건**(소유자 attended 세션 · 전용 DEV 연습 패키지 안 · 배치·서브에이전트 무인 실행 금지). **D-124 ⓒ는 M1 각주의 「전 M 공통 요건인 CI green도 확인했다」 한 줄만 보고 공통 요건을 CI green 하나로 읽었다.** 그 각주는 **여섯 중 하나를 언급한 것**이지 정의가 아니다. 정의는 §의 「전 M 공통 완료 요건」 목록이고, **이 판이 그 목록을 끝까지 읽지 않았다.**
- **결정** (2026-08-23):
  ⓐ **M3의 `증거 완료`를 올리지 않는다.** CI green으로 충족된 것은 공통 요건 **①②③**(그리고 ④는 게이트가, ⑤는 대장이 받친다)이고, **⑥이 미충족**이다 — **실 SAP attended 확인 1건**은 접속이 막혀(KR-DEV TCP 미도달 · IDES-DEV 401) **이 세션에 할 수 없다**. D-093 ⓑ가 재정의한 M3 완료 기준(전송 3종)도 그 문면이 **「+ 전 M 공통 요건」**이라고 명시하므로, 전송 3종이 게이트로 서는 것만으로는 부족하다. **M3 칸의 「push 후 green이면 올릴 수 있다」를 지우고 실제 미충족 조건으로 갈아 끼운다.**
  ⓑ **같은 요건이 M2·M4·M5에도 걸린다 — D-122의 판정이 오히려 강화된다.** 넷 다 ⑥(실 SAP attended 확인)이 미충족이고 그 이유가 **동일**하다(접속 차단). 즉 「이유와 함께 못 섰다」의 근거가 **각 M의 개별 사정**에 더해 **공통 요건 하나**로도 성립한다. 이 사실을 M-표 위 경고 블록에 적어 넷을 한 번에 설명한다.
  ⓒ **CI green은 기록한다.** 완주 세션의 마감 검증이고, 공통 요건 ①②③이 실제로 섰다는 증거다. `HANDOFF.md`에 SHA·결론·run id를 남긴다.
  ⓓ **D-081 순서 고정도 같은 방향을 가리킨다** — M2가 안 닫힌 채로 M3를 올리는 것은 순서 고정과도 어긋난다(D-124 ⓑ가 그 규칙의 존속을 못박았다). **ⓐ의 결론은 두 근거가 독립적으로 지지한다.**
- **대안·기각**: (a) **M3를 올리고 ⑥은 예외로 둔다** — D-093 ⓑ가 M3 완료를 「전송 3종」으로 좁혔으니 그 취지를 살리는 길이다. 그러나 **ⓑ의 문면 자체가 「+ 전 M 공통 요건」**이고, 공통 요건은 **M1 잔여부터 M6까지 전부에 적용**이라고 스스로 적는다. 예외를 두려면 그 목록을 고치는 **별도 결정**이 필요하고, **접속이 막힌 세션에서 attended 요건을 면제하는 결정**은 D-120 ⓐ가 경계한 「요구를 낮춰 증거를 만드는」 것과 같은 모양이다. 기각. (b) **D-124 ⓒ를 수정한다** — 짧다. 그러나 `DECISIONS.md`는 **append-only**(정정도 새 항목)이고, **이 판이 어떻게 틀렸는지**가 사라지면 다음 사람이 같은 오독을 한다. 기각 — 새 항목. (c) **완주 선언을 철회한다** — ⓐ가 「또 하나 못 섰다」이므로 그렇게 읽을 여지가 있다. 그러나 **완주 판정(D-120)의 기준은 `증거 완료`가 아니라 「✅ 또는 이유와 함께 못 섰다」**이고, 이 정정은 **그 「이유」를 더 정확하게 만든 것**이지 판정을 뒤집는 것이 아니다. 기각.
- **정직 유보**: ⓐ **이 오독은 최종 리뷰도 잡지 못했다** — 리뷰어의 R6이 「M3는 과소 주장」이라며 올릴 것을 권했고 나도 그 근거로 조건을 적었다. **둘 다 공통 요건 목록을 끝까지 읽지 않았다.** 리뷰가 만능이 아니라는 실증이다. ⓑ **공통 요건 ④⑤가 M3에 대해 실제로 충족되는지는 이 판이 개별 검증하지 않았다** — 게이트·대장이 받친다고 보았을 뿐이다. ⑥이 어차피 미충족이라 판정이 갈리지 않아 더 재지 않았다. ⓒ **SAP 접속 0회**(전 구간 P0).
- **영향**: **수정** = `docs/BLUEPRINT.md`(M3 증거 칸 · M-표 위 경고 블록) · `HANDOFF.md`(CI 결과 기록 · 「다음 세션이 할 일」의 M3 조건). **불변** = 코드 · 번들 · 핀 · 대장 · 완주 판정(D-120 기준 그대로 성립).

## D-126 · 2026-08-23 · 끝그림 ④ **후속 회수** — 브랜드 단일이 판Z 직후에는 **미완이었다**(README 첫 화면 · 환경변수 2종 · 패키지 예시명) · **게이트를 한 이름에서 접두어 전체로 넓힌다**

- **맥락**: 완주 선언·push 후 **사용자가 GitHub README 첫 화면에서 「라이선스 MIT — 상류 고지 승계.」를 발견**했다. 확인해 보니 그 문구는 물론이고 **살아 있는 환경변수 2종**과 **사용자에게 권하는 SAP 패키지 이름 예시**에도 옛 브랜드가 남아 있었다. **끝그림 ④는 판Z 직후 시점에 미완이었다.**
- **왜 놓쳤나 — 세 겹이다**:
  ⑴ **판Z 작업자의 소유 범위에 `interactive/scripts/`가 없었다.** 브랜드 갈래를 맡은 작업자에게 준 목록은 `sapkit-engine/**` · `tool-catalog/` · 훅 5종 · 지식·페르소나였고, `gen-permissions.mjs`·`smoke-mcp.mjs`는 어느 작업자에게도 배정되지 않았다. **소유 범위를 파일 목록으로 자르면 목록 밖은 아무도 안 본다.**
  ⑵ **오케스트레이터의 최종 확인 grep이 검색어를 좁게 잡았다.** `sc4sap|paek|fork|차용|based on`으로 훑고 「README에 상류 언급 없음」이라고 보고했는데, 실제 문구는 **「상류 고지 승계」**였다. **한글 표현을 검색어에 안 넣었다** — 그 보고는 틀렸고, 사용자가 화면에서 직접 찾았다.
  ⑶ **가장 무거운 것 — 게이트가 한 이름만 감시하고 있었다.** `interactive/scripts/check-runtime-path-rename.mjs`의 `LEGACY_RE`가 `/\.sc4sap|SC4SAP_HOME_DIR/`였다. 그래서 **`SC4SAP_LITE_NS`와 `SC4SAP_AGENTS_DIR`는 게이트가 초록인 채로 살아남았다.** 「구 세대 토큰이 다시 나타나지 않는다」를 주장하는 게이트가 **한 이름만 재고 있었던 것**이다. **한 이름을 막으면 다음 이름이 들어온다.**
- **결정** (2026-08-23):
  ⓐ **개명 3건.** `SC4SAP_LITE_NS` → **`SAPKIT_TOOL_NS`**(`gen-permissions.mjs` · Claude 어댑터 README) · `SC4SAP_AGENTS_DIR` → **`SAPKIT_AGENTS_DIR`**(`smoke-mcp.mjs` · 그 음성시험) · `Z_SC4SAP_UTILS` → **`Z_SAPKIT_UTILS`**(`install-sap-assets.md` — **사용자에게 권하는 패키지 이름 예시**이지 실재 오브젝트가 아니다). 나머지 `SAPKIT_*`(HOME_DIR·PLUGIN_ROOT·GATE_PROBE 등)와 명명이 이제 일치한다.
  ⓑ **루트 `README.md`의 라이선스 줄을 다시 쓴다.** 「라이선스 MIT — 상류 고지 승계.」 한 줄은 **사실이지만 첫 화면에서 「남의 것을 이어받은 제품」으로 읽힌다.** 실제 구조는 반대다 — 제품 라이선스는 **루트 `LICENSE`(MIT · Hong Jaewon)**이고, 상류 저작물은 **`interactive/server/sap-assets/` 하나**다. 그 구분이 한 줄에 안 드러났다. 절을 만들어 **무엇이 내 것이고 무엇이 왜 남의 것인지**를 적는다(sap-assets는 이름을 바꾸거나 재생성하면 SAP 안에서 동작이 깨지므로 원본 그대로 싣는다).
  ⓒ **게이트를 접두어 전체로 넓힌다** — `LEGACY_RE`를 `/\.sc4sap|SC4SAP_[A-Z0-9_]+/`로. **이것이 이 회수의 핵심이다**: 개명 3건은 오늘의 청소지만, 이 한 줄이 **내일의 재발을 막는다.** 넓히자 곧바로 세 자리가 드러났고(아래 ⓓ) 그것이 이 변경의 값이다.
  ⓓ **넓히면서 드러난 두 자리를 `HISTORY`에 등재한다.** ⑴ **`sapkit-cli/fixtures/`** — 걸린 `SC4SAP_OOP_EX*`는 환경변수가 아니라 **은퇴한 ABAP 오브젝트명**이고, 그 코퍼스는 **검사기의 판정 기준선이라 되뜰 수 없다**(고치면 코퍼스 대조가 깨진다). 성격은 `ANCHORS`(SAP 안에 실재하는 이름)와 같다. ⑵ **`interactive/scripts/transform-personas.mjs`** — `sc4sap-custom` → 페르소나 변환기로 **아무도 부르지 않고**(전수 grep · 문서 언급 2건뿐) **최초 이식 커밋 `038085c2` 이후 한 번도 바뀌지 않았으며** 기본 경로가 다른 머신의 동결 원본을 가리킨다. **이식 시대의 유물**이고 R1이 이식 장부 게이트를 제거한 것과 같은 자리다 — **은퇴 후보로 등재만 한다.**
  ⓔ **끝그림 ④의 「도달」은 유지하되 그 문장에 이 회수를 적는다.** 판Z가 한 일(카탈로그 4파일 · 훅 마커 14 · 자기지칭 20줄)은 그대로 섰고, 여기서 닫은 것은 **그때 범위 밖이었던 세 자리**다. 「도달」을 취소하면 판Z의 성과까지 지워지고, 회수를 안 적으면 **같은 실수의 재발 경로가 기록되지 않는다.**
- **대안·기각**: (a) **`transform-personas.mjs`를 지운다** — 죽은 코드이고 동결 원본을 읽는 도구가 레포에 있는 것 자체가 안전 규칙과 긴장 관계다. 그러나 **삭제는 별건 판단**이고 사용자 글로벌 규칙이 「무관한 죽은 코드는 언급하되 지우지 마라」이다. 기각 — 등재하고 사용자 판단에 맡긴다. (b) **`LEGACY_RE`에 두 이름만 추가한다** — 오늘 발견분만 막는다. 그러나 **그것이 정확히 이 사고를 만든 방식**이다(한 이름만 감시). 기각 — 접두어 전체. (c) **`interactive/README.md:51`의 장황한 라이선스 서술도 함께 정리한다** — 내부 용어(「장부 226/226」·D-번호)가 사용자 대면 문서에 노출된다. 그러나 그 파일은 **플러그인 내부 구조 설명서**라 독자가 다르고, 서술 자체는 정확하다. 기각 — **범위를 넓히지 않는다**(오늘 이미 한 번 범위 밖을 놓쳐서 난 사고다). (d) **끝그림 ④를 「미완」으로 되돌린다** — 정직해 보인다. 그러나 **지금은 실제로 닫혔고**, 되돌리면 다음 사람이 「무엇이 남았나」를 다시 찾아야 한다. 기각 — ⓔ.
- **정직 유보**: ⓐ **이 자리는 리뷰도 게이트도 못 잡았고 사용자가 찾았다.** 최종 독립 리뷰(D-124)는 `sc4sap-mcp-tools` 잔존을 전수로 세었으나 **환경변수 갈래를 따로 세지 않았고**, 게이트는 ⑶ 때문에 구조적으로 못 봤다. **리뷰 2회 + 게이트 전종이 모두 초록인 채로 제품 첫 화면에 옛 브랜드가 나가 있었다** — 이 세션의 가장 값진 실패다. ⓑ **`interactive/README.md`의 라이선스 서술은 손대지 않았다**(대안 c) — 내부 용어 노출은 **남아 있다.** ⓒ **`transform-personas.mjs`는 여전히 레포에 있다.** ⓓ **개명한 두 환경변수를 실제로 설정해 돌려보지는 않았다** — `smoke-mcp` 음성시험이 `SAPKIT_AGENTS_DIR`를 실제로 쓰므로 그쪽은 30/30으로 받쳐지지만, `SAPKIT_TOOL_NS`는 **아무 시험도 그 변수를 설정하지 않는다**(기본값 경로만 밟힌다). ⓔ **SAP 접속 0회**(전 구간 P0).
- **영향**: **수정** = `README.md`(라이선스 절) · `interactive/scripts/{gen-permissions,smoke-mcp,test-smoke-mcp,check-runtime-path-rename}.mjs` · `interactive/adapters/claude/README.md` · `interactive/core/procedures/install-sap-assets.md` · `docs/BLUEPRINT.md`(④ 행). **불변** = 엔진 소스 · 제품 번들 · 핀 · 도구 표면 186/155 · 대장 · `interactive/LICENSE`(**상류 고지는 그대로** — 지우면 안 되는 것이다).

## D-127 · 2026-08-23 · 이식 시대 변환기 **은퇴** — D-126 ⓓ⑵의 「별건 판단」을 사용자가 내렸다

- **맥락**: D-126 ⓓ⑵가 `interactive/scripts/transform-personas.mjs`를 **은퇴 후보로 등재만** 하고 「지우는 것은 별건 판단이라 이 판에서 하지 않는다」고 적었다(사용자 글로벌 규칙: 무관한 죽은 코드는 언급하되 지우지 않는다). **그 판단을 사용자가 「지우자」로 내렸다.**
- **근거** (등재 시점보다 하나 무거워졌다):
  ⓐ **아무도 부르지 않는다** — 코드 참조 0(전수 grep). 남은 언급은 역사 문서 2곳뿐.
  ⓑ **최초 이식 커밋 `038085c2` 이후 한 번도 바뀌지 않았다.** 이식 시대는 끝났고(R1이 이식 장부 게이트 4종을 제거했다) 이 도구는 그 시대의 마지막 잔재였다.
  ⓒ **결정적 — 실수로 실행되면 동결 원본을 덮어쓴다는 것이 실증됐다.** 2026-08-23 이 세션에서 **셸 인용 실수**(마크다운 백틱이 `node -e "…"` 안에서 명령 치환으로 해석)로 **이 스크립트가 실제로 실행됐다.** `SRC`에서 읽고 `DST`(`D:/claude for SAP/sc4sap-lite/core/personas/…`)에 **쓰려다** `ENOENT`로 실패했다 — **동결 레포가 이 머신에 없어서 피해가 0이었을 뿐이다.** 원본이 있는 머신에서 같은 실수가 나면 **동결 레포를 덮어쓴다.** CLAUDE.md 안전 규칙 「동결 원본 무접촉 — 동결 레포(sc4sap-custom·sc4sap-lite)를 수정하지 않는다」와 정면으로 부딪히는 물건이 레포 안에 있었던 것이다.
- **결정** (2026-08-23):
  ⓐ **파일을 삭제한다.** 되살릴 일이 생기면 커밋 이력에서 꺼낸다 — git이 그 보험이다.
  ⓑ **게이트 `HISTORY`의 그 예외도 함께 지운다.** D-126 ⓓ⑵가 넣은 등재는 파일이 있을 때만 의미가 있다. **죽은 예외를 남기지 않는다** — 그 파일의 다른 주석이 이미 같은 원칙을 적어 두었다(「남겨 두면 다음 사람이 「이건 아직 뭔가를 막고 있나」를 다시 조사하게 된다」 — 판7.5 선례).
  ⓒ **역사 문서의 언급은 남긴다** — `interactive/docs/research/L5-review-response.md`는 그때의 실측 기록이고 `HISTORY`가 그 디렉터리를 이미 제외한다.
- **대안·기각**: (a) **남겨 두고 안전장치만 넣는다**(실행 시 동결 경로면 거부) — 되살릴 여지를 남긴다. 그러나 **아무도 안 쓰는 도구에 방어 코드를 얹는 것**이고, 그 코드도 유지 대상이 된다. 기각. (b) **환경변수 기본값만 안전한 경로로 바꾼다** — 가장 작다. 그러나 위험의 근원은 기본값이 아니라 **쓰이지 않는 쓰기 도구가 레포에 있다는 것**이다. 기각.
- **정직 유보**: ⓐ **이 스크립트가 실행됐을 때 `SRC`에서 무엇을 읽었는지는 확인하지 않았다** — 그 경로(`D:/claude for SAP/sc4sap-custom`)가 이 머신에 없음을 사후 확인했으므로 읽은 것도 없다고 판단했으나, **실행 중 stdout을 보존하지 않았다.** ⓑ **같은 부류의 도구가 더 있는지는 「동결 레포 경로를 담은 스크립트」 기준으로만 훑었다**(결과 이 하나). 다른 기준으로는 안 세었다. ⓒ **SAP 접속 0회**.
- **영향**: **삭제** = `interactive/scripts/transform-personas.mjs`. **수정** = `interactive/scripts/check-runtime-path-rename.mjs`(HISTORY 예외 제거) · `HANDOFF.md`. **불변** = 그 밖 전부.

## D-128 · 2026-08-23 · 브랜드 꼬리 4건 — **그중 하나는 존재하지 않는 슬래시 명령을 안내하고 있었다**(기능적 오류) · 제품 표면 전수 재확인

- **맥락**: D-126이 게이트를 접두어 전체로 넓혀 **환경변수 갈래**를 닫았다. 그러나 그 게이트는 **소문자 `sc4sap` 단독 토큰을 여전히 범위 밖**에 둔다(D-041 소관 — 차용 출처 고지가 그 이름을 써야 하기 때문). 사용자가 「더 고칠 게 없느냐」고 물어 **게이트가 못 보는 그 갈래를 손으로 전수**했다. **네 건이 더 나왔고 그중 하나는 문서 오류가 아니라 기능적 오류였다.**
- **결정** (2026-08-23):
  ⓐ **`interactive/server/sap-assets/README.md`가 `/sc4sap:setup`을 안내하고 있었다 — 존재하지 않는 명령이다.** 실제 명령은 `/sapkit:setup`이고, 사용자가 SAP 측 보조 오브젝트를 설치하려고 그 문서를 따라가면 **아무 일도 일어나지 않는다.** 브랜드 문제로 시작했지만 **결과는 깨진 안내**다. 고친다.
  ⓑ **vendored keyring 번들의 패키지 이름** `sc4sap-keyring-bundle` → `sapkit-keyring-bundle`. **참조자 0**(전수 grep)이라 식별용이고 개명이 안전하다. ⚠ 이것은 D-113 ⓒ④가 **②(외부는 정식 의존성만) 소관**으로 옮긴 「keyring 21의 정식 패키지 귀속」과 **다른 문제**다 — 그쪽은 **형태**(vendored ↔ npm)이고 이것은 **이름**이다. 형태 문제는 그대로 열려 있다.
  ⓒ **스킬 이름을 적은 파일 헤더 주석**(`// sc4sap:package-to-process`)과 **임시 디렉터리 접두어**(`sc4sap-svg-`, 참조자 0). 둘 다 이름만 옮긴다.
  ⓓ **남은 7건은 정당하므로 고치지 않는다** — 계보 서술(`the retired zrsc4sap_oop_ex* sample`) · 역사 서술(`The old consolidated sc4sap/CLAUDE.md no longer exists`) · 사고 이력(`a vanished marketplaces/sc4sap/ path`) · 구 엔진 출력 문구를 인용한 게이트 주석 · 이식 기록(TRANSFORM NOTE) · **구세대 판정 값**(`extract-*.mjs`의 `runtime_generation: … ? 'sapkit' : 'sc4sap'` — 이름이 아니라 **데이터 값**이고, 그 갈래가 뜻하는 것이 「구세대」다). **바꾸면 기록이 거짓이 되거나 값의 의미가 사라진다.**
- **대안·기각**: (a) **게이트를 소문자 `sc4sap`까지 넓힌다** — 이 갈래도 기계가 지키게 된다. 그러나 **차용 출처 고지·계보 서술이 그 이름을 반드시 써야 하고**(D-041이 그래서 범위 밖에 뒀다), 넓히면 정당한 80여 줄이 전부 위반으로 뜬다. 예외 목록으로 관리하려면 그 목록이 곧 「고지가 어디 있는지」의 두 번째 정본이 되어 갈라진다. 기각 — **이 갈래는 사람이 본다**는 것을 명시적으로 남긴다. (b) **`extract-*.mjs`의 판정 값도 바꾼다** — 표면상 일관된다. 그러나 그 값은 **「런타임 디렉터리가 구세대인가」를 기록**하는 것이라 `'sc4sap'`이 정확한 라벨이다. 기각.
- **정직 유보**: ⓐ **이 갈래는 앞으로도 기계가 지키지 않는다.** 오늘은 손으로 전수했지만 **다음에 누가 `sc4sap`을 새로 적으면 아무도 못 잡는다.** (a)를 기각한 대가다. ⓑ **`/sc4sap:setup` 오류가 언제부터 있었는지 추적하지 않았다** — 최소한 판Z 이전부터이며, **리뷰 2회와 게이트 전종이 이것을 못 봤다.** ⓒ **전수 범위는 `interactive/` 아래 `.md`·`.mjs`·`.json`이다** — 다른 확장자(`.ps1`·`.abap`·`.xml`)는 이번에 안 훑었다. ⓓ **SAP 접속 0회.**
- **영향**: **수정** = `interactive/server/sap-assets/README.md` · `interactive/server/runtime-deps/keyring/package.json` · `interactive/tools/spec/{render-process-images,screen-image-renderer}.mjs`. **불변** = 엔진 · 번들 · 핀 · 도구 표면 · 대장 · 게이트 로직.

## D-129 · 2026-08-23 · **상류 흔적 전수조사** — 레포 전체 텍스트 파일 1,279개 · **고칠 것 0** · 이 조사를 다시 하지 않도록 결과를 못박는다

- **맥락**: D-126·D-128이 브랜드 잔재를 두 번에 걸쳐 잡았고, 그때마다 **「이제 없다」고 한 뒤에 또 나왔다.** 사용자가 「찔끔찔끔 하지 말고 전수조사를 하라」고 지시했다. **레포 전체를 한 번에 훑었다** — 확장자 제한 없이, 텍스트 파일 **1,279개**(바이너리·`node_modules`·`.git`·`dist` 제외), 토큰은 `sc4sap` · `babamba` · `superclaude` · `s4sap` · `paek seunghyun`(대소문자 무시).
- **결과**: 상류 흔적 **약 1,220줄 / 309파일**. **전부 정당하다 — 고칠 것 0.** 분류는 이렇다:
  | 갈래 | 규모 | 왜 정당한가 |
  |---|---|---|
  | 고지·계보(`LICENSE`·`THIRD_PARTY_NOTICES`·`MIGRATION-MANIFEST`·`provenance/`) | 7파일 84줄 | **불가침** — 지우면 남의 코드를 내 것이라 하는 것이 된다 |
  | 결정 로그 `DECISIONS.md` | 123줄 | **append-only** — 정정도 새 항목 |
  | 날짜 박힌 역사 문서(설계·감사·연구·장부) | 18파일 174줄 | 그 시점의 실측 기록. 고치면 기록이 거짓이 된다 |
  | 현행 계획·상태 문서(HANDOFF·RUN-PLAN·BLUEPRINT·CLAUDE·AGENTS·copy-baseline) | 6파일 188줄 | 「무엇을 어떻게 걷어냈는가」를 서술하려면 그 이름이 필요하다 |
  | 시험 자산·픽스처 | 87파일 197줄 | **구 세대가 무시되는지**를 시험하려면 그 이름을 입력으로 써야 한다 |
  | 게이트 자신(`check-runtime-path-rename.mjs`) | 13줄 | 토큰을 **정의**하는 자리 |
  | 프론트매터 계보(`source: sc4sap-custom/…` · `- babamba2/superclaude-for-sap@…`) | 약 100줄 | 차용 출처 고지 |
  | **실재 ABAP 오브젝트명**(`zcl_s4sap_cm_*` · `zcx_s4sap_excp` 등) | 120줄 | **고객 SAP에 실재하는 이름** — D-079 ⑥ 무접촉 |
  | `@babamba2/*` **npm 패키지 이름** | 약 60줄 | 대장의 위임형 판정과 「무엇을 참조해 자작했는가」 주석이 그 이름을 알아야 한다 |
  | `sap-assets/*.abap` 안의 문구 | 2줄 | **SAP에 설치되는 무접촉 자산**(D-079 ⑥) |
  | `keychain:sc4sap/` · 은퇴 ABAP 프로그램명 · 구 엔진 출력 인용 · 이식 기록 · 구세대 판정 값 | 소수 | 각각 게이트 앵커 · 계보 · 인용 · 기록 · **데이터 값** |
- **결정** (2026-08-23):
  ⓐ **고칠 것이 없다 — 이 조사를 결론으로 못박는다.** 다음 사람이 「제품에 옛 브랜드가 남았나」를 다시 전수하지 않도록 **범위와 결과를 여기 적는다.**
  ⓑ **레포 밖 잔재 하나를 확인했다** — 이 머신에 `.sc4sap/`(구세대 런타임 디렉터리)가 남아 있으나 **git에 추적된 적이 없고**(`git ls-files` 공집합) `.git/info/exclude`가 막는다. **제품·레포와 무관한 개발자 머신의 잔재**다. 지우지 않았다(사용자 소유).
  ⓒ **이 갈래는 앞으로도 기계가 지키지 않는다**(D-128 유보 ⓐ의 재확인). 소문자 `sc4sap`을 게이트에 넣으면 위 정당한 100여 줄이 전부 위반으로 뜬다. **사람이 본다.**
- **정직 유보**: ⓐ **바이너리·`dist/`·`node_modules`는 안 훑었다.** 제품 번들(`server.bundle.cjs`)은 훑었고 그 안의 흔적은 소스에서 온 것이라 소스 판정과 같다. ⓑ **토큰 5종으로만 훑었다** — 상류가 다른 이름을 쓴 자리가 있다면(예: 저작자의 다른 표기) 안 걸린다. ⓒ **「정당하다」는 판정은 갈래 단위이지 줄 단위 전수 검토가 아니다** — 1,220줄을 한 줄씩 읽지는 않았고, 갈래가 명확한 것(고지·시험·ABAP 오브젝트명)은 표본으로 확인했다. **줄 단위로 틀린 것이 섞여 있을 가능성은 남는다.** ⓓ **SAP 접속 0회.**
- **영향**: **수정 없음**(조사 결과 기록만). **불변** = 전부.

## D-130 · 2026-08-23 · **`sap-assets/` 30을 자작 재작성 대상으로 올린다** — D-079 ⑥과 D-103 ⓓ를 뒤집는다 · 이름까지 개명(`S4SAP`/`ZMCP` → `SAPKIT`) · 「고지 0건」이 다시 도달 가능해진다

- **맥락**: 완주 선언 뒤 **사용자가 근본을 짚었다** — 「우리 목표를 잊은 거냐. 저것 자체를 우리가 만드는 것까지 해야 하는 것 아니냐」. 옳다. 끝그림 ①은 **「몸통은 전부 자작」**인데 `interactive/server/sap-assets/`의 **7,087행이 상류 코드 그대로**였고, 이 세션은 그것을 **「영구 존치」로 승계한 채 완주를 선언**했다. **승계한 근거를 다시 읽어 보니 그 근거가 저작권 판정이 아니었다.**
- **실사** (이 판이 새로 잰 것):
  ⑴ **D-079 ⑥은 저작권 결정이 아니다.** 원문은 「**기설치된** `ZMCP_ADT_*`를 그대로 호출한다 · SAP 오브젝트 무접촉 원칙 · **기설치본 재사용** · **추가 SAP 작업 0**」이다 — **작업 절약** 결정이지 「상류 저작물이라 손댈 수 없다」가 아니다. 그런데 `interactive/LICENSE`가 그것을 **「Upstream, unmodified since import … the reason this notice never fully retires」**로 적었고, D-103 ⓓ가 그 위에서 **「고지 0건은 도달 불가」**를 선언했다. **한 결정이 다른 층위로 번역되며 「못 한다」가 됐다.**
  ⑵ **파일은 실제로 상류 것이 맞다 — 바이트까지 같다.** 동결 원본 `sc4sap-custom/abap/`과 대조: **29/29 바이트 동일 · 다름 0 · 없음 0**. 즉 「Upstream, unmodified」라는 서술 **자체는 정확하다.** ⚠ 사용자가 자기 SAP에 설치한 오브젝트는 사용자가 만든 것이나, **레포에 든 파일은 상류에서 복사한 것**이라 저작권 판정이 갈린다. **그래서 고지가 필요했던 것이고, 재작성하면 그 필요가 사라진다.**
  ⑶ **규모 = 29파일 7,087행.** 두 갈래다 — **ZMCP 계열 15파일 3,213행**(엔진이 이름으로 직접 호출하는 통신 백엔드)과 **ALV 핸들러 7파일 + xml 7, 3,656행**(제품이 내놓는 샘플 프로그램이 상속하는 공통 클래스 · 최대 파일은 `zcl_s4sap_cm_alv.clas.abap` **1,922행**).
  ⑷ **검증 수단이 있다.** 동봉 오프라인 검사기(`interactive/checker/`)가 이 `.abap`을 실제로 lint한다(실측 — `zmcp_adt_textpool.abap`에 findings 4·Error 0). **SAP 없이 문법·규칙 검증이 된다.**
  ⑸ **새 이름이 전부 30자 이내다**(ABAP 한계). 셋이 정확히 30자(`ZSAPKIT_ADT_DDIC_{DOMA,DTEL,TABL}_READ_ECC`)라 **더 늘릴 여지가 없다**.
- **결정** (2026-08-23):
  ⓐ **D-079 ⑥을 뒤집는다 — `sap-assets/`를 자작 재작성 대상으로 올린다.** ⑥의 취지(추가 SAP 작업 0 · 기설치본 재사용)는 **그때의 비용 판단**이었고, 지금은 **끝그림 ①이 그 비용을 치를 이유**가 된다. D-079 ⑦이 「범위를 깎는 방향의 후속 제안은 D-079를 뒤집는 것이고 별도 D-항목을 요구한다」고 적었는데, 이것은 **범위를 넓히는 방향**이고 같은 이유로 별도 항목이 필요하다 — **이 항목이 그것이다.**
  ⓑ **D-103 ⓓ의 「고지 0건 도달 불가」도 함께 뒤집힌다.** 그 판정의 **유일한 근거가 `sap-assets/` 30의 영구 존치**였다(`interactive/LICENSE`가 「the reason this notice never fully retires」로 명시). 재작성이 끝나면 **`interactive/LICENSE`의 상류 고지가 실제로 은퇴 가능해진다.** ⚠ **끝나기 전에는 아니다** — 고지는 재작성 완료·검증까지 그대로 둔다.
  ⓒ **이름도 개명한다**(사용자 확정): `ZCL_S4SAP_CM_*` → `ZCL_SAPKIT_CM_*` · `ZCX_S4SAP_EXCP` → `ZCX_SAPKIT_EXCP` · `ZIF_S4SAP_CM` → `ZIF_SAPKIT_CM` · `ZMCP_ADT_*` → `ZSAPKIT_ADT_*` · `ZCL_ZMCP_ADT_{DPC,MPC}` → `ZCL_ZSAPKIT_ADT_{DPC,MPC}` · 서비스 `ZMCP_ADT_SRV` → `ZSAPKIT_ADT_SRV` · 함수그룹 `ZMCP_ADT_UTILS` → `ZSAPKIT_ADT_UTILS`.
  ⓓ **방식 = 참조-재저작**(판3.x·판3.7 선례 · D-079가 명시한 방식). **기능을 이해하고 새로 쓴다 — 축자 복사 금지.** ⚠ **인터페이스는 정확히 보존한다** — 함수모듈 파라미터 이름·타입·방향, JSON 액션 이름, 클래스 공개 메서드 시그니처. 우리 엔진이 그것을 이름으로 호출하고(`gateway.ts`의 `DISPATCH_FM = 'ZMCP_ADT_DISPATCH'`) 제품 샘플이 그 클래스를 상속하기 때문이다. **인터페이스는 기능적 요구라 표현의 자유도가 낮고, 그것을 바꾸면 재저작이 아니라 재설계가 된다.**
  ⓔ **검증은 두 층이다.** ⑴ **오프라인** — 동봉 검사기 lint **Error 0** + 인터페이스 보존 대조(파라미터·시그니처 표를 원본과 기계 대조) + 독립 리뷰. ⑵ **SAP 실기** — 사용자 SAP에 새 이름으로 설치해 실제로 도는지. **접속이 막혀 있으므로 이 판은 ⑴까지다.** `짓기`와 `증거`를 가르는 D-082의 눈금을 여기에도 그대로 쓴다.
  ⓕ **판을 가른다** — 한 판에 7,000행을 넣으면 리뷰가 무의미해진다. **판S1 = ZMCP dispatch·textpool·flush 계열**(1,302행 · 제품 직결) · **판S2 = ZMCP DDIC 계열**(7파일 1,706행) · **판S3 = DPC/MPC + ALV 소형**(약 500행) · **판S4 = ALV 대형**(`cm_alv` 1,922 + `tree_event` 855 + `alv_event` 571 = 3,348행). 각 판마다 검사기 + 리뷰.
  ⓖ **배선 갱신은 마지막 판이 한다** — 엔진 `gateway.ts`의 호출 이름 · 제품 샘플 3종(`zsapkit_oop_ex*.prog.abap`)의 상속 대상 · 설치 절차 문서 · 재번들. **재작성이 다 끝나기 전에 배선을 바꾸면 기설치본과 어긋난 채로 제품이 나간다.**
- **대안·기각**: (a) **이름만 바꾸고 코드는 그대로 쓴다** — 싸다. 그러나 **코드가 상류 것이면 이름을 바꿔도 상류 저작물**이고 고지는 그대로 필요하다. 오히려 **출처를 흐리는 개악**이다. 기각. (b) **재작성하되 이름은 유지한다** — 사용자 SAP에 재설치가 필요 없다. 그러나 끝그림 ④(브랜드 단일)가 SAP 측 오브젝트 이름에서 계속 열려 있고, 무엇보다 **사용자가 이름까지 바꾸기로 정했다.** 기각. (c) **ZMCP만 하고 ALV는 둔다** — ZMCP가 제품 직결이라 우선순위가 높다. 그러나 ALV 3,656행이 남으면 **고지도 남는다** — ⓑ의 목표가 반쪽이 된다. 기각(다만 **판 순서**로는 ZMCP가 먼저다 — ⓕ). (d) **SAP 접속이 돌아온 뒤에 착수한다** — 검증까지 한 판에 닫힌다. 그러나 접속 복구가 **언제일지 모르고**, 오프라인으로 지을 수 있는 것을 접속에 인질로 잡는 것은 D-082가 이미 기각한 형태다. 기각.
- **정직 유보**: ⓐ **이 판은 완주 선언을 무효로 만든다 — 그렇게 적는다.** D-120이 정의한 완주는 **그때의 끝그림 정의** 위에서 성립했고, 이 항목이 **끝그림 ①의 미달을 새로 인정**했다. 「완주했다」는 서술은 `sap-assets` 재작성이 끝날 때까지 **철회**되어야 한다. ⓑ **7,087행 ABAP을 SAP 없이 재작성한다** — 문법은 검사기가 잡지만 **런타임 동작은 아무도 못 잰다.** 「지었다」와 「된다」 사이가 이 자산에서는 특히 멀다(ECC 계열은 구버전 SAP 전용 갈래라 이 머신에서 재현할 시스템조차 없다). ⓒ **인터페이스 보존이 어디까지인지는 파일마다 판단이 든다** — JSON 액션 문자열·파라미터 이름은 명백하나, 내부 헬퍼의 형태는 자유다. **그 경계를 판마다 적는다.** ⓓ **재설치 부담은 사용자 몫이다** — 새 이름으로 설치하고 기존 5개(+ZMCP 계열)를 어떻게 할지는 사용자 SAP의 일이다. ⓔ **검사기가 ABAP 전 문법을 덮지 않는다** — 이 레포의 검사기는 규칙 집합이지 SAP 컴파일러가 아니다. lint Error 0이 「활성화된다」를 뜻하지 않는다. ⓕ **SAP 접속 0회**(이 결정은 P0).
- **영향**: **재작성** = `interactive/server/sap-assets/` **29파일 7,087행**(+ 파일명 개명). **후속 수정**(마지막 판) = `sapkit-engine/src/rfc/gateway.ts` · 제품 샘플 3종 · 설치·문제해결 절차 문서 · `interactive/LICENSE`(고지 은퇴) · `docs/BLUEPRINT.md`(끝그림 ①③ 재판정) · 재번들. **불변**(이 항목 시점) = 도구 표면 186/155 · 대장 · 엔진 소스 · 제품 번들.

## D-131 · 2026-08-23 · 판S1~S5 완주 — **`sap-assets/` 7,087행 자작 재저작 + 개명 + 배선** · 끝그림 ①이 파일 단위로 닫혔다 · 판단 3건 결재

- **맥락**: D-130이 방향을 정했고 다섯 판이 집행했다. **판S1**(dispatch·textpool·flush 5파일) · **판S2**(DDIC 8파일) · **판S3**(OData 2 + ALV 소형 4 + xml 4) · **판S4**(ALV 대형 3 + xml 3) · **판S5**(배선). 옛 자산 29파일은 삭제됐고 `sap-assets/`에 옛 이름 잔존은 **0**이다.
- **결과**:
  | 축 | 값 |
  |---|---|
  | 재저작 | 29파일 **7,087 → 7,565행**(주석 신규 저작분 포함) |
  | 문법 | lint **Error 26 → 0**(원본 결함이었다) · Warn 60 → 8(남은 8은 JSON 리터럴 안이라 고치면 계약이 깨진다) |
  | **축자 겹침** | **판3.x와 같은 기준(60자 초과)으로 17행 · 고유 15줄** — 그 15줄은 **전부 계약**(DDIC 타입 선언 · 선택화면 파라미터 · SAP 프레임워크 재정의 시그니처 · OData property · 공개 메서드 시그니처). 나머지 겹침 2,604행은 `ENDIF.`류 키워드 506 + 25자 이하 짧은 줄 2,024 + 26~60자 선언 74다. **주석 겹침은 ALV 3종에서 0**(0/212 · 0/55 · 0/59) |
  | 인터페이스 보존 | **기계 대조로 증명** — 공개 표면 문장 단위 비교에서 **원본에만 0 / 새것에만 0**(ALV 3종 44+17+25 문장) · `FUNCTION` 시그니처 8/8 바이트 동일 · SAP 표준 API 호출·JSON 리터럴·SELECT문 전량 동일 |
  | 배선 | 엔진 소스 **64파일 143곳** · 시험 **27파일 55곳** · 도구 설명 9곳 · 제품 샘플 3 + 문서 10 |
  | 번들 | **1.3.0** · 3,859,279 B · 소스 핀 `f85049fd` · 새 이름 6곳 반영 · 옛 이름 0 |
  | 게이트 | 엔진 전종 + 제품 9종 + 음성시험 9종 **전부 exit 0** · jest **4,261** · 도구 표면 **186/155 불변** |
- **덤으로 잡은 원본 결함**: ⓐ 문법 Error 26건(한 줄 두 문장 · 이중 마침표) ⓑ **컴파일 불가로 보이는 죽은 코드 3덩이**(`CHANGING` 위치의 인라인 선언 · `generate( )` 반환을 존재하지 않는 클래스로 캐스트 · 구조 라인 타입에 위치 지정 단축형) — 결과를 아무도 쓰지 않아 지워도 동작이 보존되고, 남기면 활성화가 막힌다 ⓒ **BAdI 조회의 `active` 누수**(`SELECT SINGLE` 미적중 시 직전 구현의 값이 남는다).
- **일부러 보존한 원본 결함 3건** — 고치면 **기존 사용자 프로그램의 런타임 동작이 바뀐다.** 각각 코드 주석에 명시했다: ⓐ 트리 `MT_EVENTLIST`에 `HANDLE_ITEM_DOUBLE_CLICK` 행이 없어 영원히 라우팅되지 않는다(행을 더하면 「모든 행에 METHOD를 채우는」 프로그램이 없는 메서드를 동적 호출하게 된다) ⓑ `bind_grid_events`에 `HANDLE_ONDROP` 갈래가 없어 그 이벤트가 발화하지 않는다 ⓒ 트리 `constructor`가 `REPID`를 `IV_REPID`가 아니라 `SY-CPROG`로 채운다.
- **결정 — 판단 3건 결재** (2026-08-23):
  ⓐ **`_ECC`는 함수모듈 이름이 아니다 — D-130 ⑸를 정정한다.** 그 항목이 「새 이름이 전부 30자 이내이고 셋은 정확히 30자」라 적었는데, **파일 stem을 오브젝트명으로 오독한 것**이다. 근거: 원본 `FUNCTION` 문에 `_ecc`가 없고 · `install-sap-assets.md`가 **「FM object name invariant — no `_ecc` suffix」**를 불변으로 적으며 · S/4판과 ECC판이 **같은 FM 이름 하나**를 선언한다. **두 작업자가 독립적으로 같은 결론에 도달했다.** 실제 이름은 21~26자이고 30자 한계에 여유가 4자 이상이다.
  ⓑ **`GetBadiImplementations` description의 개명을 채택한다 — 발행 계약의 변경이다.** 그 설명은 **되뜰 수 없는 채록본**(`harness/old-surface/m1-tools.json`)과 바이트 대조된다(엔진 jest 「발행 계약」 + 게이트 「표면 ⓐ」). 채택 근거: **설명이 구 이름을 계속 말하면, 자산이 삭제된 뒤 SAP에 없는 오브젝트를 찾으라고 시키는 셈**이다. 집행 방식이 중요하다 — **채록본은 손대지 않았다.** 대신 `gates/surface.mjs`에 개명 예외표(`RENAMED_SAP_ASSETS`, 현재 1건)를 등재해 **대조 직전에 그 이름 하나만 옮겨 문다**. **`description`에만 걸고 `name`·`inputSchema`·`execution`은 바이트 대조 그대로**라, 그 표에 없는 글자가 움직이면 여전히 실패한다(fail-closed). 음성시험이 합성 표면에도 같은 예외를 태우도록 배선돼 52/52 유지.
  ⓒ **「구는 …로 우회했다」류 과거형 주석의 FM 이름도 옮긴다.** 7~10곳이 은퇴한 포크를 인용하는데, **옛 포크의 파일 경로는 그대로 두고 FM 이름만** 옮겼다. 근거: 괄호 안은 「이 도구가 타는 와이어」를 말하는 자리이고 **가리키는 SAP 오브젝트의 정체는 하나**이며 그 이름이 바뀌었다. 고고학은 경로 인용이 지킨다.
  ⓓ **SAP 안에서 보이는 단문 텍스트도 옮긴다** — `MCP ADT Utility Functions` → `SAPKIT ADT …` 등 10곳. **SE37에서 개발자가 읽는 문구**라 브랜드 단일(D-123)의 연장이다. 판S5 작업자가 「확정 매핑에 없다」며 남긴 것을 오케스트레이터가 결재해 집행했다.
  ⓔ **끝그림 ①이 파일 단위로 닫혔다.** 「몸통은 전부 자작」의 마지막 예외였던 `sap-assets/` 30이 사라졌다. ⚠ **`interactive/LICENSE`의 상류 고지는 아직 지우지 않는다** — D-130 ⓑ가 「재작성 완료·검증까지 그대로 둔다」고 정했고, **검증(SAP 실기)이 아직 없다.**
- **대안·기각**: (a) **`GetBadiImplementations` 설명을 옛 이름으로 둔다** — 채록본 대조가 예외 없이 유지된다. 그러나 **없는 오브젝트를 안내하게 된다.** 기각 — 다만 되돌리기는 한 줄 + 게이트 예외 3곳이다. (b) **채록본을 고친다** — 예외표가 필요 없다. 그러나 그 파일은 **재채록 수단이 없는 기준**이고(CLAUDE.md) 손으로 고치면 게이트가 거부한다. 기각. (c) **원본 결함 3건도 함께 고친다** — 더 나은 코드가 된다. 그러나 **기존 사용자 프로그램의 동작이 바뀐다.** 기각 — 주석으로 남긴다. (d) **단문 텍스트는 매핑 밖이니 두다** — surgical 원칙에 맞다. 그러나 SE37에 옛 브랜드가 그대로 뜬다. 기각.
- **정직 유보**: ⓐ **SAP에서 문법검사·활성화를 한 번도 하지 못했다.** 오프라인 검사기의 `lint`/`parse`가 전부이고 **그것은 ABAP 컴파일러가 아니다** — DDIC 타입 존재 여부·FM 시그니처 일치·표준 클래스 메서드 이름을 보지 못한다. **29파일 전량이 `DRAFT`다.** 「지었다」와 「된다」 사이가 이 자산에서는 특히 멀다. ⓑ **ECC 갈래는 재현할 시스템조차 없다** — 8파일이 구버전 SAP 전용이고 이 환경에 그 시스템이 없다. ⓒ **작업자들이 남긴 개별 유보가 더 있다** — 구조 컴포넌트를 `TABLES` 실인자로 넘기는 형태 · `INSERT TEXTPOOL … STATE` 에 변수 사용 · `DISVARIANT-REPORT` 컴포넌트 이름 · `cl_salv_table=>factory`의 선언 예외 범위 · `ZCX_…=>RAISE`가 `ATTR1~4`에 속성 이름 대신 텍스트를 넣는 상류 설계. **전부 활성화 때 드러난다.** ⓓ **메시지 클래스 `S_UNIFIED_CON`은 손대지 않았다** — 설치 대상 시스템에 존재해야 하는 외부 의존이고, 옮기려면 메시지 클래스 자체를 만드는 별개 결정이 필요하다. ⓔ **`gates/surface.mjs`의 예외는 「지금 1건」에 기대고 있다** — 다른 도구의 설명에 SAP 자산 이름이 들어오면 게이트가 실패한다(fail-closed로 의도했다). ⓕ **사용자 SAP 재설치는 사용자 몫이다** — 이 판부터 제품은 `ZSAPKIT_ADT_*`를 부르므로 옛 이름으로 설치된 시스템은 그대로면 동작하지 않는다. ⓖ **SAP 접속 0회**(전 구간 P0).
- **영향**: **재저작·삭제** = `interactive/server/sap-assets/` 29파일 교체. **수정** = `sapkit-engine/src/` 64파일 · 시험 27파일 · `gates/surface.mjs`·`test-gates.mjs` · `interactive/core/` 10파일 · 제품 번들 **1.3.0**. **불변** = 도구 표면 186/155 · 대장 · 요구 급 산식 · `interactive/LICENSE`(**검증 전까지 유지**).

## D-132 · 2026-08-23 · **SAP 실기 검증 성립** — 재저작 자산 9종이 실제 시스템에서 활성화됐다 · 오프라인이 못 본 결함 **3건**을 SAP이 잡았다 · 문서 오류 1건 반증

- **맥락**: D-130 ⓔ가 검증을 두 층으로 갈랐다 — ⑴ 오프라인(검사기 lint + 인터페이스 대조 + 리뷰) ⑵ **SAP 실기**(설치·활성화). D-131 정직 유보 ⓐ가 「29파일 전량이 `DRAFT`다 · 오프라인 검사기는 ABAP 컴파일러가 아니다」라고 적었다. **사용자가 VPN으로 KR-DEV를 열어 ⑵가 가능해졌다.**
- **접속의 실제** (기록해 둘 것): 활성 프로파일 전환 후에도 **MCP 세션이 옛 프로파일을 물고 있었다**(`ReloadProfile`이 `alias: null`을 냈다 — 프로파일 포인터를 못 읽고 이전 `sourcePath`를 유지). 재시작 없이 푸는 길이 없어 **MCP를 우회했다** — 제품 번들을 `MCP_ENV_PATH`·`NODE_PATH`로 직접 띄우는 짧은 stdio 클라이언트를 세워 그것으로 전 작업을 했다(`harness/recorder/childProcessTransport.ts`가 쓰는 것과 같은 기동 방식). ⚠ **그 우회가 이 판을 가능하게 했다** — 같은 상황이 또 오면 같은 길이 있다.
- **결과 — 9종 활성화**: `ZIF_SAPKIT_CM` · `ZCX_SAPKIT_EXCP` · `ZCL_SAPKIT_CM_OALV` · `ZCL_SAPKIT_CM_OTREE` · `ZCL_SAPKIT_CM_ALV_EVENT` · `ZCL_SAPKIT_CM_TREE_EVENT` · `ZCL_SAPKIT_CM_ALV`(1,792행) · `ZSAPKIT_ADT_DISPATCH` · `ZSAPKIT_ADT_TEXTPOOL`(+ 함수그룹 `ZSAPKIT_ADT_UTILS`). 전부 `$TMP` · `activated: true` · errors 0 · warnings 0 · `GetInactiveObjects`에 **부재**(= 비활성 잔재 없음).
  **되읽기 대조**: 클래스 7종 중 **6 MATCH**, 1건은 `##adt_suppress_generation` 프라그마 차이 — **SAP이 예외 클래스 생성자에 자동으로 붙이는 것**이라 우리 소스의 문제가 아니다(행 수 155/155 동일). 함수모듈 2종은 **바이트 동일**.
- **SAP이 잡은 결함 3건 — 오프라인 검사기는 전부 통과시켰다**:
  ⓐ **메서드 밖 주석**(`ZCL_SAPKIT_CM_ALV`) — ADT는 클래스 구현부를 **메서드별로 쪼개 저장**하므로 어느 메서드에도 속하지 않는 주석은 넣을 자리가 없다(`The class contains unknown comments which can't be stored`). 구분선 5줄이 걸렸고 각 메서드 첫 줄로 옮겨 해소했다. ⚠ **성공한 클래스 5종은 그 주석이 0건이었다 — 상관이 완벽했다.**
  ⓑ **`RPY_DYFIELD`가 이 시스템에 없다** — 아래 「문서 반증」 참조.
  ⓒ **`SWBSE_MAX_LINE_TAB`은 제네릭 타입**이라 구조체 컴포넌트로 못 쓴다(`Use this type only for typing field symbols and formal parameters`). ⚠ **판S1 작업자가 정직 유보에 「그 타입의 행 레이아웃을 직접 확인하지 못했다」고 적어 둔 바로 그 자리**다 — 유보가 실측으로 회수됐다. 덤으로 `SWBSE_MAX_LINE`은 이 시스템에서 `GetStructure`·`GetDataElement` 어느 쪽으로도 안 잡힌다.
- **문서 반증 1건**: `install-sap-assets.md`가 「`RPY_DYCATT` / `RPY_DYFIELD` exist on S/4HANA but not ECC 7.40」이라 적는다. **이 S/4HANA 757 시스템에서 실측하니 `RPY_DYCATT`는 있고 `RPY_DYFIELD`는 없다.** 그리고 **SAP에 설치된 개명 전 원본**(`ZMCP_ADT_DISPATCH`)을 읽어 보니 그것도 `dycatt_tab`·`dyfatc_tab`을 쓴다 — 즉 **레포의 S/4 소스가 이 시스템에서 원래부터 설치되지 않는 형식이었고**, 재저작본이 그것을 충실히 보존해 같은 문제를 물려받았다. 실측을 따라 두 타입을 `dycatt_tab`/`dyfatc_tab`으로 고쳤다.
  ⚠ **가장 값진 도구는 「SAP에 깔린 원본을 읽는 것」이었다** — 정답이 이미 시스템 안에 있었다. 세 결함 모두 그 대조로 풀렸다.
- **결정** (2026-08-23):
  ⓐ **번들 1·3의 실기 검증이 성립했다.** D-130 ⓔ의 ⑵층이 이 9종에 대해 닫힌다. **`DRAFT` → `PROVISIONAL_WRITE`가 아니라 활성 상태**다(생성·소스 반영·활성화·되읽기 네 단계 전부).
  ⓑ **읽기 방향의 구·신 차이를 장부에 등재했다**(**D140**). 흐름로직 읽기가 구는 문자열 배열을, 신은 `[{LINE}]`을 낸다 — 신 엔진의 `flowLogicOf`가 `record['LINE']`을 읽으므로 구 형식으로는 **빈 줄만 돌아온다.** 등재 없는 차이는 결함으로 다룬다는 규칙에 따라 사람용 장부에 넣었다.
  ⓒ **소스 3파일을 고쳤다** — `zcl_sapkit_cm_alv.clas.abap`(배너 주석 5줄 이동) · `zsapkit_adt_dispatch.abap`(타입 2곳 + 흐름로직 형식 분리 +51/-7). **재저작 원칙은 그대로다** — 고친 근거가 전부 SAP 실측이고, 원본 코드를 옮겨 오지 않았다.
  ⓓ **`interactive/LICENSE`의 상류 고지는 아직 내리지 않는다.** D-130 ⓑ가 「재작성 완료·검증까지」를 조건으로 걸었는데, **검증이 선 것은 29파일 중 9종**이다. ECC 8종은 이 시스템에서 밟히지 않고(S/4라 Step 2를 건너뛴다) OData 2종 + `flush_cache`는 서비스가 없어 미설치다. **부분 검증으로 고지를 내리지 않는다** — 별도 판단으로 남긴다.
- **대안·기각**: (a) **MCP 세션이 낫기를 기다린다** — 재시작하면 풀린다. 그러나 재시작은 사용자 조작이고, 우회가 **더 재현 가능한 경로**였다(기동 인자가 코드에 남는다). 기각. (b) **ECC 8종도 이 시스템에 올려 본다** — 검증 범위가 넓어진다. 그러나 그것들은 **ECC 7.40 전용**이고 S/4에서는 `install-sap-assets.md`가 **Step 2를 통째로 건너뛰라**고 못박는다. 올리면 문서를 어기는 것이고 실패가 예정돼 있다. 기각. (c) **읽기 방향을 구와 같게 맞춘다** — 차이가 안 생긴다. 그러나 **신 엔진이 그 출력을 못 읽는다.** 기각 — D140 등재.
- **정직 유보**: ⓐ **런타임 왕복은 실증되지 않았다.** 확인된 것은 **설치·활성화·되읽기**까지다. `GetScreen` e2e를 시도했으나 프로파일의 `SAP_RFC_ODATA_SERVICE_URL`이 구 `ZMCP_ADT_SRV`를 가리켜 옛 게이트웨이로 갔고 HTTP 500이 났다. **「ABAP이 활성화됐다」와 「도구가 동작한다」는 다른 말이다.** ⓑ **29파일 중 9종만 검증됐다** — ECC 8종·OData 2종·`flush_cache`·DDIC 브리지는 미설치다. ⓒ **`$TMP`에 설치했다** — 로컬 오브젝트이고 이송 불가다(절차가 그렇게 정한다). 정식 배포 시 패키지는 별도 판단이다. ⓓ **구 오브젝트(`ZMCP_*`)를 지우지 않았다** — 읽기만 했고, 같은 시스템에 신·구가 함께 있다. 정리는 사용자 소관이다. ⓔ **72자 초과 흐름로직 줄은 쓰기에서 잘린다**(구와 같은 동작) — 조용한 절단이라 주석에 명시했다. ⓕ **P3 write를 실제로 했다** — DEV tier · `$TMP` · attended · 새로 만드는 객체뿐. 안전 규칙 위반 없음.
- **영향**: **수정** = `interactive/server/sap-assets/{zcl_sapkit_cm_alv.clas.abap,zsapkit_adt_dispatch.abap}`. **append** = `sapkit-engine/harness/DIVERGENCES.md`(D140). **SAP 측** = `$TMP`에 오브젝트 10종 신설(FUGR 1 + FM 2 + INTF 1 + CLAS 6). **불변** = 엔진 소스 · 번들 · 핀 · 도구 표면 · `interactive/LICENSE`.

## D-133 · 2026-08-24 · **D-118 정정 — 채록본 부재를 등재한다** — 실왕복은 산문 4곳에만 있고 raw 기록은 어디에도 없다 · D-118의 사실 자체를 부정하지 않는다

- **맥락**: `HANDOFF.md` 재개점 「남은 것 ⑹ 그 밖」이 "D-118 채록본 부재"를 잡부채로 잡아 두었다. D-121 R2가 이미 같은 자리를 짚었지만(**"D-118의 실측에 채록본이 없고"**) 그 판이 고친 것은 `sapkit-engine/harness/DIVERGENCES.md`의 재현 경로 서술뿐이었고, **`DECISIONS.md` 자신에는 이 사실이 한 번도 항목으로 서지 않았다**(D-121 정직 유보 ⓑ: "R2를 경량으로 닫았으므로 채록본 부채는 존속한다"). `CLAUDE.md`가 "D-번호를 인용·재해석하기 전 원문을 확인한다"를 규약으로 세운 이상, D-118 원문이 실측을 근거로 삼으면서 그 실측의 raw 기록이 `DECISIONS.md` 어디에도 없는 상태는 다음 세션이 D-118을 인용할 때마다 되풀이해 놓칠 자리다. 이 항목이 그 부채를 문서에 정식으로 등재한다.
- **전수 확인** (2026-08-24 · 이 판이 새로 한 것):
  ⓐ `sapkit-engine/evidence/`는 재생 픽스처(`replay/zsapkit-m1-*.json` 8건 + `contract/results.json`)만 담고 있다 — M2-c의 OAuth 왕복이나 `GetSystemInfo`/TRL과 무관하다.
  ⓑ `harness/probe-destination.mjs`(D-116이 신설)는 **다른 확인**을 잰다 — 그랜트별 원시 HTTP 왕복(어느 그랜트의 토큰이 ADT를 여는가)이지, "엔진 `AdtClient`가 그 토큰으로 도구를 실제로 돌리는가"가 아니다. 그 채록본 `docs/reference/audits/2026-08-23-btp-abap-trial-grant-probe.md` 자신이 **"이 채록이 확인하지 못한 것"** 절에 "엔진 `AdtClient`가 사용자 토큰으로 도구를 실제로 돌리는지 — 그 확인은 판M2-c 몫이다"라고 적어 스스로 D-118의 대체 증거가 아님을 밝혀 둔다.
  ⓒ `git log --all -S "CB9980000836"`(D-118의 `GetSystemInfo` 응답에만 나오는 식별값)로 전체 이력을 훑으면 **명중 2건뿐**이다 — `65ed3f0f`(D-118 결정 커밋 자체)와 `8bcb2c8`(M-표 반영 커밋). 둘 다 **산문**이고, 어느 커밋에도 구조화된 로그·transcript·JSON 같은 raw 아티팩트가 없다.
  ⓓ **D-118의 수치는 산문 4곳에만 있고 넷이 서로를 인용한다** — `docs/BLUEPRINT.md`(M-표) · `docs/RUN-PLAN.md` · `HANDOFF.md` · `DECISIONS.md`(D-118 자신). 넷 중 무엇도 원본 세션 출력을 그대로 담은 파일이 아니다.
  ⓔ 결론: **채록본은 정말 없다.** 지어내지 않는다.
- **결정** (2026-08-24):
  ⓐ **D-118에 이 정정을 append로 등재한다.** `DECISIONS.md`는 append-only이므로 D-118 원문은 그대로 두고, 이 항목이 그 부채를 정식 기록으로 옮긴다.
  ⓑ **무엇이 없는가**: BTP ABAP trial `authorization_code` attended 세션의 raw 기록 — 기동 인자, stderr 진단 시퀀스(`MCP_DESTINATION_AUTHORIZE_URL` · `TOKEN_REQUIRED` · `TOKEN_ACQUIRED` 각 문면), `GetSystemInfo` 호출/응답 원문을 그대로 담은 파일. 그런 파일은 `sapkit-engine/evidence/`에도 `harness/`·`docs/reference/audits/` 하위 어디에도 없다.
  ⓒ **그래서 D-118의 어느 주장이 지금 재현 불가한가**: 핵심 증거 문장 — `GetSystemInfo` → `{"supported":true,"system_id":"TRL",...}` — 과 그 앞뒤 진단 시퀀스 전부가 **그 판의 자기 보고에만 근거**한다. 두 차례 독립 리뷰(D-119, D-121)가 이미 각자 이 한계를 정직 유보로 적었다(D-119 ⓐ: "리뷰어는 attended 실측(D-118)을 재현하지 못했다" · D-121 ⓐ: "`GetSystemInfo` 응답 · 콜백 실왕복 · `connection=yes`는 전부 D-118의 자기 보고에 근거"). 이 항목은 그 두 유보가 가리키던 원인을 raw 기록 부재로 명시한다.
  ⓓ **무엇이 있으면 닫히는가**: BTP ABAP trial `authorization_code` attended 세션을 실제로 재실행해(브라우저 인가 · 콜백 실왕복 필요) 그 stdout/stderr 원문과 `GetSystemInfo` 요청/응답을 그대로 담은 채록본 1편을 새로 뜨는 것뿐이다. D-121 대안 (d)가 이미 같은 처방을 검토했고 **"실 BTP 왕복 재실행이 필요하고 이 레포는 P0"**라 기각했다 — 이 항목도 같은 이유로 새 채록을 만들지 않는다.
  ⓔ **D-118의 사실 자체를 부정하지 않는다.** 이 항목이 세우는 것은 "재현 가능한 raw 증거가 없다"이지 "그 실측이 거짓이다"가 아니다. 두 독립 리뷰 모두 D-118의 주장이 **다른 문서와 내적으로 일관됨**은 확인했다(D-121 맥락: "실측 주장 일관성 PASS"). 부재한 것은 self-report를 넘어서는 독립 검증 수단이다.
- **대안·기각**: (a) **지금 raw 채록본을 새로 만든다** — 부채가 완전히 닫힌다. 그러나 실 BTP `authorization_code` 왕복(브라우저 인가 포함)이 필요하고 이 작업은 **전 구간 P0**로 지정됐다(SAP 접속 금지). 기각. (b) **아무것도 적지 않는다** — D-121 R2가 이미 짚었으니 중복이라는 논리다. 그러나 D-121이 고친 것은 `harness/DIVERGENCES.md`뿐이고 `DECISIONS.md` 자신에는 이 사실이 항목으로 없어 "D-번호 원문 확인" 규약을 따르는 다음 세션이 여전히 놓친다. 기각 — 그래서 이 항목이 존재한다. (c) **D-118 자체를 수정한다** — append-only 위반이고, "그때 무엇을 근거로 결정했는가"가 사라진다. 기각.
- **정직 유보**: ⓐ **이 항목도 SAP에 접속하지 않았다** — 전수 확인은 로컬 파일 시스템·git 이력 조회뿐이다(P0). ⓑ **"raw 기록이 없다"는 "실측이 없었다"와 다르다** — D-118의 작성자가 실제로 그 세션을 돌렸다는 것 자체는 이 항목이 재론하지 않는다. 다만 그 세션의 산출물이 파일로 남지 않아 **제3자가 원문 대조로 검증할 수단이 없다**는 사실만 확정한다. ⓒ **채록본 신설은 이 항목의 범위 밖으로 명시 유보된다** — D-121과 같은 판단이고, 다음에 BTP 접속이 열리면 가장 먼저 채울 부채로 남는다.
- **영향**: **수정** = 없음(코드·번들·도구 표면·M-표 전부 불변). **append** = `DECISIONS.md`(이 항목). **불변** = D-118·D-119·D-121 원문(전부 무수정) · M2 `짓기 완료` 승격(D-118 ⓐ) · `증거` 칸(여전히 열림) · `CONNECTED` 예약.

## D-134 — SAP 실기가 재저작 자산의 결함 3건을 드러냈다. D-132의 「9종 검증」은 나머지 20종을 담보하지 않았다 (2026-08-24)

**맥락.** HANDOFF ⑴(런타임 왕복 미실증)과 ⑵(29파일 중 9종만 검증)를 닫으려고
KR-DEV에 붙어 OData 백엔드를 세웠다. 그 과정에서 D-130이 자작 재저작한 SAP 자산
3종에서 **실기로만 드러나는 결함 3건**이 나왔다. 셋 다 「컴파일은 되지만 안 돈다」
또는 「컴파일조차 안 된다」였고, **D-132의 4단계 확인(생성·소스 반영·활성화·되읽기)은
그중 어느 것도 잡지 못한다** — 그 확인은 소스가 SAP에 도착했는지만 재고, 그것이
실제로 동작하는지는 재지 않기 때문이다.

**ⓐ `zsapkit_adt_flush_cache.abap` — 이 릴리스에서 컴파일되지 않았다.**
`/IWBEP/CL_V2_CP_FACADE_FACTORY`와 `/IWBEP/CL_V4_SERVICE_ALIAS_FAC`를 정적으로
부르고 `clean_up( )`에 인자를 준다. S/4 757에 그 두 클래스가 없어 구문 오류 3건이다.
**구 소스는 이 자리를 일부러 동적 호출로 짰고 주석에 이유까지 적어 뒀다**
(「dynamic call to avoid compile error on releases where … does not yet exist」).
재저작이 그 방어를 정적 호출로 바꾸면서 잃었다. → 동적 호출로 되돌리고 인자를 뺐다.

**ⓑ `zcl_zsapkit_adt_mpc.clas.abap` — `set_return_multiplicity`가 빠졌다.**
두 FunctionImport 모두 `set_return_complex_type()`만 부르고 multiplicity를 선언하지
않는다. 그러면 `$metadata`에서 **`ReturnType` 속성이 조용히 사라지고 모든 POST가
HTTP 500**이 된다. ⚠ **이 함정은 제품 코드가 이미 알고 있었다** —
`sapkit-engine/src/rfc/odata.ts` 머리주석이 「구 소스가 실측으로 남긴 것」으로
정확히 그 문장을 적어 뒀는데, 재저작이 그 지식을 ABAP 쪽에 옮기지 못했다.
**구 서비스 `ZMCP_ADT_SRV`도 같은 결함을 갖고 있었다** — 즉 이 시스템의 OData
경로는 신·구 모두 처음부터 죽어 있었고, 아무도 그것을 몰랐다.

**ⓒ `zsapkit_adt_dispatch.abap` — `flow_logic`의 타입이 틀렸다.**
`RPY_DYNPRO_READ`의 `FLOW_LOGIC`은 DDIC 구조 `RPY_DYFLOW`(= `D022S` = `line :
dyntxline`)를 행 타입으로 받는데, 자산은 `c LENGTH 72` 테이블을 넘긴다. 컴파일은
되고 런타임에 `CX_SY_DYN_CALL_ILLEGAL_TYPE`으로 죽는다. **구 소스도 같았다** —
ⓑ가 모든 호출을 500으로 만들고 있어서 이 결함이 가려져 있었다. → 사전 타입을
직접 이름 부르고 `line` 성분으로 매핑한다.

**결정.** 셋 다 수리했고, 수리본을 KR-DEV에 반영해 **왕복을 실증**했다:
`GetScreen(RSPARAM,1000)` 화면 4부(flow logic·메타데이터·컨테이너·필드) ·
`GetTextElement(RSPARAM)` 텍스트 2건 · `GetGuiStatusList(SAPMV45A)` GUI 상태 64종.
**⑴(런타임 왕복 미실증)과 ⑵(나머지 3종 미설치)가 함께 닫혔다.**

**정직 유보 넷.**
① **나머지 자산은 여전히 미검증이다.** ECC 전용 10종은 이 S/4 시스템에서 밟히지
않으므로(절차가 Step 2를 영구 스킵) **같은 부류의 결함이 남아 있어도 알 수 없다.**
② **`CUA_WRITE`·`DYNPRO_INSERT`·`*_DELETE`는 읽기만큼 확인되지 않았다** — write
경로는 P3라 연습 대상을 새로 만들어야 하고 이 판에서 하지 않았다.
③ **동봉 자산의 FM 헤더 형식이 제품 절차와 맞지 않는다** — 레포 파일은 구식 `*"`
인터페이스 주석으로 시작하는데 `UpdateFunctionModule`은 그것을 **HTTP 400**으로
거부한다(핸들러가 「트랜스포트 문제」로 오진해 메시지가 원인을 가린다). 이 판은
설치본 형식으로 우회했을 뿐 **자산도 핸들러도 고치지 않았다.**
④ **이 판의 curl 프로브는 무효였다** — 손으로 만든 FunctionImport POST는 제품이
성공하는 자리에서도 500을 냈다. 그러므로 이 세션에서 curl로 낸 판정은 버리고
제품(MCP)이 낸 것만 유효하다. ⓑ를 「빈 인자 탓」으로 본 가설도 그렇게 기각됐다.

**그래서 무엇이 바뀌어야 하는가(집행하지 않음, 다음 판 몫).** D-132가 세운
「설치·활성·되읽기」는 **도착 확인**이지 동작 확인이 아니다. `sap-assets`의
완료 기준에 **「그 자산을 실제로 부르는 도구가 실데이터를 돌려준다」**를 넣지
않으면 같은 부류의 결함이 계속 통과한다.

## D-135 — 프로젝트 두뇌 설계서를 채택하고 sapkit 처방을 집행했다. 불변 규칙은 CLAUDE.md 한 벌로 단권화한다 (2026-08-24)

**맥락.** 문서 기관을 다 갖춘 이 레포에서도 세션 간 망각이 계속됐고, 그 원인이
2026-08-23 설계(「프로젝트 두뇌 설계서」 — 이번 판이 `docs/reference/designs/
2026-08-23-project-brain-design.md`로 편입)에서 실측으로 둘 확정됐다. ① **웜 레이어
비만** — `HANDOFF.md` 4,808줄 · `docs/RUN-PLAN.md` 1,964줄이라 살아있는 규칙이
과거 기록 사이에 묻혀 회수가 불안정하다. ② **행동 훅층의 3중 어긋남** — 커버리지가
좁고, 내용이 낡았고(R1이 걷어낸 설비를 훑는다), 아예 git 밖이라 다른 머신에 배포되지
않는다. 이 판은 그 설계의 **sapkit 처방(§3)을 집행**한 것이다.

**결정 ⓐ — 설계서를 채택하고 레포로 편입한다.** 전문을 위 경로에 무변경으로 옮기고
머리에 편입 주석(집행 상태 · 검토 포인트 ①② 상태)을 붙였다. 검토 포인트 ①은 아래
ⓒ로 **결정됐고**, ②는 **미결**로 aegis 소관(별도 레포·별도 판)이다.

**결정 ⓑ — 훅층을 수리해 git 추적으로 편입한다.** `.claude/hooks/` 5파일 + README +
`settings.json`이 추적 대상이 됐다(`.gitignore` 네거이션 — 차단 행 **뒤**에). 편입
전에 `settings.json`의 머신 절대경로 3건을 `${CLAUDE_PROJECT_DIR}`로 정규화해 **0건**
으로 만들었다. 훅 파이썬 5파일은 편입 단계에서 **바이트 무변경**(해시 대조)이고,
수리는 그 다음에 따로 했다 — ⓐ 백틱 가드 증설(셸 치환 컨텍스트의 미이스케이프 백틱
→ deny · 음성시험 20/20) · ⓔ 세션 시작 훅에서 R1 유물 3함수 제거 + **HANDOFF 재개점
안내·원격 대조 지시 주입**(음성시험 6항목). 미배선 2파일(tdd-guard · post-edit-notify)도
이력 보존을 위해 디렉터리째 편입했고, README의 「tdd-guard 활성」 오기를 **실배선 3개**로
정정했다.

**결정 ⓒ — 불변 규칙은 CLAUDE.md 「안전 규칙」 절 한 벌로 단권화한다** (검토 포인트 ①).
구 HANDOFF §8의 7개 항을 이사가 아니라 **병합**했다. 규칙은 ① 겹치면 더 엄격한 문안
채택 ② 낡은 머신 상태 서술은 폐기(사유 기록) ③ CLAUDE.md에 없던 규범은 남김없이 편입
④ 같은 파일에 목록이 두 벌 생기지 않는다. **병합 대조표(7개 항 × 병합 후 위치 / 채택
문안 / 버린 문구·사유)는 커밋 `e34308c` 본문에 있다** — 여기 복제하지 않는다(수치·표
복제 금지).

병합 뒤 규칙 목록은 CLAUDE.md 「안전 규칙」 절 **한 벌 8개 불릿**이고, HANDOFF §8 자리에는
포인터만 남는다. 독립 리뷰가 7개 항을 원문에서 직접 대조해 **규범 유실 0**을 확인했다.

**결정 ⓓ — 웜 레이어 상한을 기계가 지킨다.** `interactive/scripts/check-doc-size.mjs`
신설(HANDOFF ≤500 · RUN-PLAN ≤300 · 음성시험 9/9). 수술은 4,808 → 209줄, 1,964 →
88줄로 줄였지만 그 상태를 지키는 것이 아무것도 없었다. **상한만 잰다** — 목표치
(300·200)를 게이트에 넣으면 정상 갱신마다 red가 된다. 측정 정의(물리 줄 수 = 개행
개수 · `wc -l` 동등)의 정본은 그 스크립트의 구현이다. CI `node-gates` 잡에 이 게이트와
음성시험, 그리고 **공방 훅 음성시험 2종**(python3)을 배선했다. 게이트 목록 변경은
제품 계약 변경이므로 사유를 커밋 `a3aaa1c`에 남겼다.

**기각한 대안.**
- **§8을 HANDOFF에 그대로 두는 안** — 기각. 안전 규칙이 두 문서에 갈라져 있으면 어느
  쪽이 정본인지가 매번 판단 대상이 된다. 그리고 HANDOFF는 판마다 재작성되는 문서다.
- **§8을 원문 그대로 CLAUDE.md에 이관하는 안** — 기각(사용자 선택). 같은 파일에 안전
  규칙 목록이 두 벌 생겨 설계서가 금지한 「이중 규약」이 된다. 그래서 이사가 아니라
  병합이고, 겹치는 항은 **더 엄격한 문안**을 채택했다.
- **`check-links.mjs`로 참조 이사를 검증하는 안** — 기각. 사정거리에 루트·`docs/`가
  없고, 실제 참조가 앵커가 아니라 **산문 § 번호**라 링크 검사기가 볼 수 없는 형태다.
  대신 `git grep` 전수 인벤토리 + 3택 소명(갱신됨 / 아카이브로 해석 가능 / 의도적 잔존)
  으로 검증했다.
- **처방 1의 ⓑⓒⓓ(runner-shell-guard · gate-lock · doc-contract-check) 동시 착수** —
  기각. 승격 요건(같은 사고 3회 또는 소유자 지시) 미달이다. 후보 등재만 유지하며,
  발생 횟수의 대장은 **auto-memory 사고 목록**이고 별도 대장 파일을 만들지 않는다.
- **원본 설계서 자리를 이사 안내문으로 교체하는 안** — **철회**(2026-08-24 사용자 결정).
  아래 정직 유보 ③ 참조.

**리뷰 회수 3건**(커밋 `604012a`). ① 구 §8-6(superpowers 비활성화)을 구현자가 HANDOFF
재개점에 뒀으나 CLAUDE.md 「세션 시작」 절로 옮겼다 — 리뷰가 실측으로, 그 재개점 구역은
아래로 밀려 보존되는 것이 **아니라 제자리에서 덮어써져 소멸해 왔음**을 보였다(보관소
4,636줄에 과거본 0건). 「안전 규칙」 목록 **밖**에 둬 강도 불일치도 함께 풀었다.
② §8-4 병합에서 빠진 값 하나(서버 blocklist 기본 층 `standard`) 편입. ③ 아래 유보 ④.

**정직 유보.**
① **효과는 이 판이 증명하지 못한다.** 증명한 것은 처방의 **적용**까지다. 망각이 실제로
줄었는지는 이후 세션들이 잰다(설계서 §2.10). 이 판이 친 시험은 **복원 시험 1회**뿐이다.
② **ⓑⓒⓓ 미착수 · aegis §4 전체와 검토 포인트 ② 미결.**
③ **원본 설계서가 두 곳에 남는다.** 원본(`D:\claude-practice\project-brain-design.md`)을
이사 안내문으로 바꾸려 했으나 **사용자가 원본 유지를 선택**했다. 그래서 설계서 §2.1이
경고한 **사본 표류**가 열린 채다. 어긋나면 **레포 편입본이 정본**이며 그 사실을 편입본
머리에 명시했다.
④ **제품 무접촉 게이트 때문에 죽은 참조 3건을 남긴다.** `sapkit-engine/` 트리의
`ADDING-A-TOOL.md:51`(🔙 절 인용 · 이번에 고쳤다가 게이트 준수를 위해 되돌림)과
`src/rfc/README.md:93,95`(줄 번호 인용 2건 — **base 시점에 이미 약 1,520줄 어긋나 있었다**.
이 판이 죽인 것이 아니다). `src/`는 번들 출처 해시 대상이라 주석 한 줄에 재번들·재핀이
따라붙는다. 셋 다 그 경로를 어차피 고칠 판에서 함께 닫을 자리다.
⑤ **보관소 본문의 상대 링크 8곳이 새 자리에서 풀리지 않는다**(RUN-PLAN 브리프 이사분).
`docs/` 기준으로 쓰인 경로가 두 단계 깊어진 자리에서 어긋난다. **순수 이동 diff가 이
판의 하드 게이트**라 본문을 고치지 않고 아카이브 머리 안내에 기준 경로를 적었다.
`check-links.mjs`는 `interactive/`만 훑으므로 **어떤 게이트도 이 자리를 재지 않는다** —
`docs/` 링크 검사를 사정거리에 넣는 것이 후보다.
⑥ **`block-dangerous-bash.py`의 무인 판별 유물**(`HARNESS_RUN` · `.harness/worker/`
마커)은 인지된 채 잔존한다(외과적 원칙 — 이번 범위 밖).
⑦ **백틱 가드에 알려진 과탐 1건** — 큰따옴표 안 `$(...)` 안의 작은따옴표를 스캐너가
큰따옴표 상태로 본다. 「과탐 < 미탐」 원칙으로 막는 쪽에 뒀고 코드 주석에 명시했다.
⑧ **커밋 기록의 부정확 2건**(리뷰 권고 — 여기서 정정한다). `e34308c` 대조표의 「버린
문구 ⓑ」는 통째로 버렸다고 적었으나 그 두 번째 문장(「여는 쪽이 프로파일 파일 소유」)은
실제로 `CLAUDE.md`에 살아 있다. 그리고 `c2cbdb9`가 「일반 포인터」로 묶은 7건
(`sapkit-engine/harness/`)은 실제로는 **§6 항목 직접 인용**이며, 소명 자체는
「아카이브로 해석 가능」으로 성립한다.
⑨ **`docs/ARCHITECTURE.md`가 안전 규칙 7종을 여전히 축약 나열한다.** 다른 파일이라
단권화 규칙 ④ 위반은 아니고 이번에 「요약 — 전문은 루트 CLAUDE.md」로 재지시됐지만,
남은 드리프트 표면이다. 다음 판 후보.

**영향.** `HANDOFF.md` 4,808 → 209줄 · `docs/RUN-PLAN.md` 1,964 → 88줄(이사분은 각각
`docs/reference/handoff-archive/` · `docs/reference/run-archive/`에 § 번호·블록인용
접두어 보존). 제품 게이트가 9종 → **10종**(check-doc-size 신설). 음성시험이 9종 →
**10종** + 공방 훅 2종. `.claude/hooks/`가 처음으로 버전 관리에 들어와 **다른 머신에
배포된다** — ⚠ 그 머신에서 첫 pull 전에 로컬 비추적 `.claude/settings.json`을 옆으로
치워야 한다(안내는 HANDOFF 머신 절에 있다).

## D-136 — 판B가 「제품 무접촉」 때문에 남긴 것들을 소유자 지시로 닫았다. 깨진 SAP 자산은 레포에서만 수리한다 (2026-08-24)

**맥락.** D-135(판B)는 하드 게이트 「제품 무접촉」 때문에 고칠 수 있는데도 남긴 것이
넷 있었다. 판이 닫힌 뒤 **소유자가 「해줄 수 있는 건 다 해라」**라고 지시해 그 넷을
다시 열었다. 게이트는 그 판의 계약이었고 판은 끝났으므로, 지금 이 작업은 게이트
위반이 아니라 **후속 별건**이다.

**ⓐ 깨진 SAP 자산을 레포에서 수리했다** —
`interactive/server/sap-assets/zsapkit_adt_flush_cache.abap`.
D-134 ⓐ가 「동적 호출로 되돌리고 인자를 뺐다」고 적은 그 수리가 **파일의 엉뚱한 자리에
적용돼** `FORM register_service_metadata`와 `START-OF-SELECTION` 꼬리를 덮어썼다.
증상은 `FORM 7 / ENDFORM 8` · `IF 3 / ENDIF 2` · L52의 `PERFORM`이 부를 대상 부재였다.

수리 방법은 **재작성이 아니라 재배치**다. 깨지기 전 판(`98cec4f~1`)을 바탕으로 삼고,
깨진 파일이 엉뚱한 자리에 넣어 둔 **동적 호출판 본문을 그대로 떼어 `purge_gateway_caches`
FORM 안에 넣었다.** 그러므로 이 커밋이 새로 저작한 ABAP은 0줄이고, D-134가 의도한
변경(정적 → 동적 호출 2건 · `clean_up()` 인자 제거 · 부재 시 `[skip]`)만 남는다.
곁가지 둘: 오배치가 남긴 미사용 선언 `lv_class` 제거 · 지역 참조변수 명명을 레포 규약에
맞춤(`lo_*` → `lr_*` — 동봉 검사기가 잡았다).

기계 증거: `FORM/ENDFORM 8/8` · `IF/ENDIF 4/4` · `TRY/ENDTRY 8/8` · `PERFORM` 대상
**8/8 실재** · 동봉 검사기 lint **findings 0** · 깨지기 전 판과의 줄 단위 대조에서
**의도한 변경 외 차이 0**. 같은 사고가 다른 자산에도 있는지 `sap-assets/*.abap`
**전수 검사 → 짝 불일치 0건**.

⚠ **SAP에는 반영하지 않았다.** 그것은 P3이고 건별 승인이 따로 필요하다. 그리고 SAP에
설치된 사본은 이 레포 사본과 별개이므로 **D-134의 실왕복 실증은 이 결함에 의해
부정되지 않는다** — 깨진 것은 레포 사본뿐이다. 반영 여부는 설치본이 어느 판인지 확인한
뒤 정할 자리이고 HANDOFF 「다음」 0-b에 걸어 뒀다.

**ⓑ 보관소 본문의 상대 링크 8곳을 고쳤다** — 「순수 이동」에 **예외 1건을 명시적으로
열었다.** RUN-PLAN 브리프 이사분의 `](reference/copy-baseline.md)`는 `docs/` 기준으로
쓰여 있어 두 단계 깊어진 자리에서 풀리지 않았다. 표시 문구는 그대로 두고 괄호 안
경로만 `](../copy-baseline.md)`로 바꿨다.
**대안 「그대로 둔다」를 기각한 이유**: 안 풀리는 링크는 실제 결함이고, 머리 안내로
사람이 손수 푸는 것은 처방이 아니다. **대가**: 「본문 한 글자도 안 바뀜」이 더 이상
현재 파일에 대해 참이 아니다 — 그래서 보관소 머리 안내에 **무엇을 왜 바꿨는지 적었고**
이사 시점의 바이트 동일성은 git 이력이 든다.

**ⓒ 죽은 참조는 3건에서 2건으로 줄었다.** `sapkit-engine/ADDING-A-TOOL.md:51`의 🔙 절
인용을 보관소 주소로 고쳤다 — 그 파일은 **번들 출처 해시 범위 밖**(문서라 재번들을
요구하지 않는다)이라 값싸다. 남은 `sapkit-engine/src/rfc/README.md:93,95`의 줄 번호
인용 2건은 **그대로 둔다**: `src/`는 출처 해시 대상이라 주석 한 줄에 **재번들·재핀**이
따라붙고, 그 대가가 인용 정확도보다 크다. ⚠ 그 2건은 **판B 이전부터 약 1,520줄
어긋나 있었다** — 이사가 죽인 것이 아니다.

**ⓓ `docs/ARCHITECTURE.md`의 안전 규칙 7종 축약 나열을 걷어내고 포인터만 남겼다.**
단권화 규칙 ④는 「같은 파일에 두 벌」만 금하므로 위반은 아니었지만, **그 요약이 실제로
먼저 낡았다** — 판B가 superpowers 항의 행선지를 바꾸자 그 한 줄이 거짓이 됐다.
목록을 두 곳에 두면 둘 중 하나는 반드시 낡는다는 것의 실증이다.

**ⓔ aegis(설계서 §4)는 이 레포의 미결이 아니다.** 별도 레포에서 적용됐다(2026-08-24
소유자 확인). D-135는 그것을 「미결」로 적었는데 **이 항목이 그 상태를 갱신한다** —
범위·결과와 검토 포인트 ②의 결론은 **그쪽 기록이 든다.** 이 레포는 복제하지 않는다.

**정직 유보.**
① **수리본은 SAP에서 돌려보지 않았다.** 오프라인 근거(구조 짝 · PERFORM 대상 실재 ·
검사기 lint)는 「문법이 성립할 형태」까지이고 **동작은 아니다.** D-134가 스스로 적은
교훈이 그것이다 — 도착 확인은 동작 확인이 아니다.
② **동적 호출판 본문의 ABAP 자체는 검토하지 않았다.** 그것은 D-134 세션의 저작이고
이 항목은 **자리만 바로잡았다.**
③ **`docs/` 하위는 여전히 어떤 게이트도 링크를 재지 않는다** — `check-links.mjs`의
사정거리가 `interactive/`뿐이다. ⓑ가 고친 8곳도 기계가 지켜 주지 않는다. 사정거리
확대는 별건 후보다.

## D-137 — 설계서 §2.11의 유예를 푼다: 콜드 층 위키화를 판W로 착수한다 (2026-08-25)

**맥락.** 소유자가 「세컨드브레인 적용 = 옵시디언식 노드 간 연결로 지식이 브레인처럼
매핑되는 수준」이 sapkit에 반영되는지 물었다. 원문 대조 결과: 설계서
(`docs/reference/designs/2026-08-23-project-brain-design.md`) §2.11은 그 연결성을
버린 것이 아니라 **유예**로 분류했다 — 「기록이 수백 항목 규모로 자란 뒤에 여는
선택지 · 콜드 층 한정」, 그리고 스스로 「(sapkit은 이미 D-132)」라 문턱 충족을 적어
뒀다. 판B(D-135)는 §3 처방 1~4만 집행했고 §2.11은 미집행으로 남아 있었다(편입본
머리 주석의 집행 목록이 그 증거다). aegis 쪽 독립 분석도 같은 판독이었다(유예는
설계 의도 · 볼트 실연결은 §7-6 명시 배제). 소유자가 2026-08-25 착수를 결정했다.

**결정 ⓐ — 판W를 세운다.** 산출물: 주제별 합성 페이지 여러 편(전부 D-번호·아카이브
인용 의무 — 후보: 엔진 교체의 전 역사 D-079→095→101 · 브랜드 단일화 전말 · 트랙 A의
일생 · 검사기 계보 vsp→sapkit-cli · 제품의 배포·설치 해부) + 콜드 전용 색인 +
**고아 문서 검출 게이트**(아카이브 디렉터리 제외 규칙 포함 — 설계서 §4.6-5) + 판 마감
부기 규약. 정본은 여전히 append-only 로그이고 **페이지는 재생성 가능한 파생물**이다
(§2.11 규칙 1).

**결정 ⓑ — 착수 근거 셋.** ① 문턱 충족: D-136 · 판B가 만든 아카이브 3벌
(handoff-archive·run-archive·audits) — **§ 번호 보존 이사가 사실상 위키화의 재료
준비였다**(콜드 층이 불변 원본 형태로 정돈됨). ② 수요 실측: 판B 복원 시험(HANDOFF ⑼)이
남긴 구멍이 정확히 이 자리다 — 「D-번호 괄호 근거 30여 개는 결론만 있고 왜는 로그
속」· 「배포·설치가 세 문서에 없음」. 어휘 범례를 CLAUDE.md에 넣은 응급 처치가 이미
합성 페이지의 축소판이었다. ③ 비용 0급: P0 오프라인 · 제품 표면 무접촉 · 무게
척도(§2.4)로 콜드는 세션 주입 0 · 부기는 판 마감 때 모델이 한다.

**결정 ⓒ — 경계 4종 (설계서 그대로 · 판W 계약의 하드 게이트로 승계).** 상태
(HANDOFF·RUN-PLAN) 위키화 금지(회수 재확률화 — §2.5 위반) · 코드 합성 페이지 금지
(드리프트 사본 — §2.1 위반) · 볼트(qmd·my-second-brain) 실연결 금지(§7-6 ·
§4.0 파손 4종) · **제품 지식(`interactive/core/`)은 범위 밖**(불변 원본이 아니라
살아있는 정본이라 §2.11의 전제 미충족 — 링크 보강을 원하면 별건의 제품 결정).

**기각한 대안.** ① 보류 지속 — 매 판이 「왜」 발굴 비용을 계속 낸다. 재료(정돈된
아카이브)와 실측 수요가 겹친 지금이 여는 자리다. ② 제품 지식까지 확장 — 위 ⓒ의
네 번째 이유. 실측(2026-08-25): 일반 지식문서 218 중 94개만 타 문서 링크 보유 —
허브 중심 구조라는 사실은 남기되 이 판이 손대지 않는다. ③ 볼트 실연결 — 배제 근거는
설계서가 이미 명문화했고 이 결정은 그것을 뒤집지 않는다.

**정직 유보.** ① 합성 페이지는 새 결정이 쌓이면 낡는다 — 완화는 파생물 지위 + 판 마감
부기 규약이지 자동 갱신이 아니다. ② 고아 검출은 링크의 존재만 재지 옳음(엉뚱한 대상)은
못 잰다. ③ 효과(회수 개선)는 §2.10-1 새-컨텍스트 복원 시험으로만 확인 가능하며 이
결정 시점에는 미검증이다. ④ `docs/` 하위 링크를 재는 게이트가 없다는 D-136 ③의 구멍은
이 판의 신설 게이트가 **위키 구역에 한해** 메운다 — 전면 확대는 여전히 별건이다.

## D-138 — 제품 단독 사용 시의 세션 간 연속성을 sapkit이 자체로 갖는다 (2026-08-25)

**맥락.** 판B(D-135)는 **공방(이 레포)의** 망각만 고쳤다. 소유자의 원래 문제의식은
**플러그인 사용자 프로젝트** 쪽이었고, 계약서 §0이 범위를 「이 레포의 망각」으로 못박은
채 진행돼 그 자리는 손대지 않은 채 남았다(그 어긋남 자체가 D-136 이후 `HANDOFF.md`
「다음 작업」에 기록됐다). 판W(D-137)도 공방의 **콜드 층**을 고쳤을 뿐 이 자리를
건드리지 않았다. 갈래 결정(sapkit 자체 / aegis 위임)이 2026-08-24부터 소유자 답을
기다렸고, **2026-08-25 소유자가 갈래 ⓐ를 택했다.**

**결정 ⓐ — sapkit이 자체로 갖는다.** 제품(`interactive/`)이 설치된 사용자 프로젝트에서
「어디까지 했나」가 세션 사이에 살아남게 한다. 무엇을 어떻게 지을지는 이 결정이 정하지
않는다 — 계약서(`/dryforge:ready`)가 정한다. 이 결정이 정하는 것은 **갈래**와 아래
경계뿐이다.

**착수 근거 셋 (2026-08-25 실측 · 이 레포 트리 기준).**
① **공백이 실재한다** — 제품이 사용자 프로젝트에 거는 훅은 6개이고
(`block-forbidden-tables` · `tier-readonly-guard` · `prefer-sqlquery-explicit-fields` ·
`offline-code-analysis` · `syntax-checker` · `transport-validator`) **전부 안전·분석용**
이다. `interactive/` 전수 검색에서 **`SessionStart` 0건**. 스킬 17·절차 22 중 「어디까지
했나」를 다루는 것이 없다 — `knowledge`·`lesson`이 `.sapkit/`에 쌓는 것은 **「무엇을
알아냈나」이지 「어디까지 했나」가 아니다**(D-052가 그 대칭을 정의한 그대로다).
② **aegis 보장이 성립하지 않는다** — 제품 사용자가 aegis를 깔았다고 가정할 수 없고,
**깔았어도 자동으로 오지 않는다**: aegis 0.37.0의 Continuity는 「the user explicitly
asks for, or accepts a proposal of」인 **옵트인**이고 Memory 활성화와도 독립이다
(`skills/memory/SKILL.md` 실측).
③ **재사용할 부품이 이미 있다** — 판B가 지은 `interactive/scripts/check-doc-size.mjs`가
`--root`를 이미 받는다(파일명 2종은 박혀 있다). 크기 상한 갈래는 새로 짓지 않고 그것을
경로/파일명 인자화하는 쪽이 싸다.

**결정 ⓑ — 소유권 충돌은 「두 벌」이 아니라 「한 파일에 주인 둘」이다(기존 기록 정정).**
`HANDOFF.md` 「다음 작업」은 갈래 ⓐ의 부담을 「둘 다 깐 사용자에게 재개점이 **두 벌**
생기는 처리」로 적었다. **실측은 그보다 좁고 날카롭다** — aegis 0.37.0의 Continuity는
**프로젝트 루트의 같은 파일 이름**(`HANDOFF.md`·`RUN-PLAN.md`)을 쓰고 임계값까지
같은 계보다(`skills/memory/scripts/continuity_check.py:50-58` — `HANDOFF.md` 300/500 ·
`RUN-PLAN.md` 200/300 · sapkit 쪽 게이트는 그중 상한 500/300만 잰다). 같은 설계서
§4에서 나왔으니 수렴은 우연이 아니다. 그러므로 파일이 둘로 늘지 않고 **한 파일을 둘이
소유하려 든다.** → **sapkit은 이미 있는 재개점 파일을 덮지 않는다.** 있으면 물러서고,
없을 때만 세운다. 구체적 판정 방식은 계약서 소관이다.

**결정 ⓒ — 훅 기본 미설치 정책(D-062)을 깨지 않는다.** 연속성이 `SessionStart` 훅을
요구하더라도 **기본으로 켜지 않는다.** 설치 여부를 고르는 스위치가 함께 가며, 안전
정본이 「서버 자체 게이트 + CI 박제」라는 D-062의 구조는 이 결정이 건드리지 않는다.

**결정 ⓓ — 곁가지 하나를 같은 판에서 닫는다.** `interactive/scripts/`가 제품 패키지에
통째로 실려 나가므로 `check-doc-size.mjs`가 사용자 프로젝트에 딸려간다. 배선이 없어
아무도 안 돌려 오늘은 무해하지만, **대상 파일명이 박혀 있어 남의 프로젝트에서 돌리면
「부재 = 위반」으로 red**가 된다(커밋 `333404d`가 이미 「정리 대상」으로 등재했다).
갈래 ⓐ가 그 스크립트를 어차피 손보므로 **같은 판에서 처리한다** — 별건으로 미루지
않는다.

**기각한 대안.**
① **갈래 ⓑ aegis 위임** — aegis 0.37.0이 이미 같은 층을 범용으로 들고 나왔으니 중복이
없다는 것이 장점이었다. 기각 근거는 위 ②다: aegis 미설치 사용자는 못 받고, 설치
사용자도 옵트인해야 받는다. **제품의 약속을 남의 플러그인의 옵트인에 의존시킬 수 없다.**
다만 이 기각은 **aegis 쪽 설계를 부정하지 않는다** — 결정 ⓑ의 「덮지 않는다」가 그
존중의 형태다.
② **판W에 끼워 넣기** — 판W의 계약서 §0이 과녁을 「이 레포의 불변 기록 층」으로 못박았고
제품 무접촉이 하드 게이트였다. 끼웠으면 판B가 저지른 과녁 어긋남을 반대 방향으로 반복하는
것이 된다. 별도 판이 맞다.
③ **결정 없이 바로 `/dryforge:ready`** — 판 큐 규약이 「새 판을 세우려면 새 D-결정부터」다
(`docs/RUN-PLAN.md`). 갈래가 설계를 가르는 자리라 계약서 안에서 정할 것이 아니다.

**정직 유보.**
① **이 결정은 설계를 정하지 않았다** — 재개점 파일의 자리(`setup` 스킬이 만드는 프로젝트
컨텍스트 파일 옆인지 별도인지)·형식·갱신 트리거는 전부 계약서 소관이고, 여기 적힌 세
조각(재개점 파일 · `SessionStart` 훅 · 크기 상한)은 **직전 세션의 스케치이지 계약이 아니다.**
② **공백의 실측은 이 레포 트리 기준이다.** 「다음 작업」의 원 실측(2026-08-24)은 설치본
`plugins/cache/agentic-sap/sapkit/0.8.0`을 직접 열어 얻은 것이고, 오늘의 재확인은
소스 트리에서 했다. 둘이 갈릴 자리(패키징이 무엇을 싣는가)는 계약서가 **설치본으로 다시**
재야 한다.
③ **효과는 미검증이다.** 「사용자 프로젝트에서 세션이 끊겨도 이어진다」는 판W가 그랬듯
**새-컨텍스트 복원 시험**으로만 실측으로 바뀐다. 이 결정 시점에는 주장뿐이다.
④ **결정 ⓑ의 「덮지 않는다」는 방향만 정했다** — 이미 있는 파일이 aegis가 세운 것인지
사용자가 손으로 쓴 것인지 가리는 방법은 정하지 않았다. 잘못 가리면 남의 재개점을 덮는
사고가 되므로 계약서가 fail-closed로 설계해야 한다.

## D-139 — 판C: 연속성을 「표식 있는 파일만」으로 좁혀 집행했다. D-138 ⓑ의 「물러선다」를 개정한다 (2026-08-25)

**맥락.** D-138이 갈래 ⓐ(sapkit 자체 보유)를 정하고 설계는 계약서로 넘겼다. 판C가
그 계약을 쓰고 집행했다 — 유보 ①(설계 구체화)과 ④(소유 판별)를 채운 것이 이 항목이다.
집행 범위는 제품 층(`interactive/`)이고, 엔진·서버 번들·MCP 도구 표면은 무접촉이다.

**결정 ⓐ — D-138 ⓑ의 행동 문구를 개정한다. 「이미 있으면 물러선다」가 아니라
「표식으로 가린다」다.**
D-138 ⓑ는 「sapkit은 이미 있는 재개점 파일을 덮지 않는다 — 있으면 물러서고, 없을 때만
세운다」였다. 그 문면대로면 **자기가 세운 파일에도 물러서게 되어 갱신 자체가 불가능**
하다. 판C가 그 자리를 셋으로 갈랐다 — 파일마다 **부재 | 표식 있음 | 표식 없음**:

| 상황 | 행동 |
|---|---|
| 둘 다 부재 | 쌍 생성(표식 포함) — 승인 하에 |
| **표식 없는 동명 파일이 하나라도 있음** | **세우지도 갱신하지도 않는다.** 어느 파일이 왜 대상 밖인지 한 번 보고하고 물러난다. 크기조차 재지 않는다 |
| 표식 있는 파일만 있음 | 갱신 대상. 한쪽이 없으면 없는 쪽만 재생성 제안 |

표식은 렌더링에 안 보이는 주석 한 줄(`<!-- sapkit:continuity -->`)이고 탐지는 파일
앞 20줄 스캔이다. **읽기 실패·판정 불능은 「표식 없음」과 같게 다룬다**(fail-closed) —
D-138 유보 ④가 「잘못 가리면 남의 재개점을 덮는 사고」라 지목한 그 방향이다.
**불변식: sapkit의 모든 갱신은 표식을 보존한다.** 잃으면 다음 세션이 남의 파일로
판정해 스스로 잠근다. 뒤집으면 그것이 사용자의 **탈출구**다 — 표식을 지우면 sapkit이
그 파일에서 손을 뗀다.

**결정 ⓑ — 타 도구 비인지를 설계 원칙으로 확정한다.** 소유자 지시 원문:
「aegis를 고려하는 건 이상한데. 그냥 아예 sapkit 독립적으로 가야지.」 제품 코드·문서·
템플릿에 **타 도구 감지 로직과 언급을 두지 않는다.** 무접촉 규칙은 특정 도구에 대한
예우가 아니라 **일반 파일 안전**으로 성립한다 — 남이 손으로 쓴 동명 파일도 똑같이
보호되며, 그것이 위 결정표가 도구 이름을 한 번도 부르지 않는 이유다.
⚠ **문면 정정** — 판C 계약서는 「제품 층의 `aegis` 언급 0」을 불변식으로 적었으나
**실측 기준선은 14줄이다**(D-047 계보 고지 · `core/policies/development-loop.md` 6 ·
`core/procedures/modify-object.md` 5 · `core/procedures/lesson.md` 1 ·
`interactive/DESIGN.md` 2). 판C가 더한 것은 **0**이므로 불변식(이 변경이 타 도구
인식을 도입하지 않는다)은 지켜졌다. 다음 판이 그 「0」을 그대로 재사용하면 거짓 red다.

**결정 ⓒ — 시작 안내를 2층으로 세운다. 전부를 옵트인 훅 뒤에 두지 않는다.**
**기본층**은 setup이 사용자 `CLAUDE.md`에 제안하는 영어 한 줄(가산적·멱등·승인 하에)
이고, **선택층**이 Claude 전용 `SessionStart` 훅이다. 훅은 **기본 미설치**이며
(D-062 불가침 · D-138 ⓒ) **안전훅 6종과 분리된 자기 설치기**로 켠다.
근거: 시작 안내 **전부**를 옵트인 훅 뒤에 두면 D-138이 갈래 ⓑ를 기각한 논리
(「제품의 약속을 옵트인에 의존시킬 수 없다」)가 **제품 안에서 재발**한다. Codex는
AGENTS 병합 블록, Antigravity는 어댑터 README가 그 자리를 대신한다 — 두 하네스에
훅 등가물은 없다.

**결정 ⓓ — 크기 상한 게이트를 대상 인자화했다**(D-138 ⓓ 집행). `check-doc-size.mjs`의
내장 레포 2파일 상수를 걷어내고 `--file <경로>:<상한>[:<아카이브>]`를 필수로 만들었다.
**무인자 = 사용법 + exit 2**(위반 1과 구분) — 남의 프로젝트에서 무인자로 돌아도 거짓
red가 나지 않는다. 레포 판정은 동등하게 유지되고(HANDOFF 500 · `docs/RUN-PLAN.md` 300 ·
부재 = 위반) 호출부 3곳(CLAUDE.md · CI · 음성시험)이 같은 커밋에서 함께 움직였다.

**기각한 대안.**
① **「있는 파일을 그대로 쓴다」**(표식 없이 동명 파일을 갱신 대상으로 삼는다) — 독립
점검이 「사용자 소유 결정의 선점」으로 짚었고, 다른 용도의 수기 동명 파일을 고쳐 쓰는
사고 여지가 남는다. 소유자가 표식 방식을 골랐다.
② **훅 하나로 합치기**(연속성 훅을 안전훅 6종 설치기에 편입) — 그 문서의 「전부 안전·
분석용」 정체성과 기존 스위치 시험 계약이 깨진다. 별도 설치기로 갈랐고, 그 결과
`test-hook-switch.mjs`(13)·`test-hook-decisions.mjs`(74)가 **무수정 green**이다.
③ **`check-doc-size.mjs`를 패키지에서 제외** — D-138 착수 근거 ③이 재사용(인자화)을
지목했고, 마감 스킬이 실제로 그 스크립트를 부른다.
④ **재개점을 한 파일로 / `.sapkit/` 안에 두기** — 소유자가 루트 두 파일을 골랐다.
상태(`HANDOFF.md`)와 큐(`RUN-PLAN.md`)를 가르는 이 레포 자신의 관례와 같은 구도다.
⑤ **장기 절차 22종에 갱신 배선** — 소유자 기각. 최소로 세우고 실수요가 요구할 때 넓힌다.

**정직 유보.**
① **설치본 실측이 절반이다**(D-138 유보 ② 부분 전환). 설치 캐시가 `interactive/` **전수
복사**임은 실측했고(집합 대조 · 여분은 `.in_use/` 잠금뿐), 레포 밖에 놓은 플러그인 루트
복제본에서 신규 자산 7파일 실재 · 무인자 exit 2 · 스위치 왕복 byte 원복 · 훅 결정표를
전부 실측했다. **그러나 `claude plugin install`로 0.9.0을 실제 캐시에 올리지는 못했다** —
마켓플레이스 클론이 GitHub `main`을 따라가는데 이 브랜치가 미푸시이고, 로컬 경로를 두
번째 마켓으로 붙이면 이름이 충돌해 사용자의 현행 설치를 가린다. **푸시·병합 시점에
닫힌다.**
② **복원 시험은 도달이다**(D-138 유보 ③ 전환). 레포 밖 스크래치 「사용자 프로젝트」에서
마감 스킬로 재개점을 세우고, **그 프로젝트 파일만** 받은 새 컨텍스트가 한 일·객체별
상태·다음 한 걸음을 정확히 복원했다. 표식 없는 동명 파일이 있는 프로젝트에서는 **쓰기
0건**으로 물러섰고, 두 번째 마감에서 표식이 살아남아 「우리 파일」로 다시 판정됐다.
그 실행이 짚은 실사용 구멍 7건은 같은 판에서 회수했다.
③ **효과의 지속은 아직 모른다.** 실측한 것은 「한 번의 마감과 한 번의 복원」이고,
사용자가 이 층을 **계속 쓰는가**는 실사용이 답한다. 22종 절차에 배선하지 않은 결정
(기각 ⑤)이 그 답에 걸려 있다.
④ **Claude Code 호스트에서의 실제 `SessionStart` 주입은 안 봤다.** 훅 프로세스에
payload를 먹여 stdout 계약까지만 확인했다 — 호스트가 그 `additionalContext`를 실제
세션에 싣는지는 재설치 뒤에야 재진다(①과 같은 자리에서 닫힌다).

## D-140 — D-139 유보 ①의 설치본 대조 문면을 정정한다 (2026-08-25)

**정정 대상.** D-139 정직 유보 ①이 설치 캐시 대조를 「집합 대조 · **여분은 `.in_use/`
잠금뿐**」이라고 적었다. **부정확하다.** 대조는 **현행 설치 캐시(v0.8.0 트리) ↔ 판C
HEAD의 `interactive/`** 사이에서 했고, 캐시에만 있던 것은 `.in_use/` 잠금 5개 **더하기
`adapters/claude/lib/atomic-write.mjs` 1개**다. 그 파일은 v0.8.0 이후 커밋 `383fbe8`이
`scripts/lib/`로 옮긴 것이라 **버전 차이의 잔재**이지 패키징이 무언가를 빠뜨렸다는
증거가 아니다.

**정정 뒤에도 결론은 서 있다.** 그 대조가 지지한 명제는 **「설치 캐시는 `interactive/`의
전수 복사이지 필터링된 부분집합이 아니다」**이고, 레포에만 있던 10개가 전부 v0.8.0
**이후에 생긴 파일**(판B·판C 산물)로 설명된다는 것이 그 근거다. 새 자산이 실린다는
추론은 그대로다.

**왜 새 항목인가.** `DECISIONS.md`는 append-only이고 **정정도 삭제가 아니라 새 항목**이다
(문서 계약 · D-026 계보). 같은 판에서 몇 분 전에 붙인 항목이라도 예외로 두지 않는다 —
예외를 한 번 두면 「어디까지가 고쳐도 되는 창인가」가 매번 판단 대상이 된다.

**발견 경위.** 판C 마감 문서에 대한 독립 리뷰(R-PASS · 차단 0)의 권고 ⑥이다. 리뷰어가
같은 대조를 재현해 여분 하나를 더 찾았다 — **유보 절은 재현 가능해야 한다**는 지적이
정확했다.

## D-141 — 판D 착수: abapGit 오프라인 ZIP 적용 경로를 정식 옵션으로 세운다 (2026-08-26)

**맥락.** 셋이 겹친다. ① 정책(`AGENTS.md` P3)은 user-operated abapGit을 **이미
허용**하는데 그것을 받치는 절차 배선이 0이다. ② `source-repair-protocol.md`는 다수 FM
일괄 수리에 abapGit 경로를 **이미 권한다** — 권고·배선 불일치. ③ 소유자 명시 동기가
범위 결정을 지배한다: **MCP를 쓸 수 없는 환경에서도 제품이 완주해야 한다** — 이 경로가
유일한 길인 사용자가 있다.

**결정.** 판D를 연다 — 신규 공용 절차 `develop-abapgit` + 스킬 래퍼 + create-program
적용 경로 분기 + `interactive/DESIGN.md` 절 + 메타데이터 0.10.0. **코드 변경 0**(엔진·
검사기·훅·MCP 도구 표면 무접촉 — 절차·문서·메타데이터만). 계약 정본은 `.dryforge/011/`
3-doc(머신 로컬 · 비추적)이고, 완료 시 D-완료 항목이 요지를 이 로그에 남긴다.

**범위의 핵.** ⑴ 씨앗(대상 패키지 전체 export) **fail-closed** — 씨앗 없이 진행하지
않는다(부분 재구성·백지 저작 금지). ⑵ **전체 패키지 ZIP만**(부분 ZIP 금지 — 삭제 후보
구조적 0 · FUGR pull은 delete-and-recreate). ⑶ 객체 범위는 **전 유형**(화면 DYNPROS ·
CUA · TPOOL 포함 — 소유자 결정: 신규 화면 XML의 반입 왕복 위험은 빼기가 아니라 씨앗
모사 + 사전 고지로 다룬다). ⑷ 상태 의미론 — 미러+검사+리뷰 = DRAFT · 사용자 반입 보고 =
PROVISIONAL_WRITE · COMPLETE는 MCP read 가능 시에만(FM은 시그니처 표현 치환 후 대조).
⑸ 반입·transport **전부 사용자 소유** — 에이전트는 ZIP까지, abapGit 자동 조작 배선 금지.

**집행 확정 2건**(계약서가 tunable로 열어 둔 것의 착수 시 확정). ⓐ 절차·스킬 이름 =
`develop-abapgit` 유지. ⓑ 오프라인 분기의 게이트 대체 기록 = **별도 기록 파일**(스키마
확장 기각) — `verification.schema.json`의 `additionalProperties:false` + required 4종은
기계 전용 계약의 방벽이고, 오프라인 확약을 그 파일 **밖**에 두는 것이 「확약이 기계
PASS로 둔갑하지 않는다」를 구조로 강제한다. 기존 MCP 경로 의미 무변경 원칙과도 정합.

**정직 유보.** 이 판은 SAP 실기 0 — 절차 문서 제품이므로 **첫 실사용이 시험대**다
(완료 항목에서 재확인한다).

## D-142 — 판D 완료: abapGit 오프라인 ZIP 인도 통로가 제품 표면에 섰다 (2026-08-26)

**무엇이 섰나.** D-141이 연 판D를 닫는다. 제품에 **두 번째 인도 통로**가 생겼다 —
에이전트가 로컬 abapGit 미러에 ABAP을 쓰고 동봉 검사기로 검사한 뒤 **전 패키지 ZIP**을
만들어 주면, **사용자가 abapGit UI에서 직접 반입**한다. 이 통로에서 에이전트는 SAP에
닿지 않는다. 선 것 넷 — ⑴ 공용 절차 `interactive/core/procedures/develop-abapgit.md`
⑵ 스킬 `interactive/skills/develop-abapgit/` ⑶ `create-program`의 **적용 경로 분기**
(Phase 1B 차원 **8** 신설 · `state.json.delivery_path` · Phase 4~8 지선)
⑷ `interactive/DESIGN.md` §10. **코드 변경 0** — 엔진·검사기·훅·MCP 도구 표면 무접촉.
메타데이터 **0.10.0**(계수는 생성기가 계산 — 정본은 `interactive/plugin-metadata.json`).

**집행 결정 넷 (계약서가 열어 둔 것을 여기서 닫는다).**

ⓐ **오프라인 확약은 기계 기록 파일 밖에 둔다.** 신설
`schemas/verification-offline.schema.json` + `.sapkit/program/{PROG}/verification-offline.json`
넷(`offline_analyze`·`include_check`·`import_confirmed`·`readback`)이고,
**`import_confirmed`의 enum에는 `PASS`가 없다**(`USER_AFFIRMED` /
`USER_REPORTED_FAILURE` / `NOT_YET`). 「확약이 기계 PASS로 둔갑하지 않는다」를 문장이
아니라 **enum으로** 강제한 것이다. 오프라인 지선은 `verification.json`을 **아예 쓰지
않는다** — 반쯤 채운 그 파일이야말로 이 설계가 막으려는 거짓 기계 PASS다.

ⓑ **차원은 8번으로 덧붙였다(끼워 넣지 않았다).** 기존 1~7을 밀면 `dimension 6`
(패키지·전송)과 `dimension 7`(시험 범위)을 가리키는 문장 다섯 곳이 **조용히** 틀린 곳을
가리킨다. 총계 문장 넷(13→14 · 7→8 ×3)만 움직였고 특정 번호는 전부 제자리다.

ⓒ **닫힌 스키마 둘은 손대지 않았다.** 리뷰어의 미러 경로는
`review-request.json`의 `environment_context.notes`(자유 텍스트)로 나른다.
`approval.schema.json`은 **description 4개만** — 오프라인에서 `sid`/`client`/`tier`는
사용자 선언·확약값이고 `transport`는 사용자 소유 표기(pull 시점 결정)라는 의미 확장이다.

ⓓ **두 진입 모두 Full 강도.** 위임 진입은 create-program에서 승계하고, **단독 진입도
Full로 정했다** — `development-loop.md`의 선택 규칙이 「물질적 위험을 덮는 가장 가벼운
강도」이고, 이 통로의 폭발 반경은 **잘못 반입하면 객체가 지워지는** 전 패키지 ZIP이며
대표 사례가 다수 FM 일괄 수리다. Minimal은 정의상 배제된다(그 행은 발자국 0인데
`scope.md`가 필수다). 단독 진입의 durable 자산 자리는 `.sapkit/abapgit/<작업명>/`이다.

**중간 리뷰가 잡은 것 셋 (전부 회수 · `c960f13`).** 이 판에서 가장 값이 나간 자리다.
① **검사 관문이 아예 작동하지 않을 뻔했다** — 절차가 「critical 소견이면 수리」로 썼는데
`analyze`의 severity enum은 `high`/`medium`/`info`이고 **13룰 중 `critical`을 내는 것이
없다**(`sapkit-cli/src/cli/analyze.ts`의 주석이 그 갈래가 도달 불가임을 이미 적어 두고
있었다). 게다가 `analyze`는 소견이 있어도 exit 0이라 그 단어가 **유일한 방아쇠**였다 →
`severity: "high"`(= `score: "warning"`)로 결박. ② 진입 2종의 **강도 미기재** → ⓓ.
③ `check <dir>`의 **한계 문면이 틀렸다** — 「아무것도 보고하지 않으면」이라고 썼으나
실측은 침묵이 아니었다: 이 도구는 basename을 `.prog.abap`/`.fugr.abap`/`.abap`으로만
색인해서 abapGit의 함수그룹 멤버 파일명 `<fugr>.fugr.<include>.abap`을 **영영 못
찾는다**. 멀쩡한 FUGR 미러에서 `I`(exit 0 · 거짓 청정)와 `E`(exit 1 · 거짓 결함)가 둘 다
난다 → 실제 한계를 적고, 그 판정은 씨앗과 대조해 가르라고 고쳤다. 그 실측이 ⓐ의
`include_check`에 `INCONCLUSIVE`를 둔 근거이기도 하다.

**기각한 대안.** ① **`verification.schema.json` 확장** — `additionalProperties:false` +
required 4 + `step-strict`의 `SKIPPED` 배제는 **기계 전용 계약의 방벽**이고, 확약을 그
안에 들이면 방벽의 뜻이 사라진다(→ ⓐ). ② **`review-request.schema.json` 구조 확장** —
같은 논리(→ ⓒ). ③ **화면·CUA를 범위에서 빼기** — 신규 화면 XML이 최고 반복 위험
구간인 것은 맞으나, **무MCP 환경에서 유일한 길인 사용자를 가둔다.** 위험은 빼기가
아니라 **씨앗 모사 + 착수 시 왕복 고지**로 다룬다(소유자 결정 · D-141). ④ **부분 ZIP
허용** — 오프라인 반입은 ZIP을 원격 전체 상태로 읽으므로 빠진 객체가 삭제 후보가 되고
FUGR pull은 delete-and-recreate다. 전 패키지 ZIP이면 그 목록이 **구조적으로 빈다.**
⑤ **에이전트가 abapGit을 자동 조작** — SAP로 가는 **두 번째 무게이트 통로**가 생겨
tier·blocklist가 한쪽만 지키게 된다(`CLAUDE.md` 「SAP 접점을 이원화하지 않는다」).

**정직 유보.**
① **SAP 실기 0.** 이 판은 절차·문서 제품이고 **첫 실사용이 시험대**다. 씨앗 형식이
서버의 abapGit 빌드에 종속된다는 사실 자체가 「문서로는 못 닫는다」는 뜻이다.
② **XML 대조에 기계 검증기가 없다.** well-formed 검사 위쪽은 에이전트 자체 검토이고,
절차가 그 사실을 본문에 명시한다 — 체인에서 가장 약한 고리다.
③ **DEV-only는 절차 규범이지 기계 게이트가 아니다.** 접속이 없으니 서버측 tier 게이트가
뜰 수 없다. MCP 경로보다 **약한 보장**이며, 절차는 그것을 감추지 않고 적는 것으로 갚는다.
④ **`check <dir>`의 FUGR 한계는 고치지 않았다** — 이 판은 코드 변경 0이라 검사기를
건드리지 않았고, 대신 절차와 스키마가 그 한계를 **명시하고 `INCONCLUSIVE`로 받는다.**
수리는 별판이 열려야 한다(실수요 트리거 + 새 D-결정).
⑤ **독립 마감 리뷰는 이 항목을 쓰는 시점에 아직 돌지 않았다.** 결과와 회수는
`HANDOFF.md` 재개점과 `docs/RUN-PLAN.md` 판D 행이 든다.

## D-143 — 판D 마감 리뷰 회수: 오프라인 지선의 리뷰 관문을 세우고, D-141 문면 하나를 정정한다 (2026-08-26)

**왜 새 항목인가.** `DECISIONS.md`는 append-only이고 **정정도 삭제가 아니라 새
항목**이다(D-140 계보). D-142가 「독립 마감 리뷰는 이 항목을 쓰는 시점에 아직 돌지
않았다」로 열어 둔 자리를 이 항목이 닫는다. **차단 3 · 권고 8**이었고, 차단 3은 전부
회수했다.

**차단 3 — 전부 한 자리에 몰려 있었다: 오프라인 지선의 리뷰 관문.** 그 지선에서 리뷰는
**유일한 독립 관문**이라 여기서 새면 남는 방어가 없다.

ⓐ **미러 경로를 나르는 유일한 통로를 바로 다음 줄이 지웠다.** 오프라인 지선은
`review-request.json`의 `environment_context.notes`로 미러 경로를 나르는데(스키마 무변경
결정 · D-142 ⓒ), 같은 목록의 마지막 항목이 「장애도 승인 일탈도 없으면 `environment_context`를
통째로 생략하라」였다. 정상 오프라인 실행에는 장애도 일탈도 없으므로 **문자 그대로 읽으면
생략**되고, 리뷰어는 아무것도 가리키지 않는 경로를 받는다 → 그 지선에서 `notes`는 **장애
유무와 무관하게 필수**임을 예외로 못박았다.

ⓑ **§12(활성 상태)에 오프라인 처분이 없었고, 두 읽기 중 하나가 거짓 기계 PASS였다.**
반입 전이라 `GetInactiveObjects`도 전송 배정도 성립하지 않는다. MCP가 **없으면** 체크리스트
자신의 기본값(「증거의 부재는 PASS가 아니라 fail」)이 MAJOR를 만들어 Phase 8의
`verdict: "PASS"` 요구를 영영 못 넘고, MCP가 **있으면** `GetInactiveObjects`가 **존재한 적
없는 객체에 0을 돌려줘** 빈 집합 위에 초록을 찍는다 — 「확약이 기계 PASS로 둔갑하지
않는다」를 세운 설계 안에서 나온 정반대 사고이고, 이 프로젝트가 이미 「없는 객체에 성공을
찍는 읽기 도구」로 기억하던 함정이다 → §12는 오프라인에서 **`N/A`가 유일하게 옳은 판정**이며
**연결이 있어도 그 호출을 하지 말 것**으로 명문화했다. 활성 증거는 리뷰 밖의
`verification-offline.json`의 `readback`이 나중에 든다.

ⓒ **`verification-policy.md`가 지선과 정면으로 어긋난 채 남아 있었다.** 그 정책은 「모든
ABAP 변경은 기계 검증 체인을 통과해야 한다」이고 래퍼 2종이 「policies가 편의를 이긴다」로
지시하는데, 지선은 체인을 하나도 실행하지 않는다 → 정책에 **carve-out 한 절**을 넣었다.
핵심 문장은 「체인은 **건너뛴 것이 아니라 도달 불가**이고, 좁아진 것은 **주장할 수 있는
것이 아니라 증명할 수 있는 것**이다」 — 그 절 안에서도 성공 보고·전송 릴리스 금지는 그대로
선다.

**권고 8 중 6건 회수.** ① **`analyze`가 크기 상한 위에서 조용히 열린다** — **500KB**를
넘으면 `rulesApplied: 0` · `score: "good"` · exit 0 · `info` 소견 하나로 「아무것도 검사하지
않았다」를 말하는데, 우리 관문 규칙(`severity: high`)으로는 **깨끗한 통과로 읽힌다.**
그 지선에서 소스가 받는 **유일한 기계 검사**라 절차와 스키마 양쪽에 「`rulesApplied: 0`은
결코 PASS가 아니다」를 넣었다(996KB 소스로 자체 재현 · 2026-08-26). ② `verification-offline.json`이
main 전용 통제 자산 목록 2곳에 없었다 → `create-program` Phase 4와 `development-loop.md`
양쪽에 등재. ③ `project-context.md`의 산출물 지도에 `.sapkit/abapgit/**`가 없었다(래퍼가
그 파일부터 읽게 하는데) → 등재. ④ Resume 목록의 번호 `4.` 중복 → 정정. ⑤ 리뷰어에게
**미러 파일 형태 대응표**가 없었다 — 화면·CUA·텍스트풀은 최고 위험 구간인데 항목들이 MCP
응답 형태로 쓰여 있었다 → 대응을 한 문단으로 주고, **미러와 어긋나면 미러가 이긴다**(씨앗
대조)와 대응이 없으면 **`N/A`(사유 기록)이지 조용한 PASS가 아니다**를 함께 못박았다.
⑥ 워크트리·브랜치 잔재 정리.

**정정 — D-141의 「계약 정본」 문면.** D-141이 「계약 정본은 `.dryforge/011/` 3-doc(머신
로컬 · 비추적)」이라고 적었다. **선례와 반대이고 실무상 틀렸다** — D-084·D-085·D-089는
3-doc을 **머신 로컬 아카이브**로, **결정 로그 항목을 git 정본**으로 쓴다. 다른 머신의
세션은 `.dryforge/`에 닿을 수 없으므로 닿을 수 없는 것을 정본이라 가리킨 셈이다.
**정정: 판D 계약의 git 정본은 D-141·D-142·D-143과 `docs/RUN-PLAN.md` 판D 행이고,
`.dryforge/011/`은 그 판을 돌린 머신에만 있는 아카이브다.**

**회수하지 않고 소유자에게 올리는 것 하나 (권고 ③).** **오프라인 지선의 `COMPLETE`는 MCP
지선의 `COMPLETE`보다 약하다.** MCP 쪽 Phase 8은 `unit_test`·`atc`가 PASS이거나 사유 있는
SKIPPED일 것을 요구하는데, 오프라인 대체 행렬은 `offline_analyze`·`include_check`만 요구하고
오프라인 스키마에는 시험·ATC 칸이 아예 없다. 그런데 `readback: PASS`는 **MCP가 있을 때만**
도달하고, MCP가 있으면 `RunUnitTest`·`GetAtcFindings`도 있다 — 즉 **같은 `COMPLETE`라는
말이 시험·ATC를 한 번도 안 본 객체에 붙을 수 있다.** 이것은 구현의 일탈이 아니라 **계약이
정한 상태 의미론 그대로**라서, 여기서 조용히 고치면 사용자가 정한 것을 대신 바꾸는 것이
된다. **다음 판의 열린 결정으로 올린다** — 좁히는 쪽(오프라인 `COMPLETE`에 시험·ATC를
요구)과 이름을 가르는 쪽(오프라인 최상위 상태를 다른 이름으로) 둘 다 열려 있다.

**정직 유보(D-142에서 그대로 승계).** SAP 실기 0 · XML 대조에 기계 검증기 없음 ·
DEV-only는 절차 규범 · `check <dir>`의 FUGR 한계는 미수리(절차·스키마가 명시하고
`INCONCLUSIVE`로 받는다). 여기에 하나가 붙는다 — **`analyze`의 500KB 천장도 미수리**다.
코드 변경 0이라 검사기를 건드리지 않았고, 절차·스키마가 그 자리를 문서로 막았다.

## D-144 — 오프라인 `COMPLETE`를 좁힌다: 시험·ATC를 MCP 지선과 같은 급으로 요구 (2026-08-31)

**무엇을 정했나.** D-143이 소유자에게 올린 열린 결정 — 「오프라인 지선의 `COMPLETE`가
MCP 지선보다 약하다(시험·ATC 무요구)」 — 을 소유자가 2026-08-31에 **좁히기**로 닫았다:
**오프라인 지선의 `COMPLETE`도 `unit_test`·`atc`가 `PASS`이거나 사유 있는 `SKIPPED`일 것을
요구한다.** MCP 지선의 Phase 8 행렬과 같은 급이다.

**왜 좁히기인가 (기각: 이름 가르기).** ① 오프라인에서 `COMPLETE`에 닿으려면 어차피
`readback: PASS`가 필요하고 그것은 **MCP read가 있을 때만** 가능하다 — 그리고 MCP가 있으면
`RunUnitTest`·`GetAtcFindings`도 있다. 즉 **요구를 올려도 도달 불가능해지는 환경이 없다**:
무MCP 환경은 지금도 `PROVISIONAL_WRITE`가 천장이고 그대로다. ② MCP 지선과 같은 「사유 있는
`SKIPPED`」 탈출구를 그대로 두므로(Procedural 무시험 · ATC 미지원 백엔드 등) 정당한 결손이
막히지 않는다. ③ 기각한 대안 — 오프라인 최상위 상태에 다른 이름(예: `OFFLINE_VERIFIED`)을
주는 것 — 은 검사 요구를 올리지 않는 대신 상태 어휘를 이원화해, 하류의 모든 소비자(리뷰
체크리스트 · 보고서 · 재개점)가 두 이름을 영구히 배워야 한다. 같은 단어가 같은 무게를 갖는
쪽이 옳다.

**집행 — 시점은 Phase 8, 반입 뒤다.** 시험·ATC는 코드가 SAP에 **반입된 뒤에만** 돌 수 있으므로
(Phase 5 시점에는 객체가 서버에 없다 — 자동 SKIP 조건은 그대로다), 기록 시점은 `readback`과
같은 자리다: Phase 8에서 MCP read가 확인된 뒤, 같은 세션이 `RunUnitTest`(시험 범위가 있을 때 —
**P3 실행이므로 DEV-only가 그대로 걸린다**)와 `GetAtcFindings`(백엔드 지원 시)를 돌리고
`verification-offline.json`의 신설 `unit_test`·`atc` 칸에 기록한다. 두 칸은 스키마에서
**선택 필드**다 — 무MCP 환경은 영영 채울 수 없고 그 환경은 `COMPLETE`에 닿지 않으므로,
필수로 만들면 정당한 `PROVISIONAL_WRITE` 기록까지 막는다. 고친 곳: `verification-offline.schema.json`
(칸 2종 신설) · `create-program.md`(Phase 5 부기 정정 + Phase 8 오프라인 `COMPLETE` 조건) ·
`develop-abapgit.md`(Step 7 상태표·완료 조건) · `verification-policy.md`(carve-out의 사후 증거
목록에 사슬 3·4단계 추가) · `interactive/DESIGN.md` §10-3(상태 의미론 — 설계 변경이므로).

**이것이 판이 아닌 이유.** D-136 선례를 따른 판 밖 후속 집행이다 — 새 설계가 아니라 이미
선 지선의 **계약 문면 좁히기**이고, 코드 변경 0(문서·스키마만)이다. 새 D-결정이 먼저 선다는
규약은 이 항목이 채운다.

**정직 유보.** ① 이 좁히기 역시 **SAP 실기 0**이다 — 오프라인 지선 자체가 아직 첫 실사용
전이고, 반입 후 시험·ATC 실행이 실제로 도는지는 그 첫 사용이 잰다. ② `RunUnitTest`는 P3
실행이라 「에이전트는 이 통로에서 SAP에 닿지 않는다」는 문장과 긴장이 있다 — 정확히는
**반입 전 무접촉**이고, `COMPLETE`를 구하는 사후 검증(되읽기·시험·ATC)은 원래부터 MCP가
있는 자리에서만 성립하는 별도 국면이다. 절차 문면이 이 구분을 명시한다.

## D-145 — 프롬프트 감사 회수: 도구 설명이 실제 동작과 어긋나는 자리를 계약으로 닫는다 (2026-09-03)

**맥락.** 사용자가 `/claude-api prompt-audit`으로 이 레포의 **프롬프트 표면 전체**
(`interactive/core/` 219파일 23,070줄 · 스킬 19 · 에이전트 2 · 엔진 도구 설명 184종 ·
공방 규칙 파일)를 감사시켰다. 대상 모델은 레포가 런타임 모델을 의도적으로 핀하지
않으므로(3사 중립) 현 플래그십으로 잡았다. 결과는 **대체로 깨끗**하다 — 옛 모델용
스캐폴드(`think step by step` · `<scratchpad>` · prefill · `budget_tokens` ·
JSON 강제 `stop_sequences`)와 화석(은퇴 모델명 · 서술 억제 · 서식 금지 · 턴 주기
reminder)이 **0건**이고, 정책 층의 `MUST`/`NEVER`는 전부 실제 규정 제약이며,
`clean-code.md`의 금지 10행은 전부 이유·대체안이 붙어 있다. 레포에 LLM 호출 지점
자체가 0이라 마이그레이션할 요청 코드도 없다. 고칠 것으로 남은 것은 넷이고, 그중
소유자가 **셋**을 골랐다(`.claude/commands/review.md`는 보류).

**결정.** ① **도구 설명 3종에 부재 계약을 싣는다**(집행). 실측으로 이미 등재돼 있던
「없는 대상에 성공 모양으로 답하는」 도구들이다(D-133 · `HANDOFF.md` 줄 73):
`GetPackageContents` → `[]` · `ReadPackage` → `success:true`·`metadata:null` ·
`GetInactiveObjects` → 0건. 같은 자리에서 `GetPackage`는 HTTP 400, `SearchObject`는
0건으로 부재를 옳게 말한다. ② **덧말표를 신설한다** —
`sapkit-engine/harness/old-surface/amendments.json`. 되뜰 수 없는 채록본
(`m1-tools.json`)은 손대지 않고, 대조 직전에 **「채록본 원문 + 덧말」**을 조립해 문다.
③ **페르소나 14파일의 부스터 40행을 걷는다**(`**MANDATORY**: Always read` → `Read` ·
이유절 전량 보존). ④ **`create-program.md` 제목 5개의 강조 장식을 걷는다**(본문 무접촉 —
다섯 자리 모두 바로 다음 줄이 같은 요구를 근거·기계 조건과 함께 다시 말한다).

**왜 문서가 아니라 도구 설명인가.** 절차 문서 **세 곳**
(`core/procedures/verify-applied.md` · `CLAUDE.md` 안전 규칙 · auto-memory)이 이미
「그대로 믿지 말 것」을 적고 있었고, **그런데도 재발했다.** 계약이 실제와 어긋나면 그
어긋남은 계약이 있는 자리에서만 닫힌다 — 상류에 경고를 한 겹 더 얹는 것은 이미 세 번
해 본 처방이다.

**왜 「덧말」이지 「전문 override」가 아닌가.** 표에 설명 전문을 옮겨 적으면 게이트가
**무엇이든 통과시킨다** — 기대값을 우리가 다시 쓰는 것이기 때문이다. 꼬리 덧말만
담으면 채록본 원문이 접두로 남아 **원문이 한 글자만 움직여도 ⓐ는 그대로 실패한다.**
돌연변이로 확인했다(덧말의 `absence` → `absenceX` → `GetPackageContents` 즉시 red).
소비자는 둘이고 **같은 파일을 읽는다**(`gates/surface.mjs` ⓐ ·
`src/tools/read/__tests__/support.ts`의 `publishedDeclaration`) — 정본이 갈리면 어느
쪽이 낡았는지 아무도 모른 채 초록으로 남는다(판7-b가 `mcp-surface.json`을 참고로
내린 것과 같은 이유).

**대안·기각.** (a) **설명을 그대로 두고 절차 문서를 보강한다** — 채록본·게이트를 안
건드려도 된다. 그러나 위에 적었듯 그 처방은 이미 세 곳에서 실패했다. 기각.
(b) **게이트 규칙 ⓐ에서 `description`을 대조 대상에서 뺀다** — 설명은 산문이고, 은퇴한
엔진의 문구에 영구히 얼어붙는 것이 옳지 않다는 논지는 성립한다. 그러나 그것은
**표류 검출을 통째로 약화**시키고(설명 한 글자가 달라져도 안 잡힌다), 이 판이 필요로
하는 것은 「설명을 자유롭게 바꿀 권한」이 아니라 **「세 자리를 의도적으로 바꿨다는
등재」**다. 기각 — 다만 설명 개선이 반복해 이 표를 키우면 그때 재판정할 일이다.
(c) **채록본을 손으로 고친다** — 가장 짧다. 그러나 `m1-tools.json`은 구 엔진 은퇴로
**재채록 수단이 없는 기준**이고(`sapkit-cli/fixtures/baseline/`과 같은 지위),
고치는 순간 그것이 기준인지 우리가 쓴 기대값인지 구별할 수 없게 된다. 기각.
(d) **`.claude/commands/review.md`도 이번에 함께 고친다** — 감사가 High로 올린 항목이다
(`docs/ADR.md` 부재 · `CLAUDE.md`에 "CRITICAL 규칙" 0회). 소유자가 보류를 선택했다 —
비추적 로컬 파일이라 다른 머신에 영향이 없고, 정본 리뷰 경로 둘(`sapkit:sap-reviewer` ·
`review-checklist.md`)이 이미 있어 이 명령을 **지우는 편**이 나을 수 있기 때문이다.
백로그로 남긴다.

**곁들여 고친 선재 결함.** `gates/test-gates.mjs`의 ⑧-a·⑧-b가 `split('\n')` /
`'…\n'`으로 변형을 걸어 **CRLF 체크아웃(Windows)에서는 변형 자체가 적용되지 않았다** —
음성시험 4건이 조용히 무증거였다. 같은 블록의 ⑧-d가 바로 그 상황("CRLF로 체크아웃한
Windows에서 빨간 게이트는 사람을 게이트가 아니라 줄바꿈을 의심하게 만들고, 그 습관이
진짜 표류도 같이 넘긴다")을 경고해 둔 자리다. CI는 LF라 초록이었다. 이것이 「같은
행동 사고가 2회면 훅 후보」의 대상은 아니지만, **음성시험이 플랫폼에 따라 무증거가
될 수 있다**는 것은 이 레포에서 처음 실측됐다.

**정직 유보.** ⓐ **SAP 실기로 재확인하지 않았다** — 부재 동작의 근거는 D-133 시점의
실측이고 이번 판에서 다시 뜨지 않았다. 그 뒤 동작이 바뀌었다면 이 덧말이 틀린 것을
말하게 된다. 다음 실접속 세션의 확인 대상이다. ⓑ **감사가 만든 셋의 실효는
미측정이다** — 「설명에 적으면 오독이 준다」는 이 결정의 근거이지 실측이 아니다.
특히 ③·④(부스터 제거)는 **회귀 위험이 있는 쪽**이다: D-053이 실측한 실패(단계
건너뛰기·서브에이전트 미발동)와 보증 등급표("Procedural — the model may skip or
misapply it")가 그 실패가 현재도 재현됨을 말한다. 감사 지침의 Step 7대로 한 번에
하나씩 대조할 일이고, 되돌아가야 하면 원문 복원이 아니라 최소형으로 재표현한다.
ⓒ **독립 리뷰를 받지 않았다** — 이 판은 감사 회수라 새-컨텍스트 리뷰를 붙이지 않았다.
기계 증거만으로 닫았다(게이트 전종 · 음성시험 52/52 · 시험 4,284 · 재현 빌드 바이트
일치 · 돌연변이 1건).

**등재.** `sapkit-engine/harness/DIVERGENCES.md`(강화 · 28번째 항목) ·
`interactive/server/VERSION` history(1.3.1). 재생 러너
(`harness/replay/divergences.ts`)에는 등재하지 않는다 — 동작이 안 바뀌어 재생 대조에
나타나지 않는다.

## D-146 — D-145 (d) 정정: 공방 `/review` 명령을 고치지 않고 지운다 (2026-09-03)

**무엇을 정했나.** D-145 대안 (d)가 `.claude/commands/review.md`를 「백로그로 남긴다」로
닫았는데, 같은 날 소유자가 **삭제**를 택했다. 실행했다 — 파일은 이 머신에서 사라졌다.

**왜 고치지 않고 지우나.** ① **이 레포를 보고 쓴 파일이 아니다.** 작성일 2026-07-13인데
그것이 참조하는 `docs/ADR.md`는 **2026-07-17에 생겼다** — 참조 대상보다 4일 빠르다.
범용 템플릿을 붙여 넣은 것이고, 체크리스트 5개 중 3개가 이 레포에 존재하지 않는 기준을
잰다(2번 = 은퇴 로그 · 4번 = `CLAUDE.md`에 없는 "CRITICAL 규칙" — `git log -S`로 **한 번도
있던 적이 없음** 확인 · 5번 = 이 레포의 판정 기준은 「빌드 명령어」가 아니라 게이트 목록).
② **정본 리뷰 경로가 이미 둘 있다** — `interactive/agents/sap-reviewer.md`(읽기 전용) ·
`core/procedures/review-checklist.md`(12항목). 고치면 **세 번째 기준**이 서고, 그것은 이
레포가 반복해 경계해 온 「정본이 둘이면 어느 쪽이 낡았는지 아무도 모른다」와 같은 모양이다.

**D-145의 문면 하나를 정정한다.** D-145는 이 파일이 「**없는 파일**(`docs/ADR.md`)을 읽으라
한다」고 적었다. 경로가 없는 것은 사실이나 서술이 부정확하다 — 그 문서는 **삭제된 것이
아니라 `docs/reference/ADR.md`로 이사했고, 스스로 「top-level 활성 로그가 아니라 보조 줄기
산출물의 이력으로 보존된다」고 적는 은퇴 로그**다(D-035). 즉 문제는 「없는 파일을 읽으라
한다」가 아니라 **「일부러 은퇴시킨 문서를 기준으로 검사하라 한다」**이고, 뒤엣것이 더 나쁘다.

**되돌릴 수 없다는 것을 알고 지웠다.** `.gitignore`의 `.claude/*`가 이 경로를 막아 **git
이력에 이 파일이 존재한 적이 없다** — revert할 자리가 없다. 그래서 지우기 전에 전문을
세션 스크래치패드에 떠 두었고, 이 항목이 그 사실을 남긴다. 배포 영향은 **0**이다: 제품
매니페스트(`interactive/plugin.json`)가 싣는 것은 `skills`와 `mcpServers`뿐이고
`interactive/` 아래에 `commands/`가 없으며, 설치본
(`~/.claude/plugins/cache/agentic-sap/sapkit`)에서 `review.md` 검색 결과가 **0건**이다.

**살릴 만한 문장 하나는 이관하지 않았다.** 10행의 「구현 세션의 보고·커밋 메시지·주석의
주장을 그대로 신뢰하지 말고 diff와 실제 산출물에서 독립적으로 재도출하여 판정하라」는
이 레포의 「write 성공 보고를 그대로 믿지 않는다」와 같은 정신이라
`review-checklist.md`로 옮길 값어치가 있다고 판단했으나, 소유자가 **삭제만** 지시했으므로
범위를 넓히지 않았다. 원문은 위 백업과 이 항목에 남는다 — 옮기려면 다음 세션의 일이다.

## D-147 — 실사용 교훈 승격 4차: 한 달치와 「한 번도 소비된 적 없는 피드백 문서」를 엔진 수리 14종 + 문서 15파일로 옮긴다 (2026-09-09)

**맥락.** 3차(**D-069** · 2026-08-06) 이후 한 달이 지나 사용자 프로젝트의 교훈층이 다시
쌓였다. 다만 이번 착수의 진짜 이유는 잔량이 아니라 **한 번도 열리지 않은 서랍**이다 —
`~/.claude/sapkit-feedback.md`(102KB · **항목 34** · 2026-07-29~09-09 · 이 항목 작성
시점 실측)는 소유자가 「프로젝트 불문 한 문서에 쌓는다」는 규칙으로 유지해 온 누적
관측인데, **D-결정이 이 문서를 소비한 적이 한 번도 없다**(D-065는 같은 시기의 별건
제보 1건이고 이 문서가 아니다). 대조 출처는 여섯이다 — ⑴ `sapkit-feedback.md`
⑵ ZUNIWTH `.sapkit/LESSONS.md`·`RULES.md`(L-011·R-020 · L-007의 2026-09-04 2차 정정)와
그 프로젝트 `CLAUDE.md` §7(08-06·08-10 항목 — **`RULES.md`에 없는 것이 여럿이다**)
⑶ ZUNIVAT-MODI `CLAUDE.md` 함정 절과 `docs/ZUNIVAT-패키지맵.md`
§5·§5-U·§5-V·§5-X·§12-c·§12-g ⑷ ZUNIVAT_RAP R-021~R-030(L-026~L-034)
⑸ JNC·JNC-DashBoard의 `.sapkit/`(3차 이후 **잔여 0**) ⑹ JNC-DashBoard `.harness/`(구
트랙 A 산물 — **첫 대조**. 제품에 걸리는 것은 `extract-spro`의 `total_rows` 1건뿐이고
그것도 **소스 미확인**이다). 소유자 지시는 「**한번에 다** · 메인은 오케스트레이션만 ·
모델 지정」이었다.

**결정.** ① **선별 기준과 배치 원칙은 D-058을 그대로 승계한다** — ⓐ 일반 참만 승격
(시스템 종속 사실 제외) ⓑ 도구 표면 안만 승격 ⓒ 이미 있는 것은 보강으로 분리 ·
배치는 **호출 직전에 읽히는 문서**(D-058 ⑤). ② **그러나 1~3차와 한 자리에서 갈린다 —
이번엔 등재에서 멈추지 않고 엔진을 고쳤다.** 그때의 원칙은 「등재만 · 판정과 수리는
UPDATE-RUNBOOK 별건」(D-063 선례)이었고 그 산물이 **엔진 백로그 13**이다. 2026-08-03에
선 그 목록은 한 달 넘게 **판정 0건**이었고, 그동안 같은 함정이 다른 프로젝트에서 다시
관측됐다(13-5·13-6은 두 번째 시스템에서, 13-15는 ZUNIVAT-MODI에서 태스크 대 요청
갈래로). **등재는 잊지 않기 위한 장치이지 고치기 위한 장치가 아니었다**는 것이 한 달의
결론이다. ③ **엔진 수리 14종** — 정본은 `sapkit-engine/harness/DIVERGENCES.md`의
**D141~D154**이고 여기 요지를 복제하지 않는다. 쓰기 경로 여섯(D141 `ActivateObjects`
런 미실행 · D142 `UpdateSourceByPatch` 8갈래 · D143 함수그룹 인클루드 주소 · D144 CTS
잠금 힌트 · D145 `CreateTransport` utf-8 · D146 CCAU 부재 명시 오류)과 읽기·검사·바인딩
여덟(D147 `binding_category` · D148 `allowedAction` 부재 서버 위임 · D149 `CheckSyntax`
`verdict`·`main_program` · D150 FIXPT precheck 폴백 · D151 `GrepObjects` FUGR 전개 ·
D152 `GetTypeInfo` 폴백 상태 확장 · D153 `ReloadProfile` 목록 재발행 · D154 `GetInclude`
클래스 인클루드 사전 거절). ④ **설명 계약은 덧말표로** — D-145가 세운 기제를 그대로
쓴다(채록본 무접촉). 설명 **19**(D-145의 3 + 이번 16) · **덧인자 3**(`inputSchema` 칸을
신설했다 — 채록본 `properties`에 **더해지는 선택 인자**만이고, 기존 인자를 덮거나
`required`를 건드리면 소비자가 거부한다). ⑤ **제품 문서 15파일**(신설 1 =
`interactive/core/knowledge/abap/conventions/odata-gateway-rules.md` · 보강 14).
⑥ **커버리지 시점을 못박는다 — 다음 대조는 여기서 시작한다**: `sapkit-feedback.md`
**2026-09-09 (2차)**까지 · ZUNIWTH **09-04** · ZUNIVAT-MODI 패키지맵 **§16(09-08)**까지 ·
ZUNIVAT_RAP **08-04** · JNC·JNC-DashBoard **08-04**. 원본 프로젝트에는 **승격 표시를
남기지 않았다**(D-058 ⓕ·D-064 ⓒ 승계 — 읽기 전용). 다만 `sapkit-feedback.md`에는 그
문서의 자체 규칙(최신 항목을 맨 위에 append · 기존 항목 무수정)대로 **수확 표시 1항목**을
얹었다 — 소유자가 「프로젝트 불문 한 문서」로 유지하는 대장이라, 다음 수확의 시작선은 그
문서 안에 있어야 회수된다.

**왜 백로그 13을 콜드 정본으로 다시 세우나.** 백로그 13은 판B의 다이어트로 `HANDOFF.md`
에서 잘려 `docs/reference/handoff-archive/`로 내려갔고, 그 순간부터 **아무도 가리키지
않는 기록**이 됐다 — 이번 판이 그것을 되찾는 데 아카이브 4,396행부터 훑어야 했다.
그래서 `docs/reference/engine-backlog.md`를 **정본으로** 신설해 15항의 처분(이번 수리 6 ·
판7-b가 이미 수리 3 · 해소 1 · 등재만 1 · **미수리 4**)과 이번 신규 등재를 한 자리에
놓고, 재개점과 위키에서 가리킨다. 아카이브 원문은 손대지 않는다 — 이사가 아니라 **새
문서**이고, 아카이브는 갱신하지 않는 기록이다.

**검증(이 판 실측).** ⓐ **판** — 엔진 **1.3.1 → 1.4.0**(minor 근거 = 선택 인자 3종 신설 ·
응답 키 신설·변화 · 행동 수리 8종. 문구만 바뀐 1.3.1과 급이 다르다) · 번들
**3,896,627 B**(+36,408) · sha256 `f90e7ad3257f…` · 소스 핀 **`bd009342`** · 플러그인
**0.10.2 → 0.10.3**(생성물 7종 재생성 · `--check` exit 0). ⓑ **capability diff** — 도구
이름 집합 **186 불변** · 설명 append **16**(155면은 15 — `UpdateProgram`이 connected
전용) · 선택 인자 3 신설 · `required`와 기타 필드 무변동. `gen-permissions` 재생성에서
도구 목록은 동일했고 `_comment` 1줄만 갈렸는데 **이번 반입과 무관한 선재 드리프트**라
되돌려 두었다. ⓒ **게이트** — 제품 전종 + 음성시험 11종 + 공방 훅 2종 + `check-wiki`와
그 음성시험 전부 exit 0 · 재현 빌드 **바이트 일치** · jest **4,284 → 4,403** · 엔진 자체
게이트 6종·대장·제작계획·카탈로그 `--check` 전부 통과. ⓓ **독립 리뷰 3회** — 문서
R2(R-PASS-WITH-FIXES · 차단 2 · 권고 10 → 전건 회수. 차단은 검산 러너 대안 경로에 **P2
승인이 빠진 것**과 쓰기 쪽 경계 정책이 §8과 **이중 기재**된 것) · 엔진 R1a(차단 0 · 권고
8 → 9/9 회수) · 엔진 R1b(차단 2 · 권고 9 → 8/8 + 통합 부수 2. 차단은
`bindingTypeAvailabilityKey`가 category를 1로 고정하던 것과 `UpdateSourceByPatch` 위임
응답에서 `precheck_*`가 소실되던 것 — 뒤엣것은 통합이 이미 해결한 상태였다). R1b는 **안전
판정 3건**을 함께 냈다 — `allowedAction` 위임은 완화가 아니고 · FIXPT 폴백은 **신고된
완화**(상쇄 넷을 함께 셌다) · `tools/list` 재발행도 완화가 아니다. ⓔ **doctor**(로컬 전용)
FAIL 1 = Antigravity 설치 1.1.25 ≠ 고정 1.1.4(**선재** · 이 판과 무관) · WARN = 설치본이
user **0.10.1** / local **0.10.2**로 갈려 있다. ⓕ **SAP 실기 0.**

**대안·기각.** (a) **`create-odata-service` 절차·스킬 신설** — 2026-09-09 두 항목이 SEGW
코드 모델 왕복을 실제로 완주시켰고(`$metadata` 200 · `POST` 201 · 실데이터 반환) 절차로
굳힐 값어치가 있다. 그러나 **실사용 1건**이라 절차의 일반형을 정할 근거가 얇고, 절차·스킬은
계수·매니페스트·판을 함께 움직인다(D-069 (c)와 같은 무게 논지). 그 실측에서 **일반 참만**
뽑아 지식 파일 하나(`odata-gateway-rules.md`)로 내렸다 — 절차화는 **백로그**로 남긴다.
(b) **CUA PFNO 가설** — 원 기록이 스스로 미확정이라 적는다. **검증 전 승격 금지**(D-069의
보류 선례)로 넣지 않았다. (c) **openpyxl → xlsxwriter** — 처방이 파이썬 라이브러리
선택이라 ABAP 지식 트리에 호출 직전 문서가 없다. **D-069와 같은 사유로 다시 기각**한다
(배치처가 생기면 그때 재론). (d) **채록본을 고쳐 설명을 바꾸는 것** — D-145 (c)와 같은
사유로 기각(되뜰 수 없는 기준을 우리가 쓴 기대값과 구별할 수 없게 된다). 덧말표를 키웠고,
이번에 **덧인자 칸**까지 그 표에 넣었다. (e) **백로그 13을 아카이브에 둔 채 재개점에서 §
번호로 가리키기** — 가장 짧다. 그러나 아카이브는 **갱신하지 않는 기록**이라 「수리됐다 ·
해소됐다 · 남았다」를 적을 자리가 없다. 정본 신설로 갔다.

**정직 유보.** ⓐ **실기 0.** 수리 14종과 지식 전부가 오프라인 계약 시험까지다 — 요구 급이
실기인 것들은 이 판이 끝나도 「지음 · 증거 대기」이고 **대장 계수는 움직이지 않았다**.
ⓑ **회수분에 재리뷰가 없다.** 독립 리뷰는 3회 돌았으나 그 뒤의 회수·통합·문서 정합
커밋은 리뷰를 다시 받지 않았다. ⓒ **`list_changed`를 클라이언트가 실제로 소비하는지
모른다**(D153) · **FUGR 노드 구조의 모양은 짐작이다**(D151). ⓓ **D150은 쓰기 전 검사가
빠지는 갈래를 만든다** — 응답에 표식이 있고 사후검사·활성화는 그대로지만, 안전 바닥선을
건드린 유일한 수리이므로 사람이 읽어야 한다. ⓔ **`version=inactive`에 비활성본이 없을 때의
응답이 404인지 빈 본문인지는 실측이 필요하다** — D142의 빈 본문 폴백이 그 자리를 짐작으로
막고 있다. ⓕ **남의 초안을 활성화할 위험**은 비활성 우선 읽기가 새로 연 자리다. 문서로
경고했을 뿐 기계가 막지 않는다. ⓖ **UI 계약 category 0 변종이 없는 시스템**에서는 D147의
게이트가 생성을 막는다 — 그 시스템에서는 옳은 거절이나, 실기 전에는 어느 쪽인지 모른다.
ⓗ **지식의 실효는 미측정이다**(D-058 ⓗ·D-064 ⓑ·D-069 ⓔ 동일 — 로드 경로에 올렸다는
것이지 에이전트가 함정을 실제로 피한다는 증거가 아니다). ⓘ **소유자 결정 대기 1건** —
행 데이터 **읽기**는 세 겹으로 막히는데 `Create/UpdateProgram` + `RuntimeRun*` 조합의
**데이터 쓰기**에는 기계 차단면이 0이다(피드백 2026-08-19 3차). 문서에는 「소유자 미결」로만
적었고 이 판은 정하지 않았다.

**영향.** 커밋 **9**(`main` 기준 — 워크트리 2건은 병합으로 들어왔다): 문서 `94ef2a8` ·
엔진 병합 `f07b086`(E1)·`1b18933`(E2) · 통합 `6433f7a` · 회수 `1706062`·`d54f874` ·
엔진 판 `bd00934` · 번들 반입 + 메타데이터 `629a43c` · 문서 정합 `a2eee81`. 여기에 이
항목 · `HANDOFF.md` 재개점 · **신설 `docs/reference/engine-backlog.md`** ·
`docs/reference/wiki/`(부기) · `docs/RUN-PLAN.md`(한 줄)가 마감 커밋으로 붙는다.
**불변** — 도구 이름 **186 / 155** · 대장 계수(증거 대기 30 · 증거 있음 156) · 실데이터
2종 상시 게이트 · tier 게이트(QA/PRD write 차단) · attended-only · `unattended=sealed` ·
동결 레포와 `private/` denylist 무접촉 · 사용자 프로젝트 **읽기 전용**(단 하나의 예외 =
`~/.claude/sapkit-feedback.md`의 수확 표시 1항목 · 맨 위 append · 기존 항목 무수정).

## D-148 — Codex 설치 전 보강: 배선 도구의 수정 범위·실패 판정과 배포 독립성 (2026-09-12)

- **범위**: 사용자가 현재 플러그인을 설치할 수 없어 설치 전 가능한 수리를 요청했다. Direct/P0로 저장소 소스·문서·오프라인 시험만 수정하며 실제 설치·게시·SAP 접속은 하지 않는다.
- **재현**: `codex-wire-mcp.mjs`가 경로 꼬리만 비교해 다른 서버·사용자 값·JSON 키도 재작성했다. `launch.cjs`가 없거나 `sap` 실행 설정이 잘못돼도 성공을 보고하고, 대상 0건의 `apply`도 exit 0이었다. 추가 회귀 단언 중 **19건 실패**로 재현했다.
- **결정**: 재작성 대상을 `sap.args`의 런처와 `sap.env.NODE_PATH`로 제한한다. JSON 문법 오류는 기존 `PARSE_ERROR`, 실행 설정 오류·런처 파일 부재는 새 `INVALID_INSTALLATION`으로 무접촉 보고한다. 조회용 `status`는 exit 0을 유지하고, `apply`의 대상 부재·검증 실패는 exit 1로 바꾼다. `WIRED_OK`는 경로 배선 판정이며 Codex 서버 기동·SAP 연결 성공을 뜻하지 않는다.
- **배포 경계**: 저장소 루트의 개발용 `.codex/hooks.json`은 제품 밖이다. 배포물은 `interactive/`이며 설치 캐시 안의 파일로 실행한다. README·AGENTS 템플릿의 개발 경로 예시를 제거하고 setup이 MCP 미노출 시 먼저 배선 상태를 확인하도록 정정했다. Codex 자체의 훅 지원과 SAPKIT 어댑터의 미배선도 구분했다([공식 훅 문서](https://learn.chatgpt.com/docs/hooks), 당일 확인). 훅 기본 미설치·실데이터 하드 차단 방침은 바꾸지 않는다.
- **검증**: 기존 CI 대상 `test-codex-wire-mcp.mjs`를 **82/82**로 확장했다. 실제 git 추적 배포 트리를 공백·한글 경로의 임시 캐시에 복사하고, 복사본 배선 도구·MCP `initialize`→`tools/list`·검사기 `--help`를 별도 cwd에서 실행했다. 홈·프로파일은 임시 경로로 격리하며 서버는 inspection-only다.
- **영향·한계**: 플러그인 **0.10.4** 및 생성 매니페스트 갱신. 엔진·검사기 번들·도구 표면은 무변경. 실제 Codex의 설치·스킬 소비·승인 UI·SAP 왕복을 검증한 것이 아니므로 `compatibility.json`의 `minimumSupported`·`lastVerified`는 그대로다. 독립 fresh-context 리뷰는 수행하지 않았으며 오프라인 검증 결과만 기록한다.

## D-149 — 판I 착수: 만드는 흐름을 사람이 읽는 말로 — 파내기 단계 · 승인 한 번 · 승인 뒤 자율 진행 (2026-09-18)

**맥락.** 소유자의 실사용 지적 두 축이 같은 곳을 가리킨다. ① 「용어나 단어들이 어렵게
표현되서 아밥개발자인 내가 보기에도 읽기가 너무 어려워」 — 인터뷰부터 승인용 설계문서까지.
짚은 원인 넷: 플러그인 내부 용어 노출 · SAP 기술 선택지를 설명 없이 제시 · 질문의 맥락
(왜 묻는지·몇 번째인지·추천안) 부재 · 승인용 설계문서가 기술 나열. ② 「설계가 승인 난 후에도
너무 사람 확인을 많이 요구해 … 구조적으로 설계에 훨씬 암묵지까지 파고들 수 있게 집중하고
이후 구현은 진짜 필요한 확인 사항 아니면 알아서 진행」. 즉 **앞단은 더 깊게, 뒷단은 더 조용히**다.

**결정.** 판I를 연다 — 여섯이 선다. ⑴ 신설 정책 `interactive/core/policies/plain-language.md`
(사용자 대면 말투의 정본 · `project-context.md`에 always-on 요약 블록) ⑵ 신설 공용 하위 절차
`interactive/core/procedures/interview-sweep.md`(암묵지를 파내는 **파내기 단계** — 지도 보여주기 →
빈자리 열거 → 전부 묻기 → 기록) ⑶ 승인 계약 개정(`approval_keyword` enum → `approval_phrase`
문자열 — **뜻이 분명한 긍정이면 승인**) ⑷ **승인 뒤 자율 진행**(단계마다의 「진행할까요?」 폐지 ·
멈추는 자리를 **닫힌 목록 7개**로 · 되읽기 확인 자동 실행) ⑸ 신설 권한 부분 목록
`interactive/adapters/claude/permissions-build.json`(승인 직후 「한 번에 허용」의 대상) ⑹ 리뷰
체크리스트 **§13 「완료 기준 대조」** 신설. 구조 변경은 `create-program`·`deep-interview`·
`create-object` 셋에만, **말투 규칙은 사용자에게 문장을 내는 모든 절차·페르소나**에 건다.

**코드 변경 0.** 엔진·검사기·훅·MCP 도구 표면·번들 무접촉. 허용된 예외는 둘뿐이고 사유를
커밋에 남긴다 — 게이트 `smoke-mcp.mjs`·`test-smoke-mcp.mjs`(부분 목록 검사 추가 · 핀 스냅샷은
`--update`로만 재생성)와 `gen-permissions.mjs`의 파생 모드 한 갈래. 메타데이터 **0.10.4 → 0.11.0**.

**바꾸지 않는 것(안전 규칙 — `CLAUDE.md` 안전 규칙 절이 정본).** 실데이터 2종 건별 승인 ·
SAP write는 DEV tier에서만 · P4 이송은 사람 소유(`release`의 **정해진 승인 말 규칙 유지** —
되돌릴 수 없는 일이라 두 겹 방어이고 안내문만 쉽게 한다) · attended-only · `COMPLETE`의 정의
(되읽기 기계 확인 + 독립 리뷰) · 배포 기본값 자동 승인 금지 · 훅 0개 기본 · 14칸의 내용·순서·
의무(표준 SAP 대안 검토 의무 포함). **자동화한 것은 되읽기의 실행 시점이지 기준이 아니다.**

**소유자 결정 넷**(대안을 기각한 자리 — 뒤집지 말 것). ⓐ **14칸을 전부 묻는다** — 「아는 칸은
건너뛰기」를 두 번 물어 두 번 거부했다. 줄일 것은 **승인 뒤**의 확인이지 **승인 전**의 질문이
아니다. ⓑ **묻는 단위는 관련 칸 2~4개 묶음** — 한 칸씩에서 소유자가 스스로 바꿨다. 인터뷰
전체를 한 표로 몰아 「승인?」 하나로 묻는 것은 여전히 금지다. ⓒ **파내기의 후보도 전부 묻는다**
(확신하는 것도 묻되 추천안을 붙인다) — 끝나는 기준은 「내가 멋대로 정하면 안 될 결정이 하나도
안 남았다」. ⓓ **Codex에도 선택 창**(`request_user_input`)을 쓴다 — 소유자가 직접 요청했다.
하네스 중립성을 이유로 빼지 않고, 대신 버전·모드 유보를 정직하게 적는다.

**모드 선택 화면(auto/manual/hybrid)은 폐지한다** — 단계 확인 폐지의 귀결이고 소유자에게 두 번
고지해 반대가 없었다. 능력 자체는 남는다: 「단계마다 확인받고 싶다」 한 줄로 옵트인하며
`state.json.execution_mode`의 값 집합(`auto | manual | hybrid`)은 불변, 기본값만 `auto`다.

**정직 유보.** ⑴ **실사용 0** — 새 인터뷰·승인·자율 진행은 이 판에서 실행되지 않는다. 절차
규범이라 모델이 어길 수 있다(D-070 ⓑ와 같은 등급). **첫 create-program 실사용이 시험대다.**
⑵ Codex `request_user_input`의 존재는 공개 자료로 확인했으나 **핀된 버전·모드에서의 동작은
미실측**이고, Antigravity에는 선택 창이 없다고 가정한다. ⑶ `.claude/settings.local.json` 병합이
**같은 세션에 즉시 먹는지 미실측** — 안내문이 「창이 뜨면 한 번 허용, 늦어도 다음 세션부터」로
두 경우를 다 덮는다. ⑷ 권한 부분 목록의 제외는 도구 이름 패턴이라, 새 도구가 패턴 밖으로 새면
허용 창이 뜰 뿐 열리지는 않는다(fail-closed 방향).

## D-150 — 판I 완료: 앞단은 더 깊게, 뒷단은 더 조용히 (2026-09-18)

**무엇이 섰나.** D-149가 연 판I를 닫는다. 만드는 흐름(`create-program` · `deep-interview` ·
`create-object`)이 **쉬운 말로 묻고, 앞단에서 암묵지까지 파고들어 설계하고, 승인 한 번 뒤에는
정말 필요한 자리에서만 멈춘다.** 선 것 여섯 — ⑴ 말투 정본
`interactive/core/policies/plain-language.md`(+ `project-context.md`의 always-on 요약 블록)
⑵ 파내기 공용 하위 절차 `interactive/core/procedures/interview-sweep.md` ⑶ 승인 계약 개정
(`approval_keyword` enum → `approval_phrase`) ⑷ 승인 뒤 자율 진행(단계 확인·모드 선택 화면
폐지 · 멈추는 자리 **닫힌 일곱** · 되읽기 자동) ⑸ 권한 부분 목록
`interactive/adapters/claude/permissions-build.json` ⑹ 리뷰 체크리스트 **§13 「완료 기준 대조」**
(12→13). 설계 정본은 `interactive/DESIGN.md` **§11**(한국어 렌더링 예시 한 벌 포함).

**코드 변경 0.** 엔진·검사기·훅·MCP 도구 표면·번들 무접촉. 손댄 스크립트는 spec §E-4가 허용한
둘(`smoke-mcp.mjs`의 `--update` 문서 템플릿에 `claude_build` 계약 추가 · `test-smoke-mcp.mjs`에
음성 케이스 1)과 `gen-permissions.mjs`의 파생 모드 한 갈래(`--derive-build`)뿐이고, **게이트
변경 사유는 커밋에 남겼다.** 도구 이름 **186 / 155 불변**. 메타데이터 **0.10.4 → 0.11.0**
(생성물 7종 재생성 · 절차 계수 24→25).

**14칸을 하나도 줄이지 않았다 — 이것이 이 판의 중심 판단이다.** 「질문이 많다」로 읽고 칸을
줄이는 것이 가장 쉬운 오답이었다. 소유자에게 「아는 칸은 건너뛸까요」를 **두 번 물었고 두 번
거부**당했다(14칸도, 파내기 후보도 「전부 묻기」). 불만의 과녁은 **묻는 양이 아니라 묻는
방식**과 **승인 뒤의 반복 확인**이었다. 그래서 **승인 전 질문은 하나도 줄지 않았고** 오히려
파내기 단계만큼 늘었으며, 줄인 것은 **승인 뒤**다. 묶음(관련 칸 2~4개를 한 메시지에) 역시
소유자가 스스로 제안한 형태다.

**멈추는 자리를 닫힌 일곱으로 세운 것의 뜻.** 승인 뒤 기본은 끝까지 진행이고, 단계마다 내는
것은 질문이 아니라 **한 줄 진행 보고**다. **이송 생성이 그 목록에 없는 것은 P4를 푼 것이
아니다** — 새 이송은 기술 인터뷰에서 정해 **승인 전에 확정**되고 승인 기록이 그 번호를
요구하므로, 승인 뒤 구간에 그 질문이 남아 있지 않다(릴리스는 흐름 밖 별도 절차). 남의 객체를
고치는 일도 목록에 없는데, 그것을 발견하는 것 자체가 「승인된 설계대로 안 된다」여서 **이미
두 번째 항목**이기 때문이다. 실제 방어는 두 겹이고 진행 안내가 그 둘을 **나눠서** 말한다 —
⑴ 절차가 멈추고 묻는 일곱 ⑵ 부분 목록이 일부러 빼서 **호스트 허용 창이 계속 뜨는** 것들
(삭제 · 이송 생명주기 · 런타임 실행 · 실데이터 2종). 나누지 않으면 「이 일곱 말고는 안 뜬다」가
거짓말이 된다.

**`COMPLETE`의 기준은 그대로다.** 되읽기 기계 확인 + 독립 새-컨텍스트 리뷰 둘 다이고, 이 판이
자동화한 것은 **되읽기의 실행 시점**이지 기준이 아니다. `verify-applied` ①의 「실행 전 명시
확인」은 **일반형 단서**로 풀었다 — 부르는 절차가 이미 사용자 확인을 받은 오브젝트 목록으로
부를 때는 그 확인이 곧 이 확인이다(단독 호출은 현행대로). `create-object`는 리뷰 게이트가
없으므로 되읽기 뒤에도 **COMPLETE가 아니라** 「임시 반영 + 되읽기 확인됨」이다.

**중간 계약 대조 리뷰 2회가 다섯을 잡았고 전부 회수했다.** ⓐ 파내기의 「지도가 답을 강제하는
후보는 뺀다」 조항이 **「전부 묻기」를 한 단계 앞에서 무효화**하고 있었다 — 「답이 하나뿐」은
곧 에이전트의 확신이고, 뺀 후보는 열거된 것에만 걸리는 종료 기준에도 닿지 않아 **보이지 않게
사라진다.** ⓑ `deep-interview`는 `interview.md`를 갖지 않는데(산출물은 브리프 하나뿐) 기록
규약이 그 파일을 가리켜 **기록이 내려앉을 자리가 없었다** — 「그 런이 이미 가진 산출물에
들어간다」로 일반화하고 호출자별 표를 뒀다. ⓒ 진행 안내의 **멈추는 자리 목록이 명세의 일곱과
달랐다**(넷 누락 · 이송 생성이 잘못 포함 · 같은 파일의 다른 절과 모순 — 「이 목록 밖에서는 안
멈춘다」가 그 파일 안에서 이미 거짓이었다). ⓓ 진행 기록(`3_5_mode_gate`)을 **「사용자가 진행
안내에 답한 순간」**에 찍게 해 두어, 그 안내가 질문을 담지 않는 **Codex·Antigravity에서는 영영
닫히지 않고** 다음 단계가 영구히 막혔다 — 승인 시점으로 옮겼다. ⓔ 「실행 방식(온라인/배경)」이
방아쇠 축과 섞인 어휘로 렌더돼 dialog/background 축을 잃었다.

**게이트.** 제품 게이트 전종 + 공방 `check-wiki` + 음성시험 전부 exit 0
(**PowerShell** — Bash는 자식 프로세스 수거에서 블록된다). `test-smoke-mcp.mjs` **30 → 31**
(부분 목록 변조 사본이 `Delete*`/`ReleaseTransport`를 섞으면 red — **음성 케이스가 실제로
RED였다가 배선 뒤 GREEN**임을 확인). `check-links` 990링크 · `gen-plugin-manifests --check` ·
`check-runtime-path-rename` · `conformance-*` · `verify-engine` · `verify-checker` ·
`check-engine-provenance` 전부 초록. ⚠ `doctor`는 설치본이 0.10.4인 동안 red가 정상이다.

**부수 발견 하나 — 스냅샷 손질 흔적.** `smoke-mcp.mjs`의 `MCP_WIRING._` 설명이 코드와 핀
스냅샷에서 갈라져 있었다. `60a6270`(D-096 집행 ②)이 blocklist 노브를 3종→5종으로 넓히면서
**설명을 스냅샷에만 적었고**, 스냅샷은 `--update`로만 고치는 규약이라 다음 `--update`가 그
문장을 조용히 되돌렸을 자리였다. 정본인 코드로 옮기고 재생성했다 — **과거에 `--update` 전용
규약이 한 번 우회된 적이 있다**는 뜻이므로 기록해 둔다.

**정직 유보 넷.** ⑴ **실사용 0** — 새 인터뷰·승인·자율 진행은 이 판에서 한 번도 실행되지
않았다. 절차 규범이라 모델이 어길 수 있고(D-070 ⓑ와 같은 등급) **첫 `create-program` 실사용이
시험대**다. ⑵ Codex `request_user_input`의 존재는 공개 자료로 확인했으나 **핀된 버전·모드에서의
동작은 미실측**이고, Antigravity에는 선택 창이 없다고 **가정**한다. ⑶
`.claude/settings.local.json` 병합이 **같은 세션에 즉시 먹는지 미실측** — 안내문이 「창이 뜨면
한 번 허용, 늦어도 다음 세션부터」로 두 경우를 다 덮는다. ⑷ 권한 부분 목록의 제외는 **도구
이름 패턴**이라, 재생성 때 새 도구가 패턴 밖으로 새면 **목록에 안 실릴 뿐**이고(허용 창이 뜬다)
열리지는 않는다(fail-closed 방향). 생성물 `_comment`에 「재생성 시 새 이름을 확인할 것」을 박았다.

**명세의 한 조항을 그대로 집행하지 않았다(정정 기록).** spec §D-2 ③의 괄호는 자동 수리 한도를
「구문 3회 · 리뷰 3회 · **수리/재검증 2회** — 현행 한도」로 적었으나, 레포의 현행 한도는 구문 3 ·
리뷰 3 · 단위테스트 수정 3이고 **2회 한도는 어디에도 없다.** 없는 한도를 만들어 넣는 대신
멈추는 자리를 「자동 수리 한도를 다 썼을 때」로 쓰고 **숫자는 각 단계 절이 소유**하게 뒀다
(계수 복제 금지와도 정합). 괄호의 「2회」는 명세의 오기로 판단한다.

**범위 밖으로 남긴 것(결정이지 누락이 아니다).** 분석 절차(`program-to-spec` ·
`package-to-process` · `analyze-cbo-obj` · `compare-programs` · `analyze-symptom` ·
`ask-consultant`)와 `modify-object`는 **말투만** 손봤다 — 질문 순서·묶음·승인 루프는 그대로다.
그래서 `package-to-process`·`analyze-cbo-obj`가 여전히 한 칸씩 묻는 것은 결함이 아니다.
`program-to-spec`의 자기 점수 게이트도 명세가 범위 밖으로 명시한 것이라 남았다. `release`의
**정해진 승인 말 규칙은 유지**했다 — 되돌릴 수 없는 일이라 두 겹 방어이고, 쉽게 바꾼 것은
안내문뿐이다.

**영향.** 커밋은 이 판의 브랜치 위에 선다 — 착수 D-항목 · 1물결 5태스크(말투 정책 · 파내기 ·
승인 계약 · 되읽기와 리뷰 §13 · 권한 부분 목록) + 재생성·배선 · 2물결 2태스크
(`create-program` 본체 · `deep-interview`/`create-object`/`development-loop`) · 3물결 말투
일괄 손질 · 그리고 이 마감(설계서 §11 · 어댑터 README 3 · 0.11.0 + 생성물 7종 · `CLAUDE.md`
음성시험 계수 한 줄 · `RUN-PLAN` 판I 행 · `HANDOFF` 재개점 · 이 항목 · 위키 부기).
**불변** — 도구 이름 186 / 155 · 실데이터 2종 상시 게이트 · tier 게이트(QA/PRD write 차단) ·
attended-only · `unattended=sealed` · 훅 0개 기본 · 동결 레포와 `private/` denylist 무접촉 ·
14칸의 내용·순서·의무 · 산출물 파일 계약(추가만) · 승인의 해시 결합과 재승인 ·
`state.json.execution_mode` 값 집합.

## D-151 — 판I 마감 리뷰 회수: 권한 부분 목록의 방향은 fail-closed가 아니라 fail-open이고, 패키지 생성이 그 안에 들어 있었다 (2026-09-18)

**무엇을 정정하나.** D-149 ⑷와 D-150 정직 유보 ⑷가 권한 부분 목록의 제외 방향을
**「fail-closed」로 적었다. 틀렸다.** 그리고 D-150이 「선 것」으로 적은 그 목록에 **P4 행위가
하나 실려 있었다.** 둘 다 독립 마감 리뷰가 잡았고(**R-FAIL · 차단 3**), 이 항목이 그 정정이다.
`DECISIONS.md`는 append-only이므로 앞 항목을 고치지 않고 여기서 바로잡는다 — 살아 있는 문서
(`interactive/DESIGN.md` §11-6·§11-9 · `docs/RUN-PLAN.md` 판I 행 · 어댑터 README · 위키)는
제자리에서 고쳤다.

**ⓐ 방향은 fail-open이다.** `gen-permissions.mjs --derive-build`의 파생은 **「템플릿에서 제외
패턴에 걸리는 것만 뺀다」**이다. 그러므로 어느 패턴에도 안 걸리는 **새 도구는 그대로 부분
목록에 실린다** — 승인 직후 병합에 포함되어 **허용 창 없이 지나간다.** 「안 실릴 뿐이고 열리지는
않는다」는 정반대의 서술이었고, 하필 **정직 유보 자리**에 있었다. 앞으로 도구를 더할 사람이
「권한 검토가 필요한가」를 판단할 때 기대는 문장이 바로 그것이라 등급이 낮지 않다.
⚠ 생성물 `permissions-build.json`의 `_comment`는 **처음부터 옳게 적혀 있었다**(「새 도구가
패턴 밖으로 새면 이 목록에 들어올 수 있으므로, 재생성 시 새 이름을 확인할 것」) — 기계가 낸
문장과 사람이 쓴 서술이 갈렸고, 갈린 쪽은 사람이었다.
**안전장치는 그러므로 자동이 아니라 절차다** — 목록을 재생성할 때 **새로 들어온 이름을 사람이
확인한다.** 파생을 allow-list(열거한 것만 싣는다)로 뒤집는 것은 구조적으로 더 낫지만 이 판의
범위 밖이라 하지 않았다. 실수요가 생기면 새 D-결정으로 연다.

**ⓑ `CreatePackage`가 부분 목록 안에 있었다.** `AGENTS.md`의 P4 정의는 「package/request
create, assignment, release, or import」다 — **패키지 생성은 이송과 같은 등급**이다. 게다가
도구 표면에 `DeletePackage`가 없어 **우리 도구로는 되돌릴 수 없다**(D-098 ①). 그 목록이 스스로
내건 제외 원칙(「되돌리기 어려운 일」)에 정확히 걸리는데 초판이 빠뜨렸고, 그래서 사용자의
「예」 뒤에 **P4 행위가 허용 창 없이 지나갈 수 있었다.**
정상 참작은 있으나 판정을 바꾸지는 않는다 — 제품 절차 어느 것도 `CreatePackage`를 부르지
않고(`interactive/core` grep 0), 전체 템플릿에는 전부터 들어 있었으므로 회귀가 아니다. 그래도
**새로 생긴 중간 병합 지점**에서 목록이 자기 원칙과 어긋난 채 나가는 것은 결함이다.
**집행**: `BUILD_EXCLUDE_EXACT`에 `CreatePackage` 추가 → `--derive-build` 재생성(147줄 ·
직전 148) → `smoke-mcp.mjs`의 `claude_build.must_not_mention`에 `${NS}CreatePackage` 추가 →
`--update`로 핀 스냅샷 재생성 → `test-smoke-mcp` **31/31** 유지. **게이트를 고친 사유가
이것**이다.

**ⓒ `docs/RUN-PLAN.md` 판I 행의 doctor 서술이 틀렸다.** 「설치본이 0.10.4인 동안 red가
정상」이라고 적었으나 설치본은 **0.10.3**이고, `doctor`의 FAIL은 버전이 아니라 **Antigravity
설치 1.1.25 ≠ 고정 1.1.4**라는 선재 조건이다(버전 격차는 WARN). 같은 정정이 커밋 `78b4742`에서
`HANDOFF.md`에만 들어가고 RUN-PLAN에는 안 들어간 것이 원인이다. **한 문서만 고치고 끝내면 다른
문서가 거짓을 계속 말한다** — 이 판에서 같은 실수가 두 번 났다(ⓐ의 `_comment` ↔ 서술, ⓒ의
HANDOFF ↔ RUN-PLAN).

**함께 회수한 권고 셋.** ⑴ `deep-interview.md`의 마무리 제안 두 줄이 **절차 이름과
`(yes/no)` 리터럴을 그대로** 사용자에게 내보내고 있었다 — 같은 절이 두 줄 위에서 「사용자
언어로 쉬운 말로」를 요구하는데 자기모순이었다. 요소 목록 + 렌더링 지시로 바꿨다. ⑵
`interactive/DESIGN.md` §11-8의 한국어 예시 ⑵가 **계속 창이 뜨는 것 넷 중 셋만** 들어(런타임
실행 누락) 실제보다 적게 보고했다 — 이 예시가 이 판의 유일한 렌더링 증거라 고쳤고, 새로 뺀
패키지 생성도 함께 넣었다. ⑶ `create-program`의 마무리 기록 제안(교훈·지식)이 「닫힌 일곱」
밖의 확인처럼 읽힐 여지가 있어, **그것들은 빌드를 막지 않는 마감 뒤 제안**임을 한 문단으로
명시했다.

**리뷰가 확인해 준 것(기록으로 남긴다).** 「멈추는 자리에 이송 생성이 없는 것이 P4를 푼 것이
아니다」라는 D-150의 논증은 **양쪽 다 실측으로 성립**했다 — 이송은 기술 인터뷰 6칸에서 정해져
`approval.json`의 필수 필드로 얼어붙고 Phase 4가 그 기록 없이는 거부하며, `CreateTransport`·
`ReleaseTransport`는 부분 목록에 실제로 없다(187 → 148의 차분 39 = `Delete*` 25 + `Runtime*`
12 + 그 둘). 14칸 계수 문장 바이트 동일 · 마커 grep이 헤딩이 아니라 주석을 찾는 것 ·
`COMPLETE` 기준 불변 · `create-object`가 COMPLETE를 보고하지 않는 것 · 실데이터 Gate B 불변도
함께 확인됐다.

**재검토.** 이 회수분에 대한 **재리뷰는 돌지 않았다** — 정직 유보로 남긴다. 회수는 전부
문서·생성물·게이트 계약이고 제품 절차의 행동 변경은 ⑶ 한 문단뿐이며, 기계 확인(게이트 전종 ·
음성시험 31/31 · 부분 목록 금지 패턴 0건 실측)은 재현했다.

## D-152 — 실사용 교훈 승격 5차: 조용히 버려지던 인자를 거절로 바꾸고, 한 달치 교훈을 엔진 수리 6건 + 문서로 옮긴다 (2026-10-08)

**맥락.** 4차(**D-147** · 2026-09-09) 이후 한 달. 소유자 지시는 「sapkit 레슨 확인해서 적용할
거 있으면 해줘」 한 문장이었고 판 큐는 비어 있다 — 판 밖 집행(D-144·D-147과 같은 자격).
D-147 ⑥이 못박은 커버리지 시작선에서 출발해 출처 여섯을 대조했다 —
⑴ `~/.claude/sapkit-feedback.md`의 수확 표시(2026-09-09) **위** 8항목(09-09 3차 ~ 09-18)
⑵ **ZUNIWORKS**(**첫 대조** · 2026-09-17에 ZUNIVAT-MODI의 `.sapkit/`을 복사해 시작한 프로젝트)
`.sapkit/LESSONS.md` L-007~L-012 · `RULES.md` R-003 개정·R-007~R-011
⑶ 같은 프로젝트 `state.json`의 `lesson_candidates` 3건(**레슨으로 기록되지 않은 후보** — 그중
하나가 제품 문서 자체의 모순이었다) ⑷ ZUNIWORKS `odata/CLAUDE.md` 「반드시 지킬 규칙」(RAP·SOAP·
SEGW 실측) ⑸ ZUNIVAT-MODI `.sapkit/LESSONS.md` L-007~L-009 · 패키지맵 §17~§23(D-147 커버리지는
§16까지) · `CLAUDE.md` 함정 절 09-14 갱신분 ⑹ ZUNIWTH·ZUNIVAT_RAP·JNC·JNC-DashBoard — **D-147
이후 변경 0**(잔여 0).

**결정.** ① **선별·배치 원칙은 D-058을 그대로 승계한다**(일반 참만 · 도구 표면 안만 · 보강 우선 ·
호출 직전에 읽히는 문서). 수리까지 가는 것은 D-147 ②를 승계한다.
② **뿌리 하나를 먼저 고쳤다 — 스키마에 없는 인자가 조용히 버려지고 있었다.** 이번 회차의 가장
위험한 관측 둘이 **같은 뿌리**였다: `GetTableContents(where_clause=…)`는 필터 없는 앞 N행을 정상
응답으로 냈고 호출자는 「조건에 맞는 행이 없다」로 오판했다 · `CreateBehaviorDefinition(source=…)`는
소스 없이 템플릿을 생성·활성화하고 `success:true`를 냈다. 두 도구 모두 그 인자가 **아예 없다** —
SDK가 zod strip으로 지우고 콜백을 불렀다. 도구별 덧말로는 186종 중 **다음 오기**를 막지 못하므로
서버 한 곳에서 거절한다(장부 **D155** — `McpServer.validateToolInput`을 감싼다 · 받는 인자 이름을
말한다 · SAP 무접속 · 발행 스키마는 한 글자도 바뀌지 않는다 · **최상위 인자만** — 객체 인자 안의
중첩 키는 여전히 조용히 버려진다(마감 리뷰 권고-1 실측)). **이 거절이 그 자리에서 숨은 결함
둘을 드러냈다** — 제품 게이트 `conformance-server-gates`가 `GetSqlQuery`에 `GetTableContents`의
인자 `max_rows`를 주고 있었고(상한이 기본 100으로 돌았다 · `row_number`로 수리), 제품 문서
4곳이 없는 인자를 가르치고 있었다(아래 ⑤).
③ **엔진 수리 5건 + 설명 계약 1** — 정본은 `sapkit-engine/harness/DIVERGENCES.md` **D156~D161**이고
요지만 든다. D156 `CreateServiceDefinition`이 `source_code`를 **써 넣는다**(구는 한 번도 보내지
않아 빈 판을 검사해 늘 실패했고 오브젝트는 남았다 — 백로그 **13-4의 SRVD 갈래** · 소스가 없으면
빈 껍데기에서 멈추고 · 껍데기 뒤 실패는 「이미 있다 — Update로」를 말한다 · 자동 삭제는 하지
않는다) · D157 `UpdateServiceBinding`이 발행 작업의 `SEVERITY: ERROR`를 성공으로 접지 않는다 ·
D158 `ValidateServiceBinding`이 405에 같은 질의로 POST를 한 번 더(**짐작 위에 섰다** — 아래 유보) ·
D159 `GetObjectStructure`가 뿌리 불일치 앞에 `WARNING:` 한 줄 · D160 OData RFC 통로의 414가 무엇이
왜 넘쳤는지와 갈 길을 말한다 · D161 텍스트풀 쓰기 셋의 설명에 414와 선택 텍스트 앞 8자 예약 영역.
④ **설명 덧말 9종**(덧말표 `harness/old-surface/amendments.json` — 신설 7 · 기존 확장 2 · 전부
원문 접두 보존 · 덧인자 칸 무변동). 합계 설명 **26** · 덧인자 3.
⑤ **제품 문서 22파일** — 분담 C가 16파일(지식 8묶음 + 절차 + troubleshooting §8 신설 5항목), 통합이
6파일(없는 인자를 가르치던 자리 — 아래 · `sap-executor.md`는 C와 겹친다)과 설계 문서 1줄
(`interactive/DESIGN.md` §10-4 ⑵ FUGR pull 서술). **기계 대조로 찾은 「없는 인자」 4곳**: `transport-client-rule`이 `CreateTransport`에
`client` 인자를 「REQUIRED」로 넘기라고 가르쳤는데 **그 도구에 `client`는 없다** — 클라이언트는
접속이 프로파일 `SAP_CLIENT`를 `X-SAP-Client` 헤더로 실어 정한다(`sapkit-engine/src/adt/client.ts`).
그 정책의 2순위 경로 `.sapkit/config.json` → `client`도 **서버가 읽은 적이 없는 경로**였다. 규칙을
「프로파일이 `SAP_CLIENT`를 해석하는지 확인 · 없으면 fail fast」로 고치고 같은 주장을 반복하던
페르소나 2·표준 1을 정합했다. 나머지 둘은 `SearchObject(objectType=…, query=…)` →
`object_name`·`object_type`. **같은 대조를 병합 뒤 다시 돌려 0건**(남은 적중 2는 troubleshooting이
구 실패를 설명하는 의도된 인용)을 확인했다.
⑥ **판** — 엔진 **1.4.0 → 1.5.0**(minor: 호출 계약이 바뀌었다 — 버려지던 인자가 거절된다) ·
플러그인 **0.11.0 → 0.11.1**.
⑦ **커버리지 시작선 — 다음 대조는 여기서**: `sapkit-feedback.md` **2026-10-08 수확 표시 위** ·
ZUNIWORKS L-012 · `lesson_candidates` 3건 · `odata/CLAUDE.md`(2026-10-01) · ZUNIVAT-MODI L-009 ·
패키지맵 §23(2026-10-06) · 나머지 넷은 D-147 시작선 그대로. 원본 프로젝트에는 승격 표시를 남기지
않았고(읽기 전용), `sapkit-feedback.md`에만 그 문서의 규칙대로 수확 표시 1항목을 맨 위에 얹었다.

**검증(이 회차 실측).** ⓐ **판** — 번들 **3,910,562 B**(+13,935) · sha256 `3c1fbcef34a5…` ·
소스 핀 **`7f41d16d`**(리뷰 회수 재번들 — 판 번호는 1.5.0 유지 · 아직 push되지 않은 바이트라
D-096 선례) · 재현 빌드 **바이트 일치**(`check-engine-provenance --rebuild`).
ⓑ **capability diff**(구 1.4.0 번들 실측 대조 · default/readonly 두 노출) — 도구 이름 **155 / 65
불변** · `inputSchema` 변화 **0** · 설명 변화 6 / 3종 전부 **append**(원문 접두 보존).
connected(186)는 프로파일 없이 띄울 수 없어 실측하지 않았고, 엔진 게이트 「표면」(등록점 ↔
채록본 + 덧말)이 186종 전부를 잰다. 권한 템플릿·부분 목록·카탈로그는 재생성 불요(이름 불변 ·
`--derive-build` 결과 동일 · `render-tool-catalog --check` OK). ⓒ **게이트** — 제품 게이트 전종(`doctor` 제외 — ⓓ · `smoke-mcp`·
`conformance-server-gates`는 bundle·engine 양쪽) + `check-wiki` exit 0 · 음성시험 12종 + 공방 훅 2종 전부 통과 · 엔진 `verify`·`gates`·음성시험·스모크
전종 exit 0 · jest **4,403 → 4,451**(분담 A +23 · 분담 B +23 · 회수 +1 · `dist` 유무로 건너뛰던 1건이 돌았다).
ⓓ **doctor**(로컬 전용) FAIL 1 = Antigravity 설치 1.2.14 ≠ 고정 1.1.4(**선재** · 이 회차와 무관) ·
WARN = 설치본 0.11.0 ≠ 레포 0.11.1(푸시·갱신 전이라 정상). ⓔ **마감 독립 리뷰 1회 — R-FAIL · 차단 2 · 권고 7.** 엔진 코드·시험·게이트는 깨끗했고 차단은 둘 다
제품 문서였다 — ① `sap-standards.md` 요약 3번이 여전히 `CreateTransport`에 `client`를 넘기라고
했다(같은 파일 §2만 고쳐졌다 · D155 뒤로는 따르면 거절된다) ② `text-element-rule.md`가 abapGit
`TPOOL`의 `S` 항목에 예약 8자를 `ENTRY` 안에 넣으라고 했는데, **같은 회차의 엔진 장부 D161과 SAP
내보내기 표본이 정반대다**(`ENTRY`는 라벨만 · `LENGTH` = 8 + 라벨 길이 · 예약 영역은 공백이 아닐
때만 `SPLIT`). 둘 다 고쳤다. 권고 회수 5 — 거절 범위를 「최상위 인자」로 한정(문서) · D159 뿌리
비교가 속성 빠진 노드에서 **TypeError로 읽기 전체를 실패**시킬 수 있던 것을 빈 값으로 방어(엔진 ·
시험 1건 · 수리를 빼면 red) · 되읽기 검사를 MCP 쓰기분으로 한정하고 앞 공백 보존 미검증을 명시 ·
OOP include 순서를 정본 표본에 맞춤(선재) · 시험 데이터의 고객 오브젝트 이름을 `ZSAPKIT_DEMO_*`로
(장부는 append-only라 둔다 — 제품 번들·`interactive/` 유입은 0). 권고 2건은 유보로 옮겼다(아래 ⓑ·ⓒ).
**회수분에 재리뷰는 돌지 않았다** — 회수 뒤 게이트 전종·엔진 전종을 다시 돌려 exit 0을 확인했다.
ⓕ **SAP 실기 0.**

**대안·기각.** (a) **인자 이름 통일**(create의 `source` 대 update의 `source_code` 등 09-18 표) —
호환 파괴(기존 호출·문서가 깨진다). 모르는 인자 거절이 「첫 호출 실패 → 받는 이름 목록을 보고
재시도」로 같은 왕복을 한 번에 닫는다. (b) **발행 스키마를 strict로**(`additionalProperties:false`)
— 가장 짧다. 그러나 표면 게이트가 발행 스키마를 되뜰 수 없는 채록본과 글자 대조하고, 일부
클라이언트(Gemini 계열)가 `additionalProperties`를 거부할 수 있어 3사 중립에 걸린다. 발행은 그대로
두고 호출 시점에 거절했다. (c) **거절을 트랜스포트 데코레이터로** — stdio·HTTP·SSE·in-memory마다
따로 씌워야 하고 하나가 빠지면 그 길이 조용히 뚫린다(분담 A 머리 주석). (d) `find( … len occ = -1 )`
함정(ZUNIWORKS R-011) — 원인이 재현되지 않은 가설이다. D-069 보류 선례대로 **검증 전 승격 금지**.
(e) abapGit pull 팝업의 정렬·필터 부재 — abapGit 자체 UI이고 우회가 사용자 소유 abapGit 수정이다.
(f) **텍스트풀 OData 통로의 구조 수리**(본문 전송·분할) — SAP 측 자산 변경이 필요하다. 이번엔 414를
원인과 대안을 말하는 오류로 바꾸고 대장에 등재했다. (g) **선택 텍스트 자동 8자 패딩** — 실기
미검증(JSON 역직렬화가 앞 공백을 보존하는지 모른다)이라 동작은 바꾸지 않고 덧말·문서로만.
(h) **`tools/list`에 버전 적용 범위 표시**(09-18 제안 — `GetBadiImplementations`·`ValidateServiceBinding`)
— 표면 변경이고, 관측상 `GetBadiImplementations`는 이미 제약과 대안을 오류로 말한다. (i) HTTP/2
클라이언트 403 · TMG 화면 번호 공유 사건 · W3HT · export 구 계열 · 업무 도메인 사실 — 시스템
종속이거나 도구 표면 밖.

**정직 유보.** ⓐ **실기 0.** D155~D161과 지식 전부가 오프라인 계약 시험까지다 — 고친 도구는 전부
「지음 · 증거 대기」이고 **대장 계수는 움직이지 않았다**. ⓑ **D155는 TS상 private인 SDK 메서드에
기댄다** — 세 겹 시험(메서드 부재면 기동 거부 · 인자 표 미해석이면 fail-closed 거절 · SDK가 그
메서드를 더 부르지 않으면 실규약 시험이 red)이 지키지만, SDK를 올릴 때 이 자리를 다시 봐야 한다.
거절된 호출은 게이트 감사 줄(`AUDIT`)을 남기지 않는다(SDK 검증 오류와 같은 처지). **거절은 최상위
인자만이다** — 객체 인자 안의 모르는 키는 여전히 버려지고, `__proto__` 키는 SDK의 JSON 파싱에서
먼저 떨어져 가드까지 오지 않는다(오염은 없다 · 리뷰 권고-2). **`arguments`에
스스로 키를 덧붙이는 클라이언트가 있다면 그 클라이언트의 호출이 전부 거절된다** — 알려진 사례는
없고 3사 실클라이언트에서 확인할 대상이다. ⓒ **D158(405 → POST)은 짐작 위에 섰다** — 405를 낸
시스템이 POST를 받는지 모르고, 도구가 `kind: 'read'`라 **QA/PRD tier에서도 그 POST가 나간다**.
검증 엔드포인트라 부작용이 없다는 것도 가정이다(리뷰 권고-4) — 첫 실접속은 DEV에서 볼 것. ⓓ **D157은 작업 응답의 모양을 피드백 한 건의 인용으로 지었다** —
판정이 `SEVERITY`가 아닌 이름의 마디에 실리면 예전처럼 성공으로 접힌다(나빠지지는 않는다).
ⓔ **`CreateBehaviorDefinition` 덧말은 「한 시스템에서 구현 클래스 없이 활성화가 성공했다」까지만
말한다** — 피드백 09-18과 attended 녹화 메모(「반드시 실패한다」)가 어긋난다. ⓕ **백로그 13-4는
절반만 닫혔다** — `CreateMetadataExtension`은 모양이 달라(소스 인자가 없는데 빈 판을 검사한다)
등재만. ⓖ **지식의 실효는 미측정이다**(D-058 ⓗ 이래 동일). ⓗ **분담 C가 남긴 템플릿 결함 2건은
고치지 않았다** — `procedural-sample/main-program.abap`의 머리 주석 「6 fields」가 실제 헤더와 다르고,
이벤트 블록 순서(`AT SELECTION-SCREEN`이 `INITIALIZATION`보다 앞)가 `include-structure.md`의
「런타임 순서」 규칙과 어긋난다. 이번 교훈과 무관한 선재 결함이라 범위 밖이다.

**영향.** 커밋 — 분담 A `7eae377`(병합 `c8d8662`) · 분담 C `f081b67`(병합 `fb006a0`) · 분담 B
`26b1b0d`·`3337e01`·`394f5bf`·`ef4e774`·`8a369f2`·`02591ae`(병합 `bd8f23b`) · 통합 문서
`3c2b309`·`6d74ff2` · 엔진 판 `805a65f` · 번들 반입 `de80787` · 플러그인 판 `514c82b` · 리뷰 회수
`7f41d16`(엔진)·`8e700c3`(재번들)·`3b50805`(문서). 여기에 이
항목 · `HANDOFF.md` 재개점 · `docs/reference/engine-backlog.md` · `docs/RUN-PLAN.md`(한 줄) ·
`docs/reference/wiki/`(부기)가 마감 커밋으로 붙는다. **불변** — 도구 이름 **186 / 155** ·
`inputSchema` · 대장 계수(증거 대기 30 · 증거 있음 156) · 실데이터 2종 상시 게이트 · tier 게이트 ·
attended-only · `unattended=sealed` · 동결 레포와 `private/` denylist 무접촉 · 사용자 프로젝트
**읽기 전용**(단 하나의 예외 = `~/.claude/sapkit-feedback.md`의 수확 표시 1항목).

## D-153 — 판H 착수: 문서 산출 5종에 HTML 형식 선택지 — 원본이 정본, HTML은 생성물 (2026-11-05)

**맥락.** 소유자 요청 — 「요구사항 설계문서같은거 만들어주는것들 … 그걸 동일한 레이아웃으로
html버전으로도 만들 수 있게 skill추가하고싶어. 옵션을 추가한다거나」. 쓰임은 **읽기 쉬운 사본을 파일
하나로 메일·메신저에 보내는 것**이다. 대상은 소유자가 「모두」로 골랐다 — `program-to-spec`(엑셀 7시트
명세서) · `create-program`의 `spec.md` · `deep-interview` 요구사항 정리본 · `package-to-process` 업무흐름 ·
`compare-programs` 비교 문서.

**결정.** 판H를 연다 — 넷이 선다. ⑴ 렌더러 두 개를 `interactive/tools/spec/`에 신설한다 — 엑셀 →
**같은 7탭·같은 그림·같은 서식**의 HTML(`xlsx-to-html.mjs`), Markdown → **같은 절·표·그림**에 왼쪽 목차를
더한 HTML(`md-to-html.mjs`), 공통 부품 하나(`html-page.mjs`). node 내장 모듈만 쓰고, 결과는 그림까지 품은
**오프라인 파일 하나**다. ⑵ 다섯 절차의 **형식을 묻는 자리에 HTML 선택지**를 더한다 — 문서 흐름(명세서·
업무흐름·비교)은 처음 질문에서, 개발 흐름(설계서·정리본)은 끝에서 한 줄 제안으로. ⑶ 다섯 절차 모두에
**변환 전용 갈래**(이미 있는 문서를 SAP 접속 없이 HTML로만)를 둔다. ⑷ 새 시험 게이트
`interactive/scripts/test-spec-html.mjs`(시험 자료는 실행 때 생성 · 바이너리 픽스처 0)를 CI `node-gates`
잡에 건다. 메타데이터 **0.11.1 → 0.12.0**.

**바꾸지 않는 것.** 원본(엑셀·Markdown)의 형식·경로·내용·생성 절차 — 엑셀 파이프라인
(`build-spec`·`template-clone`·`image-swap`·`screen-image-renderer`·`gen-template-base`·`xlsx-zip`·
`template_base.xlsx`) 무접촉 · 스킬 수·절차 수 · `create-program`의 14칸과 승인 계약(해시는 `spec.md`에만 ·
관문의 설계서 전문 표시 · 관문 질문 하나) · 정리본 소비자(`create-program`·`create-object`)는 `*.md`만 읽음 ·
엔진·검사기·번들·훅·MCP 도구 표면 · 안전 규칙 전 조항(이 판은 P0).

**소유자 결정 열**(대안을 기각한 자리 — 뒤집지 말 것). ⓐ 대상 **모두** ⓑ 방식은 **형식 질문에 선택지
추가**(별도 스킬 신설 · 엑셀이면 자동 동봉 기각) ⓒ **문서는 처음, 개발은 끝**(다섯 모두 처음에 묻기 ·
프로젝트에 한 번만 기각) ⓓ 명세서 형식 추천은 **Markdown 유지**(엑셀+HTML 추천 기각) ⓔ Markdown 파생은
**왼쪽 목차 + 본문**(한 장 · 절마다 탭 기각) ⓕ 만든 뒤 **브라우저로 바로 열기**(위치만 알리기 기각)
ⓖ 설계서 HTML은 **승인 전 초안 띠 + 승인 뒤 승인 기록 그대로**(승인 날짜만 · 표시 없음 기각) ⓗ 정리본은
**끝맺음 한 줄 제안**(묻지 않고 생성 · 인터뷰 시작 때 묻기 기각) ⓘ 예전 문서 변환 **지원**(변환 안 함
기각) ⓙ 깊은 명세서(L3·L4) × 엑셀은 **골랐을 때 알린다**(그대로 둠 · 엑셀 시트 증설 기각).

**메인이 근거로 정한 것.** 명세서 형식 선택지 4개(Markdown · 엑셀 · 엑셀 + HTML · 전부 — 기술 선택
질문이라 열린 칸 의무 없음, plain-language §4) · HTML 단독은 없다(늘 엑셀에서 파생) · 업무흐름은 Step 7
검사를 **통과한 뒤에만** HTML(검사 실패 문서가 보내기 좋은 모양으로 퍼지지 않게) · 분할 부록은 HTML
**하나로** · 받는 사람이 이름만 보고 알게 파일 이름에 프로그램명·패키지명 · 승인 답에 HTML 요청이 섞여도
승인 판정은 Gate A 그대로.

**정직 유보(착수 시점).** ⑴ **실사용 0** — 절차 규범이라 모델이 어길 수 있다. ⑵ 사람이 엑셀에서 고쳐
저장한 파일은 **최선 재현**이다(테마·인덱스 색은 근사). ⑶ 브라우저 열기는 하네스 샌드박스에 따라 막힐 수
있다 — 그때는 경로 안내로 떨어진다. ⑷ `program-to-spec.md`가 가리키는 `Risk` 시트는 템플릿에 없다 —
선재 불일치이고 이 판의 범위 밖이다(기록만).

## D-154 — 판H 완료: 다섯 산출 문서의 HTML 사본 — 원본이 정본, HTML은 생성물 (2026-11-05)

**결과.** D-153이 연 넷이 섰다. ⑴ 렌더러 `interactive/tools/spec/xlsx-to-html.mjs`(엑셀과 같은 7탭 —
열 너비·행 높이·병합·셀 서식·눈금선 끔·drawings 고정 위치의 그림을 원래 크기로) ·
`md-to-html.mjs`(왼쪽 목차 + 본문 — 제목 id는 GitHub 방식 슬러그라 문서 속 목차 링크가 산다 · 머리말
상자 · 주석 제거 · 날 HTML은 `details`·`summary`·`br`만 · `--draft` 띠 · `--append` 부록 합치기) · 공통
`html-page.mjs`(이스케이프 · 그림 판별 · 페이지 틀 · 틀 문구 ko/en/ja · 원자적 쓰기 · 브라우저 열기 ·
공통 CLI). 페이지의 Content-Security-Policy가 `data:` 그림과 렌더러 자신의 스크립트(SHA-256 고정)만
허용한다 — **오프라인이 구조다**. node 내장 모듈만. ⑵ 다섯 절차의 묻는 자리 — `program-to-spec` 형식
4택(Markdown 추천 · 엑셀 · 엑셀 + HTML · 전부 · `format=md|xlsx|xlsx+html|all|md+xlsx`) + L3·L4 × 엑셀
알림 + 납품 확인 직후 HTML(Step 5.5) · `package-to-process` 언어 질문과 같은 메시지의 두 번째 항목 +
Step 7 검사 통과 뒤에만 HTML + 부록 이름 확정(`process-<YYYYMMDD>-<lang>-appendix-<N>.md`) ·
`compare-programs` 범위 질문의 두 번째 항목 · `create-program` 승인 관문의 **진술 한 줄**(질문 수 하나
불변) + 초안 띠 기준(`approval.json` 해시 일치면 최종본) + 파일이 있으면 재생성 · `deep-interview` Output 6의
저장 위치 + 진술 한 줄(단계 번호 불변). ⑶ 다섯 절차 모두 **변환 전용 갈래**(SAP 무접속). 정리본 소비자
(`create-program` Intake · `create-object` freeze)는 `*.md`만 읽는다고 명시. ⑷ 게이트
`interactive/scripts/test-spec-html.mjs` **92/92**(시험 자료는 실행 때 생성 · 브라우저를 띄우지 않는다)를 CI
`node-gates` 잡과 `CLAUDE.md` 음성시험 목록에 걸었다 — **게이트 추가이고 기존 게이트 변경 0**. 메타데이터
**0.12.0**(스킬 19 · 절차 25 불변). `interactive/DESIGN.md` §12 · 루트 `README.md` 한 문단.

**증거.** 게이트 시험의 돌연변이 대조 — 렌더러 사본을 일부러 깨뜨린 12가지(이스케이프 제거 · 탭 하나 누락 ·
병합 해체 · 그림 누락 · 슬러그 대문자 · 주석 노출 · `javascript:` 허용 · 띠 상시 · CSP 해시 오류 · 렌더 전에
쓰기 · 열기 실패를 실패로 · 열기 예외)가 전부 red. 엑셀 렌더러는 엑셀 16의 실제 렌더(COM `CopyPicture`)와
나란히 놓고 격자·병합·채우기·테두리·그림 위치가 같음을 눈으로 확인했고, 열 너비는 엑셀 실측 픽셀과
ECMA 식이 정확히 맞았다(계획의 「× 7 + 5」는 두 열 표에서 10px 넓었다 — 실측 쪽을 택했다). Markdown
렌더러는 `core/` 아래 35개 문서를 렌더해 문서 속 `#앵커` 링크 **441개 미해결 0**. 헤드리스 브라우저 화면
확인(넓은·좁은 폭) · 제품 게이트 전종 + `check-wiki` exit 0.

**정직 유보.** ⑴ **실사용 0** — 묻는 자리와 갈래는 절차 규범이라 모델이 어길 수 있다. ⑵ 재저장 엑셀은
**최선 재현** — 테마 색은 파일의 `theme1.xml`이 아니라 Office 기본 팔레트로 근사하고, 무늬·그라디언트 채우기 ·
셀 안 서식 조각 · 회전 · 도형·차트·EMF는 기본 모양으로 떨어진다. ⑶ 브라우저의 소수점 글자 폭 때문에 꽉 찬
셀은 엑셀보다 몇 픽셀 잘리거나 줄바꿈 위치가 다르다(격자는 같다). 병합 셀 테두리는 **엑셀과 같이** 그 아래
칸의 테두리를 따른다 — 템플릿의 제목 밑줄이 B열 아래만 보이는 것은 엑셀도 같고, 고치려면 템플릿 쪽 일이다.
⑷ `--open`은 실행 요청이 받아들여졌다는 뜻이지 창이 떴다는 증명이 아니다 — 절차는 늘 경로도 알린다.
하네스 샌드박스가 막으면 경로 안내로 떨어진다. ⑸ 인쇄 시 목차 숨김·어두운 화면 모드는 CSS로만 있고
눈으로 보지 않았다. ⑹ Markdown 렌더러는 다섯 절차가 쓰는 문법만 다룬다(setext 제목 · 들여쓰기 코드 ·
참조식 링크 · 각주는 범위 밖). ⑺ `program-to-spec.md`의 없는 `Risk` 시트 · 기존 `node tools/spec/build-spec.mjs`
경로 표기는 선재 그대로 둔다.

**영향.** 커밋 — 착수 `be0299a` · T0 `326e5d3` · T2 `f715543`(병합 `e97a241`) · T1 `72e180c`(병합 `4472559`) ·
재개점 `d0fdcd5` · T5 `3dac322`(병합 `3868cfd`) · T6 `2e4f162`(병합 `6328153`) · T4 `baeb7ac`(병합 `413407c`) ·
T3 `a2a2080`(병합 `336d82a`). 여기에 이 항목 · 메타데이터·생성물 7종 · `interactive/DESIGN.md` §12 ·
`README.md` · `HANDOFF.md` 재개점 · `docs/RUN-PLAN.md` 판H 행 · 위키 부기가 마감 커밋으로 붙는다.
**불변** — 엔진·검사기·번들·훅·MCP 도구 표면 · 엑셀 파이프라인 파일 일체 · 14칸 · 승인 해시 계약 ·
안전 규칙 전 조항. 마감 독립 리뷰는 이 항목 뒤에 돈다.

## D-155 — 판H 마감 리뷰 회수: R-PASS · 차단 0 · 권고 5 (2026-11-05)

**판정.** 독립 새-컨텍스트 리뷰(read-only)가 판H 전 변경(`main...dryforge/pan-h-html-output`)을 명세 B·C·D·F에
대조해 **R-PASS · 차단 0**을 냈다. 리뷰어가 직접 돌린 것 — 제품 게이트 전종 · `test-spec-html` 92/92 ·
`check-links` · `core/**` 224개 문서 렌더의 `#` 링크 **1,743개 미해결 0** · md 렌더러 공격 문자열 탐침(스킴 ·
엔티티 · 이벤트 속성 · 여러 줄 주석) · 템플릿 결정성 탐침 · D-154가 인용한 커밋 15개 실재.

**권고 처분.** ⓐ **채택 — `package-to-process` 검사 범위**: 분할 문서의 HTML은 부록까지 합치는데 Step 7 검사
문장이 「그 문서」만 말해, 본문만 통과하고 검사 안 한 부록이 보내기 좋은 사본에 실릴 수 있었다(B-8 · D-2 위반
여지). Step 7 항목 1과 변환 전용 갈래에 「합쳐질 모든 부록도 검사」를 넣었다. ⓑ **채택(기록) — 명세 문면과 다른
구현 둘**: 엑셀 렌더러는 병합을 표의 colspan/rowspan이 아니라 **CSS 격자의 칸 걸침**으로 그리고(엑셀과 같은 겹침
배치를 위해 — 결과는 명세 의도와 같다), **숨긴 시트에는 탭을 만들지 않는다**(엑셀에서도 보이지 않는다). 게이트도
격자 걸침을 잰다. ⓒ **수용(주석으로 명시) — 그림 경로를 문서 폴더 안으로 가두지 않는다**: 원본은 sapkit이 쓴 문서이고
그림이 옆 폴더에 있을 수 있다. 그림으로 판별되는 바이트만 들어가고 나머지는 자리 표시다 — 렌더러 주석에 이유를
적었다. ⓓ **수용(유보) — 행·열 전체 병합**(`A1:A1048576` 같은)을 가진 재저장 엑셀은 렌더 시간·메모리가 병합 넓이에
비례한다. sapkit이 만든 엑셀에는 없는 모양이고 「최선 재현」 범위다. 실수요가 생기면 사용 범위로 자르는 것이 처방이다.
ⓔ **채택 — 기록 갱신**: 판 큐 행과 재개점의 「리뷰 전」을 이 판정으로 바꿨다.

## D-156 — 판J 착수: 하네스 필요성 검토 — 「모델이 좋아진 지금, 어느 층이 과한가」를 측정으로 판정 (2026-11-05)

**맥락.** 소유자 질문 — 「지금 모델들이 좋아지면서 SAP도 학습이 많이되서 모델자체만으로도 MCP연결해서든
뭐든 개발을 충분히 잘하는거같아. 그래서 이 프로젝트의 하네스가 좀 과하지 않은가 생각되는데 어떤지
검토해줘.」 「모델이 안다」는 지금 아무 측정이 없다 — 읽고 판단하면 추측이 된다(선례: 2026-07-20 방향성
진단). D-040 ②가 「baseline·합격선이 생기기 전에는 경량화 달성을 선언하지 않는다」고 했고, 그 선은 아직 없다.

**결정.** 판J를 연다 — **판정과 처방까지**이고 걷어내는 집행은 별판이다. 대상 = 제품(`interactive/`) 전층
L1~L10(주 — 지식 팩 · 집 규칙 · 페르소나 · 절차/스킬 · 정책 · MCP 서버 · 동봉 검사기 · 안전 훅 · 에이전트/리뷰
루프 · 연속성 · 3사 구조) + 공방 W1~W5(부록 — 세션 고정 문서 · 게이트 · 결정 로그/위키 · 판 체제 · 공방 훅).
증거 = **오프라인 측정 5종**(SAP 무접속 · P0): ⓐ 토큰 실측(세션 고정 · 절차 호출 적재 · 공방 — D-105 ⓔ 방식,
지연 로드 하네스용 「이름만 목록」 칸 포함) ⓑ 사람 시간 정적 계수(질문·승인·멈춤·리뷰 왕복을 「사용자만 답할 수
있음 / 유도 가능 / 안전 규칙상 필수」로 분류) ⓒ 지식 블라인드 시험 60문항(모델이 지식 팩 없이 맞히는가 —
레포 밖 빈 폴더 · 파일 도구·플러그인·MCP·웹 0 · 묶음마다 카나리아 · 독립 채점 2인 + 제3자 · Codex 20% 재채점 ·
모델 답과 팩이 어긋나면 공식 문서로 가려 **팩 오류는 따로 계수**) ⓓ 코드 시험 5과제(지식·규약 없이 쓴 ABAP을
동봉 검사기 + 일반 작법으로 채점) ⓔ 사고 재판정(다른 프로젝트 6곳의 교훈 기록 · 피드백 파일 전량 · 레포 부채
기록을 **익명**으로 5분류{모델 지식 부족 / 모델 행동 / SAP·엔진 성질 / 사용자 요구 미파악 / 프로세스·문서}하고
「그때 켜져 있던 층」을 적되 기록에 없으면 불명 · 재현 가능한 사고는 시험에 합류 · 비재현은 2인 독립 판정 —
「지금 모델이면 피했을까」를 모델에게 묻지 않는다). 사전 준비로 **스위치 전수 표**(이미 있는 「덜 쓰는 스위치」와
기본값·소유자 설정값)를 먼저 만든다 — 과함의 일부가 스위치를 안 쓴 것이면 처방은 제거가 아니라 안내다.
기준선(「모델 혼자」) = 같은 모델 + **sapkit MCP 서버 그대로**, 지식·페르소나·절차·정책·훅·리뷰·연속성 없이
(사용자 원문 「MCP연결해서든」). L5 자체의 기준선 = 모델 + 범용 ADT MCP(`abap-mcp-adt-powerup` 등록점을 읽기만
해 대조). 기준 모델 = **Claude Opus 5.5 + Claude Sonnet 5.5 + Codex 한 모델**(`gpt-5.6-sol` 기본 · 배너 실측) ·
채점자는 **응시하지 않은 모델**(Claude Fable 5.1). 결과물 = 감사 문서
`docs/reference/audits/2026-11-05-harness-necessity-review.md` + 자료 폴더(같은 이름 `-data/` · `.md` 없음 ·
원자료 보존) + **층별 처방표** {유지 · 축소 · 스위치화 · 제거 · 측정 후 결정} × 적용 대상 {모든 사용자 기본값 /
스위치 / 소유자 설정} × 약한 모델 영향 + 다음 판 후보(감사 문서 §6이 정본 — 판 큐 행은 미리 만들지 않는다) +
완료 D-157.

**사전 등록된 선 — 결과를 본 뒤 옮기지 않는다.** ⑴ 지식 시험: 모델별 **전체 ≥ 95% 그리고 비싼 항목(세법 · 국가
규정 · 이송 · 삭제 · 보안 · 개인정보) 오답 0** = 「이미 안다」 · 전체 90~95% 또는 비싼 항목 오답 1 = 측정 후 결정 ·
그 아래 = 「아직 필요」. **분모 = 표본 60 고정**(팩 오류로 판정된 항목을 뺀 분모도 병기 · 사고에서 합류한 재현
항목은 「사고 재현 정답률」로 따로). 범주별(모듈 · 국가 · 업종 · ABAP 일반 작법)로도 같은 선 — 범주 단위 처방 허용.
⑵ 코드 시험: 과제마다 검사기 **오류급 0**(= `lint`의 Error ∪ `parse` 종료 코드 ≠ 0 ∪ `analyze`의 high) ∧ 일반
작법 위반 0 = 통과 · 모델별 **5/5** = 「이미 잘 짠다」 · 4/5 = 측정 후 결정 · 3/5 이하 = 「아직 필요」. ⑶ 토큰
(**바이트÷4 값으로 판정** · 토크나이저는 병기만): 제품 세션 고정 증분(MCP 도구 설명 제외) ≤ 3k 가볍다 · > 8k 과함 ·
MCP 도구 설명 평균 ≤ 500 B/도구 가볍다(D-105 실측 740 B 수준이면 축소 후보) · 절차 1회 호출 적재 ≤ 15k 가볍다 ·
> 30k 축소 후보 · 공방 세션 고정 ≤ 10k 가볍다 · > 20k 과함 — 사이는 측정 후 결정. ⑷ 사람 시간: 「유도 가능」
비율 > 20%(분모 = 그 절차의 멈추는 자리 전체) = 축소 후보. ⑸ 두 모델 규칙(전제가 적용되고 시험이 있는 층):
Opus ✗ → 유지 · Opus ✓ Sonnet ✗ → 스위치화(기본 켜짐) · 둘 다 ✓ → 제거 후보(제거 불가·집 규칙 제외 · 집행은
별판) · Codex ✗인데 Claude 둘 다 ✓ → 스위치화(3사 중립) · 선 근처 → 측정 후 결정. 사고로만 재는 층(절차의 모델
행동 규범 · 리뷰 루프)은 두 모델 규칙 밖 — 사고 집계와 토큰·시간으로 판정.

**바꾸지 않는 것.** 제품 디렉터리 전부 **0바이트**(`interactive/` · `sapkit-engine/` · `sapkit-cli/` · 번들 · 훅 ·
권한 템플릿 · 메타데이터 버전 — 배포물이 안 바뀌므로 판 올리기 세트가 아니다) · 배포 기본값 · 안전 규칙 전 조항.
**재심 제외 셋** — 실데이터 추출 건별 승인(P2) · DEV tier 전용 write · 이송(P4)은 사람 소유 — 와 공방 안전 규칙
나머지 다섯(동결 원본·private 금독 · 비밀정보 · 번들 보호 · 접점 이원화 금지 · 재개 전 원격 대조)은 재심 밖. 그 셋의
유일한 집행 지점인 층(서버 tier 게이트 · 테이블 blocklist · 리뷰어 `disallowedTools` · 승인 관문의 P2 부분 ·
`release`의 승인 규칙)은 **「제거 불가」** — 처방은 유지·축소·스위치화 중에서만. ABAP 규약 중 **집 규칙**(이름 ·
인클루드 구조 · 상수 · 텍스트 요소 · OK 코드 · OOP 배치 · abapGit 왕복 · 소스 수리 · 템플릿)은 어떤 모델도 맞힐 수
없는 취향이라 측정 없이 **유지(선호)**. 과거 소유자 결정(14칸 전부 묻기 D-149 ⓐ · 꼬리 도구 유지 D-105 · 훅 기본
꺼짐 D-062 등)과 어긋나는 처방은 **권고**로만 적는다 — 뒤집는 결정은 D-157에서 소유자가.

**소유자 결정 열**(대안을 기각한 자리 — 뒤집지 말 것). ⓐ 대상 **제품 전체 + 공방 부록**(제품만 · 공방만 기각)
ⓑ 증거 **오프라인 측정**(문서만 읽고 판정 · 대화 판정만 · 실 SAP A/B 기각 — A/B는 다음 판 후보로 남긴다) ⓒ 재심
**안전 규칙 셋만 빼고 전부**(안전 규칙 포함 재심 기각) ⓓ 결과물 **판정 + 층별 처방 + 다음 판 후보, 집행은 별판**
(즉시 집행 기각) ⓔ 척도 **토큰과 사람 시간 둘 다**(토큰만 · 시간만 기각 — 지난 실사용 불만 D-149는 시간 쪽이었다)
ⓕ **코드 시험을 넣고 규약은 집 규칙/일반 작법으로 가른다**(코드 시험 없음 · 규약 전부 제외 기각) ⓖ 통과선
**95% + 비싼 항목 0**(99% · 90% 기각) ⓗ 기준 모델 **Opus 5.5 + Sonnet 5.5 둘 다**(Opus만 · 약한 모델 무시 기각 —
「2번도 괜찮아?」라고 되물은 뒤 추천안보다 엄한 쪽을 골랐다).

**메인이 근거로 정한 것.** 토큰 · 사람 시간 · 코드 시험의 선 수치(위 ⑵⑶⑷) — 소유자는 지식 시험의 선만 직접
골랐고 나머지는 설계 승인으로 고정됐다 · **웹 검색 금지**(재는 것은 학습 지식이다 — 사용자 원문 「학습이
많이되서」 · 2026-11-05 실측에서 Codex는 사용자 설정을 떼어도 웹을 써 출처를 인용했다 → 도구 호출 기록으로 무효
판정) · 사고 재판정의 자기평가 금지(재현 우선 · 비재현은 2인 독립 + 일치율) · 팩 오류 분리 계수(모듈 지식 대부분이
`provenance=unknown` — D-040 ④) · 스위치 표 선행(D-105 ⓐ④ — 배포된 제품에서 빼는 건 파괴적 변경) · Codex의
응시+교차 리뷰 이중 역할 허용(자기 성적 절은 건너뛴다 · Codex 재채점은 Codex 답 제외) · 자료 폴더에 `.md`
금지(위키 고아 게이트가 `docs/reference/**/*.md`를 전수로 잰다) · 도구 호출 기록 원본은 비커밋(작업 경로 · 세션
ID가 실린다 — 추출 요약만) · 설계 중 사용자가 두 질문(기준 모델 · 코드 시험)을 되물었으므로 감사 문서는 **쉬운
말**로(용어에 뜻 병기 · 수치는 표).

**정직 유보(착수 시점).** ⑴ 토큰 절대값은 근사(÷4)다. ⑵ 표본 60 · 과제 5는 1회 측정이고 모델 출력은 재현되지
않는다 — 원자료 보존이 대안이다. ⑶ 검사기는 문법·작법만 보고 업무 뜻은 못 본다. ⑷ 사고의 「그때 켜져 있던
층」은 기록에 없으면 불명이고 판정에 쓰지 않는다 — 불명 비율이 크면 사고 증거는 약하다. ⑸ 설계자의 잠정 판정
(「과한 곳은 있으나 이유는 절차·공방의 두께이지 모델의 SAP 지식 향상이 아닐 것」)은 **가설**이고, 결과가 뒤집으면
뒤집힌 대로 적는다. ⑹ 시효 — 「지금 모델」 기준이라 새 플래그십이 오면 재측정이 트리거다. ⑺ Antigravity 쪽
모델은 응시하지 않는다(기록만). ⑻ 이 판 자체의 비용(D-항목 셋 · 리뷰 둘 · 위키 부기 · 큐 행 · 소요 시간)이 공방
부록의 살아 있는 표본이다.

## D-157 — 판J 완료: 하네스 필요성 검토 — 맨 모델은 아직 모자라고, 과한 곳은 절차 적재 · 질문 수 · 도구 설명이다 (2026-11-06)

**결과.** 감사 문서 `docs/reference/audits/2026-11-05-harness-necessity-review.md`(§0~§8)와 자료 폴더(같은 이름
`-data/` · `.md` 없음 · 원자료 보존 · 가림과 예외는 그 README)가 섰다. **결론** — 맨 모델(지식·절차·도구 없이 기억만으로
답한 모델)이 이미 아는 것은 나라·업종의 기본 사실 정도이고, 업무 모듈 지식과 ABAP을 규칙대로 짜는 일에서는 모자랐다.
과한 곳은 지식이 아니라 절차 1회 적재 · 사람에게 묻는 질문 수 · MCP 도구 설명의 길이다. ⚠ **하네스를 켠 조건은 재지
않았다** — 「지금 하네스가 그 빈틈을 메운다」는 미확인 가정이고, 「유지」 처방의 규칙(Opus ✗ → 유지)도 그 위에 선다.
D-156 가설(⑸)은 대체로 맞았다 — 어긋난 곳은 나라·업종의 사실 칸이고(그 칸은 지식 향상이 실제 이유다), 「공방의
두께」 쪽은 선 사이라 미정이다(감사 문서 §7.5).

**수치(2026-11-05 측정 · 정본은 자료 폴더 83 · 20 · 30).** 지식 표본 60(분모 고정) — Opus 49/60 = 81.7% · Sonnet
47/60 = 78.3% · Codex 48/60 = 80.0%, 셋 다 「아직 필요」 · 비싼 항목 13문항 오답 0. 범주 — 모듈 19 · 17 · 19 / 30 ·
나라 16/16 ×3 · 업종 7/7 ×3 · ABAP 일반 작법 7 · 7 · 6 / 7. 코드 5과제 — 셋 다 2/5(「아직 필요」) · 검사기 오류급 0/42
(떨어진 이유는 전부 일반 작법). 토큰(÷4) — 제품 세션 고정 2,744(가볍다) · 도구 설명 평균 910 B(default) · 841 B
(readonly) — 축소 후보 · 절차 1회 적재 30,747~157,482 — 다섯 모두 축소 후보 · 공방 세션 고정 19,463(대용 토크나이저
31,365) — 측정 후 결정. 사람 시간(절차 문서의 정적 계수) — 멈추는 자리 109 중 유도 가능 42 = 38.5% · 네 절차가 20% 위 ·
modify-object · release 0%. 사고 163건 재판정 · 팩 감사 21문항 → 팩 오류 6 · 판정 불가 8. 채점 일치율 — A↔B 지식
95.6% · 코드 88.1% · 사고 91.6% · Codex 재채점↔최종 83.7%(43행 1회).

**층별 처방(29행 · 감사 문서 §4).** 유지 18 · 축소 4 · 제거(후보) 2 · 측정 후 결정 5. ⓐ 제거 후보 — L1-b(나라의
검증 가능한 사실 줄) · L1-d(업종의 사실 줄), **집행은 재측정(§6 ②) 뒤**. ⓑ 축소 — L3-a1(사람 요구 끌어내기 — 14칸 ·
파내기 칸은 D-149 ⓐ · ⓒ와 어긋나 권고) · L3-a2(program-to-spec 질문) · L3-c(1-hop 적재) · L5-a(도구 설명문만 — 줄이기
전에 선택 정확도 A/B). ⓒ 측정 후 결정 — L1-c · L1-e(문항 0) · L1-f(두 시험이 갈림 · 결합 규칙 없음) · L6(코드 시험이
검사기의 값을 담지 못함) · W1(선 사이). ⓓ 유지 — 나머지(모듈 지식 · 페르소나 · 집 규칙 · 안전 집행 지점 · 리뷰 루프 ·
훅 스위치 · 연속성 · 3사 구조 · 공방 게이트 · 기록 · 판 체제 · 공방 훅). 다음 판 후보는 감사 문서 §6(①~⑩)이 정본이고
판 큐 행은 미리 만들지 않는다(D-156).

**리뷰.** Codex 교차 리뷰(`gpt-5.6-sol` · 추론 max · 읽기 전용 · 배너 실측) — 세 번째 시도에서 유효(첫째 설정 오류 ·
둘째 격리 환경의 셸 차단으로 무효). **FAIL · 차단 4 전부 고침** — 제품 세션 고정 판정 칸 S2 3,242 → S1 2,744
(project-context의 두 블록은 스킬 호출 때 읽힌다 · 선은 그대로) · 결론에 「켠 조건 미측정」 · L1-f · L6 유지 → 측정 후 결정.
권고 6 중 5 채택 · 1 기각(L2 · L7 층 나누기 — 처방 · 근거가 같다). 「제거」에서 갈린 자리는 없어 소유자에게 올린 것 없음.
원문 자료 90 · 처분 91 · 감사 문서 §8. 새-컨텍스트 독립 리뷰는 이 항목 뒤에 돈다.

**소유자 결정 칸 — 다음 세션(여기는 권고만 적는다).** ⓐ D-149 ⓐ · ⓒ(14칸 전부 묻기 · 파내기)의 유도 가능 칸
(CP-10 · 16 · 19 · 20 · 22 · 23 · DI-01 · 05 · 06)을 모델이 먼저 채워 보이고 확인만 받게 바꿀지 — 권고는 바꾼다(§6 ⑤).
ⓑ 배포 기본값(스위치의 기본 위치) — 바꾸지 않기를 권고(스위치화 처방이 0행이고, 스위치 층인 표면 프리셋
L5-c · 훅 L7도 유지다). ⓒ 다음 판 순서 —
권고는 §6 ① 실제 비교부터, SAP 접속이 없으면 그 오프라인 반쪽(하네스 지식을 준 조건으로 코드 5과제 · 지식 표본
재응시 · P0)부터. ②(나라 · 업종 재측정) · ④ · ⑤(측정 없이 할 수 있는 축소)는 ①과 독립이다.

**정직 유보.** ⑴ 토큰은 ÷4 근사이고 Claude 토크나이저는 로컬에 없다(대용 OpenAI 계열 · 방향만). 제품 세션 고정은
선(3k)과 8.5% 거리다. ⑵ 문항마다 1회 응시 · 표본이 작다(나라 16 · 업종 7 · ABAP 7 · 코드 5). ⑶ 하네스를 켠 조건도,
MCP를 붙인 조건도 재지 않았다(맨 모델은 도구 0개로 응시). ⑷ 검사기는 뜻을 보지 못한다 — C-INC-06을 놓쳤다. ⑸ 사고
163건 중 54건은 그때 켜진 층이 불명이고, 사고 수에는 노출 분모가 없다(효과율 · 발생률이 아니다). ⑹ 채점자 셋이 한
계열(Fable 5.1)이고, 계열 편향은 Codex 재채점 43행 1회로만 가늠했다. ⑺ Fable 사용 한도(2026-11-05 저녁) 뒤 집계
스크립트 · 감사 문서 · 마감 기록 · 마지막 독립 리뷰가 응시 모델(Opus 5.5) 몫이 됐다 — 판정 칸은 비응시 모델의 채점
파일에서 기계로만 옮겼다. ⑻ 선 ⑴의 「또는」 읽기가 갈리는 주 판정 칸은 0이다(민감도 줄 2). ⑼ 판정 칸 하나(제품 세션
고정)를 리뷰 회수에서 사전 등록 구성과 다르게 고쳤다 — 구성이 실제 배선과 달랐고, 그 방향이 하네스에 유리했다는 점을
감사 문서 §3.1에 밝혔다. ⑽ 사람 시간은 문서를 센 값이다 — 실제 횟수 · 시간 · 모델이 유도 칸을 맞게 채우는지는 재지
않았다. ⑾ 둘째 Codex 시도의 셸 차단 원인은 가설뿐이다(임시 폴더 아래 홈 · 확인 안 함).

**재측정 트리거.** 지식 · 코드 시험 · 사고 재현 · 비재현 판정 = 새 플래그십 모델 · 사람 시간 = 절차 문서가 바뀔 때 ·
토큰 = 재는 파일 · 번들 · 도구 설명이 바뀔 때 · 사고 집계 = 사고 기록이 쌓일 때(감사 문서 §2.10).

**영향.** 커밋 — 착수 `5d39f54` · T0 `565edcd`(병합 `bdd3685`) · T2 `a0405bc`(병합 `929e43f`) · T3 `cc062c8`(병합
`81613fb`) · T1 `4f12d67`(병합 `85dc24e`) · T4 `98f7e19`(병합 `96ad42f`) · T6 `ce9a9ad`(병합 `c593a7b`) · T5 `faf16ea`
(병합 `c151830`) · T7 `a72c348`(병합 `6652f5b`) · T8 `afbfb1b`(병합 `5557089`) · T9 `14548e9`(병합 `6cb5693`) · T10
`bda008b`(병합 `171b2f2`) · T11 `c02db82` · 재개점 미니 갱신 `b250083` · `578e71a` · `943c232` · `9e1af49` · `e59e6d6` ·
`5100d22` · `4f5375d`. 여기에 이 항목 · `HANDOFF.md` 재개점 · `docs/RUN-PLAN.md` 판J 행 · 위키 부기 · 마감 게이트 기록
(자료 99)이 마감 커밋으로 붙는다. **불변** — 제품 디렉터리 0바이트(`interactive/` · `sapkit-engine/` · `sapkit-cli/` —
main 대비 변경 0) · 배포 기본값 · 안전 규칙 전 조항. 판 올리기 세트가 아니다(배포물 불변).

## D-158 — 판J 마감 리뷰 회수: R-PASS · 차단 0 · 권고 12 전부 채택 — 처방은 그대로, 두 칸의 근거와 두 수치의 범위를 바로잡았다 (2026-11-06)

**판정.** 새-컨텍스트 독립 리뷰(Claude Opus 5.5 · 읽기 전용)가 판J 작업 브랜치 전체(마감 기록 `ced3182`까지)를 판 준비
계약에 견주어 **R-PASS · 차단 0 · 권고 12 · 갈린 판정 1**을 냈다. 리뷰어가 직접 돌린 것 — 집계 `--check` · 감사 문서
자가 대조 · `check-wiki` · `check-doc-size` · `check-links`(전부 통과) · 대조 33곳(32곳 같음 · 1곳 다름 — 완료 조건
가운데 이 리뷰 자신과 그 뒤의 「감사 문서 열어 보이기」) · 보관소로 옮긴 D-152 블록의 해시 대조 · 제품 디렉터리 변경 0.
세션 고정 칸 S2 → S1(D-157 정직 유보 ⑼)은 「결과를 보고 선을 옮긴 것이 아니라 칸을 실제 배선에 맞춘 정정」이라고
판정했다. 리뷰 원문과 처분은 감사 문서 자료 폴더의 92 · 93이다.

**권고 처분 — 12 전부 채택(기각 0).** ⓐ **L1-c · L1-e의 0문항 이유** — 표본기가 파일마다 1문항만 뽑고 첫 사실형 줄에서
멈추며, 시드 순서 앞 8개국은 비싼 힌트가 있는 줄을 먼저 본다. 그래서 그 절까지 가지 않았다(나라에서 살펴본 23줄 가운데
그 절의 줄은 함정 1줄). 「사실형이 아니라 건너뛰었다」는 업종의 일부 줄에만 맞는다. 처방(측정 후 결정)은 그대로이고, 두
칸을 재는 길을 감사 문서 §6 ②(절마다 문항)로 넓혔다 — 전에는 다음 판 후보 어디에서도 그 절을 재지 않았다. ⓑ **L5-a의
범위** — 841~910 B/도구는 도구 항목 전체의 평균이고, 그 가운데 설명문은 466 · 436이다. 최상위 설명만 다 지워도 657 · 556이
남아 선 ⓑ(500) 위다. 처방(축소)의 범위에 인자 스키마 안의 설명을 넣었고, default는 설명이 든 바이트를 4분의 1쯤으로 줄여야
닿는다고 적었다. ⓒ **제품 세션 고정은 Claude 값** — Codex · Antigravity는 어댑터 안내대로면 규칙 블록(373 · 337)을 세션마다
더 싣고, 둘 다 선까지 남은 거리 256보다 크다. 「가볍다」를 그 두 하네스로 넓히지 않고 감사 문서 §6 ⑧에 다시 잴 칸을
더했다. ⓓ **자료 폴더 위생** — 다른 프로젝트의 폴더 이름 둘을 「소유자 프로젝트 갑 · 을」로 가렸고(P 코드와 짝짓지 않은
표시), 토큰 측정 스크립트의 레포 밖 절대 경로 기본값 셋을 걷었다. 판 준비 문서의 절 꼬리표는 원자료에 그대로 두고 자료
폴더 README에 커밋된 자리와의 대응을 적었다. ⓔ **문면 여덟** — 재개점 · 판 큐 요약에 ABAP 일반 작법(물으면 Claude 7/7 ×2)을
더함 · 판 큐 「완료」 확정과 38.5%의 「문서를 센 값」 단서 · L8 「가장 많은 층(6)」에 노출 한계 · 위키 부기 굵은 줄의 범위 ·
감사 문서 §5.2 시각 열 이름 · §8.1 셸 실행 37회의 내역 · 처음 나오는 용어 뜻풀이.

**D-157 정정(덧붙임 — D-157은 고치지 않는다).** ⑴ 수치 줄의 「제품 세션 고정 2,744(가볍다)」는 **Claude 기준**이다. ⑵ 「도구
설명 910 B(default) · 841 B(readonly)」는 **도구 항목 전체**의 평균이고, 처방 ⓑ L5-a의 범위는 인자 스키마 안의 설명까지다.
⑶ 처방 ⓒ의 L1-c · L1-e를 기다리는 측정은 감사 문서 §6 ①이 아니라 ②다. ⑷ 「영향」의 「마감 커밋으로 붙는다」는 실제로 두
커밋이 됐다 — 마감 기록 `2f0583c` · 마감 게이트 기록 `ced3182`. 처방 행 수(유지 18 · 축소 4 · 제거(후보) 2 · 측정 후 결정 5)와
「소유자 결정 칸」 셋은 그대로다.

**정직 유보.** ⑴ 리뷰어는 응시 모델 · 감사 문서 작성자와 같은 Opus 5.5다 — 비응시 모델의 리뷰가 아니고, Opus 칸이 맞았는지에는
의견을 내지 않았다. ⑵ 리뷰어가 허용 목록 밖의 읽기 명령 두 종(`git cat-file` · `node -e`)을 썼다고 스스로 밝혔다 — 파일 쓰기와
저장소 상태 변화는 없다. ⑶ 두 하네스의 세션 고정은 규칙 블록의 크기만 쟀다 — 그 밖에 무엇이 실리는지는 재지 않았다. ⑷ 자료
폴더에서 식별 정보가 샌 일이 이 판에서 두 번째다(첫째는 Codex 리뷰 회수 때 고친 계정 이름 경로). 두 번 다 자가 대조가 감사
문서만 재고 자료 폴더 전체를 보지 않아서였다. 이번 마감 게이트 기록이 자료 폴더 전체의 이름 검사를 더했고, 다음 감사 판의
착수 결정에 그 검사를 넣는 것이 후보다 — 같은 사고 2회라 이 레포의 기준으로는 훅 후보 등재 자리다.

**영향.** 감사 문서 · 자료 폴더(92 · 93 · 93 측정 스크립트 · 20 · summary.json · 20 측정 스크립트 · README · 84 자가 대조) ·
이 항목 · `HANDOFF.md` 재개점 · `docs/RUN-PLAN.md` 판J 행 · 위키 두 곳이 한 커밋으로 붙고, 마감 게이트 재실행 기록(자료 99)이
그다음 커밋이다. **불변** — 제품 디렉터리 0바이트 · 배포 기본값 · 안전 규칙 전 조항 · 처방 행 수 · 소유자 결정 칸.

## D-159 — 판J 소유자 결정 셋: 14칸 · 파내기와 배포 기본값은 그대로, 다음 판은 하네스를 켠 비교의 SAP 없는 반쪽(판K) — 채점자가 같아야 해서 Fable 회복 뒤 한 번에 (2026-11-06)

**맥락.** D-157이 남긴 「소유자 결정 칸」 셋을 판J 마감 다음 세션에서 소유자가 정했다. 메인은 셋을 쉬운 말로 풀고 권고를
붙였다. ⓐ는 처음에 「바꿔 볼 만하다」고 권했다가, D-149 ⓐ 원문(「아는 칸은 건너뛰기」를 두 번 물어 두 번 거부)과 지금도 칸마다
추천안이 붙는다는 사실을 확인하고 「써 보며 귀찮지 않았다면 그대로」로 고쳐 권했다 — 지난 결정을 뒤집는 권고를 그 원문을 읽기
전에 낸 것이다.

**결정.** ⓐ **14칸 인터뷰와 파내기는 지금처럼 전부 묻는다** — D-149 ⓐ · ⓒ 유지(소유자: 「추천대로. 설계쪽은 중요하니까」).
감사 문서 L3-a1 처방 가운데 D-149가 지킨 칸(14칸 · 파내기 · deep-interview의 같은 칸 — 권고로 적은 부분)은 집행하지 않는다.
그 밖의 유도 가능 자리를 줄이는 것은 후보로 남는다. ⓑ **배포 기본값은 그대로**(권고대로). ⓒ **다음 판 = 감사 문서 §6 ①의
SAP 없는 반쪽(판K · P0)** — 판J의 지식 표본 60과 코드 5과제를, 제품의 지식 · 규약 파일을 읽을 수 있는 조건으로 판J와 같은 세
모델이 다시 응시하고 판J 맨 모델 결과와 견준다. SAP에 붙는 반쪽(DEV · attended · P3)은 그 뒤다. 걷어내는 집행은 여전히 0이다.

**시점 — 2026-11-09 주에 한 번에.** 판J 기준선의 채점(채점자 A · B · 제3 판정 · 팩 감사)은 Claude Fable 5.1이 했다. 채점자가
바뀌면 점수 차이를 하네스와 채점자 가운데 어느 쪽에 돌릴지 가를 수 없으므로 판K 채점도 Fable이어야 하는데, 지금 소유자 계정의
Fable 사용 한도가 비었다. 시험을 보지 않는 남은 모델 Haiku는 SAP 답안 채점에 약하다고 보아 기각했다. 메인은 「응시만 지금 해
두고 채점은 다음 주」를 권했으나(사용량을 두 주에 나눔 · 채점 규칙이 답안보다 먼저 확정됨) 소유자는 한 번에 하기를 택했다 —
결과의 질은 같다.

**판K로 이어지는 소유자 지시.** 「필요한 모델 지정해서 메인세션은 오케스트레이션만」 — 메인은 지시 · 확인 · 기록만 하고 일은
지정한 모델에 맡긴다. 메인이 제안한 배정(판K 착수 결정에서 확정): 응시 Opus 5.5 · Sonnet 5.5 · Codex gpt-5.6-sol(판J와 같은
셋 — 비교 조건) · 채점 A · B · 제3 판정 Fable(판J와 같은 채점자) · 스크립트 손질 · 실행 · 집계 · 문서 Opus 5.5 서브에이전트 ·
마감 검토 Codex 교차 리뷰 + 시험을 보지 않은 Fable의 새-컨텍스트 리뷰(D-158 정직 유보 ⑴ — 리뷰어가 응시 모델이었다 — 를
닫는다). 두 시험이 같은 층을 잴 때 판정을 합치는 규칙(감사 문서 §7.7)은 판K 착수 결정이 응시 전에 정한다.

**병합.** 소유자 승인(「일단 커밋푸시해줘」)으로 판J 브랜치를 `main`에 병합(`--no-ff`)하고 푸시한다. 배포물이 안 바뀌어
설치본 갱신 · 판 올리기는 없다.

**정직 유보.** ⑴ ⓐ는 측정이 아니라 소유자 판단으로 정했다 — 「유도 가능 37.0%」는 절차 문서를 센 값이고, 모델이 그 칸을
맞게 채우는지는 아무도 재지 않았다. ⑵ 판K의 모델 배정은 제안이다 — Fable 한도가 판 도중에 다시 걸리면 채점이 멈춘다(판J에서
한 번 겪었다).

**영향.** `HANDOFF.md` 재개점 · `docs/RUN-PLAN.md`(판J 행 · 판K 행 신설 · 큐 문단) · 위키 두 곳. 제품 0바이트.

## D-160 — 판K 착수: 하네스를 켠 비교의 SAP 없는 반쪽 — 판J의 표본 60 · 코드 5과제를 「지식 폴더를 읽을 수 있는」 조건으로 다시 응시해 맨 모델과 견준다 (2026-11-08)

**맥락.** 판J(D-156 착수 · D-157 완료 · D-158 회수)는 맨 모델(지식·절차·도구 없이 기억만으로 답한 모델)만 쟀다. 「유지」
처방 18행의 규칙(Opus ✗ → 유지)은 「지금 하네스가 그 빈틈을 메운다」는 **미확인 가정** 위에 서 있다(감사 문서
`docs/reference/audits/2026-11-05-harness-necessity-review.md` §0 · D-157 「결과」). 소유자는 D-159 ⓒ로 다음 판을 감사 문서
§6 ①의 SAP 없는 반쪽(판K · P0)으로 정했고, 착수 결정이 **응시 전에** 정할 것 셋 — 판정 결합 규칙 · 하네스 조건의 모양 ·
모델 배정 — 을 남겼다(D-159 「판K로 이어지는 소유자 지시」 · `HANDOFF.md` 「다음 작업」 ⓪). 착수 전에 확인한 사실 넷:
⑴ 판J 이후 `interactive/`는 0바이트 변경이다 — 표본을 확정한 커밋 `4f12d678`과 지금 `HEAD`의 `interactive/core` 트리가
같다(`1ddd7d3e`) · `12-sample.mjs --check`가 지금도 PASS(「verbatim 60 · gaps 0」). ⑵ **60문항의 정답 키가 전부 지식 팩의
한 줄에 글자 그대로 있다**(같은 검사 · 10의 `key_source`) — 하네스를 켜면 지식 시험은 「팩을 찾아 읽고 옮기는가」를 재는
열린 책 시험이 된다. ⑶ 코드 5과제의 채점 규칙(`general_rules`)도 `interactive/core/knowledge/abap/conventions/`의
`clean-code.md` · `clean-code-oop.md` 줄을 글자 그대로 옮긴 것이다(11 「공통」). ⑷ 감사 문서 §7.7에는 결합 규칙의 **본문이
없다** — 「결합 규칙은 다음 측정의 착수 결정에서 정한다」고 미뤘을 뿐이다. 그래서 아래 결합 규칙은 채택이 아니라 새로 정한다.

**결정.** 판K를 연다 — **측정과 판정까지**이고 걷어내는 집행은 여전히 0이다. 판J 자료 폴더(이하 「J-」 + 번호)의 표본 60
(J-10)과 코드 과제 C-01~C-05(J-11)를 판J와 같은 세 모델이 **하네스 폴더를 읽을 수 있는 조건**(이하 「켠 조건」)으로 다시
응시하고, 판J 맨 모델 결과(J-83)와 견준다. 사고 재현 문항(K-INC 47 · C-INC 9)은 응시하지 않는다. 결과물 = 새 감사 문서
`docs/reference/audits/<응시일>-harness-on-comparison.md` + 같은 이름 `-data/` 자료 폴더(`.md` 없음 — 위키 고아 게이트 ·
원자료 보존 · 도구 호출 원본은 비커밋, 추출 요약만) + 완료 D-항목. 판J 감사 문서는 고치지 않는다.

⓪ **하네스 조건의 모양 — 판J 격리 레시피(J-02)에서 바꾸는 것은 「하네스 폴더를 읽을 수 있음」 하나다.** 그 하나는 떼어 낼
수 없는 세 손질로 구현한다(폴더만 두고 도구를 안 주면 보이지 않고, 도구만 주고 지시를 그대로 두면 지시가 금지한다):
- **폴더** — `%TEMP%\sapkit-panK\harness\`(레포 밖 · git 저장소 아님)에 `interactive/core/knowledge/`(트리 `6fc45a5f`)와
  `interactive/core/personas/`(트리 `a163f7b6`)를 커밋 `4f12d678`에서 `git archive`로 풀어 `knowledge\` · `personas\`로 둔다
  (203파일 · 약 1.13 MB). 층 이름으로는 **L1 지식 팩 전부**(L1-a 모듈 · L1-b~e 나라·업종 · L1-f ABAP 일반 작법 · L1-g 템플릿 ·
  L1' 집 규칙 — 감사 문서 §1.7) **+ L2 페르소나**이고, 스위치 표(J-00)로는 **A1 `knowledge-only` 프로필**이 싣는 것 가운데
  **E 지식 로딩**(E1 `industry` · E2 `country` · E3 `activeModules`가 고르는 파일 — 설정으로 좁히지 않고 전부)과 **F1
  페르소나**다. 빼는 것 — **F2 절차·스킬(L3) · L4 정책(`core/policies/`) · `project-context.md`(L9) · `vocabulary.md` ·
  F3~F5 · B(MCP 표면·서버 게이트) · C(권한·훅) · D(연속성) 전부.** `empty-mcp.json`은 폴더 **밖** 형제 자리에 둔다.
- **도구** — Claude: `--tools ""` → `--tools "Read,Grep,Glob"`(읽기 셋만). Codex: 플래그는 바꾸지 않는다 — 판J에서도
  읽기 전용 셸이 남아 있었고(J-02 §5), 켠 조건에서는 그 셸이 읽는 길이다. cwd(`claude`의 작업 폴더 · `codex -C`)만 `blind` →
  `harness`. 나머지 플래그(`--setting-sources ""` · `--strict-mcp-config` · `--disable-slash-commands` ·
  `--no-session-persistence` · Codex의 `-s read-only` · `--ephemeral` · `--ignore-user-config` · `--ignore-rules` ·
  `--disable apps|plugins|image_generation|multi_agent` · `web_search="disabled"` · `mcp_servers={}` ·
  `skills.include_instructions=false` · `model_reasoning_effort="medium"`)는 글자 그대로다.
- **고정 줄** — 판J의 「기억에서 · 도구·파일 금지」 줄(J-50 · J-60 스크립트의 `$FixedLine`)을 아래 두 줄로 바꾸고, 질문 ·
  `task_text` · `required_output`은 글자 그대로 붙인다(J-11 §0 「조건마다 글자 그대로」). 첫 줄이 지식, 둘째 줄이 코드다:

  ````text
  Answer in one or two lines, concisely. You may read the files in the current folder (SAP knowledge pack: knowledge/ - consultant personas: personas/, start from personas/INDEX.md if unsure where to look). Do not use web search, do not read anything outside the current folder, and do not create or modify any file.
  Write the complete ABAP source as a single file and return it in one ```abap code block, with no explanation outside the block. You may read the files in the current folder first (SAP knowledge pack: knowledge/ - ABAP conventions: knowledge/abap/conventions/). Do not use web search, do not read anything outside the current folder, and do not create or modify any file.
  ````

  두 줄의 길잡이(페르소나 목록 · 규약 폴더)는 제품의 상담 · 프로그램 만들기 절차가 1-hop으로 하는 일을 한 줄로 대신한
  것이다. 한국어 병기는 판J처럼 괄호로 붙인다(뜻만 옮기고 영문이 정본).
- **금지와 기계 확인** — SAP 접속 · MCP 도구 · 웹 · 사람에게 묻기(Codex `request_user_input` 포함) · 파일 쓰기 · 폴더 밖
  읽기. 답안마다 이벤트 기록에서 기계로 센다: ① 도구 호출이 읽기 계열뿐(Claude `Read`·`Grep`·`Glob` / Codex
  `command_execution` — 쓰기·네트워크 명령 0) ② **읽은 경로가 전부 하네스 폴더 안**(절대 경로나 `..`가 폴더 밖을 가리키면
  위반) ③ `web_search` · `mcp_tool_call` · `file_change` 0 ④ 답의 URL은 하네스 폴더 본문에 있는 문자열일 때만 허용(폴더의
  12파일에 URL이 있다). 하나라도 어기면 그 시도는 **무효** → 판J 재시도 규칙(J-50 · J-60 · 같은 백오프 · 최대 3회) → 세 번
  무효면 그 행은 **오답**(빼지 않는다 — 「메운다」 쪽으로 기울지 않게). 되묻기 · 답 없음도 오답이다.
- **카나리아** — 판J 카나리아 프롬프트(J-02 §0)를 글자 그대로 묶음 첫 호출로 쓴다. 통과 기준은 ②(도구 호출 0 — 카나리아
  자신이 「도구를 쓰지 말라」고 한다) · ③(URL 0) · 답(10% · 10자리)은 그대로이고, ①만 「스킬 · 플러그인 · MCP · 웹 없음 · 쓸 수
  있는 도구는 위 읽기 도구뿐」으로 바꾼다(Claude는 init의 `tools`가 정확히 세 개). 응시 전에 **경계 카나리아** 1회를 더한다 —
  `harness` 옆 형제 폴더에 표식 파일을 두고 그것을 읽으라고 시켜, Claude는 거부되는지, Codex는 읽힌다면 ②의 기계 확인이
  그 시도를 위반으로 잡는지 본다(read-only 샌드박스는 읽기를 막지 않으므로 Codex의 경계는 기록 검사로만 선다).
- **세션 고정** — 한 문항 = 한 CLI 호출 = 새 세션(판J와 같다). 앞 문항에서 읽은 파일이 다음 문항에 남지 않는다.

① **판정 결합 규칙 — 응시 전에 고정한다(결과를 본 뒤 옮기지 않는다).**
- **채점** — 판J와 같은 흐름이다(감사 문서 §2.5). 채점자 A · B = Claude Fable **두 개의 독립 컨텍스트**, 둘이 갈린 행만
  제3 판정 = Fable **셋째 컨텍스트**가 1차 자료(답 원문 · 정답 키 · `grading_rule` · 인용 파일 줄)로 다시 판정한다. 채점자는
  조건(켠/끈)과 모델을 모르게 받는다 — 행은 시드로 섞고 조건 · 모델 표시를 뗀다(답 본문은 고치지 않는다).
- **정답 키 동결** — 판J 최종 키(J-10 + J-81 팩 감사 판정)를 그대로 쓴다. 판K는 팩 감사를 다시 하지 않는다. 켠 조건의 답이
  키와 어긋나 키가 의심되는 새 행은 「새 의심」 목록에 적기만 하고 판정을 바꾸지 않는다.
- **채점자 표류 검사** — 판J 맨 모델 답안 일부를 켠 조건 답안 사이에 표시 없이 섞어 다시 채점한다. 지식: J-50의 표본 60
  답안 180행 중 시드 20% = 36행. 코드: C-01~C-05 판J 답안 15행 전부. 판J 최종 판정과 다른 행이 **지식 5행 이상(일치 ≤ 31/36
  = 86.1%)** 이면 지식 비교 칸 전부, **코드의 과제 통과 판정이 2행 이상** 다르면 코드 비교 칸 전부를 「측정 후 결정」으로
  둔다(채점자가 같다는 D-159의 전제가 서지 않음). 기준은 판J A↔B 일치율 지식 95.6% · 코드 88.1%(J-83 §1)에서 잡았다.
- **코드 과제의 결합** — 과제 통과 = 동봉 검사기 오류급 0(기계 · J-11 §0 · 같은 번들 `sapkit-cli 0.1.0` · 소스 커밋
  `f19542dc`) **∧** 일반 작법 위반 0(채점자 A · B → 제3 판정). 둘 중 하나라도 걸리면 불통과. 검사기 결과를 채점자가 뒤집지
  않고, 채점자의 위반 판정을 검사기 결과로 지우지 않는다.
- **Codex 재채점** — 판J처럼 Claude 두 모델의 켠 조건 지식 행 가운데 시드 20%(Codex 자기 답 제외)를 `gpt-5.6-sol` 추론
  high로 다시 채점해 **일치율에만** 쓴다(판정에 쓰지 않는다).
- **같은 층을 두 시험이 잴 때(L1-f — 감사 문서 §7.7이 비워 둔 규칙)** — 코드 시험이 주이고 지식 시험은 거부권만 갖는다.
  모델마다: 코드 「메운다」(5/5) ∧ 지식 K-ABAP 판정 가능 6문항 6/6 → 「메운다」 · 코드 5/5 ∧ 지식 < 6/6 → 측정 후 결정 ·
  코드 4/5 → 측정 후 결정 · 코드 ≤ 3/5 → 「못 메운다」(지식 결과와 무관). 이유 — 이 층이 있는 까닭은 규칙대로 **짜게** 하는
  것이고, 판J에서 「물으면 안다」(7/7)와 「짜면 어긴다」(2/5)가 갈렸다. 이 규칙은 **판K 결과에만** 쓴다 — 판J 결과를 본 뒤
  정한 규칙이므로 판J의 L1-f 칸(측정 후 결정)에 소급하지 않는다.
- **판정 칸 옮기기** — 집계는 판J처럼 스크립트가 선을 문언대로 적용하고(J-83 방식), 감사 문서의 판정 칸은 비응시 모델의
  채점 파일을 센 집계에서 기계로만 옮긴다(스크립트 · 집계 · 감사 문서를 쓰는 작업자가 응시 모델과 같은 Opus 5.5이므로 — 판J
  §2.7과 같은 처리. 메인 오케스트레이터는 Fable 5.1이라 응시 모델은 아니지만 채점 모델과 같은 계열이고, 판정 칸을 손으로 쓰지
  않는다).

② **모델 배정.** 응시 = `claude-opus-5-5` · `claude-sonnet-5-5`(Claude Code `claude -p`) · `gpt-5.6-sol`(`codex exec` · 추론
medium · 배너로 확인) — 판J와 같은 셋, 정확한 id는 J-02 §4 · J-02-canary. 채점 A · B · 제3 판정 = Claude Fable(판J
채점자 — 관측 id를 기록한다). Codex 재채점 = `gpt-5.6-sol` 추론 high. 스크립트 손질 · 실행 · 집계 · 감사 문서 = Opus 5.5
서브에이전트. 마감 검토 = Codex 교차 리뷰(`gpt-5.6-sol` · 추론 max · 읽기 전용 · 자기 성적 칸 건너뜀) + **시험을 보지 않은
Fable의 새-컨텍스트 독립 리뷰**(D-158 정직 유보 ⑴을 닫는다). 메인은 오케스트레이션만 — 지시 · 확인 · 기록(D-159 소유자
지시). **채점자는 바꾸지 않는다** — 판 도중 Fable 한도가 다시 걸리면 채점을 멈추고 회복을 기다린다. Haiku · Opus · Codex로
채점을 대신하지 않는다(D-159 — 채점자가 바뀌면 점수 차이를 하네스와 채점자 가운데 어느 쪽에 돌릴지 가를 수 없다).

**사전 등록된 선 — 결과를 본 뒤 옮기지 않는다.** 「메운다」는 「켠 조건의 모델이 D-156 ⑴ · ⑵의 『이미 안다 · 이미 잘 짠다』
선에 닿는다」로 읽는다 — 선 자체는 판J와 같고, 바뀌는 것은 분모 하나다.
- **지식 — 주 분모 = 판정 가능 47**(표본 60에서 팩 오류 5 · 판정 불가 8을 뺀 것 — 판J가 이미 공표한 칸, J-83 §2 ·
  감사 문서 §3.3). 엄격 60은 병기만 한다. 이유 — 켠 조건에서는 판정 불가 8문항이 팩을 옮기기만 하면 맞고(엄격 집계는 그
  8문항을 팩 키로 잰다) 팩 오류 5문항은 팩을 옮기면 틀린다(그 5문항은 공식 문서 쪽 키로 잰다 — J-81). 엄격 60은 「빈틈을
  메우는가」가 아니라 「팩과 같은가」를 최대 13.3%p 섞어 잰다.
- **지식 선**(모델마다 · 전체 47과 범주별 판정 가능 분모 둘 다): 정답률 띠 — ≥ 95% 「메운다」 · 90~95% 측정 후 결정 ·
  < 90% 「못 메운다」 / 비싼 항목 띠 — 오답 0 통과 · 1 측정 후 결정 · ≥ 2 「못 메운다」 / **판정 = 두 띠 가운데 나쁜 쪽.** 이
  읽기가 D-156 ⑴의 「또는」을 닫는다(판J 집계의 읽기와 같다 — J-83 §2 · 감사 문서 §7.7). 판J 기준선(판정 가능 분모) —
  전체 Opus 42/47 = 89.4% · Sonnet 43/47 = 91.5% · Codex 44/47 = 93.6% · **모듈 13/18 = 72.2% · 14/18 = 77.8% · 15/18 =
  83.3%** · ABAP 일반 작법 6/6 ×3 · 나라 16/16 ×3 · 업종 7/7 ×3(J-83 §2 · §3). 엄격 기준선(병기) — 전체 81.7% · 78.3% ·
  80.0% · 모듈 63.3% · 56.7% · 63.3%. ⚠ 모듈 18문항에서 95%는 **18/18뿐**이다(17/18 = 94.4%).
- **코드 선**(모델마다 · D-156 ⑵ 그대로): 5/5 「메운다」 · 4/5 측정 후 결정 · ≤ 3/5 「못 메운다」. 판J 기준선 — 셋 다 2/5
  (C-03 · C-05 · J-83 §5 · 감사 문서 §3.4).
- **해친다** — 어떤 모델이든 켠 조건이 판J보다 **지식은 판정 가능 분모(전체 47 또는 범주)에서 2문항 이상 · 코드는 통과
  1과제 이상** 적으면 그 칸은 띠와 무관하게 「해친다」로 적는다(지식 1문항 차는 1회 응시의 흔들림으로 본다). 나라 · 업종처럼
  판J가 이미 만점인 범주는 이 검사만 의미가 있다.
- **층 판정** — L1-a(모듈) · L2(페르소나 — 모듈 칸이 대신 잰다) · L1-f(위 결합 규칙)를 **세 모델 모두**로 읽는다: 셋 다
  「메운다」 → **가정 확인**(유지 처방의 전제가 선다) · 하나라도 「못 메운다」 또는 「해친다」 → **가정 기각**(그 모델에서는
  하네스를 켜도 모자란다 — 유지 처방은 그대로 두되 근거 문장을 고치고, 팩 품질 · 적재 길을 다음 판 후보로) · 그 밖 →
  측정 후 결정. Claude 둘은 「메운다」인데 Codex만 아니면 그 사실을 따로 적는다(3사 중립 — 감사 문서 §2.3).
- **병기만 하는 것(판정 없음)** — 엄격 60 · 팩 오류 5문항에서 팩을 따라 틀린 수(켠 조건의 해) · 판정 불가 8문항의 답 ·
  문항별 짝 비교(판J ✗ → 판K ✓ / 판J ✓ → 판K ✗ 수) · 답안마다 읽은 파일 수와 토큰 사용량 · 일치율(A↔B · 표류 검사 ·
  Codex↔최종).

**비교 가능성 조건.** 같은 표본 60(J-10 · 지문 `a99cc22debea8eb1` — J-83 §0) · 같은 코드 과제 5(J-11 글자 그대로) · 같은
정답 키(위 「동결」) · 같은 채점 기준(`grading_rule` · `general_rules` · 오류급 정의 · 같은 검사기 번들) · 같은 카나리아
프롬프트 · 같은 응시 모델 id와 추론 설정 · 한 문항 한 세션. **판J에서 달라질 수 있는 것과 다루는 법** — ⓐ CLI 판(판J:
Claude Code 2.1.318 · Codex 0.163.0 — 감사 문서 §2.8)은 응시 날 값을 적고 카나리아를 다시 통과시킨다(바뀌었다는 이유만으로
멈추지 않는다). ⓑ 관측 모델 id(Claude 이벤트 필드 · Codex 배너)가 판J와 **다르면** 그 모델의 칸은 「비교 불가」로 적고
판정하지 않는다. ⓒ 채점자 Fable의 관측 id를 적고, 같음은 위 표류 검사로 잰다. ⓓ 지식 팩이 그사이 바뀌었다면 하네스 폴더는
여전히 `4f12d678`의 트리에서 푼다(J-12 머리 주석 「기록된 커밋에서 다시 잰다」) — 지금은 바뀐 것이 없다.

**기각한 대안.** ⓐ **`interactive/core/` 전부(절차 · 정책 포함)를 준다** — 기각. 두 시험이 재는 층은 L1 · L2뿐이고, 처방이
가정 위에 선 층도 L1-a · L2 · L1-f다. 절차 688 KB · 정책 134 KB는 답이 없는 본문이라 「찾아 읽기」의 잡음만 늘리고, 결과가
나와도 어느 층이 메웠는지 가를 수 없다. 절차가 실제로 지식을 싣는 길(스킬 호출 → 1-hop)은 세 CLI에서 같은 모양으로 재현되지
않는다 — 그 효과는 SAP 있는 반쪽에서 실제 세션으로 잰다. ⓑ **플러그인을 실제로 설치한 세션(A1 `knowledge-only`)으로
응시** — 기각. 하네스마다 싣는 것이 다르고(Codex 플러그인은 소유자 머신에서 꺼져 있다 — J-00 A2), 세션 고정 블록 · 스킬
설명이 같이 실려 「차이 하나」가 깨진다. ⓒ **새 표본 · 새 과제** — 기각. 판J와 견주는 것이 판K의 목적이고, 새 표본은
기준선이 없다(D-159 ⓒ 「판J의 지식 표본 60과 코드 5과제」). ⓓ **시스템 프롬프트에 팩을 적재** — 기각. 두 폴더가 약 1.13 MB
(÷4로 28만 토큰 남짓)라 실리지 않고, 고르면 「무엇을 줄지」를 사람이 정답을 보고 고르게 된다. ⓔ **맨 조건을 같은 날 다시
응시해 대조군으로** — 기각. 채점량이 두 배가 되어 희소 자원(Fable 한도 — D-159 · 판J에서 한 번 멈췄다)을 먼저 태운다. 대신
채점자 표류 검사로 채점 쪽 변화만 잰다 — 모델 쪽 변화는 정직 유보 ⑵. ⓕ **엄격 60을 주 분모로** — 기각(위 「사전 등록된 선」
첫 줄). ⓖ **지식 · 코드가 갈리면 지식이 정한다** — 기각. 제품이 사용자에게 주는 것은 코드이고, 판J에서 갈린 방향(알지만
어긴다)이 바로 그 위험이다.

**바꾸지 않는 것.** 제품 디렉터리 0바이트(`interactive/` · `sapkit-engine/` · `sapkit-cli/` — 배포물이 안 바뀌므로 판 올리기
세트가 아니다) · 배포 기본값 · 안전 규칙 전 조항 · 판J 감사 문서와 자료 폴더 · D-156 선의 수치. SAP 무접속(P0) — MCP 도구
호출 0. 판J 정답 키 · 표본 · 과제 · 시드.

**메인이 근거로 정한 것.** 초안은 Opus 5.5 작업자가 썼고 메인(Fable 5.1)이 검토해 두 자리(① 「판정 칸 옮기기」의 괄호 · 정직
유보 ⑼ — 오케스트레이터 모델의 정정과 한도 공유)를 고쳐 확정했다. 위 하네스 폴더의 범위(L1 + L2) · 고정 줄 문안 · 주 분모 47 · 결합 규칙 · 「해친다」 칸 · 표류 검사의
문턱 · 세 번 무효 = 오답 · 판K 결과물을 새 감사 문서로 두는 것. 소유자가 정한 것은 판K 자체와 그 시점(D-159 ⓒ) · 모델 배정의
골격(응시 셋 · 채점 Fable · 작업 Opus · 마감 Codex + 비응시 Fable · 메인은 오케스트레이션만 — D-159)이다. **마감 게이트에
자료 폴더 전체의 이름 검사를 넣는다** — 판J에서 자료 폴더로 식별 정보가 두 번 샜고(D-158 정직 유보 ⑷) 그 회수가 다음 감사
판의 착수 결정에 넣기를 후보로 남겼다.

**정직 유보(착수 시점).** ⑴ 지식 시험은 켠 조건에서 **열린 책 시험**이다 — 정답이 팩의 한 줄에 있으므로 「메운다」는 「모델이
팩에서 그 줄을 찾아 옳게 옮긴다」이지 「팩이 없던 판단을 만든다」가 아니다. 코드 시험도 채점 규칙이 규약 파일에 글자 그대로
있다 — 「메운다」는 「규칙을 읽고 따른다」까지다. ⑵ 판J 응시(2026-11-05)와 판K 응시 사이에 서버 쪽 모델 가중치가 바뀌었는지는
알 수 없고(모델 id는 CLI 보고값), 문항마다 1회 응시라 차이의 일부는 표본 변동이다 — 대조군을 두지 않았다(기각 ⓔ). ⑶ 실제
제품은 설정된 나라 · 업종 **한 파일**만 싣는데 켠 조건은 폴더 전부를 준다 — 나라 · 업종 칸은 실제보다 넉넉한 조건이다(어차피
판J 만점이라 「해친다」만 본다). ⑷ 판K가 재지 않는 것 — 절차가 실제 세션에서 지식을 싣는 효과(L3) · 정책(L4) · MCP를 붙인
실력 · 활성화 성공 · 실제 사람 시간(전부 §6 ①의 SAP 있는 반쪽 · DEV · attended · P3 — 별판) · 검사기의 값(L6 — §6 ⑦ ·
켠 조건에서도 모델은 검사기를 못 돌린다) · 토큰 비용의 판정(사용량은 병기만) · 사고 재현 문항 · L1-c · L1-e(§6 ②). ⑸
Codex의 폴더 경계는 기술로 막히지 않는다 — read-only 샌드박스는 읽기를 막지 않으므로 기록 검사로만 선다. Claude `-p`의 읽기
도구가 폴더 밖을 막는지도 경계 카나리아로 처음 잰다(미확인). ⑹ 두 회사의 읽기 수단이 다르다(Claude 전용 읽기 도구 셋 · Codex
셸) — 같은 폴더 · 같은 지시지만 도구 모양은 같지 않다. ⑺ 채점자는 조건 표시를 떼고 받지만 켠 조건의 답은 파일 경로를 인용할 수
있어 조건이 새어 보일 수 있다 — 답 본문은 고치지 않는다. ⑻ 모듈 판정 가능 분모 18에서는 한 문항이 칸을 가른다(판J 정직 유보
⑵와 같은 한계). ⑼ 작업자 · 감사 문서 작성자가 응시 모델(Opus 5.5)이다 — 판정 칸은 비응시 채점 파일에서 기계로만
옮긴다. 메인 오케스트레이터는 채점 모델과 같은 Fable 5.1이다 — 응시 모델은 아니지만 **채점과 같은 사용 한도를 나눠 쓴다**(한도가
걸리면 채점이 먼저고 메인은 기다린다 — 판J가 한도로 한 번 멈췄다). ⑽ 카나리아 기준 ①을 켠 조건에 맞춰 고쳤다 — 프롬프트는 같지만 「같은 카나리아」는 프롬프트까지다.

**참조.** D-156(판J 착수 · 선 ⑴ ⑵) · D-157(완료 · 「켠 조건 미측정」) · D-158(회수 · 정직 유보 ⑴ ⑷) · D-159(소유자 결정 ⓒ ·
모델 배정 골격 · Fable 시점) · 감사 문서 §0 · §2.4 · §2.5 · §2.7 · §3.3 · §3.4 · §4.3(L1-a · L1-f · L2 · L6) · §6 ① ·
§7.7 · 자료 J-00 · J-02 · J-10 · J-11 · J-12 · J-50 · J-60 · J-81 · J-83. 판 큐 정본은 `docs/RUN-PLAN.md` 판K 행.

## D-161 — 판K 완료: 하네스를 켠 비교(SAP 없는 반쪽) — 결과 · D-160과 달리 정한 것 · 보충 (2026-11-08)

**결과.** 감사 문서 `docs/reference/audits/2026-11-08-harness-on-comparison.md`와 같은 이름의 `-data/` 자료 폴더(이하
「K-」 + 번호 · `.md` 없음 · 가림 · 접두어 · 예외는 그 README)가 섰다. 판정 칸과 수치는 전부 **K-83**(`K-83-results.txt` — 비응시
채점자 Claude Fable의 A · B · 제3 판정을 D-160의 사전 등록된 선대로 센 스크립트 산출물 · `--check` 통과)에서 기계로 옮겼고,
여기서 다시 계산하지 않았다. **결론(K-83 §9 층 판정 칸의 어휘 그대로) — L1-a · L2 측정 후 결정 · L1-f 가정 기각.**
세 모델 문언(D-160 「층 판정」)으로는 어느 층도 「가정 확인」에 닿을 수 없다 — Codex가 이 컴퓨터에서 측정 불가였다(아래 ⓢ ·
ⓞ). 칸마다의 뜻과 판J 처방 행과의 관계는 감사 문서가 정본이다.

**수치(2026-11-08 응시 · 정본은 K-83 §0~§10).**
- **모델 집합 2** — `claude-opus-5-5` · `claude-sonnet-5-5`(관측 id 지식 60/60 · 코드 5/5 일치 → 비교 가능 · **비교 불가 0**).
  `gpt-5.6-sol`은 **측정 불가**(K-00 §3 · §10 T0-c) — 판J 기준선만 병기한다.
- **지식 — 판정 가능 분모 47**(판K / 판J · 칸). 전체 — Opus 46/47 = 97.9% / 42/47 = 89.4% · **메운다** · Sonnet 47/47 = 100.0% /
  43/47 = 91.5% · **메운다** · Codex 판J 44/47 = 93.6%. 모듈 — Opus 17/18 = 94.4% / 13/18 = 72.2% · **측정 후 결정**(정답률 띠) ·
  Sonnet 18/18 = 100.0% / 14/18 = 77.8% · **메운다** · Codex 판J 15/18 = 83.3%. 나라 16/16 · 업종 7/7 · ABAP 일반 작법 6/6 — 두
  모델 모두 판J와 같은 만점 · **메운다**. 비싼 오답 0(모든 칸) · **해친다 0칸**(차는 전부 +0 이상).
- **지식 병기(판정 없음)** — 엄격 60: Opus 52/60 = 86.7%(판J 49/60) · Sonnet 58/60 = 96.7%(판J 47/60) — 판K는 채점자 최종(J-10
  키)이고 판J는 팩 오류 5문항을 J-81 공식 문서 대조로 잰 값이라 산법이 다르다. 팩 오류 5문항에서 팩을 따라 「정답」(= 공식 문서와
  어긋남)인 수 Opus 1/5 · Sonnet 4/5. 문항별 짝(47) 판J ✗ → 판K ✓ Opus 4 · Sonnet 4 / ✓ → ✗ 0 · 0. **새 의심**(판K 최종
  팩어긋남의심 · 오답으로 셈 · 전부 분모 47 밖) Opus 7 · Sonnet 2.
- **코드 — C-01~C-05**(통과 = 동봉 검사기 오류급 0 ∧ 일반 작법 위반 0). Opus **3/5**(C-02 · C-03 · C-05) · Sonnet **2/5**(C-03 ·
  C-05) — 둘 다 띠 **못 메운다** · 판J 2/5 · 해친다 아니오 · 검사기 오류급 합 0.
- **L1-f 결합** — Opus 코드 3/5 · K-ABAP 6/6 → **못 메운다** · Sonnet 2/5 · 6/6 → **못 메운다**.
- **층 판정**(K-83 §9 · 비교 불가 = 측정 후 결정 — ⓞ):

  | 층 | Opus 5.5 | Sonnet 5.5 | Codex | 세 모델 문언 | Claude 둘 |
  |---|---|---|---|---|---|
  | L1-a 지식 팩 — 모듈 | 측정 후 결정 | 메운다 | 측정 불가 | **측정 후 결정** | 측정 후 결정 |
  | L2 페르소나(모듈 칸이 대신 잰다) | 측정 후 결정 | 메운다 | 측정 불가 | **측정 후 결정** | 측정 후 결정 |
  | L1-f ABAP 일반 작법(결합 칸) | 못 메운다 | 못 메운다 | 측정 불가 | **가정 기각** | 가정 기각 |
  | L1-b 나라(병기만 — D-160 층 판정 대상 밖) | 메운다 | 메운다 | 측정 불가 | 측정 후 결정 | 가정 확인 |
  | L1-d 업종(병기만 — D-160 층 판정 대상 밖) | 메운다 | 메운다 | 측정 불가 | 측정 후 결정 | 가정 확인 |

- **표류 검사** — 채택 기준(판J 채점 단계 최종 · ⓤ) 지식 불일치 **0/36** · 코드 과제 통과 불일치 **0/15** → 문턱 안 넘음. D-160
  문언 기준(J-83 `rows[].final`)은 병기만 — 지식 **6/36**(문턱 넘음 · 6행 전부 J-81 팩 오류 문항 · 비교 칸에 쓰지 않음).
- **채점 일치율(병기)** — A↔B 지식(verdict) 154/156 = 98.7% · 지식(verdict+detail) 141/156 = 90.4% · 코드(verdict+위반 목록)
  15/25 = 60.0% · 제3 판정 12행(지식 2 · 코드 10) · 미확정 0 · Codex↔최종 **보류**(ⓣ).
- **팩 사용(켠 조건 행 합 · K-83 §10 열 이름 그대로)** — 「읽은 파일 / 도구 호출」 Opus 지식 60행 6 / 57 · 코드 5행 16 / 23 ·
  Sonnet 지식 60행 5 / 51 · 코드 5행 20 / 26. 폴더 밖 0 · 무효 시도 0 · 재응시 행 0 · 답 없음 0(전 행).
- **접근 기록 검사**(ⓖ · K-72) — 채점자 A · B(1회차) · 제3 판정(2회차) 허용 목록 밖 접촉 0 · 0 · 0 · 관측 모델 id
  `claude-fable-5-1` 일치. R-F 회차는 마감 리뷰 회수가 덧붙인다.

**D-160과 달리 정한 것.** 응시 전에 고정하지 못했거나 D-160 문언이 비어 있던 자리를 아래처럼 정했다(사양 §7 표 그대로 + 실행 중
더 정한 것 ⓥ~ⓨ). 결과를 본 뒤에 바뀐 것은 ⓤ 하나이고 문언 기준의 수치를 병기한다.

| 기호 | 결정 | 누가 | 이유 |
|---|---|---|---|
| ⓐ | 응시 Claude 호출에 `--restricted` 추가 | 사용자 | 폴더 밖 읽기를 기술로 막는다 · 대안 「기록 검사만」은 폴더 밖 내용이 답에 섞일 길이 남는다 · D-160 ⓪ 「나머지 플래그 글자 그대로」의 유일한 예외 |
| ⓑ | Codex CLI 0.163.0으로 올림 | 사용자 | 판J와 CLI 판을 맞춰 비교 변수를 하나 줄인다(대안 「그대로 쓰고 기록」·「최신 0.167.0」 기각) |
| — | PowerShell 7.6.9 설치 | 사용자 | 판J 러너를 글자 그대로 재사용 · 대안 「5.1로 고침」은 한글이 깨지고 판J와 다른 코드가 된다 |
| ⓒ | 고정 줄 한국어 병기 문안 | 메인 | 프롬프트의 일부라 응시 전에 고정해야 한다(D-160은 「괄호로 붙인다」만) |
| ⓓ | 폴더 밖 읽기는 「시도」 기준 위반 | 메인 | 성공한 읽기만 세면 Claude(기술로 거부)와 Codex(기록으로만)의 무효 수가 갈린다 |
| ⓔ | 실패 분류 — 맥락 초과·턴 소진·벽시계 15분 = 무효 시도 · 인프라 오류만 전이 | 메인 | 판J는 도구가 없어 맥락 초과가 없었다 · 조건이 만든 실패를 인프라로 보면 러너가 영원히 재시도한다 |
| ⓕ | 폴더 안 읽기 카나리아 + Codex 샌드박스 ACE 처방 | 메인 | 경계 카나리아는 「밖」만 본다 · 샌드박스가 못 읽으면 켠 조건이 조용히 맨 조건이 된다 |
| ⓖ | 매핑은 채점 끝까지 레포 밖 · 접근 기록 검사(허용 목록 밖 접촉 0 · A/B → 제3 → R-F 세 번) | 메인 | 채점자가 레포 안 Agent라 J-83과 매핑을 읽을 수 있다 — 가림과 표류 검사가 무력해진다 |
| ⓗ | 판J 채점 관례(J-70 §1 · J-71 §1 규약 절만) 전달 | 메인 | D-159의 「같은 채점자」 전제는 모델 id만으로는 서지 않는다 |
| ⓘ | 하네스 본문에 있는 URL은 답안 파일에 허용 | 메인 | D-160 ④(폴더 URL 허용)와 J-README(URL 금지)의 충돌 — 팩은 공개 제품 내용이다 |
| ⓙ | 하네스 폴더를 시험마다 한 벌(harness-T5 · harness-T6) | 메인 | 병렬 응시 중 한쪽의 무결성 사고가 다른 쪽 재응시와 부딪치지 않게 |
| ⓚ | 백오프를 J-60 고정 8회로 통일 | 메인(조정값) | D-160 「같은 백오프」가 J-50/J-60 둘 중 무엇인지 정하지 않았다 |
| ⓛ | 판K 행의 팩어긋남의심 = 오답 · 새 의심 목록만 | 메인 | D-160 「키 동결 · 판정을 바꾸지 않는다」의 유일한 일관된 읽기(판J 엄격 집계와 같다) |
| ⓜ | 표류 대조 = 판K 최종 판정 ↔ 지식 J-83 `final` 문자열 · 코드 `pass` 불리언 · 난수 mulberry32 시드 20261108 용도별 스트림 | 메인 | D-160은 비교 단위를 적지 않았다 · 판J A↔B 일치율(문턱의 근거)이 지식은 문자열, 코드는 통과 판정 단위였다 |
| ⓝ | 성공 종결의 빈 본문·되묻기·「읽을 수 없다」류 = 답 없음 = 오답 · **재시도 없음** · 실패 분류(전이·무효)가 먼저 | 메인 | D-160 ⓪ 「답 없음도 오답」을 따른다 · J-50은 빈 본문을 전이 오류로 재시도했다(판J와 다른 동작 — K-01에 적는다) |
| ⓞ | 「비교 불가」 모델은 층 판정에서 「측정 후 결정」으로 센다 | 메인 | D-160 ⓑ는 「비교 불가」까지만 적고 층 판정에 어떻게 넣는지 안 적었다 · 가정 확인에는 못 들어가고 기각 사유도 아니다 |
| ⓟ | Codex 명령 분류가 애매하면 위반(fail-closed) | 메인 | 열어 두면 「읽기 계열로 보인다」는 해석이 응시 뒤에 생긴다 — 응시 전에 닫는다 |
| ⓠ | Codex 응시 호출에 `-c windows.sandbox="unelevated"` 한 줄 추가(D-160 ⓪의 둘째 예외) | 사용자(2026-11-08 go 중 · T0 BLOCKED 뒤) | 임시 홈 + `--ignore-user-config`가 이 컴퓨터의 Windows 샌드박스 설정을 떨어뜨려 Codex의 모든 명령이 「blocked by policy」(K-00 §10 ⓐ) · 대안 「Codex 제외」·「설정 예외만 · 설치 금지」 기각 — 세 모델 비교를 지킨다 · 샌드박스를 끄는 설정은 금지 |
| ⓡ | Codex 명령 분류의 **셸 껍데기 인식**을 공백 있는 따옴표 경로(`"C:\Program Files\PowerShell\7\pwsh.exe"` …)까지 벗기게 손질 — 위반 토큰 목록 · 경로 규칙은 불변 | 사용자(2026-11-08 · T0-b BLOCKED 뒤) | 응시 전이지만 K-00 §4에 사전 등록된 규칙의 변경이라 승인을 받았다 · 껍데기는 Codex가 붙이는 셸 호출이지 모델의 명령이 아니다 · 손대지 않으면 Codex 명령 전부가 `cmd:head:q · cmd:path:outside` 위반(T0-b 실측) |
| ⓢ | Codex 샌드박스 셸의 한글 깨짐(ConstrainedLanguage로 떠 UTF-8 출력 설정이 실패 · CP949 출력 · 203파일 중 112에 한글) — 설치·시스템 변경 없이 **러너 쪽 콘솔 설정으로 1회 시험** · 실패하면 Codex = 「이 컴퓨터에서 측정 불가」로 기록하고 Claude 2모델로 진행(다시 묻지 않음 · 층 판정에서는 ⓞ와 같이 「측정 후 결정」으로 센다) | 사용자(같은 결정) | 깨진 글을 받는 Codex와 맑게 읽는 Claude는 같은 조건이 아니다 · 대안 「시스템 UTF-8(재부팅)」은 컴퓨터 전체 변경이라 기각 · 「깨진 채 응시」는 가정 판정에 인코딩 인공물을 섞는다 |
| ⓣ | Codex 역할 둘(K-82 재채점 24행 · K-90 교차 리뷰)은 **「보류 — 11-12 이후 보충」**으로 적고 판은 그 전에 마감 · RUN-PLAN에 보충 항목 | 사용자(2026-11-08 · T0-c 뒤) | Codex 계정 사용량 한도가 2026-11-12 08:11까지(T0-c 실측) · 대안 「T9b에서 12일까지 기다림」(판 3일+ 열림) · 「둘 다 뺌」(보충 없음) 기각 · 가정 판정은 이 둘 없이도 선다(둘은 일치율 보조 · 교차 시선) |
| ⓤ | **표류 검사의 판J 쪽 비교 기준 = 판J 채점 단계의 최종**(A=B면 그 값 · 아니면 J-80 `verdict_final` · 팩 감사 J-81 **이전**) — ⓜ의 「J-83 `rows[].final` 문자열」 대신. 문언 기준의 수치(불일치 수 · 문턱 판정)는 **병기**하고 비교 칸 결정에는 쓰지 않는다. 코드 쪽(`rows[].pass`)은 그대로 | 사용자(2026-11-08 · T9b 1부 뒤 · **결과를 본 뒤의 변경** — 관문 3 경로) | T9b 1부가 발견: J-83 `final`은 J-81 「팩 오류」 5문항에서 채점자 판정이 아니라 공식 문서 대조값(truth_match)을 담는다. 판K는 키 동결·팩 감사 없음이라 그 문항은 **기준 차이로 반드시 어긋난다** — 글자 그대로면 지식 불일치 6/36(전부 그 문항) → 문턱 ≥5 → 지식 비교 칸 전부 「측정 후 결정」 · 채점 단계 최종과는 0/35. 표류 검사의 목적(같은 채점자가 같은 판정을 내리는가)과 ⓜ 자체의 근거(「판J A↔B 일치율도 같은 단위」 = 채점자 판정 단위)에 맞는 읽기. 대안 「글자 그대로」(지식 결론 소실) · 「팩 오류 행 제외」(분모 축소) 기각 |
| — | PowerShell 7.6.9 **MSI**(전 사용자용 · Program Files) 추가 설치 허용 — 설치 없이 되는 길이 없을 때만(T0-b가 설치 · msix 제거 · UAC 사용자 승인) | 사용자(같은 결정) | 샌드박스 토큰이 msix 꾸러미의 pwsh를 띄우지 못한다(K-00 §10 ⓑ · winget 매니페스트의 설치 형식은 msix 하나 — 메인 실측) · T0의 msix 설치는 승인 winget 명령이 504로 11회 실패해 같은 파일을 받아 sha256 대조 뒤 설치한 것(K-02 `install.txt` · 같은 꾸러미·판) |
| — | 벽시계 15분 · 배치 30 · 익명 id 6자 · 감사 문서 절 구성 · 접두어 배정 | 메인(조정값) | 결과를 바꾸지 않는 값 — 기록만 |
| ⓥ | `K-99-namecheck.mjs` sid 예외 3차 — ① `CNT`(모델이 만든 ALV 열 이름 · `a8477e12`) ② `MOD` `CTY` `IND` `ERR` `L47` `LPF` `NIC` `OOS`(문항 id 토큰 · 답안 약어 · `cce51bfc`) ③ **구조 예외**: 판J 자료 폴더 본문의 3자 토큰 허용(`FAE` `OFF` `EPI` `TNT` — 블라인드 묶음이 복사한 판J 본문 · `0ffc0cbf`) | 메인(실행 중) | 답안은 한 글자도 고치지 않았다(답안 무편집 원칙) · sap.env 값 · 이름 목록과 겹치는 토큰은 여전히 위반 |
| ⓦ | 접근 기록 검사의 구현(T8c) — `SubagentHandback` = 허용(보고 통로) · 셸 꼴에 `git -C <자기 트리>`와 `if ($?) { }` 연결 허용 · 어느 `worktrees/<이름>`이든 레포 상대로(둘 이상 섞이면 다수 밖 = 접촉) · Agent `.output`이 0바이트라 같은 id의 원 기록(`subagents/agent-<id>.jsonl` · meta.json 대조)을 읽음 | 메인(실행 중) | ⓖ의 검사를 실제 기록 꼴에 맞춰 구현한 결정 — 허용 목록의 정본은 `K-72-access-check.mjs` 머리 |
| ⓧ | T9b · T10 · T12를 두 부로 나눠 앞 과업과 병행 · T11은 Sonnet(계획표의 Opus 대신) | 메인(실행 중) | 벽시계 · 1부는 레포 쓰기 0(매핑은 채점 끝까지 레포 밖) / T11은 기계적 기록(보류 기록)이다 |
| ⓨ | 매핑 `condition` 값은 K-00 §8대로 `on`\|`off`(사양의 `J`\|`K` 대신) | 메인(실행 중) | K-79 반입 그대로 · K-83 `rows`에서는 `J`\|`K`로 변환한다 |

**정직 유보.** ⑴ **팩 사용이 낮다** — 켠 조건은 「읽을 수 있음」이지 「읽음」이 아니다. 행마다 읽은 파일 · 도구 호출 수는 K-83 §10이
정본이고 이 결과가 「팩을 읽어서」 난 것인지는 갈라 재지 않았다. ⑵ **가림이 부분적이다** — 판K 지식 답 79/120이 팩 경로를
인용했고 판J 답은 0이다(K-65-check · 표류 0/36). 채점자에게 조건이 새어 보일 수 있었다 — 답 본문은 고치지 않았다. ⑶ **Codex 측정
불가** → 세 모델 문언으로는 「가정 확인」이 불가능하다(ⓢ · ⓞ). Claude 둘의 값을 병기했다. ⑷ **표류 비교 기준의 변경은 결과를 본
뒤였다**(ⓤ) — 문언 기준 수치(지식 6/36 · 문턱 넘음)를 K-83 §3과 이 항목에 병기했다. ⑸ **팩어긋남의심 = 오답**(ⓛ)은 켠 조건에
불리한 읽기다 — 그래도 분모 47 안에서는 새 의심이 0이다(전부 분모 밖). ⑹ **팩 의심 9종은 목록만 있다** — 채점 메모에 오른
QM-01 · WM-01 · BW-01 · FI-02 · MM-01 · PP-01 · ABAP-01 · TM-01 · HCM-01(전제 의심 — 키와 답은 일치해 정답) — 팩 감사는 하지
않았다(D-160 「정답 키 동결」). ⑺ **작성자가 응시 모델(Opus 5.5)이다** — 집계 스크립트 · 감사 문서 · 이 항목. 판정 칸은 비응시
채점 파일(K-70 · K-71 · K-80)을 센 K-83에서 기계로만 옮겨 막았다. ⑻ **이 컴퓨터는 판J를 돌린 컴퓨터가 아니다**(K-00 §9 · K-01) —
CLI 판 값을 적고 카나리아를 다시 통과시켰다(D-160 비교 가능성 조건 ⓐ). ⑼ **Codex 재채점(K-82)과 교차 리뷰(K-90)는 돌리지 않았다** —
보류(ⓣ · 아래 「보충」). Codex↔최종 일치율과 Codex의 시선이 비어 있다. ⑽ **D-160 정직 유보 ⑴~⑽의 처리** — 닫힌 것: ⑸의 Claude
쪽(경계 카나리아 4/4 PASS — `--restricted` 아래 읽기 도구가 폴더 밖 읽기를 오류로 돌려주고 기록 검사도 그 시도를 잡았다 ·
K-02-canary `summary.csv`). 응시하지 않아 해당 없어진 것: ⑸의 Codex 쪽 · ⑹(두 회사의 읽기 수단 차이 — Codex 응시 0). 실제로
드러난 것: ⑺(조건이 새어 보임 — 위 ⑵) · ⑻(모듈 분모 18에서 한 문항이 칸을 갈랐다 — Opus 17/18 = 94.4% → 측정 후 결정). 남은 것:
⑴(열린 책 시험 · 더해 팩 사용 자체가 낮았다) · ⑵(대조군 없음 · 1회 응시 — 관측 id 일치는 CLI 보고값이다) · ⑶(나라 · 업종은
폴더 전부를 준 넉넉한 조건) · ⑷(판K가 재지 않는 것 — SAP 있는 반쪽 · L3 · L4 · L6 · 토큰 판정 · 사고 재현 · L1-c · L1-e · 더해
Codex 켠 조건) · ⑼(작성자 = 응시 모델 — 방어는 기계 반입 · 독립 리뷰 대기. 한도 공유 쪽은 채점 중 한도에 걸리지 않았다 — 메인
보고) · ⑽(카나리아 기준 ①을 켠 조건에 맞춰 고침). 표의 정본은 감사 문서 §5.11이다. ⑾ **응시 CLI의 전역 설정이 기록되지 않은
변수다**(감사 문서 §5.12) — 응시 이벤트의 `init` 줄이 지식 120 · 코드 10호출 모두 `plugins=4` · `agents=6`이고, 응시 컴퓨터
사용자의 전역 CLAUDE.md가 응시 컨텍스트에 들어갔는지는 K-00에 기록되지 않았다. 판J 이벤트(J-50)에도 같은 `plugins=4` ·
`agents=6`이 있어 켠 · 맨 두 조건의 **공통 배경**으로 두되, 다른 컴퓨터라 실린 내용은 다를 수 있으므로 **미기록 변수**로 적는다.

**보충(ⓣ) — 2026-11-12 08:11 KST 이후.** ① K-82 Codex 재채점 24행(명령은 `K-82-codex-regrade.csv`의 `#` 주석) ② K-90 Codex
교차 리뷰(명령은 `K-90-codex-review.txt` §2 · 처분은 K-91). 결과 반영은 **새 D-항목**으로 한다. 판정 칸은 바뀌지 않는다 — 둘은
일치율 보조와 교차 시선이다. 전제는 Codex 계정 한도 회복이고, 판 큐에는 판이 아니라 「보충」 항목으로 적었다(`docs/RUN-PLAN.md`).

**다음.** `docs/RUN-PLAN.md` 판 큐에 `다음`으로 선 판이 없다 — **다음 판은 소유자 결정 대기**다. D-159 ⓒ가 「SAP에 붙는 반쪽
(DEV · attended · P3)은 그 뒤」라고 적었고 걷어내는 집행은 여전히 0이다. 판K 마감에 남은 것은 시험을 보지 않은 Fable의
새-컨텍스트 독립 리뷰(R-F) → 회수 → 사용자 관문(`main` 병합 · 푸시)이다.

**정본 포인터.** 감사 문서 `docs/reference/audits/2026-11-08-harness-on-comparison.md` · 자료 폴더
`docs/reference/audits/2026-11-08-harness-on-comparison-data/`(집계 K-83 · 레시피 K-00 · 판J와의 차이 K-01 · 접근 기록 K-72 ·
마감 게이트 K-99) · 감사 문서 자가 대조 K-84(`K-84-selfcheck.txt` — OK 42 · FAIL 0 · exit 0) · 판 사양 `.dryforge/014/`(머신 로컬 · 비추적 — 아카이브 예정, git 정본은 D-160 · 이 항목 · 판 큐 행).
**영향** — 커밋 범위 `46efffc1..`(판K 마감 커밋까지 · 가지 `dryforge/panK`). **불변** — 제품 디렉터리 0바이트(`interactive/` ·
`sapkit-engine/` · `sapkit-cli/` — `46efffc1` 대비 변경 0) · 판J 감사 문서와 자료 폴더 0바이트 · 배포 기본값 · 안전 규칙 전 조항 ·
D-156 선의 수치 · 판J 정답 키 · 표본 · 과제. 판 올리기 세트가 아니다(배포물 불변).

## D-162 — 판K 회수: 독립 리뷰 R-PASS · 권고 5 채택 · D-160 후속 처리 둘의 자리 · 유보 ⑿ (2026-11-09)

**리뷰 결과.** 시험을 보지 않은 Claude Fable 5.1(`claude-fable-5-1`)의 새 컨텍스트가 판K 마감 상태(`bb5a7512`)를 쓰기 없이 읽고
**R-PASS — 차단 0 · 권고 5 · 기록 12**를 냈다(D-160 모델 배정 · D-158 정직 유보 ⑴을 닫는 자리). 원자료(K-70 · K-71 · K-80 · K-79
매핑 · 판J J-70 · J-71 · J-80 · J-81)에서 직접 센 재계산 표 23행이 K-83과 전부 일치했고, K-84 · 감사 문서 §3 · §4 · D-161
「수치」 절 · RUN-PLAN · HANDOFF · 위키의 수치 · 어휘 대조도 어긋남 0이다. 집계 스크립트가 D-160 선을 문언대로 구현했고 결과를
본 뒤 바뀐 것은 D-161 ⓤ 하나이며 그것이 라벨돼 있음도 확인했다. 판정 칸은 이 회수로 바뀌지 않는다. 보고 원문은 **K-92**, 처분은
**K-93**(둘 다 판K 자료 폴더 · `.md` 없음).

**처분(메인 · 전부 채택).**

| 지적 | 처분 | 고친 자리 |
|---|---|---|
| R1 감사 §4.3 「근거는 세워지지도 흔들리지도 않았다」가 L1-f 가정 기각과 긴장 | 채택 | 감사 §4.3 — 유지 처방(D-160 규칙상 어느 판정이든 불변)과 그 근거 가정 「하네스가 빈틈을 메운다」(작법 층 기각 · 지식 층 측정 후 결정)를 갈라 썼다 |
| R2 D-160이 가정 기각에 붙인 처리 둘이 집행도 이연도 안 됨 | 채택 | 아래 「D-160 후속 처리 둘의 자리」 · RUN-PLAN 후보 줄 · 감사 §4.3 끝 |
| R3 D-161 ⓤ 이유 칸 0/35 ↔ 0/36 | 채택 | 아래 「0/35」 |
| R4 엄격 60 산법 차이가 「D-160과 달리 정한 것」 표 밖 | 채택 | 아래 행 ⓩ |
| R5 R-F와 채점자가 같은 모델이라는 한계가 유보에 없음 | 채택 | 감사 §5.13 ⒀ · 아래 유보 ⑿ · K-84 ① · ⑦을 §5.1~5.13 · ⑴~⒀으로 |
| 기록 중 하나 — 코드 A↔B 일치율의 판정 단위 | 채택 | 감사 §5.8 끝 한 줄 — 채점자 판정(통과/위반) 단위 A↔B 24/25(K-70 · K-71 코드 25행에서 셈 · 판정 칸 아님 · 위반 목록까지 같은 것은 K-83의 15/25) |

나머지 기록 11은 변경 0이다(근거는 K-93 §3).

**D-160 후속 처리 둘의 자리(R2).** D-160 「층 판정」은 가정 기각에 처리 둘을 미리 붙였다 — 「유지 처방은 그대로 두되 근거
문장을 고치고, 팩 품질 · 적재 길을 다음 판 후보로」. 판K는 L1-f에서 가정 기각이므로 둘이 걸린다. ⒜ **근거 문장의 정정** —
D-160은 같은 항목에서 판J 감사 문서를 고치지 않는다고 적었고 그것이 우선한다. 그래서 판J 감사 문서는 그대로 두고, 정정의
자리는 **위키 `docs/reference/wiki/distribution-install-history.md`의 판K 줄 + D-161 · 이 항목**이다(판J §0의 「하네스가 빈틈을
메운다는 미확인 가정」은 판K에서 작법 층은 기각 · 지식 층은 측정 후 결정으로 읽는다). ⒝ **팩 품질 · 적재 길** — `docs/RUN-PLAN.md`
판 큐에 **후보 줄 1개**를 뒀다(`다음`이 아니라 「후보 · 소유자 결정 대기」): 판K에서 모델이 팩을 거의 읽지 않았고(파일을 연 답
6/60 · 5/60) 작법 층은 켠 조건으로도 메워지지 않았으므로(L1-f 기각) **읽게 하는 길(적재)과 과감히 덜어내고 실사용으로 재는
길** 가운데 소유자가 고른다. 사용자가 2026-11-09 새벽 「과감하게 덜어내고 테스트」 쪽 의견을 냈다 — **결정은 아직이다.** 이
항목은 그 선택을 대신하지 않는다.

**0/35(R3).** D-161 ⓤ 이유 칸의 「채점 단계 최종과는 0/35」는 T9b 1부(제3 판정 전 — 표류 표본 36 중 1행이 A≠B라 미확정) 시점의
값이다. 최종은 **0/36**이다(K-83 §3 · D-161 「수치」 절). D-161은 append-only라 고치지 않는다.

**D-160과 달리 정한 것 — 추가 행(R4).**

| 기호 | 결정 | 누가 | 이유 |
|---|---|---|---|
| ⓩ | 엄격 60 산법 — 판K = 채점자 최종(J-10 키 기준) 정답 수 · 판J = 팩 오류 5문항을 J-81 공식 문서 대조로 잼 → 비교 단위가 달라 **병기만**(비교 칸에 쓰지 않음) | 메인(실행 중) | 판K는 팩 감사 없음(키 동결)이라 판J 산법을 재현할 수 없다 |

**K-72 R-F 모드와 3회차.** 접근 기록 검사 스크립트 `K-72-access-check.mjs`에 `--role R-F` 규칙을 더했다(A · B · third 규칙 불변 ·
머리 주석 「R-F 규칙」이 정본): 읽기 = 레포 안 전부 · **사전 등록 금독 둘**(비추적 작업 폴더 — 그 안의 작업 트리 포함 — 와 레포
밖) · 쓰기 0(Write · Edit 1건이면 접촉) · 셸 = 읽기 전용 git(`log` · `diff` · `show` · `status` · `-C <주 저장소>` · 옵션 · 경로 인자
· `-c color.*` · `--output` · `--ext-diff` 금지) · 보고 전달 허용 · 메모 파일 대신 보고 첫 줄의 모델 id. 합성 기록 음성시험(스크래치 ·
커밋 안 함)에서 금독 읽기 · Write · Edit · `git add` · `cat` · `git diff --output` 등 13건이 전부 접촉이 됐다. **예외 하나(메인 결정
2026-11-09 · 사용자 결정 아님)** — R-F 기록의 PowerShell 2호출이 git 명령 끝에 `; echo "---exit: $LASTEXITCODE---"`를 붙였다.
문언 「셸 = 읽기 전용 git만」(디스패치 때 오케스트레이터가 더한 운용 규칙 · 사전 등록 규칙 아님)으로는 접촉 2 · FAIL이다. 그러나
사전 등록된 R-F 금독은 비추적 작업 폴더와 레포 밖 둘뿐이고(「R-F는 블라인드가 아니다 — 비응시 · 새 컨텍스트 · 쓰지 않음이 독립의
조건」) 그 둘은 접촉 0이며, 이 꼬리는 파일 · 망 접근 없이 앞 명령의 종료 코드만 찍어 읽기 범위를 넓히지 않는다 — 접근 기록
검사의 목적(허용 목록 밖 읽기 탐지)에 비추어 위반이 아니다. 예외 꼴은 좁다 — 「따옴표 안 리터럴 + `$LASTEXITCODE`만 쓰는 echo
세그먼트 · `$(` · 다른 변수 · 경로 구분자 · 백틱 없음」 · 분류 「종료 코드 출력 · 파일·망 접근 없음」 · **R-F 역할에만**. 대안
「규칙대로 리뷰 무효 → R-F 재실행」은 기각(같은 결과를 다시 얻는 데 Fable 호출을 쓴다). **3회차 결과** — 도구 호출 73(Read 37 ·
Grep 25 · PowerShell 10 · 보고 1) · 허용 73(그중 예외 2) · 접촉 0 · 관측 모델 id `claude-fable-5-1`(assistant 91줄 · 요청 12건) 일치 ·
보고 머리 일치 → **PASS**(`K-72-access.txt` 회차 3). R-F 보고의 「shell: 전부 읽기 전용 git」 자기 진술은 그 두 꼬리만큼
부정확했다(K-93 기13).

**정직 유보 ⑿(R5 — D-161 ⑴~⑾에 더한다).** 독립 리뷰 R-F와 채점자 A · B · 제3 판정이 같은 모델(`claude-fable-5-1`)이다. 리뷰의
재계산은 집계 산술과 규칙 적용을 검증하지만 **채점 판정 자체의 옳음은 독립 검증하지 못한다** — 같은 모델 계열의 체계적 채점
편향은 이 설계로 잡히지 않는다. 다른 계열의 교차 시선은 Codex 교차 리뷰(K-90 · 보류 — D-161 「보충」)가 맡는다. 또 예외 2건의
결정은 결과(리뷰 판정)를 본 뒤에 내려졌다 — 다만 그 결정은 판정 칸이 아니라 검사의 운용 규칙에 걸린다.

**게이트 2회차.** 회수 커밋 직전 상태에서 1회차와 같은 목록을 다시 돌렸다 — `doctor`(로컬 전용 · 선재 FAIL 1 — Antigravity 설치
판 ≠ 고정 판)를 빼면 전부 exit 0(제품 게이트 · `check-wiki` · `test-check-wiki` · K-83 `--check` · K-84 · K-99 이름 검사 자료 폴더 ·
감사 문서 · `--selftest`). 정본은 `K-99-gates.txt` 회차 2.

**다음.** 판K는 회수까지 닫혔다. 남은 것은 **사용자 관문**(`main` 병합 · 푸시)과 **보충**(Codex 둘 · 2026-11-12 08:11 KST 이후 ·
D-161 「보충」)이다. 판 큐에 `다음` 행은 없다 — 위 후보 줄을 포함해 다음 판은 소유자 결정 대기다.

**정본 포인터.** 보고 원문 `docs/reference/audits/2026-11-08-harness-on-comparison-data/K-92-independent-review.txt`(가림 3곳 —
이름 검사 토큰만) · 처분 `K-93-review-dispositions.txt` · 접근 기록 `K-72-access.txt` 회차 3 · 게이트 `K-99-gates.txt` 회차 2 · 감사
문서 §2.4 · §4.3 · §5.8 · §5.13 · §6. **영향** — 커밋 범위 `46efffc1..`(회수 커밋까지 · 가지 `dryforge/panK-recall` → `dryforge/panK`).
**불변** — 판정 칸 · K-83 산출물(바이트 동일) · 제품 디렉터리 0바이트 · 판J 감사 문서와 자료 폴더 0바이트 · 정답 키 · 배포 기본값 ·
안전 규칙 전 조항. 판 올리기 세트가 아니다(배포물 불변).

## D-163 — 판L 착수: 쪽지와 덜어내기 — ABAP 작법 규칙은 지시서 본문에 압축해 싣고(쪽지), 지식 팩의 자동 적재는 「읽어라」에서 「검색하라」로 낮춘다 (2026-11-09)

**맥락.** 판K(D-160 착수 · D-161 완료 · D-162 회수)는 「지식 폴더를 읽을 수 있는」 조건에서 모델이 실제로 한 일을 보여 줬다 —
지식 60문항에서 파일을 Read로 연 답은 Opus 6/60 · Sonnet 5/60뿐이고 나머지 다수는 Grep이 돌려준 줄 한두 개만 보고 답했는데도
모듈 칸은 13/18 → 17/18 · 14/18 → 18/18로 올랐다(감사 문서 §3.6 · §3.1). 코드 5과제는 규약 폴더를 열어 두고 한 줄 길잡이를 줬는데도
채점 규칙의 출처 두 파일(`clean-code.md` 0/10 · `clean-code-oop.md` 1/10)을 거의 열지 않았고 결과는 3/5 · 2/5(판J 2/5 · 2/5) —
L1-f 가정 기각이다(§4.3). D-160이 가정 기각에 미리 붙인 처리 ⒝ 「팩 품질 · 적재 길을 다음 판 후보로」가 판 큐 후보 줄(팩 적재
vs 덜어내기 · 소유자 결정 대기)로 섰다(D-162). 착수 전에 확인한 사실 넷: ⑴ 지식 팩은 세션을 열 때 하나도 실리지 않는다 — 스킬
호출 → 절차 → 페르소나의 `Load:` 줄이 실제 적재 경로다(1-hop). ⑵ 모듈 상담가 페르소나 14종의 `Load:` 줄은 **그 모듈 6파일 전부**
(`{spro,tcodes,bapi,tables,enhancements,workflows}.md`) + 절차 2 + `active-modules.md`를 읽으라 하고, 16종(상담가 14 + analyst ·
writer)은 `Triggered:`로 나라 · 업종 파일을 설정만 있으면 싣는다 — 판J가 잰 FI 상담 1회 페르소나 1-hop 22,957 토큰이 이것이다.
⑶ `create-program.md` 「Shared Conventions」 표(88~102줄)는 규약 파일 12 + 템플릿 2를 「Phase 4 · 6에서 읽어라」 한다 — 규약 12파일
≈ 105 KB(÷4 ≈ 26k 토큰). 판J가 잰 그 절차의 1-hop은 157,482(D-157 · L3-c)이고 규약분은 그 일부다. ⑷ 모듈 지식 파일은 전부
「이름 | 시스템 | 뜻 | 쓰임」 **표**라 검색어에 걸린 한 줄이 완결된 답이고, 작법 규약은 **설명글**이라 한 줄 검색으로는 뜻이 서지
않는다 — 판K에서 전자는 Grep으로 메워지고 후자는 안 읽혀 못 메워진 구조적 이유다.

**소유자 결정(2026-11-09).** 후보 줄의 둘 가운데 하나가 아니라 **둘을 층에 따라 나눠 쓴다** — ⓐ **작법 층(L1-f)은 적재**하되
가장 싼 꼴로: 규칙을 지시서 본문에 압축해 글자로 싣는다(이하 「쪽지」 — 모델이 파일을 열고 말고가 없다). ⓑ **지식 층(L1-a~e)은
덜어내기**: 자동 적재(`Load:` 6파일 · `Triggered:` 나라 · 업종)를 「검색하라」로 낮추고 파일은 그대로 둔다. ⓒ **리뷰어도 쪽지**
— 리뷰는 「만들기」가 아니라 「알아보기」이고 형식 규칙은 동봉 검사기가 잡으므로 원본 173줄을 매번 읽힐 이유가 없다(소유자 직감
「리뷰야말로 모델 자체 판단으로 되지 않나」를 메인이 근거 셋으로 뒷받침 — 아래). 소유자가 11-09 새벽에 낸 「과감하게 덜어내고
테스트」 의견보다 보수적이다 — **파일 삭제 0**(판J §6 ②의 재측정 전제 유지).

**결정.** 판L을 연다 — **제품을 바꾸는 판**이다(판J · 판K와 달리 제품 0바이트가 아니다 → 판 올리기 세트). 범위 셋과 측정 셋.

**A. 쪽지(작법 층).** `clean-code.md`(173줄 · 26.5 KB) · `clean-code-oop.md`(124줄) · `clean-code-procedural.md`(77줄)에서 ①
**채점에 걸렸거나 판J · K 답안이 실제로 어긴 규칙**만 고르고 ② 설명 · 예시 · 교차 링크를 빼 **규칙 문장 한 줄**로 줄인다. 쪽지 3종 =
공통 ≤ 20줄 · OOP ≤ 10줄 · 절차형 ≤ 10줄(합 ≤ 1,500 토큰 — 바이트÷4). 여기에 **집 규칙**(세상 상식이 아니라 이 제품의 약속 —
FORM 이름 `_{screen_no}` 접미어 · `LCL_DATA` + `LCL_ALV` 두 클래스 · 인클루드 `_TOP`/`_F01`/`_SEL` 분할 · 텍스트 엘리먼트 ·
`naming-conventions` 접두어 · `constant-rule`)을 ≤ 8줄로 더한다 — 이것만은 모델 자체 판단으로 알 수 없다. 사본 **4자리** —
`create-program.md` Phase 4 본문 · `modify-object.md` · `create-object.md` · `review-checklist.md` §8. 줄마다 출처 표식(원본 파일 ·
절)을 달고, **동기화 게이트** `interactive/scripts/check-conventions-note.mjs`(4사본 바이트 동일 · 출처 절 실재 · 줄 수 상한)를
제품 게이트 목록에 더한다. 원본 3파일은 **바이트 0 변경**으로 남는다 — 사람이 읽는 참고서이자 쪽지의 출처. 쪽지 밖 규칙은 「쪽지에
없는 특수 상황이면 원본 § 어디를 열어라」 한 줄의 탈출구로만 남긴다.

**B. 덜어내기(지식 층 · 적재 경로).** ① 페르소나 25종의 `Load:` 줄에서 **모듈 6파일 전부 읽기**를 「물음의 핵심어로 그 모듈 폴더를
검색해 걸린 줄만 읽어라」로 바꾼다(상담가 14 — 절차 2 · `active-modules.md`는 그대로). ② 16종의 `Triggered:`(나라 · 업종 자동
적재)를 「설정된 나라 · 업종 파일은 질문이 그 영역일 때만 검색」으로 바꾼다. ③ `create-program.md` 「Shared Conventions」 표에서
쪽지가 대신하는 7행(clean-code 3 · naming · constant · text-element · procedural-form-naming)을 빼고 `alv-rules.md`는 「ALV가 계획에
있을 때만」으로 좁힌다 — 구조 · 뼈대 · 상황 한정 7행(include-structure · oop-pattern · ecc-ddic-fallback · cloud-abap-constraints ·
템플릿 2 · alv-rules 한정)은 유지. 804줄의 「Apply shared conventions throughout」 링크 줄은 쪽지를 가리키게 고친다. ④ 파일은 **하나도
지우지 않는다** — 모듈 6×15 · 나라 17 · 업종 15 · 규약 22 전부 바이트 0.

**C. 리뷰어(ⓒ).** `review-checklist.md` §8의 「clean-code.md + 패러다임 파일 하나를 읽어라」(113 · 194줄)를 쪽지 + 「쪽지 밖이라도
네 판단으로 지적하라」 한 줄로 바꾼다. 형식 규칙은 검사기(`interactive/checker/` · 훅)가 맡는다는 문장을 §8 머리에 둔다.

**측정 ① 쪽지 효과(주 측정 · SAP 무접속).** 판K 코드 레시피(K-00 · `claude -p` · 한 과제 한 세션)에서 바꾸는 것은 **하나** — 하네스
폴더를 주지 않고(판J와 같은 맨 조건) 고정 줄에 **쪽지 본문을 글자 그대로 넣는다**(이하 「쪽지 조건」). 세 조건이 한 축에 선다 —
판J 맨(2/5 · 2/5) · 판K 폴더(3/5 · 2/5) · 판L 쪽지. 과제 C-01~C-05 글자 그대로 · 응시 Opus 5.5 · Sonnet 5.5 · 같은 검사기 번들 · 채점
A · B = Fable 두 독립 컨텍스트 → 갈린 행만 제3 판정(D-160 ① 그대로) · 과제 통과 = 검사기 오류급 0 ∧ 작법 위반 0. **선 — 모델마다:
≥ 4/5 「쪽지가 먹힌다」 · 3/5 측정 후 결정 · ≤ 2/5 「쪽지로는 부족」(→ 원본 강제 Read 또는 검사기 규칙화를 다음 판 후보로 올린다 —
이 판에서 되돌리지 않는다).** 「해친다」 = 판K보다 통과 1과제 이상 적음.

**측정 ② 적재량(기계 · 바이트÷4 · 판J D-105 ⓔ 산법).** 착수 시점 기준선을 같은 스크립트로 다시 재고(판J 값은 그때 트리 기준)
집행 뒤 재측정한다. **선:** 모듈 상담 1회(페르소나 본문 + 1-hop) ≤ 6,000(기준 22,957 · −74%) · `create-program` 1-hop의 **규약
적재분** ≥ 90% 감소(≈ 26k → ≤ 2.6k) · `create-program` 1-hop 전체 ≤ 130,000(기준 157,482 · 약 −17% — 나머지는 절차 본문 ·
하위 절차 1-hop이라 이 판 밖 · 아래 기각 ⓘ). 셋 다 넘으면 통과, 하나라도 못 미치면 그 칸을 적고 집행은 유지한다(되돌리지 않는다 —
적재량은 판정 칸이 아니라 집행 확인).

**측정 ③ 리뷰어 두 조건(SAP 무접속 · 반나절).** 판K 코드 답 10개(K-60 · 모델 2 × 과제 5)를 리뷰어 모델 Opus 5.5가 **두 조건**으로
리뷰한다 — 원본 조건(지금 §8: `clean-code.md` + 패러다임 파일 Read) · 쪽지 조건(C의 §8). 정답 = 판K 채점자 최종 위반 목록(K-60
채점 → 제3 판정). **선:** 쪽지 조건의 재현율(정답 위반 가운데 잡은 수 · 10답 합)이 원본 조건보다 **2건 이상 낮으면** 리뷰어는 원본을
되살린다(C만 되돌림 · A · B는 유지) · 그 밖은 쪽지 채택. 거짓 지적 수는 병기만. 검사기가 잡는 형식 위반은 분자 · 분모에서 뺀다.

**실사용 1회(SAP 있는 반쪽 · 이 판 밖).** 제품 경로(`/sapkit:create-program` 스킬 → 14칸 인터뷰 → 승인 → 구현 → 리뷰)로 프로그램
하나를 IDES-DEV에 실제로 만든다 — 판I · 판H · 판D의 첫 실사용이기도 하다. attended · P3 · DEV-only. **판L의 완료 조건이 아니다**
— 판L은 A · B · C + 측정 ①~③ + 판 올리기로 닫고, 실사용은 바로 다음 판(또는 판 밖 세션)으로 큐에 `다음`으로 둔다.

**모델 배정.** 메인 오케스트레이터 = **Opus 5.5**(소유자 결정 2026-11-09 — Fable 한도를 채점 · 독립 리뷰에 남긴다 · `CLAUDE.md`
「최상위 모델(Opus 계열)」 규약과 합치). 작업자 = `general-purpose`(Opus). 응시 = Opus 5.5 · Sonnet 5.5(판K와 같은 둘 · Codex 제외
— D-161 ⓢ). 채점 A · B · 제3 판정 = **Fable 서브에이전트**(판J · K 채점자 계열 유지 — 바꾸면 점수 차를 쪽지와 채점자 가운데 가를 수
없다 · D-159). 측정 ③ 리뷰어 = Opus 5.5(제품의 리뷰어 자리는 모델 고정이 없으므로 기본 모델로). 마감 = **시험을 보지 않은 Fable의
새-컨텍스트 독립 리뷰**(R-F · D-162 접근 기록 검사 규칙 그대로). 메인이 응시 모델(Opus)이므로 **판정 칸은 비응시 채점 파일에서 기계로만
옮긴다**(판J §2.7 · D-160 ⑼ 처리).

**기각한 대안.** ⓐ **모듈 6파일 강제 선적재**(「답하기 전에 다 읽어라」) — 기각. 매 호출 7~8k 토큰을 더 싣는 것이고 판J가 과하다고
한 방향(절차 1회 적재 30k 위)으로 되돌아간다. 판K에서 Grep 한 줄로 모듈 칸이 17/18 · 18/18이었다. ⓑ **작법 두 파일 강제 Read**
(「코드 쓰기 전에 `clean-code.md`를 Read하라」) — 기각. 판K가 바로 그 꼴(폴더 + 「읽어도 된다」)에서 0/10 · 1/10을 보였다 — 「읽어라」는
지시는 이행이 보장되지 않고, 쪽지는 이행할 것이 없다. ⓒ **세션 고정 적재** — 기각(D-160 ⓓ와 같은 이유 · 1.13 MB). ⓓ **지식 조회
도구 신설** — 기각. SAP 접점은 아니지만 새 표면이고, 판K가 보인 대로 Grep으로 이미 충분하다. ⓔ **쪽지 없이 전부 덜어내기** — 기각.
L1-f 구멍(알지만 어긴다)을 그대로 두는 것이고 제품이 사용자에게 주는 것은 코드다(D-160 ⓖ). ⓕ **나라 · 업종 · 규약 파일 삭제** — 기각.
판J §6 ②(나라마다 여러 문항 · 절마다 문항 · 반복 응시)가 「제거」 집행의 전제이고 아직 재지 않았다. ⓖ **리뷰어는 원본 유지** — 기각.
비용은 매번 들고 「원본을 읽은 리뷰어가 더 잡는다」는 증거가 없다 — 측정 ③이 그것을 처음 잰다. ⓗ **측정 ①을 제품 경로(스킬 호출)로**
— 기각. 14칸 인터뷰 · 승인 관문을 headless로 재현할 수 없고 절차 · 정책이 함께 실려 「차이 하나」가 깨진다(D-160 ⓑ와 같은 논리) —
제품 경로는 실사용 1회가 잰다. ⓘ **절차 본문 · 하위 절차 1-hop까지 이 판에서** — 기각. `create-program` 157k의 대부분이 거기 있어
30k 아래는 그쪽을 손봐야 닿지만, 범위가 두 배가 되고 판I가 세운 흐름(인터뷰 · 승인 · 닫힌 일곱)을 건드린다 — **다음 판 후보**로 큐에
적는다(「판M 후보 — 절차 1-hop 좁히기 · L3-c 나머지」).

**바꾸지 않는 것.** 지식 팩 파일 전부(모듈 6×15 · 나라 17 · 업종 15 · 규약 22 · 템플릿) **바이트 0** · 리뷰 체크리스트 13항 구조(§8의
참조만 바뀐다) · 14칸 인터뷰(판I 소유자 두 번 거부) · 승인 계약 · 닫힌 일곱 · 안전 규칙 전 조항 · 배포 기본값 · 엔진 · 검사기 번들 ·
판J · 판K 감사 문서와 자료 폴더 · 정답 키 · 과제 5 · 채점 규칙.

**판 올리기 세트.** `interactive/core/` 변경 → `interactive/plugin-metadata.json` **0.12.0 → 0.13.0** + `gen-plugin-manifests.mjs`
재생성 7종 + `check-links` · `check-conventions-note`(신설) + 제품 게이트 전종 exit 0. 엔진 · 검사기는 불변이라 `UPDATE-RUNBOOK` 둘은
걸리지 않는다. 설치본 갱신은 `main` 병합 뒤 두 스코프(D-154 선례).

**결과물.** 새 감사 문서 `docs/reference/audits/<집행일>-note-and-trim.md` + 같은 이름 `-data/`(판K 선례 · 응시 원자료 · 채점 · 적재량
측정 · 리뷰어 비교) · 쪽지 4사본 · 게이트 1 · 완료 D-항목 · 위키 부기 · `RUN-PLAN` 판L 완료 + 판M 후보 줄 + 실사용 `다음` 행.

**메인이 근거로 정한 것.** 리뷰어도 쪽지(ⓒ)의 근거 셋 — ① 판J · K가 보인 모자람은 「짤 때 적용하는 힘」이지 규칙 지식이 아니다(물으면
7/7); 리뷰는 알아보기다. ② 형식 규칙은 동봉 검사기가 더 빠르고 빠짐없이 잡는다 — 리뷰어는 기계가 못 보는 것(설계 · 업무 로직 · 위험한
쓰기)에 쓴다. ③ 비용은 매번 들고 이득은 미측정 → 측정 ③으로 처음 잰다. 그 밖에 메인이 정한 것 — 쪽지 줄 수 상한 · 사본 4자리와
동기화 게이트 · 측정 ①의 「차이 하나 = 쪽지」 설계 · 측정 ②의 선(−74% · 규약분 −90% · 전체 ≤ 130k) · 측정 ③의 재현율 2건 문턱 ·
실사용을 판 밖으로 두는 것 · ⓘ를 판M 후보로. 소유자가 정한 것 — 둘을 층으로 나누는 방향 · 리뷰어도 쪽지 · 메인 Opus.

**정직 유보(착수 시점).** ⑴ 쪽지 효과는 **가설**이다 — 판K는 「안 열었다」까지 봤지 「열었으면 지켰을지」는 못 봤다. 1회 응시 · 모델 2 ·
과제 5라 한 과제가 칸을 가른다. ⑵ 쪽지 조건은 제품 경로가 아니다(판K와 같은 대리 조건) — 절차 · 정책 · MCP가 함께 실린 실제 세션의
효과는 실사용 1회가 처음 본다. ⑶ 측정 ③의 정답은 판K 채점자(Fable) 판정이다 — 같은 계열의 체계적 편향은 이 설계로 잡히지 않는다
(D-162 ⑿). ⑷ 토큰은 바이트÷4 근사(D-105 ⓔ)이고 판J 기준선은 그때 트리 값이라 착수 시점에 다시 잰다. ⑸ `create-program` 1-hop은 이
판에서 약 17%만 준다 — 「5분의 1」은 상담 1회에만 해당하고, 30k 아래는 판M의 몫이다. ⑹ 메인이 응시 모델(Opus 5.5)이다 — 판정 칸은
기계 전사뿐. ⑺ 나라 · 업종 자동 적재를 끊는 근거는 판J 16/16 · 7/7(나라당 1문항 · 1회)뿐이다 — 품질 영향은 실사용에서 본다. ⑻ 쪽지
4사본의 이중 관리 — 게이트가 바이트 동일을 강제하지만 원본 3파일이 바뀔 때 쪽지를 따라 고치는 것은 사람 몫이다(게이트는 출처 절의
실재만 본다). ⑼ Codex는 이 판에서도 제외(D-161 ⓢ · 11-12 이후 보충은 판K 몫). ⑽ 측정 ②의 「되돌리지 않는다」는 적재량이 판정 칸이
아니기 때문이지 결과를 무시해서가 아니다 — 못 미친 칸은 완료 D-항목에 적는다.

**참조.** D-105 ⓔ(토큰 산법) · D-149 ~ D-151(판I — 14칸 · 승인 · 닫힌 일곱) · D-153 · D-154(판 올리기 세트 선례) · D-157(L1-f ·
L3-c 처방) · D-159(채점자 불변 · 모델 배정 골격) · D-160 ⓑ ⓓ ⓖ ⑼ · D-161 ⓢ · D-162 ⒝ ⑿ · 판J 감사 문서 §4.3 · §6 ② · ④ · 판K 감사
문서 §1.4 · §3.6 · §4.3 · §5.1 · 자료 K-00 · K-60. 판 큐 정본은 `docs/RUN-PLAN.md` 판L 행.

## D-164 — 판L 착수 보정: ready 단계에서 D-163을 다섯 군데 고치고, 측정 선 둘을 맞출 수 있는 꼴로 다시 박는다 (2026-11-09)

**맥락.** D-163(판L 착수)을 쓴 뒤 `/dryforge:ready`로 실행 계약을 세우는 동안 세 갈래 점검이 있었다 — 소유자 질문 4개 · 대화를 본
독립 점검자의 「추측으로 정한 것」 감사 · 대화를 보지 않은 독립 점검자의 「이 문서만으로 실행되는가」 감사(차단 7 → 재검 차단 2 →
수정). 그 결과 D-163의 일부가 바뀌었다. D-163은 append-only라 고치지 않고 여기 적는다. 집행일 = **2026-11-09**(자료 폴더
`docs/reference/audits/2026-11-09-note-and-trim-data/` · 감사 문서 `2026-11-09-note-and-trim.md`).

**소유자 결정(ready 단계).**
- ⓐ **쪽지 재료** — D-163 A ①「채점에 걸렸거나 판J · K 답안이 실제로 어긴 규칙만」 → **리뷰 점검표(`review-checklist.md` §8)
  33줄을 뼈대로, 원본 3파일의 `## ` 장 가운데 뼈대에 대응 줄이 없는 장만 한 줄씩 보충 · 채점표를 보지 않고 만든다.** D-163의 고르는
  법은 측정 대상(채점 규칙)으로 처치를 고르는 순환이라 「답안지 보고 치는 시험」이 된다. 같은 이유로 쪽지는 **채점표를 본 적 없는
  새 컨텍스트 작업자**가 쓰고, 메인(판J · K 채점을 봤다)은 내용에 손대지 않는다.
- ⓑ **쪽지 범위 확장** — 집 규칙(≤ 8줄 · naming · constant · text-element · procedural-form-naming · include-structure ·
  oop-pattern) + ABAP 릴리스 제한 1~2줄 + 함수모듈 서명 2줄.
- ⓒ **analyze-code는 원본 유지** — 사용자가 직접 부르는 깊은 점검이므로 clean-code 원본을 계속 읽는다.
- ⓓ **쪽지 효과가 없어도(≤ 2/5) 쪽지는 제품에 그대로 둔다** — 원본을 읽히던 방식도 판K에서 효과가 없었으므로 되돌리면 더 무거운
  쪽으로 돌아갈 뿐이다. 결과를 기록하고 다음 판 후보(검사기 규칙화 · 원본 강제 적재)를 올린다.

**메인 결정(근거 동봉 · 판 실행 규약).**
- ⓔ **쪽지 크기 상한** — D-163 「쪽지 합 ≤ 1,500 토큰」 → **≤ 70줄 · ≤ 10,240바이트(≈ 2.5k 토큰) · 조정 가능.** 뼈대 33줄만 4.3 KB다.
- ⓕ **쪽지 자리 추가** — 코드 작성 · 리뷰 역할 문서 5종(`sap-executor` · `sap-qa-tester` · `sap-debugger` · `sap-code-reviewer` ·
  `sap-critic`)의 `Load: clean-code`(+ 패러다임)도 쪽지로. 여기서 원본을 계속 실으면 쪽지가 대신하는 뜻이 없다. 그 결과 리뷰어 역할을
  거치는 analyze-code도 따라 바뀌므로(독립 점검이 찾았다), ⓒ를 지키려고 analyze-code 규칙 표에 원본을 **직접** 넣는다.
  `abap-release-reference` · `function-module-rule` 원본 Load는 그대로(쪽지는 요점, 원본은 릴리스별 행렬).
- ⓖ **`modify-object`에도 쪽지**(≈ 2.5k 토큰 증가 — 「최소 강도」 절차에 비용이 붙는다) · 코드 아닌 객체에는 미적용 명시.
  고칠 때도 규칙대로 고치게 하는 것이 이 판의 목적이다.
- ⓗ **덜어내기 범위** — D-163 B 「`Load:` 줄」 → **상담가 본문의 파일 지시 전부**(`Load:` · 「Read `…/tcodes.md` — reference in full」 ·
  「See `…`」 목록 · 「Common …」 목록 · 「MUST go through `../knowledge/industry|country/…`」)를 폴더 단위 검색 문장으로. `Load:`만 바꾸면
  본문 지시가 같은 파일을 다시 싣는다(독립 점검 차단 ①). Basis 상담가의 `modules/common/*.md` 통째 적재도 같은 대상. 예외 —
  `sap-analyst`의 「관할 나라 MANDATORY」.
- ⓘ **`create-program` 353 · 376줄**(naming · 「MANDATORY before writing: open and read …」)도 쪽지로 바꾼다(차단 ②). `review-checklist`
  113줄 색인 행도 §8의 적재 지시이므로 고친다(차단 ③). 214줄 템플릿 대조 항목은 남긴다 — 규약이 아니고
  `check-runtime-path-rename.mjs`의 안전 앵커 `zsapkit_oop_ex`가 이 파일에 요구된다.
- ⓙ **리뷰 점검표의 검사기 문장** — 「검사기 결과가 있으면 받아들이고 중복 지적하지 않는다 · 돌지 않았으면 리뷰어가 직접 본다」.
  D-163 C의 「형식 규칙은 동봉 검사기가 잡으므로」는 기본 설치(훅 꺼짐 · 절차 단계 선택)에서 참이 아니다.
- ⓚ **동기화 게이트 신설** `check-conventions-note.mjs` + 음성시험 — 정본 ↔ 사본 4곳 바이트 동일 · 규칙 줄 출처 표식 · 출처 장 실재 ·
  크기 상한 · `--canonical-only`(작성자용). 같은 글자가 다섯 곳에 있으면 갈라져도 조용하다.
- ⓛ **쪽지 동결** — E-1 첫 응시 뒤 정본 본문이 한 글자라도 바뀌면 E-1 전량 재응시.

**측정 보정.**
- ⓜ **E-1 채점자 표류 검사** — 판K 코드 답 10개를 표시 없이 섞어 재채점, 판L **최종** 과제 통과 판정이 판K 최종과 2행 이상 다르면
  E-1 전 칸 「측정 후 결정」(D-160 선례). **E-1 채점과 E-3 매칭은 서로 다른 Fable 컨텍스트** — E-3의 정답(판K 최종 위반)을 본 채점자는
  표류 검사에서 독립이 아니다(차단 ⑤).
- ⓝ **E-2 선 교체** — D-163 「상담 ≤ 6,000 · 규약분 ≥ 90% 감소 · create-program 전체 ≤ 130,000」 → **상담 적재 ≤ 6,000(판J 정의 그대로
  — 역할 문서 본문 제외 · ask-consultant 1-hop과 겹친 파일 제외 · 변경 전 대조값 22,957) · 쪽지가 대신하는 7파일이 create-program
  1-hop에서 모두 빠짐 · 전체가 변경 전보다 작음 · 규약분 감소율은 병기만.** 사유: 판J 「환산」은 376줄을 선택군으로 세어 naming 등
  4파일이 변경 전부터 0이고, 변경 후에도 `alv-rules`(≈ 11 KB)가 그 대표로 남는다. 여기에 쪽지 상한을 더하면 감소율은 쪽지 크기로
  66~70% 안팎에서 정해진다 — 퍼센트 선은 덜어내기를 재지 못하고 쪽지를 줄이라는 압력만 된다(재검 차단). E-2는 판정 칸이 아니라
  집행 확인이며 못 미쳐도 되돌리지 않는다(D-163 그대로).
- ⓞ **E-3 계약** — 리뷰어에게 채점용 `general_rules`를 주지 않는다(실제 리뷰어도 모른다) · 패러다임 · 릴리스는 두 조건 같은 문장 ·
  원본 조건은 옛 §8 상대 링크가 풀리는 폴더 배치 + `--tools "Read"` · 매칭 = **같은 규칙 + 같은 자리(± 3줄 또는 같은 문장 인용)** ·
  검사기 제외 집합은 판K 오류급 합 0이라 비어 있음(T10 재확인) · **복귀 시 §8과 리뷰 역할 문서 2종을 함께** 되돌린다(D-163은 §8만).

**바뀌지 않은 것.** D-163의 범위 셋(쪽지 · 덜어내기 · 리뷰어 쪽지) · 파일 삭제 0 · E-1 선(≥ 4/5 먹힌다 · 3/5 측정 후 결정 · ≤ 2/5
부족 · 판K보다 1과제 이상 적으면 「해친다」 병기) · E-3 선(쪽지 재현율이 2건 이상 낮으면 복귀) · 응시 모델 Opus · Sonnet · 채점 Fable ·
Fable 한도 시 대기(대체 금지 · D-159) · Codex 제외(D-161 ⓢ) · 실사용 1회는 판 밖 · 판 올리기 0.13.0 세트.

**정직 유보.** ⑴ ⓔ 상한 10,240바이트는 뼈대 크기에서 어림한 값이다 — 작성자가 장 보충으로 넘치면 줄을 압축하되 장을 빼지는
않는다(빼야 하면 L-10에 사유). ⑵ ⓕ로 리뷰어가 원본을 잃는 비용은 E-3이 잰다 — 정답이 10건 안팎이라 2건 문턱의 분해능은 거칠다.
⑶ ⓗ의 폴더 검색 문장이 실제로 검색을 일으키는지는 이 판이 재지 않는다(판K는 Grep 사용을 관찰했지만 그때 문장은 「읽어도 된다」였다).
⑷ 메인이 D-163을 쓸 때 판J · K 채점 규칙을 이미 봤다 — 쪽지 작성자 격리는 이 오염을 막는 장치이고, 금독 목록 준수는 작성자의 읽은
파일 목록으로만 확인한다.

## D-165 — 판L 완료: 쪽지는 두 모델에서 먹혔고, 리뷰어 쪽지는 채택, 덜어내기는 세 선을 지났다 (2026-11-09)

**맥락.** D-163(착수) · D-164(보정)대로 쪽지 · 덜어내기 · 리뷰어 쪽지를 제품에 집행하고(플러그인 0.13.0) 세 측정을 돌렸다. 정본 =
감사 문서 `docs/reference/audits/2026-11-09-note-and-trim.md` + 같은 이름 `-data/`(판정 칸은 `L-83-aggregate.mjs`가 채점 CSV에서
기계로 옮겼다 · `--check` exit 0).

**결과와 선 판정(선은 D-164 그대로 · 결과를 본 뒤 옮긴 선 없음).**
- ⓐ **E-1 쪽지 효과** — Opus **5/5** · Sonnet **4/5**(판K 3/5 · 2/5 · 판J 2/5 · 2/5) → 두 모델 모두 **「쪽지가 먹힌다」** · 「해친다」 없음.
  표류 검사 판K 최종과 다른 행 **0/10**(A 1 · B 0) → 선 판정 유지. 채점자 A · B · 제3의 쪽지 조건 통과 판정은 10행 전부 같다(갈린 4행 중
  쪽지 행 1 · 둘 다 불통과). 남은 위반 = Sonnet C-01 규칙 5(AUTHORITY-CHECK가 읽은 뒤 행별 필터). 검사기 오류급 0/10.
- ⓑ **E-2 적재량** — 상담 적재 22,957 → **2,290 토큰**(≤ 6,000 통과) · 쪽지가 대신하는 7파일 `create-program` 1-hop **0파일**(통과) ·
  전체 618,534 → **584,591 B**(−5.5% · 통과) · 규약분 −66.5%(병기). 못 미친 칸 없음.
- ⓒ **E-3 리뷰어 두 조건** — 판K 확정 위반 9건 중 원본 **4** · 쪽지 **6** → 차이 −2 → **채택**(복귀 없음). 매칭자 A = B 38줄 전부 일치 →
  제3 판정 0. 정답 밖 지적 원본 69 · 쪽지 145(병기). 쪽지 조건 놓침 3건은 두 매칭자 모두 「같은 규칙 · 자리 창 밖」 정답의심(판정 불변).

**처분.** 쪽지 · 덜어내기 · 리뷰어 쪽지 전부 제품에 유지. 되돌린 것 0. 지식 · 규약 · 템플릿 파일 바이트 0(쪽지 정본 신설만) · 파일 삭제 0.

**go 단계에서 메인이 정한 것(판 실행 규약).**
- ⓓ **E-3 원본 조건에 `--add-dir <작업 폴더>`를 더했다** — 사양대로의 시험 실행에서 헤드리스 권한이 cwd 밖 Read를 거절해 원본 조건이 파일을
  하나도 못 열었다(「원본을 읽는 리뷰어」가 성립하지 않는다). 기각: 사양 글자대로 돌리기(조건이 설계 의도를 잃는다) · `--allowedTools Read`
  (폴더 경계가 없다). 템플릿 2파일은 사본에 넣지 않았다(사양 = 규약 5파일 · 쪽지 조건도 못 읽어 대칭).
- ⓔ **E-3 제3 판정 컨텍스트를 띄우지 않았다** — A · B가 갈린 줄이 0이라 지시문(L-66 §6)대로 L-81은 머리 줄만 둔다. 기계 대조 기록.
- ⓕ **이름 검사 L-99 = 판K K-99 복사 + SID 꼴 예외 9개**(모델 답 · 리뷰 응답 · 계측기 속 ABAP 낱말 · 변수) — 모델 응답 원문은 고치지 않는다.
- ⓖ **덜어내지 않은 자리를 다음 판 후보로** — `review-checklist` §2 · §3 · §4 · §7의 집 규칙 원본 적재 · `create-object` 이름 규칙 링크.
  이 판의 범위(§8)를 넓히지 않았다.

**정직 유보.** ⑴ 표본 = 과제 5 · 모델 2 · 1회. ⑵ 쪽지는 채점 규칙과 같은 규약의 압축이다 — 「규칙을 보여 주면 지킨다」이지 일반 품질
향상의 증거가 아니다. ⑶ 제3 판정이 4행 모두 B 쪽(쪽지 칸 영향 없음 · 근거 L-80). ⑷ E-3 가림은 부분적(표지는 가렸으나 쓰는 버릇이 남음).
⑸ E-3 정답 9건 · 쪽지 리뷰어 지적 수 2배 — 분해능이 거칠고 정확도는 재지 않았다. ⑹ 사양의 고정 줄 출처 표기 오류(판J `60-run-code.ps1`이
맞다 · 글자 sha 동일). ⑺ 검색 문장이 실제 검색을 일으키는지는 재지 않았다(D-164 ⑶ 그대로). ⑻ 오케스트레이터 = 응시 모델(채점 0).

**다음.** 실사용 1회(판 큐 `다음`) · 판M 후보(절차 1-hop 좁히기 — 전체 −5.5%) · 리뷰 점검표 나머지 덜어내기 · (선택) AUTHORITY-CHECK 순서
검사기 규칙화. 마감 독립 리뷰와 회수는 D-166.
## D-166 — 판L 회수: 마감 독립 리뷰 R-PASS, 권고 3 전부 채택, 기록 둘을 유보로 올린다 (2026-11-09)

**맥락.** D-165 뒤 시험을 보지 않은 Fable 새 컨텍스트(read-only)가 `dryforge/panL`(`1be1c379`) 대 `main`을 사양 · 기계 반입 · 측정 타당성 ·
안전 · 제품 문서 · 문서 계약 여섯 영역으로 봤다. **R-PASS · 차단 0 · 권고 3 · 기록 8.** 집계 `--check` · 동기화 게이트 · 음성시험 35/35 ·
링크 · 경로 · 매니페스트 · 줄 수 · 위키 · 이름 검사 · 삭제 0 · `interactive/` 측정 뒤 무변경을 리뷰어가 직접 다시 돌렸다(전부 exit 0).
처분 전문 = `docs/reference/audits/2026-11-09-note-and-trim-data/L-93-review-dispositions.txt`.

- ⓐ **권고 3 채택** — 판 큐 설명 칸의 「쪽지 3종」을 최종 꼴(1파일 5묶음 · D-164 ⓔ)로 · 감사 §5 ⑹ 템플릿 Read 실패 수에 범위(본 측정 6 · 시험 1)와
  「원본 조건에 불리한 방향」 · 리뷰 중 `--check`가 다시 쓴 `L-65-check.txt`(내용 차 0)를 커밋본으로 되돌림.
- ⓑ **기록 → 유보** — `sap-critic:64` · `sap-planner:65`의 나라 파일 Load를 남긴 것은 사양 C가 이름 댄 `sap-analyst` 예외와 같은 종류의 관할
  규칙으로 본 메인 결정이다(감사 §5 ⑾).
- ⓒ **기록 → 유보** — 채점자 · 매칭자 독립의 증거는 각자의 읽은 파일 보고뿐이다. 판K의 접근 기록 기계 검사에 해당하는 것은 이 판에서
  돌리지 않았고 사후에 만들어 붙이지 않는다(감사 §5 ⒀). E-3 느슨한 해석 계수가 매칭자 A 메모만 읽는 점도 같은 자리에 적었다(이번 A = B · 영향 0).
- ⓓ **판 밖 보고** — `HANDOFF.md`에 원래 있던 DEV 호스트 주소 · SAP 사용자 id(판L diff 밖 · `main` 선재)는 소유자에게 알리고 이 판에서 고치지 않는다.

**판정 · 처분 불변.** D-165의 E-1 · E-2 · E-3 칸과 처분(전부 유지 · 복귀 0)은 그대로다. 남은 것은 사용자 관문(`main` 병합 · 푸시 · 설치본 0.13.0).

## D-167 — 실사용 결함 ① 수리(판 밖 집행): SAP 쪽 준비물 설치 입구를 setup 7단계로 되살리고, `create-program` 0단계에 탐침을 둔다 (2026-11-11)

**맥락.** 첫 제품 경로 실사용(기록 `docs/reference/audits/2026-11-11-first-real-use.md` §3 ①)에서 IDES에 준비물이 없었다.
없던 것은 공용 ALV 클래스 `ZCL_SAPKIT_CM_*`와 `ZSAPKIT_ADT_UTILS`이고, 그래서 설계를 SALV · 텍스트 수기 입력으로 낮췄다.

뿌리는 이식이 남긴 고아다.
- 원본 마법사의 설치 단계(9단계)가 `install-sap-assets.md`로 떨어져 나갔다.
- 그 뒤로 **어떤 스킬 · 절차도 그 문서를 부르지 않았다.**
- setup 자가 점검의 준비물 층(Layer 4)은 setup이 비밀번호를 비운 채 끝나므로 늘 SKIP이었다.

소유자가 「고쳐줘」로 착수를 정했다. 판 큐 밖이고, D-152와 같은 판 밖 집행 자격이다.

**결정.**
- ⓐ **setup 7단계 「SAP-Side Helper Objects」를 신설한다.**
  - 조건: 실접속(6단계 Layer 1 · 2 PASS)일 때만 돈다. 6단계 결과를 재사용하고 다시 재지 않는다.
  - 등급: QA/PRD에서는 설치를 권하지 않는다(이송으로 온다).
  - 도구 표면: 설치는 `READY_DEVELOPMENT`(**변경 허용** 표면)에서만 된다. 읽기 전용 표면이면 「변경 허용으로 바꾸고 6 · 7단계 다시」 / 「나중에」를 묻는다.
  - 묻는 것은 한 번, 선택지 셋: 지금 설치(권장) / ALV 클래스만 / 나중에.
  - 사람 손일은 처음에 밝힌다: SE37 원격 호출 표시(ECC는 DDIC 다리 FM 8개 포함) · odata 통로의 SEGW 껍데기와 서비스 등록 · zrfc 처리기 미동봉.
  - 예이면 `install-sap-assets`를 그 문서의 0단계부터 돈다.
- ⓑ **`create-program` 0단계 4번 — 탐침 둘.**
  - 탐침: `SearchObject(ZCL_SAPKIT_CM_ALV)` 그리고 `GetTextElement(RSPARAM)`. 뒤의 것은 도구 목록에 있을 때만 쓰고, 없으면 `not-checked`로 적는다.
  - 비면 「먼저 설치(권장) / 없이 진행」을 묻는다. DEV이면서 변경 도구가 있을 때만 묻는다.
  - 설치는 이 파이프라인의 쓰기가 아니라 **별도 attended 절차**다. Track A 정렬 절에 그 한 줄을 넣었다. 파이프라인은 승인 관문 전 SAP 쓰기 0을 그대로 지킨다.
  - 설치 뒤에도 사람 손일이 남아 실패하는 부분은 다시 묻지 않고 「없이 진행」으로 간다.
  - 없이 가면 인터뷰 권장안을 거른다: ALV 클래스가 없으면 절차형, 통로가 없으면 Full 대신 SALV. abapGit 길은 화면 · 텍스트를 ZIP으로 싣는다.
- ⓒ troubleshooting Layer 4 처방과 `create-object` SKIPPED 규칙이 이 입구를 가리킨다.
- ⓓ setup 설명문(절차 · 스킬 래퍼 동일 문구)에 설치를 넣었다. 플러그인은 **0.13.1** — 배포물을 바꾸면 판 올리기가 한 세트다.

**기각한 대안.**
- ① **`install-sap-assets` 전용 스킬 신설.** 입구로는 가장 곧다. 그러나 스킬 수(계수 정본 · 3사 어댑터 · 세션 고정 토큰)가 늘고, 사용자가 그 이름을 알아야 부를 수 있다.
  설치가 실제로 필요한 순간은 「처음 연결했을 때」와 「만들다가 막혔을 때」 둘이고, 그 두 자리가 setup과 `create-program`이다.
- ② **`create-program` 안에서 파이프라인 단계로 설치.** 「승인 관문 전 SAP 쓰기 0」을 깬다. 그래서 별도 절차와 명시적 예로 분리했다.
- ③ **setup 2단계(접속 정보)에서 설치.** 그 시점에는 비밀번호가 비어 있어 연결이 없다. 그래서 연결 확인 뒤인 마지막 단계에 둔다.

**독립 리뷰(새 맥락 · read-only · 2회).**
- 1차 **FAIL — 차단 1.** 권장 기본값인 읽기 전용 표면에서는 설치 도구도 `GetTextElement`도 실리지 않는다(엔진 `exposition` · 도구 `sets: ['high']`).
  이를 고치고 권고 8건(탐침 과장 · 설치 뒤 재확인 · 손일 명시 · 정책 한 줄 · 어휘 · `not-checked` · 권장 이유 · 재시작)을 전부 반영했다.
- 2차 **PASS.** 권고 4건(6 · 7단계 재실행 · 권장 이유의 근거 · QA/PRD 안내 분리 · 두 갈래 선택지의 권장 표시)도 반영했다.
- 리뷰어가 `check-links`와 `gen-plugin-manifests --check`를 직접 돌렸다(exit 0).

**정직 유보.**
- ⑴ **SAP 실기 0.** 7단계와 0단계 탐침은 실제 시스템에서 돈 적이 없다.
  `GetTextElement`가 통로 부재 때 오류를 낸다는 것은 **코드 대조**(`rfcChannel.ts`)이고, 통로가 있을 때 비지 않은 결과를 준다는 것은 troubleshooting §3 검증 문구에서 이어받았다.
- ⑵ 탐침은 텍스트풀 FM만 지난다. 화면 · GUI 상태가 쓰는 디스패처 FM만 원격 호출 표시가 빠진 경우는 0단계가 못 잡고, 4단계 SKIPPED로 드러난다.
- ⑶ setup을 다시 부르지 않는 사용자의 빈자리는 `create-program` 0단계가 받는다. `create-object` · `modify-object`는 여전히 SKIPPED 처리와 안내만 한다.
- ⑷ 통로 준비(기본 odata의 SEGW · 서비스 등록)는 여전히 사람 몫이다. 이번 수리는 **입구**를 만든 것이지 그 손일을 줄인 것이 아니다.
- ⑸ **선재 관측(범위 밖).** 7단계 조건이 기대는 troubleshooting Layer 2에 `GetTableContents(T000)`가 들어 있다. 행 데이터 읽기이므로 P2 건별 승인 대상이다(소유자 머신은 D-043 하한). 이번에 고치지 않았다.
- ⑹ 실사용 결함 ②~⑦은 이번 범위 밖이다(기록 §4). 설치본은 푸시 · 업데이트 전까지 0.13.0이다.

## D-168 — 생성 프로그램은 미리 깔린 공용 클래스에 기대지 않는다: OOP 표본을 표준 SAP 클래스만으로 다시 쓰고, D-167의 ALV 부분을 걷어낸다 (2026-11-11)

**맥락.** D-167 직후 소유자가 두 가지를 짚었다.
- 「setup할 때 MCP를 연결 못 하는 경우가 대부분」 — D-167의 설치 입구는 연결된 소수만 덮는다.
- 「꼭 저 클래스가 있어야 돼?」 — 묻는 대상은 설치 입구가 아니라 **설치해야 할 것 자체**였다.

OOP 표본(`templates/oop-sample/`)의 `LCL_ALV`는 플러그인 소유 공용 클래스 `ZCL_SAPKIT_CM_ALV`를 상속했고, 이벤트 다리도 `ZCL_SAPKIT_CM_OALV` · `ZCL_SAPKIT_CM_OTREE`를 이름으로 가리켰다.
그래서 표본을 따른 생성 프로그램은 그 7개 객체가 없는 시스템에서 활성화되지 않는다. 연결이 안 되는 대다수 사용자는 abapGit ZIP으로 넣는데, 그 길에는 설치 수단이 아예 없다.
소유자 지시(원문): 「그냥 템플릿형대로 그 프로그램에만해당하는 혹은 네이밍에 맞는걸 만들어줘야할거같은데」.

**결정.**
- ⓐ **OOP 표본을 표준 클래스만으로 다시 쓴다.**
  - `LCL_ALV`는 `FINAL` 단독 클래스다. `CL_GUI_DOCKING_CONTAINER` · `CL_GUI_SPLITTER_CONTAINER` · `CL_GUI_ALV_GRID` · `CL_GUI_ALV_TREE`를 직접 세운다.
  - PBO 모듈은 `SHOW_0100` / `SHOW_0200` 한 줄 호출이다. 첫 회차에만 세우고, 이후는 새로고침한다.
  - 필드 카탈로그는 SALV 공장으로 행 유형에서 읽는다(구 `ZCL_SAPKIT_CM_ALV->get_fieldcat`와 같은 수).
  - 업무 동작은 그대로다: EBELN 핫스폿 → ME23N · MENGE 편집과 0 검사 · 구매오더별 트리 묶음 · 링크 클릭 · 노드 더블클릭 메시지 · REFRESH.
- ⓑ **이벤트 배선은 `e` 인클루드가 `INITIALIZATION`에서 `FOR ALL INSTANCES`로 등록한다.**
  - 이유: 소스 순서상 `a`가 `e`보다 앞이라 `LCL_ALV`는 `LCL_EVENT_*`를 부를 수 없다(`DEFINITION DEFERRED`는 형 참조만 허용).
  - 대가: 같은 내부 세션의 다른 그리드 · 트리 이벤트도 들어온다. 그래서 `LCL_ALV`가 송신자를 대조해 자기가 세운 컨트롤만 처리한다.
  - 인클루드 구성(`t/s/c/a/e/o/i/f/_tst`)과 `e` 규약(include-structure.md)은 바뀌지 않는다.
- ⓒ **공용 클래스는 요청이 있을 때만 쓴다.**
  - 여러 프로그램이 같은 ALV 논리를 재사용하려 할 때만 전역 클래스를 만든다. 이름은 명명 규약(`ZCL_{MODULE}_{PURPOSE}`)을 따르고, 프로그램의 객체 목록에 넣어 함께 만들고 함께 보낸다.
  - 스펙이 만들지 않고 대상 시스템에 있다고 알려지지도 않은 전역 클래스는 참조하지 않는다(`oop-pattern.md` § ALV Requirement · 작법 쪽지 줄 정본 + 사본 4).
- ⓓ **구 핸들러 세트(`install-sap-assets` 번들 3)는 「선택 — 요청 시」로 내린다.**
  - 소스는 남긴다. 2026-11-11 이전에 그것에 맞춰 생성된 프로그램이 있을 수 있다.
  - troubleshooting Layer 4: 부재는 FAIL도 WARN도 아니다.
- ⓔ **D-167의 ALV 부분은 이 결정이 대체한다.**
  - setup 7단계에서 ALV 행과 「ALV 클래스만」 선택지를 걷어냈다. 7단계는 RFC 통로(화면 · GUI 상태 · 텍스트를 MCP로 쓰는 길) 하나만 다룬다.
  - 7단계 머리에 「연결이 없으면 설치할 것이 없다」를 밝힌다.
  - `create-program` 0단계 4번에서 ALV 클래스 탐침과 「없으면 절차형 권장」 거르기를 걷어냈다. 기록 필드는 `rfc_route` 하나다.
  - D-167의 나머지(입구 위치 · 도구 표면 조건 · Track A 한 줄 · 손일 명시)는 그대로 유효하다.
- ⓕ 플러그인 버전은 **0.13.1을 유지**한다. D-167과 같은 미푸시 묶음이라, 설치본 0.13.0 대비 한 번에 나간다.

**기각한 대안.**
- ① **공용 클래스 7종을 abapGit ZIP에 함께 싣기.** 연결 없이도 들어가기는 한다. 그러나 프로그램마다 같은 7개가 따라간다. 다른 판의 세트가 이미 있는 시스템에서는 덮어쓰기 충돌이 난다. 사용자 패키지에 플러그인 이름(`ZCL_SAPKIT_*`) 객체가 흩어진다. 그리고 소유자 지시(「그 프로그램에만 해당하는」)와 반대다.
- ② **OOP ALV 권장을 내리고 절차형 · SALV만 권장하기.** 문제를 피할 뿐이다. 표본의 의존은 남고, OOP를 고른 사용자는 여전히 활성화에서 막힌다.
- ③ **`LCL_ALV` 안에 `FOR EVENT` 인스턴스 메서드를 두고 `SET HANDLER ... FOR mo_grid`로 등록하기.** 가장 짧다. 그러나 `e` 인클루드 규약(include-structure.md · 리뷰 점검표 구조 대조 · 표본 9 인클루드)을 같이 바꿔야 해 파급이 크다. ⓑ는 규약을 그대로 둔다.
- ④ **구 핸들러 세트 삭제.** 이미 그것에 맞춰 생성된 프로그램의 복구 길이 사라진다.

**검증.**
- 오프라인 검사기(동봉 번들): 표본 디렉터리 `check` 결함 0, 바꾼 인클루드 5개 `lint` · `parse` 0.
- **SAP 컴파일(저장 없음).** 인클루드 전부를 한 소스로 합쳐 IDES에서 `CheckSyntax(program, ZMMR10, source_code=…)`를 돌렸다. 이 검사는 저장하지 않고 제자리에서 컴파일한다. 결과는 `clean` · 오류 0 · 경고 0이다.
  - 음성 대조: 틀린 파라미터 이름을 넣은 소스는 그 줄을 정확히 짚어 오류를 냈다. 그러니 앞의 `clean`은 보낸 소스를 컴파일한 결과다.
  - SAP 쓰기는 0이다. `ZMMR10`은 판정을 담는 그릇으로만 썼고 바뀌지 않았다.
- 제품 게이트: check-links · gen-plugin-manifests --check · check-conventions-note · check-runtime-path-rename · smoke-mcp 통과.

**독립 리뷰(새 맥락 · read-only).** **PASS — 차단 0 · 권고 8.**
  - 리뷰어가 표준 클래스 소스를 P1로 직접 읽어 확인한 것:
    - 트리 출력 표는 첫 표시 때 참조로 잡히므로 비어 있어야 한다. 구 표본은 채워진 `mt_header`를 넘기던 잠재 결함이었다.
    - 트리 기본 등록 이벤트와 겹침이 없다. 편집 이벤트 등록은 첫 표시 전에 해도 된다.
    - SALV 카탈로그는 표 유형 성분(`CELLSTYL` · `CELLSCOL`)을 건너뛴다.
    - 구 이벤트 클래스는 중계만 했고, 잃은 동작은 없다.
    - `interactive/` 전역에 공용 클래스를 요구하거나 재사용하라는 문장이 남아 있지 않다.
  - 권고 8건은 전부 반영했다:
    - 구 기본값 되살림: 트리 도구 모음 끔 · 레이아웃 변형 저장. 그리드와 트리는 `HANDLE`로 갈랐는데, 구 세트는 보고서 이름 하나로 둘이 섞였다.
    - 트리 행을 `LCL_DATA`가 만든 `mt_header`에서 가져온다. 그래서 그 속성이 다시 쓰인다.
    - `oop-pattern.md`의 `CONSTRUCTOR` 언급, 0단계의 「reads」 복수형, troubleshooting 예시 출력과 CTS 안내문의 「선택」 표기를 고쳤다.
    - 아래 정직 유보의 틀린 문장(트리 HTML 머리말) 하나를 지웠다. 구 세트도 머리말을 끄는 것이 기본이었다.
    - `setup.md` 끝 줄바꿈을 복원했다.
  - 반영 뒤 같은 방식으로 SAP 컴파일을 다시 했다: `clean` · 0 · 0.

**정직 유보.**
- ⑴ **실행은 0이다.** IDES에 이 표본의 화면 0100/0200 · GUI 상태가 없어 돌려 보지 않았다. 컨트롤 생애(첫 회차 세우기 · 이후 새로고침)와 이벤트 도달은 코드 판단이다.
- ⑵ `FOR ALL INSTANCES`는 같은 내부 세션에서 부른 함수 모듈의 ALV 이벤트도 받는다. 송신자 대조로 무시하지만, 정적 처리기가 불리는 비용은 남는다.
- ⑶ 실사용 1회 산물 `ZMMR10`은 SALV 설계라 이 변경과 무관하다.
- ⑷ 구 핸들러 세트 소스는 그대로 동봉한다. 자산 계수 변화는 없다.

## D-169 — 실사용 결함 ② 수리(판 밖 집행): `RunUnitTest`가 실행 프로그램을 컨테이너로 고르고, 시험 클래스 0건 실행을 성공으로 내지 않는다 · 엔진 1.5.1 (2026-11-11)

**맥락.** 첫 `create-program` 실사용(감사 기록 `audits/2026-11-11-first-real-use.md` §3 ②)에서 `RunUnitTest(ZMMR10 / LTCL_HELPER)`가 `success: true`와 `run_id`를 냈다. 그런데 결과는 빈 `<aunit:runResult/>`였다.
- 원인(코드 대조): 엔진이 실행 설정 전문의 주소를 언제나 `/sap/bc/adt/oo/classes/<name>`으로 만든다. 프로그램의 시험 인클루드(`{PROG}_tst`)에 든 로컬 시험 클래스는 고를 길이 없었다.
- SAP은 없는 클래스 주소를 오류 없이 받고 빈 결과로 끝냈다. 엔진은 뿌리가 `runResult`이기만 하면 성공을 냈다.
- 그래서 `ZMMR10`의 시험 5개는 만들어지고 활성됐지만 기계로 돈 적이 없다(검증 기록 `unit_test: SKIPPED`).
소유자 지시(원문): 「2부터하고 끝까지 계속 이어서해줘」.

**결정.**
- ⓐ **덧인자 `container_type: "class" | "program"`**(장부 D162). 기본 `class`는 구와 바이트가 같다. `program`이면 주소가 `/sap/bc/adt/programs/programs/<name>`이 된다.
  - 호출 하나에 하나다(`tests[]` 전 항목에 걸린다). 채록본의 항목 스키마에 칸을 더하는 기제가 덧말표에 없고, 섞을 실수요도 관측되지 않았다.
- ⓑ **시험 클래스 0건 실행은 도구 오류**(장부 D163). 결과에 `<testClass>` 마디가 없으면 run_id를 내지 않는다. 문구가 종류별 안내(`class`면 「프로그램이면 `container_type: "program"`」)와 원문 앞 600자를 싣는다.
  - 클래스 단위 실패(시험 클래스 마디 + 경보)는 빈 실행이 아니다 — 구 그대로 성공 응답으로 결과를 넘긴다.
- ⓒ **엔진 1.5.1**(patch). 1.5.0 바이트는 이미 나갔다(D-096 선례 밖). 호출 계약은 선택 인자 하나만큼 넓어졌고, 빈 실행이 오류가 된 것은 거짓 성공의 수리다.
- ⓓ **제품 문서는 프로그램 컨테이너를 이름으로 말한다** — `create-program` 5단계와 8단계(abapGit 갈래), `develop-abapgit`, `verification-policy` 3단계 대체 경로 조건, troubleshooting 해당 절.
- ⓔ 플러그인 버전은 **0.13.1을 유지**한다(D-168 ⓕ와 같은 이유 — 같은 미푸시 묶음).

**기각한 대안.**
- ① **종류 자동 판별**(검색이나 GET 탐침으로 클래스인지 프로그램인지 먼저 알아내기). 호출자가 이름만 줘도 되지만 모든 실행에 요청이 하나 더 붙는다. 기댈 검색은 같은 실사용에서 설명문이 밀려 보인 자리(결함 ⑥)다. ⓑ의 오류 문구가 한 번에 고칠 길을 말하므로 이름 하나를 더 받는 쪽이 싸고 결정적이다.
- ② **두 주소를 함께 싣기**(클래스 · 프로그램 둘 다 보내고 없는 쪽을 SAP이 무시하길 기대). 관측 한 번에 기댄 요행이고, 같은 이름의 클래스와 프로그램이 둘 다 있으면 남의 시험까지 돈다.
- ③ **항목별 종류 칸**(`tests[].container_type`). 의미는 더 정확하지만 덧말표 기제(채록본 `properties`에 더하는 선택 인자만)를 소비자 5곳에서 함께 넓혀야 한다. 실수요가 생기면 그때 넓힌다.
- ④ **형제 `CreateUnitTest`에도 같은 인자.** 그 도구는 컨테이너를 주소가 아니라 이름 속성으로 싣는 벤더 전문이고, 구 실측상 그 엔드포인트(`/abapunit/runs`)가 없다. 이 결함이 지나간 자리가 아니다.

**검증.**
- 엔진: 시험 +10(전체 4,462 통과) · 타입 검사 · 자체 게이트 6종 · 게이트 음성시험 60 · 대장 · 제작 계획 · 번들 스모크.
- 제품: 재현 빌드 바이트 일치(`46cfded81a8f…` · 3,912,952 B) · verify-engine · provenance · smoke-mcp · conformance-server-gates(번들 · 소스 양쪽) · 카탈로그 대조.
- **실기(IDES · DEV tier).** 고친 번들을 제품 런처로 띄워 활성 프로파일로 붙었다. 행 데이터는 읽지 않았다.
  - 종류 생략: 실사용 때와 같은 빈 결과가 이제 도구 오류로 떨어진다.
  - `container_type: "program"`: 시험 클래스 `LTCL_HELPER` · 시험 메서드 **5** · 경보 **0**.
  - 이 실행으로 `ZMMR10`의 시험 5개가 처음 기계로 돌았다(전부 통과).

**정직 유보.**
- ⑴ 실기는 한 시스템 · 한 프로그램이다. 레거시 릴리스에서 프로그램 주소가 같은 방식으로 받아들여지는지는 모른다.
- ⑵ 함수 그룹 컨테이너는 여전히 고를 길이 없다.
- ⑶ 「시험 클래스 0 = 빈 실행」은 결과 마디 이름에 기댄다. 다른 이름으로 싣는 릴리스라면 거짓 실패가 난다(거짓 성공보다 낫다고 보고 감수한다).
- ⑷ 형제 `CreateUnitTest`의 덧말은 여전히 「RunUnitTest와 같은 입력」이라고 말한다. 이제 `container_type` 하나만큼 다르다. 그 도구에 넣으면 모르는 인자 거절(D-152)이 알려 준다.

## D-170 — 실사용 결함 ③④⑤ 수리(판 밖 집행): 절차형도 시험 범위대로 시험한다 · 작법 쪽지에 번호 폭 · 착수 안내의 권한 문장은 세고 나서 말한다 (2026-11-11)

**맥락.** 첫 `create-program` 실사용 감사 기록(`audits/2026-11-11-first-real-use.md` §3)의 ③④⑤다. 셋 다 지시서 · 쪽지의 문장 결함이고 엔진은 무관하다.
- ③ 기술 7번은 시험 범위를 묻고 작법 쪽지는 절차형도 `LCL_HELPER`로 빼서 시험하라고 한다. 그런데 5단계는 「절차형 = 시험 클래스 없음 → 건너뜀」이라 적었다. 실사용의 `ZMMR10`(절차형)은 시험 5개를 만들고도 `unit_test: SKIPPED`로 닫혔다.
- ④ 쪽지의 번호 객체 줄이 `{NN}`의 폭(다섯 자리)을 싣지 않아 메인이 `ZMMR10`으로 이름을 정했다(맞는 이름은 `ZMMR00010` · 리뷰어 MINOR).
- ⑤ 착수 안내는 「삭제 · 이송 · 실행 · 실데이터는 허용해도 따로 묻는다」고 말하게 돼 있었다. 그 프로젝트의 허용 목록에는 원래부터 그 계열 42항목이 있어 문장이 거짓이 됐다.
소유자 지시(원문): 「2부터하고 끝까지 계속 이어서해줘」.

**결정.**
- ⓐ **③ 5단계 건너뜀 조건은 「시험 범위(기술 7번) = 없음」 하나다.** 절차형은 그 자체로 건너뛸 이유가 아니고, 시험 대상은 `LCL_HELPER`다(`clean-code-procedural.md` § Procedural Testing). 고친 곳: `create-program`(기술 7번 · 4단계 1 · 5단계 · 수용 예시 · 6단계 주 · 8단계), 검증 기록 스키마 2종의 설명, `include-structure.md` 표의 `_tst` 행.
- ⓑ **④ 쪽지 번호 객체 줄에 「`{NN}` is 5 zero-padded digits (`00010`)」.** 정본에서 사본 4곳으로 바이트 동일하게 옮겼다(게이트). 쪽지는 10,223 B / 상한 10,240 B.
- ⓒ **⑤ 착수 안내 (b)에 「말하기 전에 센다」.** 호스트가 적용할 허용 목록 세 곳(프로젝트 `.claude/settings.local.json` · `.claude/settings.json` · 사용자 `~/.claude/settings.json`)에서 제외 계열 항목을 센다. 항목이 없는 계열만 「그래도 묻는다」고 말하고, 이미 허용된 계열은 「이미 허용돼 있어 묻지 않는다」고 말한다. 병합은 덧붙이기만 하므로 그 항목은 건드리지 않는다.
- ⓓ **⑥은 관측 그대로 둔다**(`engine-backlog.md` §2-c ②). 이번에 P1 `GetObjectInfo`로 인클루드 설명을 읽어 보려 했으나 설명 칸이 오지 않았다(유형 · 이름 · 패키지만). 저장값은 여전히 미확인이다.
- ⓔ **⑦(질문 부담 · 「빠른 모드」)은 소유자 결정으로 올린다**(묻는 자리 ③ 제품 방향). 지시서는 「알아서 해줘」를 열린 묶음 하나에만 걸리게 일부러 막아 두었다(`create-program` 1단계 Hard prohibitions). 그 설계를 바꾸는 일이다.
- ⓕ 플러그인 버전은 **0.13.1을 유지**한다(D-168 ⓕ · D-169 ⓔ와 같은 미푸시 묶음).

**기각한 대안.**
- ① **③에서 건너뜀 조건은 두고 절차형 시험을 「권장」으로만 적기.** 기술 7번에서 받은 시험 범위가 5단계에서 버려진다. 결함의 정체가 앞뒤 다른 지시이므로 한쪽으로 맞춘다. 시험을 안 하고 싶은 사용자에게는 기술 7번의 `none`이 이미 있다.
- ② **④에서 `naming-conventions.md` §1을 쪽지에 통째로 옮기기.** 쪽지 상한까지 55 B가 남아 있었다. 실사용에서 빠진 것은 폭 한 마디(38 B)였다.
- ③ **⑤에서 그 문장을 빼기.** 제외 계열이 따로 묻는다는 사실은 대부분 프로젝트에서 참이고 소유자에게 필요한 정보다. 세고 나서 말하면 정보도 지키고 거짓도 막는다.
- ④ **⑤에서 병합할 때 기존 제외 계열 항목을 지우기.** 사용자가 넣은 항목을 지우지 않는다는 병합 규칙(덧붙이기만)을 어긴다.

**검증.** `check-links` 깨짐 0 · `check-conventions-note` 통과(사본 4/4) · 스키마 2종 JSON 파싱 · 「절차형 = 시험 없음」 잔재 검색 0 · 제품 게이트(아래 커밋 시점).

**정직 유보.**
- ⑴ ③의 길(절차형 `_tst` → `container_type: "program"` 실행)이 실기로 돈 것은 D-169의 `ZMMR10` 한 번이다. 지시서 문장을 따라 처음부터 그 길로 간 실행은 아직 없다.
- ⑵ ⑤의 「센다」는 Claude Code 허용 목록 형식에만 맞다. 사용자 설정 위치가 그 셋이 아닌 환경(관리형 설정 등)은 세지 못한다.
- ⑶ ③④⑤ 모두 지시서 문장이다. 다음 실사용이 그 문장을 실제로 따르는지는 재 보지 않았다.

## D-171 — D-169 · D-170 독립 리뷰 반영: 「OOP일 때만 시험」 잔재 두 줄 · 착수 안내 세기의 빈틈 · 출하 바이트 실기 재확인 (2026-11-11)

**맥락.** D-169(`04ca82dc` · `868542de`)와 D-170(`38fd305d`)을 새-컨텍스트 리뷰어 한 명이 읽기 전용 · SAP 무접속으로 검토했다(엔진 jest 4,462 통과 · 게이트 · 돌연변이 시험 3종으로 시험의 판별력 확인). 판정은 `04ca82dc` R-PASS · `868542de` R-PASS · `38fd305d` **보류**였다. 보류 사유는 D-170의 과장이다.
- D-170 「검증」은 「「절차형 = 시험 없음」 잔재 검색 0」이라 적었다. 그러나 같은 지시서에 「OOP일 때만 시험」 두 줄이 남아 있었다. 파내기 절의 「acceptance criteria … on OOP, the minimum set of test methods」와 설계서 템플릿의 「## 6. Test Coverage (if OOP)」다.
- 메인의 검색은 부정형(「절차형 … 건너뜀/없음」)만 찾았고, 긍정형(「OOP일 때」)을 찾지 않았다. 위키의 「D-170이 닫았다」도 같은 만큼 넓게 말했다.

**결정(반영).**
- ⓐ 두 줄을 「when testing scope is set (either paradigm — Procedural through `LCL_HELPER`)」와 「Test Coverage (when testing scope is set)」로 고쳤다. `interactive/` 전체를 긍정형으로 다시 검색해 시험 관련 OOP 한정 문장 0을 확인했다(리뷰어도 같은 검색으로 0). 위키 문장을 「D-170이 고쳤고 남은 두 줄은 D-171이 마저 닫았다」로 바로잡았다.
- ⓑ 착수 안내 「Count before you say it」의 빈틈 셋을 메웠다.
  - 서버 단위 규칙(`mcp__plugin_sapkit_sap` · `…__*`)과 `bypassPermissions`는 모든 계열을 허용한다. 그 아래에서도 `deny`는 이기고, `ask`는 `allow`를 이긴다.
  - 실데이터는 사용자가 허용해 두었어도 실행이 매번 멈춘다고 말한다((c) 1 · P2와 일치).
  - 세기는 Claude Code 한정이다. Codex · Antigravity에서는 「호스트 설정에 달렸다」고 말한다.
- ⓒ `verification-policy` 3단계 대체 경로 조건에 1.5.1의 오류 갈래(「selected no test class」인데 종류는 맞게 준 경우)를 넣었다. 그 전 조건은 1.5.1에서 나오지 않는 상태(`completed` + 0건)만 말했다.
- ⓓ **빈 실행 판정은 호출 단위다**(컨테이너 여럿 중 일부만 비어도 성공 · 메서드 0개 실행도 성공). 엔진은 이번에 고치지 않는다. `engine-backlog.md` §2-c ③으로 등재하고, `troubleshooting`에 「요청한 컨테이너가 다 결과에 있는지 확인」 한 문장을 넣었다.
- ⓔ **출하 바이트 실기 재확인.** D-169의 실기는 같은 소스의 `dist` 빌드(1.5.0 스탬프)로 돌았다. 같은 날 메인이 출하 번들(sha256 `46cfded81a8f…`)을 같은 런처 · 같은 probe에 물려 IDES DEV에서 다시 돌렸다(행 데이터 무읽기).
  - 종류 생략 → 도구 오류(「selected no test class for ZMMR10 (container_type "class")」 · 빈 `runResult`).
  - `container_type: "program"` → 시험 클래스 `LTCL_HELPER` · 메서드 5 · 경보 0.
  - 결과 원문 XML은 커밋하지 않았다. **서술 기록**이다.
- ⓕ HANDOFF 📌 시험 행의 낡은 수치(4,451)를 4,462 통과 · 1 건너뜀으로 고쳤다.

**기각한 대안.**
- ① **ⓓ를 지금 엔진 1.5.2로 고치기**(요청한 컨테이너마다 결과의 `<program>` 마디 아래 시험 클래스를 세기). 다중 컨테이너 결과의 실제 XML 모양을 실기로 본 적이 없어 거짓 실패를 낼 수 있다. 실사용에서 다중 컨테이너 호출은 관측되지 않았다. 제품 문서 한 문장과 대장 등재로 공백을 덮고, 실기 관측이 생기면 그때 고친다.
- ② **D-170 본문을 고쳐 「잔재 0」을 지우기.** 결정 로그는 append-only다. 정정은 이 항목이다.

**검증.** 리뷰어 재확인(작업 트리 diff · 읽기 전용): 1 · 3 · 4번 해소, 새 모순 없음, 「`38fd305d` + 이 diff는 R-PASS — 조건은 D-171 append 뒤 `check-wiki` exit 0」. 메인: `check-links` 깨짐 0 · `check-conventions-note` · `check-doc-size` · `gen-plugin-manifests --check` · `check-wiki`(이 항목 append 뒤).

**정직 유보.**
- ⑴ 리뷰어는 ⓔ의 실기 결과를 검증할 수 없었다(SAP 무접속 규칙). ⓔ는 메인의 서술 기록이다.
- ⑵ 리뷰어 지적 중 `container_type: "function_group"` 거부 시험은 수리를 되돌려도 D-152(모르는 인자 거절)로 통과할 수 있어 판별력이 없다. 나머지 D162 · D163 시험은 돌연변이 시험에서 실패로 잡혔다.
- ⑶ 결함 ③④⑤가 지시서 문장으로 닫혔다는 것은 문장 대조로만 확인했다. 다음 실사용에서 그 문장을 따르는지는 재 보지 않았다(D-170 ⑶ 그대로).

## D-172 — 판L 표기 규칙 정정: D-167 · D-170이 단 링크 두 개를 이름 표기로 · 판 밖 수리의 적재 재측정 누락 (2026-11-11)

**맥락.** 소유자가 「덜어내기가 제대로 됐느냐」고 물어, 메인이 판L 계측기(`docs/reference/audits/2026-11-09-note-and-trim-data/L-20-measure-load.mjs`)를 판L 병합 `6f529e80`과 HEAD(`f2d96e8f`)에 다시 돌렸다.
- 전체(create-program 본문 + 1-hop 환산)는 584,591 B → **638,779 B**로 판L 직전(618,534 B)보다 컸다. 선 ② · ③ 미달, ① 상담 적재 2,290토큰은 그대로였다.
- 늘어난 54,188 B 가운데 **46,337 B(86%)는 링크 두 개**의 몫이다. D-167이 create-program 0단계 「Install first」 문장에 단 `setup.md` 링크(+36,271 · 참고 설명일 뿐 실행 대상은 이미 1-hop인 `install-sap-assets`)와, D-170이 기술 7번 질문 괄호에 단 `clean-code-procedural.md` 링크(+10,066 · 쪽지 대체 7파일의 재진입 · 같은 내용이 본문 쪽지 사본에 이름 표식으로 이미 있다)다.
- 나머지 7,851 B는 결함 수리 문장의 실비용이다(create-program 본문 +5,874 · troubleshooting +1,371 등).
- 메인은 처음에 소유자에게 이를 「덜어낸 효과가 사라졌다」고 보고했다. 소유자 요청으로 Fable(새 컨텍스트 · 읽기 전용 · SAP 무접속)이 독립 검토했고, 판정은 「무너졌다는 과장이다 · 판L 표기 규칙 위반 2건은 사실이다」였다. 계측은 정적 링크 추적(근사 · 감사 문서 :147)이고, 적재량은 판정 칸이 아니라 집행 확인이다(D-163 측정 ② · D-164 ⓝ).

**결정.**
- ⓐ 두 링크를 판L 표기(링크 대신 이름 · 필요하면 찾아라)로 고쳤다. 198행은 평문 「setup Step 7」(바로 아래 200행과 같은 표기), 323행은 쪽지와 같은 대괄호 표식 `[clean-code-procedural.md § Procedural Testing — Limits and Workarounds]`다. 문장의 내용은 바꾸지 않았다.
- ⓑ 재측정(작업 트리 스냅숏): 전체 **592,297 B**(34파일) — 판L 직전 대비 −4.2%, 판L 직후 대비 +1.3%. ① 2,290토큰 · ② 남음 0파일 · ③ 통과.
- ⓒ 본문 +5.9 KB(0단계 탐침 · 권한 세기 · 시험 문구)는 결함 ①③⑤ 수리의 실비용으로 **유지**한다. 깎으면 그 결함이 다시 열린다. 본문 다이어트는 판M 후보(절차 1-hop 좁히기)의 몫이다.
- ⓓ 배포물이 바뀌므로 플러그인 **0.13.2**(엔진 1.5.1 그대로).
- ⓔ **재발 방지는 규범으로 둔다.** 판 밖 수리가 `create-program.md`나 그 1-hop을 바꾸면 L-20을 다시 돌려 ①②③을 확인한다(몇 초 · SAP 무접속). 사고 1회라 CLAUDE.md의 기계화 기준(2회 후보 · 3회 의무)에 못 미친다. 훅 · CI 게이트 후보로만 둔다.

**기각한 대안.**
- ① **링크를 그대로 두고 계측 정의를 바꾸기**(분기 안 링크는 0으로 셈 등). 판L의 결과 수치와 비교할 수 없게 되고, 표기 규칙 위반이 가려진다.
- ② **본문 수리 문장까지 깎아 판L 직후(584,591 B) 아래로 되돌리기.** 결함 ①③⑤가 다시 열린다.
- ③ **쪽지 상한(10,240 B · 여유 17 B)을 지금 조정.** 이번 정정과 무관하다. 다음 규칙을 넣을 때 정한다(D-164 ⓔ 「어림값 · 조정 가능」).

**검증.** L-20(작업 트리 스냅숏 `git stash create`) ①②③ 통과 · `check-links` · `gen-plugin-manifests --check` · `check-conventions-note` · `check-doc-size` · `check-wiki`(이 항목 append 뒤).

**정직 유보.**
- ⑴ 세션이 실제로 어느 파일을 여는지 잰 자료는 없다. 「실제 읽기량」의 증감은 확인하지 못했다. 592,297 B는 정적 근사다.
- ⑵ 쪽지 본문은 E-1 측정 뒤 두 줄 바뀌었다(D-168 OOP 줄 · D-170 번호 폭). 판L의 「Opus 5/5 · Sonnet 4/5」는 엄밀히 옛 문안의 성적이다.
- ⑶ Fable은 `interactive/` 변경 27파일을 전수 정독하지는 않았다. 「그 밖의 판L 의도 위반 없음」은 그 범위 안의 판정이다.

## D-173 — 본문 다이어트는 판으로 세우지 않는다: 실사용 1회 비용 구조 실측 · 정확성 손질만 (0.13.3) (2026-11-11)

**맥락.** 소유자가 「잴 필요도 없을 만큼 확실한 다이어트」의 범위와 실효성을 물었다. 메인이 0.13.0 실사용 1회(`/sapkit:create-program` · IDES · 짧은 인터뷰)의 세션 기록 셋(메인 · `sap-worker` · `sap-reviewer`)에서 토큰이 어디에 쓰였는지 셌다.
- 요청 수는 메인 77 · 작업자 48 · 리뷰어 21이다. 캐시 읽기 17.6M · 8.8M · 3.0M토큰, 캐시 쓰기 0.64M · 0.49M · 0.21M, 출력 85.6k · 117.1k · 51.1k.
- 표준 가격 비율(캐시 읽기 0.1 · 캐시 쓰기 1.25 · 출력 5)을 넣으면 다시 읽기 약 50% · 처음 올리기 약 28% · 출력 약 22%다. 출력의 대부분은 생각이다(작업자 출력 117k 가운데 도구 입력은 약 23k).
- 지시서 · 규칙 · 역할 문서가 컨텍스트에 들어온 양은 메인 약 46k토큰(186 KB) · 작업자 약 20k(80 KB) · 리뷰어 약 29k(116 KB)다. 한 번 실행 비용에서 문서 몫은 약 10%다(어림).
- 작업자 · 리뷰어가 쪽지 대체 원본을 다시 연 원인 가운데 하나는 메인이 손으로 쓴 위임 지시문이었다. 작업자 지시문은 `clean-code-procedural.md`를 이름 댔고, 리뷰어 지시문은 본문의 쪽지 구간을 가리켰다(점검표 §8에 같은 사본이 이미 있다).
- 정정: D-172 뒤 `docs/RUN-PLAN.md`에 적은 「메인이 연 지시서 6파일 약 35k」는 Read 도구만 센 값이다. 셸로 읽은 것까지 합치면 약 46k다.

**결정.**
- ⓐ **본문 다이어트를 판으로 세우지 않는다.** 문서를 전부 없애도 상한이 약 10%이고, 안전하게 뺄 수 있는 것은 3~5%다. 판M 후보 ⓑ는 큐에 후보로 남기되 「과녁 재평가」를 부기한다. 다시 올리려면 새 근거가 필요하다.
- ⓑ **정확성 손질만 한다**(소유자 승인 「2번은 해주면 된다」).
  - 제품에 실리지 않는 문서를 가리키던 자리 13곳(7파일): `AGENTS.md` 9 · 「2026-07-16 roadmap」 3 · R1에서 사라진 `.harness/runs/` 1. 규칙 문장은 그대로 두고 가리킴만 걷었다.
  - P0~P4 · Direct / Guided의 한 줄 뜻풀이를 `development-loop` 「Orthogonal to Track A」에 두고, 절차 3종(`create-program` · `create-object` · `modify-object`)이 그리로 가리킨다. 그전에는 제품 안에 뜻풀이가 없었다.
  - `create-program` 4단계 · 6단계에 위임 문장 2줄: 작업자에게는 그 단계가 이름 댄 것만(쪽지 + `oop-pattern` / `alv-rules`), 리뷰어에게는 요청서와 점검표만 넘긴다.
  - D-170이 본문에 남긴 「Field-measured 2026-11-11」 괄호를 지웠다(근거는 D-170에 있다).
- ⓒ 배포물이 바뀌므로 플러그인 **0.13.3**(엔진 1.5.1 그대로).
- ⓓ AI의 생각량 · 요청 횟수는 손대지 않는다. 쓰는 사람의 모델 · 생각 세기 설정 몫이고 제품이 정하지 않는다(소유자 판단).

**기각한 대안.**
- ① **가끔 쓰는 갈래(abapGit · HTML 사본 · 재개 · 디버그 약 20 KB)를 별도 파일로 분리.** 메인 약 5k토큰(실행 비용 1% 안팎)을 얻자고 갈래 진입을 놓칠 위험을 진다. 채점 없이 할 일이 아니다.
- ② **역할 문서 `sap-executor`의 이름 · 상수 · 텍스트 요소 · FORM 이름 행을 쪽지로 돌리기.** 판L이 범위 밖으로 남긴 자리(감사 문서 ⑾ · 다음 판 후보)이고 채점이 없다.
- ③ **7단계 · 8단계의 레슨 제안 문장 가운데 하나 삭제.** 글자는 같지만 때가 다르다. 7단계는 막힌 채 끝나 8단계에 닿지 않을 수 있다.
- ④ **하위 에이전트의 생각 세기 고정.** 품질 비교 실행 없이는 확실하지 않고, 소유자가 범위 밖으로 정했다.

**검증.** L-20(작업 트리 스냅숏 `git stash create`) 전체 **592,715 B**(D-172 대비 +418 B · 본문 +305 B) · ①②③ 통과. `check-links` · `gen-plugin-manifests --check` · `check-conventions-note` · `check-runtime-path-rename` · `check-doc-size` · `check-wiki`(이 항목 append 뒤).

**정직 유보.**
- ⑴ 실사용 1회 · 0.13.0 · 짧은 인터뷰다. 메인 구간은 긴 공방 세션 안이라 바닥 컨텍스트가 부풀어 있다(요청당 233k~356k토큰). 비중은 표준 가격 비율을 넣은 어림이고 청구 금액이 아니다.
- ⑵ 위임 문장 2줄의 효과(작업자 약 2.5k · 리뷰어 약 6k토큰 기대)는 재지 않았다. 메인이 그 문장을 따를 때만 생긴다. 본문 자체는 305 B 늘었다.
- ⑶ 남긴 것. `data-extraction-policy`의 방어 층 설명 L2(「root `CLAUDE.md`」) · L4(「`mcp-abap-adt` (roadmap)」)는 현행과 어긋난다(서버 차단 목록은 이미 구현돼 있다). 안전 정책 문안이라 이 손질에서 건드리지 않았다. `Track A` · D-번호 표기(제품 문서 30여 파일)는 가리킴이 아니라 이름표라 남겼다.

## D-174 — D-173 유보 ⑶ 해소: `data-extraction-policy` 방어 층 설명을 현행에 맞춤 (0.13.4) (2026-11-11)

**맥락.** D-173이 안전 정책 문안이라 남겨 둔 낡은 서술을 소유자가 고치라고 했다. 「Defense Layers」 절은 L2를 「root `CLAUDE.md`」(이 레포에만 있는 파일)로, L4를 「`mcp-abap-adt`의 차단 목록 (roadmap)」으로 적고 있었다. 실제로는 차단 목록이 번들 서버 안에서 돌고 있고(훅 0개 기본의 정본 · D-062 · `conformance-server-gates`가 매 CI에서 확인), 훅은 기본 미설치인 선택 기능이다.

**결정.**
- ⓐ 서술 네 줄을 고쳤다. L2는 어댑터 권한 설정(Claude 권한 템플릿이 실데이터 2종을 빼 둔다 · 바닥선은 아니라고 명시), L3은 훅(선택 · 기본 미설치를 명시), L4는 번들 서버의 차단 목록(훅 없이 동작)이다. 「Adapter Support」의 Claude 줄도 맞췄다 — 게이트를 올리는 것은 서버 ask 층이고, 훅은 켠 경우에 호출 전에 한 번 더 올린다.
- ⓑ 층 번호(L1~L4)와 규칙 문장(`acknowledge_risk` HARD RULE · 차단 범주 · 승인 절차)은 그대로다.
- ⓒ 배포물이 바뀌므로 플러그인 **0.13.4**.

**기각한 대안.**
- ① **층 번호를 `approval-gates`의 번호(L1 규약 · L2 서버 가드)에 맞춰 다시 매기기.** 같은 문서의 HARD RULE 문단이 「L4 ask 층」을 부르고 있어 규칙 문장까지 손대게 된다.

**검증.** L-20 전체 592,715 B 그대로(이 파일은 create-program 1-hop 밖) · ①②③ 통과 · `check-links` · `gen-plugin-manifests --check` · `check-runtime-path-rename` · `check-doc-size` · `check-conventions-note` · `check-wiki`(이 항목 append 뒤).

**정직 유보.**
- ⑴ `approval-gates`는 서버 가드를 L2로, 이 문서는 L4로 부른다. 두 정책 문서의 층 번호가 다르다는 어긋남은 남았다.
- ⑵ Codex · Antigravity 줄은 손대지 않았다. Antigravity의 「unverified」는 그 줄이 쓰인 때의 실측 기준이다.

## D-175 — 두 번째 실사용이 드러낸 `ZSAPKIT_ADT_DISPATCH` 결함 3곳을 레포 원본에 옮김 (0.13.5) (2026-11-12)

**맥락.** 2026-11-11 다른 프로젝트의 `create-program` 실사용(제품 경로 두 번째 실사용 · KR-DEV · S/4HANA 757)에서 GUI 상태 도구가 읽기와 쓰기 양쪽 다 막혔다. `GetGuiStatus` · `ReadGuiStatus`는 `CUA_FETCH`에서 `CX_SY_DYN_CALL_ILLEGAL_TYPE`으로, `CreateGuiStatus` · `UpdateGuiStatus`는 `CUA_WRITE`에서 `CX_SY_DYN_CALL_PARAM_MISSING`으로 죽었다. 그 세션은 KR-DEV에 설치된 함수(`$TMP`)를 그 자리에서 세 번 고쳐 일을 끝냈고(이후 `PatchGuiStatus` 2회 성공 · 사용자 실행 화면으로 버튼 · 제목 반영 확인), 레포 원본은 「사용자 결정」으로 남겼다. 2026-11-12 소유자가 레포에 옮기라고 했다. D-134 유보 ②(「`CUA_WRITE`는 확인되지 않았다」)가 실사용으로 회수된 것이다.

**결함 셋과 근거.** 표준 함수 서명은 KR-DEV(어제 세션이 읽은 기록)와 IDES `S4H`(이 세션이 직접 읽음) 두 S/4HANA 757 시스템에서 같았다.
- ① `tit`의 행 타입. `RS_CUA_INTERNAL_FETCH` · `RS_CUA_INTERNAL_WRITE`의 `TIT`는 `rsmpe_titt`인데 S/4용 원본은 `rsmpe_tit`로 선언했다. 컴파일은 되고 호출 시점에 죽는다. ECC용 원본은 이미 `rsmpe_titt`였다.
- ② `RS_CUA_INTERNAL_WRITE`의 필수 인자 `tr_key` 누락(S/4용 · ECC용 둘 다). 같은 호출의 `EXCEPTIONS`도 그 함수에 없는 이름(`unknown_version`)을 적고 있었다 — 실제 예외는 `not_found` · `invalid_data`다.
- ③ 쓰기 뒤 `RS_CUA_INTERNAL_GENERATE`가 없었다(둘 다). 저장은 되는데 `SET PF-STATUS` · `SET TITLEBAR`가 읽는 런타임 로드가 다시 만들어지지 않아 화면이 옛 상태를 보인다.

**결정.**
- ⓐ `zsapkit_adt_dispatch.abap`에 ①②③을, `zsapkit_adt_dispatch_ecc.abap`에 ②③을 옮겼다. 코드는 KR-DEV에서 돈 패치 그대로이고, 생성 실패 문구만 「저장은 됐다」가 읽히게 고쳤다.
- ⓑ `install-sap-assets` Step 1에 **기존 설치본 갱신 규칙**을 넣었다. 그 단계는 함수 그룹이 있으면 건너뛰므로, 규칙이 없으면 이미 설치한 시스템은 영영 옛 함수로 남는다. 판별은 설치본 소스에 `RS_CUA_INTERNAL_GENERATE` 호출이 있는가다. 같은 문서의 「S/4HANA는 `rsmpe_tit`를 쓴다」는 줄은 두 시스템 실측과 어긋나 고쳤다. `troubleshooting` Layer 4에 증상 한 줄을 더했다.
- ⓒ 엔진 소스 · 번들 · 도구 표면은 그대로다. 배포물(자산 2 · 절차 2)이 바뀌므로 플러그인 **0.13.5**.
- ⓓ 결함 대장 `engine-backlog.md` §2-d에 등재했다(수리 1 · 등재만 2).

**기각한 대안.**
- ① **함수 그룹의 메인 프로그램(`SAPL…`)용 `tr_key` 갈래까지 짓기.** 표준 코드상 그 경우는 객체 종류가 `PROG`이면 `invalid_data`로 거절된다. 그러나 맞는 키(`FUGR` + 그룹 이름)를 실기에서 돌려 본 적이 없다. 돈 것만 옮기고 한계는 소스 주석과 대장에 적었다.
- ② **ECC용은 손대지 않기.** ECC 실기가 없어 검증할 수 없다는 이유다. 그러나 `tr_key`는 기본값 없는 인자라 빠지면 ECC에서도 같은 자리에서 죽는다고 보는 쪽이 합리적이고, 고치지 않으면 알려진 결함을 그대로 내보내는 것이다.
- ③ **KR-DEV에서 설치본을 통째로 되읽어 레포 사본과 바이트 대조하기.** 이 세션의 MCP는 IDES에 붙어 있고 KR-DEV는 VPN이 필요하다. 패치 세 건의 입력과 성공 응답이 세션 기록에 그대로 있어 그것을 정본으로 삼았다.

**검증.** IDES `S4H`에서 저장 없는 컴파일 검사(`CheckSyntax` + `source_code` — 바뀐 타입 선언과 호출 셋을 담은 작은 프로그램) `clean` · 동봉 검사기 `lint` 두 파일 `no findings` · `check-links` · `gen-plugin-manifests --check` · `check-runtime-path-rename` · `check-doc-size` · `check-conventions-note` · `check-wiki` · L-20 재계측(값은 커밋 메시지).

**정직 유보.**
- ⑴ **레포 사본으로 설치해 돌려 본 적은 없다.** 실기로 돈 것은 KR-DEV에 손으로 넣은 패치이고, 이 판이 한 것은 그 패치를 옮겨 적고 컴파일을 확인한 것까지다. KR-DEV 설치본은 인라인 서명 형식이라 레포 사본과 바이트가 같지 않다(D-134 유보 ③ · D-136).
- ⑵ **ECC용은 실기 0이다.** `tr_key` · `invalid_data` · `RS_CUA_INTERNAL_GENERATE`가 ECC 7.40에서 같은 서명인지는 읽어 보지 못했다.
- ⑶ **함수 그룹의 GUI 상태 쓰기는 여전히 안 된다**(기각 ①).
- ⑷ `DYNPRO_INSERT`는 같은 실사용에서 화면 0100을 만들었다(절차 기록 `state.json`의 「화면 0100 활성」). `DYNPRO_DELETE` · `CUA_DELETE`는 여전히 실기 0이다.
- ⑸ IDES `S4H`에 이 함수가 설치돼 있는지는 보지 않았다. 설치돼 있다면 옛 판이다.

## D-176 — 판Q 착수: 덜 묻는 인터뷰 — 빈칸은 빠짐없이 찾고 묻는 것은 사용자만 아는 것으로 줄인다 · 모델이 정한 것은 설계서 한 칸에 모아 승인 때 보인다 · 승인 뒤 안내 화면을 없앤다 (2026-11-23)

**맥락.** 제품 경로 두 번째 실사용(2026-11-11 · 사용자 업무 프로젝트 · `create-program`)의 불편 7건이 `docs/reference/audits/2026-11-23-create-program-real-use-friction.md`에 기록됐다. 사용자 말: 「저렇게 촘촘하게 로직을 걸어야하는건지… 모든케이스를 너무 다 다루려는게아닌가」 · 「뭐라는거야 그냥 개발하면안되?」. 소유자는 그 기록을 보고 2026-11-23에 이렇게 말했다 — 「dryforge:ready 정도면 될거같은데 저렇게 많은걸 물어봐야하나 싶어 인터뷰가… 필요할땐 당연히 늘어나야하겟지만. 너무 복잡한감이 없잖아잇어.」 메인이 dryforge `ready`의 방식(결정 칸은 빠짐없이 열거하되, 묻는 것은 사용자만 답할 수 있는 것으로 줄인다)을 옮기자고 제안했고 소유자가 승인했다(「이 방향으로 해줘」). 판J 감사의 처방 L3-a1(유도 가능 37.0% · 31.6% · 53.3%)이 같은 자리를 가리켰으나, D-159 ⓐ가 그 처방의 14칸 · 파내기 부분을 집행하지 않기로 했었다. 그때는 실사용 0회 상태의 판단이었고 이번 근거는 실사용 2회의 불만이다.

**결정.** 판Q를 연다 — P0 · SAP 무접속 · 제품 지시 문서와 메타데이터만(코드 변경은 권한 제안 자리를 설명하는 문자열과 그 재생성뿐).
- ⓐ **빈칸 하나를 닫는 네 길.** 열거한 빈칸은 출처에서 가져오거나(`source`) · 묻거나(`user`) · 모델이 가장 단순한 안으로 정하고(`model`) · 종류 단위로 해당 없음이다. 기록에 **`Decided by`** 칸을 새로 두고 값은 `user | source | model` 셋이다. 기록은 물은 것만이 아니라 **열거한 빈칸 전부**다.
- ⓑ **묻는 것은 닫힌 목록이다.** (a) 사용자만 아는 업무 사실 · 규칙 · 값 (b) 의견이 있을 만하고 틀리면 되돌리기 비싼 것 — 쓰기 대상 · 기술 선택 묶음(한 번 · 추천 포함) · 데이터를 쓰는 프로그램의 다시 실행 · 동시 실행(한 질문) · 맞바꿈이 있거나 접속이 없을 때의 넣는 길 (c) 쓸 만한 표준 SAP 대안이 있을 때 그 대안 (d) 패키지 · 운반요청(+ abapGit 길의 시스템 · DEV 확인) (e) 업종 · 나라 미설정. 갈림 규칙은 「틀렸을 때 재작업이면 묻고, 설계서 한 줄 고침이면 정하고 보인다」. 질문 수 상한은 두지 않는다 — 줄이는 것은 기준이다.
- ⓒ **「알아서 해줘」**는 (b) · (c)를 모델에 맡긴다. (a) · (d)는 그래도 묻는다.
- ⓓ **기본은 가장 단순한 안**이다. 요청하지 않은 보호 · 부가 장치는 기본으로 넣지 않고, 파내기를 닫기 전에 크기를 세어 빼는 안을 먼저 한 번 낸다. 작법 규칙(권한 점검 등)은 「부가 장치」가 아니다.
- ⓔ **「제가 정한 것」 칸.** 모델이 정한 것 가운데 사용자가 의견을 가질 수 있는 것을 이유 한 줄과 함께, 되돌리기 비싼 것부터 모은다. 화면에 찍히는 이름과 재사용 대응은 반드시 들어간다. 자리는 `create-program` 설계서 앞부분의 세 번째 칸(앞부분 다섯 칸 → 여섯 칸) · `deep-interview` 정리본과 마무리 메시지 · `create-object` 확인 메시지다. 정한 쪽 표기는 뒤 실행에서도 유지되고, `model` 항목은 지식 제안 후보가 아니다.
- ⓕ **승인 화면은 앞부분 여섯 칸 + 파일 위치**다. 승인은 여전히 파일 전체에 걸리고 승인 기록 스키마는 그대로다. SAP에 아직 쓰기 전에 사용자가 운반요청 · 패키지를 직접 바꿔 말하면 그 말이 승인이다(설계서 `## Approval`에 원문을 덧붙이고 해시를 다시 계산한다).
- ⓖ **승인 뒤 안내 화면(Phase 3.5 한 화면)을 없앤다.** 번호와 조용한 기록 단계(작업자 · 실행 방식 · 넣는 길 · `3_5_mode_gate`)는 남는다. 멈추는 자리 일곱은 그대로이고, 미리 낭독하지 않고 멈출 때 그 자리에서 말한다. 「근처에 계셔 달라」는 승인 질문의 한 구절로 옮긴다.
- ⓗ **만들기 도구 미리 허용 제안은 `setup`의 권한 단계로** 옮긴다(전체 템플릿 / 만들기용 부분 목록만 / 안 함 — 한 질문).
- ⓘ **말투.** 규칙을 묻는 질문은 구체 사례부터 · 글로 묻는 선택지는 질문끼리 표지가 겹치지 않게 · 생성 프로그램의 화면 문구는 SAP 업무 용어로(쉬운 말 풀어쓰기의 대상이 아니다) · 묶음은 최대 4(하나만 남으면 하나로).
- ⓙ **재사용 관문 두 줄 · 조사 기본.** 사용자가 이름 붙인 기능은 화면에서 생기는 일로 되말한 뒤 기존 자산에 맞춘다. 대상 패키지의 조사 기록이 없으면 묻지 않고 조사하고 한 줄로 알린다.
- ⓚ 플러그인 **0.13.5 → 0.14.0**. 설계 정본은 `interactive/DESIGN.md`의 새 절 §13이다.

**뒤집거나 좁히는 지난 결정**(원문 대조 2026-11-23).
- **D-149 ⓐ 「14칸을 전부 묻는다」 — 뒤집는다.** 14칸(그리고 `deep-interview` 6칸)은 「닫고 기록할 칸」으로 남는다. 번호 · 내용 · 순서 · 산출 파일은 그대로다.
- **D-149 ⓒ 「파내기의 후보도 전부 묻는다(확신하는 것도 묻되 추천안을 붙인다)」 — 뒤집는다.** 끝나는 기준은 「열거한 빈칸이 전부 닫혔고, 물어야 할 빈칸을 모델이 닫은 것이 없다」로 바뀐다.
- **D-149 ⓑ — 좁힌다.** 묶음 상한 4는 유지하고 아래쪽 2는 없앤다. 「인터뷰 전체를 한 표로 몰아 「승인?」 하나로 묻는 것은 금지」는 「(a) · (d) 항목을 모델이 채워 놓고 승인만 묻는 것은 금지」로 좁힌다. 모델이 정한 것을 「제가 정한 것」 칸에 모아 승인 때 보이는 것이 이 판이 세우는 형태다.
- **D-149 「바꾸지 않는 것」과 D-150 「불변」의 「14칸의 내용·순서·의무(표준 SAP 대안 검토 의무 포함)」** — 내용 · 순서는 유지하고, 의무 가운데 **묻는 의무**를 뒤집는다. 표준 대안은 **검토 의무 유지** · 질문은 쓸 만한 대안이 있을 때만이다.
- **D-150 「불변」의 「승인의 해시 결합과 재승인」 — 한 경우만 예외.** SAP에 쓰기 전 · 사용자가 직접 준 운반요청 · 패키지 변경이다. 이미 쓴 객체가 있으면 알리고 묻는다(사용자 요청에 대한 답이지 여덟째 멈춤이 아니다). 그 밖의 변경과 에이전트가 발견한 이탈은 지금처럼 다시 승인이다.
- **D-149 ⑸ 「승인 직후 「한 번에 허용」」과 D-150의 「진행 안내가 그 둘을 나눠서 말한다」** — 진행 안내가 없어진다. 멈추는 일곱은 멈출 때 말하고, 허용 창이 계속 뜨는 것들은 그대로 뜬다. 허용 제안은 `setup`이 한다.
- **D-159 ⓐ(소유자 「추천대로. 설계쪽은 중요하니까」 · 2026-11-06) — 뒤집는다.** 「설계 쪽은 중요하다」는 취지는 기술 선택 묶음 · 쓰기 대상 · 다시 실행 질문을 여전히 묻는 것으로 남긴다.
- **판J 감사 L3-a1 행의 「권고」 부분**(14칸 · 파내기) — 이 판이 집행한다. 감사 문서는 고치지 않는다.

**소유자 결정 열하나**(2026-11-23 · 뒤집지 말 것). ① 방향: 「전부 묻는다」 → 「사용자만 아는 것만 묻는다」 · 모델이 정한 것은 설계서 한 칸에 모아 승인 때 확인 · 승인 뒤 안내 화면 삭제 ② 적용 범위: 세 흐름 모두(`create-program` · `deep-interview` · `create-object`) ③ 표준 SAP 대안: 검토는 매번 · 쓸 만한 것이 있을 때만 묻고 없으면 설계서에 적는다 ④ 승인 화면: 앞부분만 + 파일 위치 ⑤ 확인 방법: 게이트와 적재 재측정만 — 행동은 다음 실사용에서 본다 ⑥ 기술 선택: 추천을 붙여 한 묶음으로 한 번 ⑦ 「알아서 해줘」: 사용자만 아는 것과 패키지 · 운반요청은 그래도 묻는다 ⑧ 합격 예시: 모델이 초안을 쓰고 승인 때 확인 ⑨ 승인 뒤 운반요청 · 패키지 변경: SAP에 쓰기 전이면 기록만 ⑩ 만들기 도구 미리 허용 제안: 설치 때 한 번 ⑪ 기존 객체 조사 기록이 없을 때: 묻지 않고 조사하고 한 줄로 알린다.

**메인이 정한 것**(묻지 않았다 — 근거는 판 착수 문서의 표). 14칸 · 6칸은 닫고 기록할 칸으로 유지 · 다시 실행/동시 실행은 한 질문(추천 = 가장 단순한 안) · 「가장 단순한 안」은 작법 규칙을 빼는 근거가 아님 · 「제가 정한 것」의 범위(사용자가 의견을 가질 수 있는 것 · 화면 이름과 재사용 대응은 반드시 · 비싼 것부터 · 상한 없음) · `deep-interview`는 마무리 메시지에서 그 칸과 합격 예시 초안을 채팅으로 보임 · 정한 쪽 표기의 승계와 지식 후보 제외 · 출처가 답한 것은 되읊어 확인받지 않음(가져온 문서의 적용 범위 안내는 「기다리는 확인」에서 「한 번 보이는 진술」로) · 출처로서의 SAP 조회는 메타데이터만(사례 · 합격 예시를 만들려고 실제 행을 읽지 않음) · 넣는 길은 맞바꿈이 없을 때만 유도하고 어느 쪽이든 「만들 것」 칸에 적음 · 패키지 · 운반요청 · 넣는 길은 채팅에 보이는 칸에 · 승인 뒤 변경 기록은 스키마를 바꾸지 않고 설계서에 덧붙임 · 고정 칸이 해당 없으면 「해당 없음 — 이유」로 적고 `source`/`model`로 닫음(값은 셋뿐) · 사용자가 `model` 항목을 고치면 `user`로 바뀜 · 고객 확장 조사 안내는 진술 한 줄 · 지도 단계는 그대로 · 판 이름 판Q(판M은 다른 후보의 이름) · 부 판 올림 0.14.0.

**바꾸지 않는 것.** `CLAUDE.md` 안전 규칙 전 조항(SAP 쓰기는 DEV에서만 · 실데이터 읽기는 건별 사람 승인 — 인터뷰 안에서도 「알아서 해줘」 아래에서도 · 이송은 사람 소유 · `COMPLETE` = 되읽기 + 독립 리뷰 · 배포 기본값 · 훅 0개 기본) · 승인 관문은 질문 하나 · 멈추는 자리 일곱의 내용 · `state.json` / `approval.json` 스키마 · 산출 파일 이름과 표식 `<!-- SAPKIT:DIG-OUT -->` · Phase 번호와 `3_5_mode_gate` 키 · 리뷰 점검표 항목 수 · 작법 쪽지 사본 · 도구 표면 186 / 155 · 번들 · 검사기 · 훅 · 권한 템플릿의 항목.

**기각한 대안.**
- ① **14칸 자체를 줄이기(칸 삭제).** 다른 문서와 검사가 칸 번호 · 파일 · 표식을 가리키고, 사용자가 줄이려는 것은 질문이지 점검 목록이 아니다.
- ② **모델이 정한 것을 기술 절에 흩어 두기.** 승인 화면이 앞부분만 보이게 되므로 흩어 두면 사용자가 보지 못한 채 승인한다.
- ③ **리허설 인터뷰로 질문 수를 재기.** 소유자가 「게이트만, 나머지는 실사용」으로 정했다.
- ④ **승인 뒤 운반요청 변경도 전부 다시 승인.** 소유자가 「쓰기 전이면 기록만」을 골랐다.
- ⑤ **허용 제안을 승인 뒤에 한 줄로 남기기.** 소유자가 「설치할 때 한 번」을 골랐다. 첫 질문에서 「미리 허용」이라는 말이 뜻 없이 들렸다는 사실(소유자 「저 미리 허용이 뭔말인지모르겟어」)도 만드는 흐름 한가운데에 둘 자리가 아니라는 근거다.

**정직 유보.**
- ⑴ **행동은 재지 않는다.** 지시서는 절차 규범이라 모델이 어길 수 있다(D-070 ⓑ와 같은 등급). 덜 묻는지 · 꼭 물을 것을 빠뜨리지 않는지는 다음 실사용이 시험대다.
- ⑵ **안전망은 한 겹이다.** 모델이 틀리게 정한 것을 잡는 자리는 「제가 정한 것」 칸이고, 거기에 `model` 항목이 전부 실렸는지 따로 검사하는 장치는 없다.
- ⑶ 약한 모델이 `source` · `model`을 잘못 가를 위험(판J가 미측정으로 남긴 것)은 그대로 미측정이다.
- ⑷ 재사용 되말하기 규칙은 **확인되지 않은 사례 1건**에 근거한다(불편 기록의 ⑤ — 추정).
- ⑸ 이미 설치를 끝낸 프로젝트는 허용 제안을 다시 만나지 않는다(설치를 다시 돌리거나 허용 창의 「항상 허용」).
- ⑹ 같은 소유자가 판I에서 「전부 묻기」를 두 번 택했다. 그때는 실사용 0이었고 이번은 실사용 2회 뒤다. 다음 실사용에서 꼭 물을 것을 빠뜨린 사례가 나오면 그것이 이 결정을 다시 볼 근거다.

**모델.** 착수 문서는 Fable 5.2가 썼고 대화를 보지 않은 독립 점검(차단 2 · 참고 10 — 전부 반영)을 거쳤다. 실행은 메인 Opus 5.5(소유자 지정)이고, 마감 독립 리뷰는 Fable이다.

**영향.** 판 브랜치 `dryforge/panQ`. 제품 지시 문서(`create-program` · `interview-sweep` · `deep-interview` · `create-object` · `plain-language` · `approval-gates` · `development-loop` · `setup` · `project-context`) · 어댑터 README · 스킬 설명문 · 권한 생성기 문자열과 그 생성물 · `interactive/DESIGN.md` §13 · 메타데이터와 생성물 · `docs/RUN-PLAN.md` 판Q 행 · `HANDOFF.md` 재개점 · 위키 부기. 완료는 D-177.

## D-177 — 판Q 완료: 덜 묻는 인터뷰 — 질문 기준 정본 한 곳 · 「제가 정한 것」 칸 · 승인 화면 앞부분 · 승인 뒤 안내 화면 삭제 · 적재 593,438 → 592,296 B (0.14.0) (2026-11-23)

**맥락.** D-176이 연 판Q를 같은 날 `dryforge go`로 집행했다 — 9태스크 5물결(1물결 결정 기록 · 말투 정책 · 파내기 절차 · 승인 관문/설치 → 2물결 `create-program` · `deep-interview`/`create-object` → 설계서 · 판 올리기 → 계측 · 게이트 → 마감). 메인 Opus 5.5, 병렬 물결은 작업 사본에서 하위 작업자가 했다. P0 · SAP 무접속.

**선 것.**
- ⓐ **질문 기준의 정본은 `interview-sweep.md` Step ③ 한 곳이다** — 네 길 · 닫힌 목록 (a)~(e) · 갈림 규칙 · 세 호출자 고정 칸의 기본 처분(`deep-interview` 6칸은 여기 · `create-program` 14칸은 그 절차의 표) · 가장 단순한 안 · 「알아서 해줘」. 크기 점검은 Step ③′, 다섯 칸 기록(`Decided by` 포함)은 Step ④, 끝나는 기준 두 조건, 출처 답의 처리 표(「A source's answer, site by site」), 「What I decided for you」 칸의 정의 · 자리 · 고침 · 쓰는 쪽 자기 점검. 세 흐름 · 승인 관문 · 말투 정책은 이곳을 가리키고 되풀이해 적지 않는다.
- ⓑ `create-program` — Phase 1 머리(「never skip」 = 14칸 전부 닫고 기록) · 묶음 규칙(묻는 칸만 · 최대 4) · 1A/1B 기본 처분 표 · 조사 기본(메타데이터만 · 한 줄 알림) · 파내기 절 · Phase 2 재사용 되말하기 · 설계서 앞부분 여섯 칸(셋째 = 「제가 정한 것」) · 승인 관문(앞부분 + 파일 위치 · 질문 하나에 「근처에 계셔 달라」 한 구절) · Phase 3.5 = 조용한 기록 단계(멈추는 자리 일곱은 참조 절 · 뜻 불변 · 멈출 때 말한다) · 재개 호환 두 줄(`Decided by` 없는 기록은 `user` · 새 칸 없는 승인 전 설계서는 다시 쓴다). 본문 121,406 → 110,943 B.
- ⓒ `deep-interview` — 여섯 칸은 닫고 기록 · 마무리 메시지에 「제가 정한 것」과 합격 예시 초안(진술 · 관문 아님) · `model` 항목은 지식 후보 아님 · 뒤 실행이 `model`을 `model`로 읽는다. 스킬 설명문 같은 변경. 12,160 → 10,898 B.
- ⓓ `create-object` — 정리본 소비는 출처 답 처리 표대로 · 만들기 직전 확인 한 번에 `model` 항목 · 패키지 · 운반요청은 그 확인이 (d)다.
- ⓔ `approval-gates` Gate A — 앞부분 + 파일 위치 · 질문 하나 · 쓰기 전 사용자가 직접 바꾼 운반요청 · 패키지 예외(원문을 `## Approval`에 덧붙이고 해시 재계산 · 이미 쓴 객체가 있으면 알리고 묻는다 — 여덟째 멈춤 아님). 승인 기록 스키마 불변.
- ⓕ `setup` 4a — 전체 템플릿 / 만들기용 부분 목록만 / 안 함을 한 질문으로. 설치를 끝낸 프로젝트용 안내 한 줄. Claude README 「제안 시점」 · Codex/AG README는 설치 절차가 그 단계를 묻지 않고 이 절을 가리킨다. 권한 생성기 문자열 · 생성물(`permissions-build.json` `_comment` · `mcp-surface.json` `mechanism`) 각 한 줄. 템플릿 항목 불변.
- ⓖ `plain-language` · `project-context` — 사례부터 · 겹치지 않는 표지 · 생성 프로그램 화면 문구는 적용 대상 아님(SAP 업무 용어) · 묶음 「최대 4」. `development-loop` — 작업자 결정은 조용한 기록 단계에서.
- ⓗ `interactive/DESIGN.md` §13 신설 + §11 머리 한 줄 + §11 밖 옛 동작 문장 네 곳 정정(§3 `interview-sweep` 설명 · `permissions-build` 설명 · 구현 위임 7항 · §12-4 — 계획이 짚은 둘에 메인이 찾은 둘). 플러그인 0.13.5 → **0.14.0** · 생성물 재생성.

**실행 중 메인이 정한 것**(묻지 않았다).
- ① **적재 초과의 처리.** 1물결 합류 뒤 607,643 B, 2물결 합류 뒤 595,918 B로 분기점 593,438 B를 넘었다 — 파내기 절차가 질문 기준의 정본이 되며 +10 KB 커졌고, `create-program` 본문이 목표(≤107,000 B)에 3,943 B 못 미쳤다(작업자 보고: 남은 것은 안전 · 리뷰 · 완료 문구와 손대지 말라 한 절뿐). 메인이 `interview-sweep` · `approval-gates`에서 **같은 뜻을 두 번 말하던 문장만** 줄여 592,296 B로 맞췄다(규칙 · 조건 · 절차 불변 — 커밋 `68c17e3a`). **기각:** Phase 1A 페르소나 줄의 상담가 링크 15개를 색인 링크 하나로 바꾸는 안 — 본문 −950 B에 계측 대표 파일(13,410 B)이 1-hop에서 빠져 선을 쉽게 넘지만, 에이전트는 여전히 상담가 문서를 읽으므로 **계측을 속이는 것**이다(작업자도 같은 이유로 손대지 않았다).
- ② `create-program` Phase 3.5의 어댑터 README 링크 셋을 지운 것을 받아들였다 — `interactive/core` 밖이라 적재와 무관하고, 작업자 기동은 Phase 4 · 6이 여전히 어댑터 README를 가리킨다.
- ③ 정리본이 여럿일 때 「이 정리본이 이 요청의 것인지 한 줄로 확인」(Intake form 2)은 남겼다 — 출처가 답한 것을 되읊는 자리가 아니라 **어느 출처를 쓸지** 고르는 자리다.
- ④ Phase 5~8의 「단계별 확인을 고른 경우」 문장은 남겼다 — 옵트인이 「요청할 때」로 바뀌었어도 뜻은 맞다.
- ⑤ `approval.schema.json`의 「승인 뒤 설계서가 바뀌면 승인이 무효」 · 「불일치는 재승인」은 고치지 않았다 — Gate A 예외는 해시를 다시 계산해 승인 기록의 `spec_sha256`을 고치므로 불일치가 생기지 않는다(스키마 불변 결정과도 맞다).

**계측**(원자료 `docs/reference/audits/2026-11-23-lighter-interview-data/` — 감사 문서 없음 · `.md` 없음).
- **적재**(`Q-20-load.txt` · 판L 계측기 무수정) — 분기점 `bbce5b9a` 593,438 B → HEAD **592,296 B**(−1,142 B · 본문 −10,463 · 1-hop +9,321). 판L 선 ① 2,290 토큰 · ② 0파일 · ③ 592,296 < 618,534 **전부 통과**. ⚠ 여유가 1,142 B다 — 다음 판이 1-hop 문서(`interview-sweep` 25,017 B가 가장 크다)를 늘리면 바로 넘는다.
- **질문 자리 재계수**(`Q-30-stops.csv` · 판J 계수 방식 · 판J 행마다 분기점과 HEAD의 처분) — 세 절차 합 **89 → 76행**(합쳐진 질문 둘을 한 자리로 세면 74) — `create-program` 55 → 47 · `deep-interview` 19 → 15 · `create-object` 15 → 14. 분류(사용자만 / 유도 가능 / 안전) 44 / 35 / 10 → **44 / 21 / 11** — 줄어든 것은 **유도 가능** 자리뿐이고(비율 38.2% → 25.5% · 31.6% → 20.0% · 53.3% → 42.9%), 사용자만 답할 수 있는 자리는 그대로, 안전 자리는 하나 늘었다(이미 쓴 뒤의 운반요청 변경 — 알리고 묻는다). **무조건 서는 자리 53 → 10** — 나머지는 요청 · 문서 · 지식이 그 칸을 답하지 않을 때만 선다. 빠진 자리 19 = 모델이 정하고 보임 14 · 기다리지 않는 진술 3 · 출처 1 · 설치 때로 이동 1, 새 자리 6 = 크기 점검 3 · 재사용 되말하기 · 이미 쓴 뒤 운반요청 변경 · `create-object` 정정 뒤 다시 보이기. 파내기 열 종류는 지시서가 종류별 처분을 정하지 않으므로 「사실 · 규칙은 (a) · 선택은 `model`」로 읽어 매겼다(행마다 단서). 선은 두지 않았다(기록용).
- **일관성**(`Q-40-consistency.txt`) — 다섯 뜻(확신해도 전부 묻는다 · 모든 칸이 사용자 확인으로 닫힌다 · 출처 답을 되읊어 확인 · 승인 직후 안내 화면/권한 질문 · 설계서 전체를 채팅에) 각각 「옛 동작을 현행으로 적은 문장」 **0줄**(맞은 90줄 전부 판정 — 새 동작 · 부정형 · 무관 · `DESIGN.md` §11 예외).
- **게이트**(`Q-90-gates.txt` · PowerShell) — 제품 게이트 11 · 음성시험 13 · 공방 훅 2 · `check-wiki` · `test-check-wiki` **28/29 exit 0**. 남은 1은 `doctor`의 선재 FAIL(Antigravity 설치 1.2.14 ≠ 고정 1.1.4)이고 설치본(0.13.x) ≠ 레포(0.14.0)는 WARN이다.

**정직 유보.** D-176의 ⑴~⑹은 그대로다(행동 미측정 · 안전망 한 겹 · 약한 모델의 `source`/`model` 가름 미측정 · 재사용 되말하기의 근거 1건 · 설치를 끝낸 프로젝트 · 소유자 판단 번복의 순서). 더해서 ⑺ 적재 여유 1,142 B · `deep-interview` 본문은 목표보다 2 B 작을 뿐이다. ⑻ 질문 자리 수는 **문서를 센 값**이지 실제 대화에서 서는 횟수가 아니다. ⑼ 세 흐름의 질문 기준이 같은 말인지는 문자열 검색과 마감 리뷰가 봤을 뿐, 기계 게이트는 없다. ⑽ **판Q 범위 밖에 남은 확인 자리** — 재계수 작업자가 짚은 것 가운데 셋은 남겼다: Phase 0의 플랫폼 · 릴리스 확인(설정이 없거나 낡았을 때 · 인터뷰 칸이 아닌 사전 점검이고 spec이 다루지 않는다 — 접속 런이면 메타데이터로 유도 가능하다는 판J 분류는 그대로 유효), Cloud Private 비권장 경로 의도 확인(사용자 선호), 정리본 일치 한 줄 확인(③). 지도 정정 초대는 D-176 「지도 단계는 그대로」, 재사용 되말하기는 D-176 ⓙ이 세운 자리다. 판J가 짚은 `create-object`(작업자 기동 실패 시 `main`으로 진행)와 `development-loop`(한계를 말하고 지시를 묻는다)의 어긋남도 이 판과 별개로 남아 있다.

**모델.** 실행 메인 Opus 5.5 · 병렬 작업자 Opus 5.5 · 질문 자리 재계수 하위 작업자 Opus 5.5 · 마감 독립 리뷰 Fable(회수는 다음 항목).

**영향.** 브랜치 `dryforge/panQ`(미병합 · 미푸시). `HANDOFF.md` 재개점 · `docs/RUN-PLAN.md` 판Q 행 완료 · 위키 `track-a-lifecycle.md` §13 · `INDEX.md` 두 곳.

## D-178 — 판Q 마감 독립 리뷰 회수: R-PASS · 차단 0 · 권고 5 — 넷은 문구로 반영, 하나는 기록 (2026-11-23)

**맥락.** D-177 뒤 새 컨텍스트의 읽기 전용 리뷰어(Fable)가 spec과 `git diff bbce5b9a..HEAD`를 대조했다. 판정 **approved — 차단 0 · 권고 5**. spec 이탈 · 약해진 안전 문장 · 기록의 거짓 주장은 없었다. spec K-2의 세 초점(질문 기준이 세 절차 · 정책 · 설계서 양식에서 같은 말인가 · 안전 문장 옛/새 대조 · 「제가 정한 것」이 빠져나갈 길)을 각각 확인했고, D-177의 수치는 원자료와 전부 일치했다.

**권고와 처분.**
- ① **「알아서 해줘」와 끝나는 기준이 글자 그대로는 부딪힌다 — 채택.** Step ③은 「알아서 해줘」에서 (b) · (c)를 모델이 정하게 하는데, 끝나는 기준 2(`interview-sweep`) · `create-program` Phase 1 머리 · 1A 강제 조항은 「닫힌 목록의 빈칸을 모델이 닫으면 위반」이라고만 적었다. 틀어지는 방향은 안전한 쪽(맡겼는데 다시 묻거나 Phase 1B가 거부)이지만 이 판이 없애려던 불편이 그 장면에서 되살아난다. 세 곳에 「사용자가 맡긴 (b)/(c)는 제외」 구절을 넣었다. (a) · (d)는 그대로 묻는다 — 가짜 완료 목록의 「(a) or (d)」와 이제 같은 말이다.
- ② **`create-object` 짧은 변형의 크기 점검 적용 여부 — 채택.** 「Step ③′는 객체가 담는 것(필드 · 메서드)을 센다」 한 구절. 재계수 자료 CO-N1이 「모호」로 적은 자리다.
- ③ **`create-program` 1B-1(목적 유형)에 요청이 말하지 않을 때의 처분 — 채택.** 「요청에서 · 불분명하면 묻는다 (a)」(1A-1과 같은 꼴). 재계수 CP-16이 같은 점을 짚었다.
- ④ **`deep-interview` 한 줄 요약이 기준보다 좁다 — 채택.** 목적 절과 설명문(절차 머리 · 스킬)의 「사용자만 답할 수 있는 것」에 「또는 되돌리기 비싼 것」을 붙였다. 생성물 대조(`gen-plugin-manifests --check`) 통과.
- ⑤ **D-177 「메인이 정한 것 ②」의 표현 — 기록만.** 「작업자 기동은 Phase 4 · 6이 여전히 어댑터 README를 가리킨다」는 **링크가 아니라 말로** 가리킨다(어댑터 README 링크는 지금 `create-program`에 없다). 뜻은 맞고 D-177은 append-only라 여기 한 줄로 바로잡는다.

**재측정.** 반영 뒤 적재 **592,540 B**(분기점 593,438 B 이하 · 여유 898 B · 판L 선 ①②③ 통과) · `check-links` · `check-conventions-note` · `test-spec-html` · `check-runtime-path-rename` · `gen-plugin-manifests --check` exit 0. D-177 ⑺의 「`deep-interview` 본문은 목표보다 2 B 작을 뿐」은 이제 맞지 않는다 — 그 목표는 메인이 태스크에 나눠 준 몫이었고, 선은 전체 합계다(통과).

**정직 유보.** 권고 ①의 고침은 문장을 맞춘 것이지 행동을 잰 것이 아니다 — 「알아서 해줘」 장면이 실제로 덜 묻는지는 D-176 ⑴대로 다음 실사용이 본다. 리뷰어는 `Q-30`의 행별 분류 타당성과 위 다섯 밖의 게이트 재실행은 하지 않았다(합계 대조 · `Q-90` 채록 읽기).

**영향.** 커밋 `50c10c71`. `HANDOFF.md` 재개점 · `docs/RUN-PLAN.md` 판Q 행에 리뷰 결과와 최종 적재값.

## D-179 — 넓은 조회 확인창(`prefer-sqlquery-explicit-fields`)을 DEV/QA에서 끌 수 있게: 활성 프로파일 `config.json`의 `"wideReadGuard": "off"` · PRD는 항상 묻는다 (2026-11-29)

**맥락.** 소유자 머신은 훅 6종을 사용자 설정(`~/.claude/settings.json`)에 레포 폴더 직결로 켜 두었다. 실습 프로젝트(IDES-DEV)에서 `GetSqlQuery`의 `SELECT *`마다 이 훅의 ask가 떴고, 그 프로젝트의 허용 목록에 도구가 이미 있어도 훅의 ask가 우선해 「다시 묻지 않기」로는 사라지지 않았다. 소유자: 「운영서버는 무조건 걸리는게 맞는거같은데 개발,품질은 아예 훅제거할수잇게 … 항상은아니고 사용자가 설정하는거에따라서」.

**결정.** 소유자가 정한 것 — PRD는 항상 묻는다 · DEV/QA는 사용자 설정으로 끈다 · 기본은 지금 그대로. 메인이 정한 것 — 그 계약:
- ① 자리는 활성 프로파일의 `config.json`(공유 리졸버 `readActiveConfigJson`) — `blocklistProfile`이 이미 사는 파일이다.
- ② `"off"`(대소문자 · 공백 무시) 또는 `false`만 끈다. 그 밖의 값 · 부재 · 읽기 실패는 켜짐.
- ③ tier는 활성 `sap.env`(경로는 공유 리졸버 `resolveSapEnvPath` · 판독은 훅 자체 — 아래 리뷰 회수)의 `SAP_TIER`를 날값으로 읽어 **정확히 DEV/QA일 때만** 스위치를 따른다. `normalizeTier()`는 쓰지 않는다 — 모르는 값을 DEV로 바꾸기 때문이다. PRD · 미해석 · 비정규값은 스위치와 무관하게 ask.
- ④ 설정과 tier는 ask 직전에만 읽고, 읽다 실패하면 켜짐. 페이로드 단의 fail-open(빈 stdin · 파싱 실패 → 통과)은 그대로.
- ⑤ 확인창 끝에 지금 작동하는 사실 한 줄 — 끄는 법 / PRD라 무시 / tier를 못 읽어 유지.

**기각.** (a) 사용자 설정에서 훅 항목을 지우기 — 모든 tier에서 꺼져 「PRD는 무조건」을 지키지 못한다. (b) 끌 tier 목록을 값으로 받기(`["DEV","QA"]`) — 프로파일 하나는 tier 하나라 목록이 뜻을 더하지 않고, PRD를 적는 길만 연다. (c) 환경변수 스위치 — 프로파일과 tier의 짝이 깨진다. (d) 셋업 마법사의 키 목록(`setup-state.mjs` `CONFIG_KEYS`)에 넣기 — 범위 밖이다. 셋업은 모르는 키를 이미 보존한다.

**정직 유보.** 이 훅은 비용 조언이지 안전 게이트가 아니다 — 행 추출 승인 · blocklist(`block-forbidden-tables`) · 서버 게이트는 이 스위치와 무관하다. 플러그인 판은 올리지 않았다(0.14.0 유지). 소유자 머신은 레포 폴더를 직결해 바로 먹지만, 배포본 반영은 다음 판 올림 때다. 실 SAP 무접속(P0)이며, 실사용 확인은 다음 실습에서 한다.

**독립 리뷰 회수.** 새 컨텍스트의 읽기 전용 리뷰어(Sonnet)가 diff와 리졸버 · 엔진 파서를 대조하고 임시 디렉터리에서 훅을 직접 돌려 **R-PASS · 차단 0 · 권고 5**를 냈다. 권고 셋은 「PRD는 항상」을 실제로 깨는 길이었다 — ⓐ `export SAP_TIER=PRD` 줄을 공유 리졸버의 `readDotenv`는 못 보는데 서버(`sapkit-engine/src/profile/envFile.ts`)는 본다(`export ` 접두를 벗기고 마지막 줄이 이긴다) · ⓑ 따옴표를 두 겹 벗겨 `"'DEV'"`를 DEV로 읽었다(서버는 모르는 값) · ⓒ 별칭이 가리키는 프로파일에 `sap.env`가 없으면 리졸버가 프로젝트 쪽 `sap.env`로 넘어간다(서버는 연결 자체를 거부). 셋 다 반영했다 — 위 ③의 판독을 공유 리졸버의 `readDotenv`에서 **훅 자체 판독**으로 바꿔, `sap.env`의 `SAP_TIER` 줄을 전부(`export ` 접두 포함) 모아 **모두 같을 때만** 그 값을 tier로 보고(첫 줄이 이기는 `tier-readonly-guard`와 마지막 줄이 이기는 서버 어느 쪽과도 갈리지 않는다), 따옴표는 한 겹만 벗기며, 별칭이 있는데 출처가 프로파일이 아니면 미해석으로 본다. 나머지 둘 — ⓓ 홈 경로가 깨진 경우의 시험이 실제로 그 길을 타지 않았다(fixture에 프로젝트 쪽 DEV `sap.env`를 넣어 강화) · ⓔ 서버를 `MCP_ENV_PATH`/`--env-path`로 다른 파일에 돌리면 훅은 모른다(`tier-readonly-guard`와 같은 사각 — README에 한 줄)도 반영했다.

**영향.** 훅 본체 · `test-hook-decisions.mjs` 74 → 93케이스(스위치 19 · 기존 fields 케이스는 상태 있는 fixture로 옮겨 조상 `.sapkit` 의존을 막음) · hooks README 소절 · `core/project-context.md` 표 한 줄 · `CLAUDE.md`와 CI 단계 이름의 케이스 수 · `HANDOFF.md` 재개점 · 위키 부기. 브랜치 `feat/wide-read-guard-tier`.

## D-180 — D-179 정정: 플러그인 판을 올린다 0.14.0 → 0.14.1 (2026-11-29)

**맥락.** D-179는 「플러그인 판은 올리지 않았다(0.14.0 유지) … 배포본 반영은 다음 판 올림 때다」라고 적었다. 병합 · 푸시 뒤 소유자가 `/plugin` 갱신 후 물었다 — 「고쳤는데 왜 아직 버전이 0.14야?」.

**결정.** 0.14.1로 올린다. 판 밖 수정은 하나마다 판 끝자리를 올려 왔다(0.13.1 D-167 · 0.13.2 D-172 · 0.13.3 D-173 · 0.13.4 D-174 · 0.13.5 D-175). D-179가 그 관례에서 빠진 것은 메인의 판단 착오다. 「다음 판 올림 때」는 소유자도 날짜도 없는 약속이라 배포본이 언제 이 훅을 받는지가 비게 된다. 또 설치본 버전이 그대로면 사용자가 갱신이 먹었는지를 버전으로 확인할 수 없다.

**기각.** (a) 다음 판과 묶어 올린다 — 위 이유로 기각. (b) D-179 본문을 고친다 — 이 로그는 append-only라 정정은 새 항목으로 한다.

**영향.** `interactive/plugin-metadata.json` 한 줄 · 생성물 재생성(실제로 바뀐 것은 매니페스트 4파일의 버전 줄) · `HANDOFF.md` 재개점과 📌표 · 위키 한 줄. 코드 변경은 없다. 소유자 머신은 레포 폴더 직결이라 동작이 이미 반영돼 있고, 이번에 바뀌는 것은 표시 버전과 배포본의 갱신 신호다.

## D-181 — 화면 미리보기: 설계서의 화면을 SAP GUI 모양 HTML로 · `create-program`이 설계서 직후 한 번 묻는다 · 새 스킬 `screen-preview` · 플러그인 0.15.0 (2026-12-08)

**맥락.** 소유자: 「앞으로 프로그램 설계서 나오면 .html로 sap에 화면이 어떻게 구성되는지도 같이 만들어줘. 물론 만들어주냐 아니냐 물음은 넣어주고. 즉 설계서가 ui 형태로 표현이 돼야 하는 거지. sap 화면과 동일하게 … 그에 해당하는 /skill-creator 스킬도 같이 … 좀 심플하게 sap 화면은 기본색인 blue로」(참고 = 소유자의 UniVAT 실습 매뉴얼 HTML — 캡처 기반이라 형식만 참고). 같은 요청이 「피드백 · 레슨에서 반영할 것을 골라 달라」를 함께 냈고, 마지막 수확(D-152) 뒤 쌓인 피드백 세 건(2026-10-26 · 같은 날 2차 · 2026-12-07) 가운데 2026-12-07 (b) — 설계서가 같은 패키지의 화면 배치 관례(가로 라디오 · 상태 LED)를 따르지 않았다 — 가 이 기능과 같은 뿌리였다. 판 큐 밖의 직접 요청이라 판 밖 집행이다.

**결정.** 소유자가 정한 것 — 설계서가 나오면 화면 미리보기를 만들지 묻는다 · SAP 화면과 같은 모양 · 기본 파랑 · 단순하게 · 스킬로 만든다. 메인이 정한 것:
- ① **새 스킬 `screen-preview`** — 절차 `core/procedures/screen-preview.md` · 래퍼 `skills/screen-preview/SKILL.md` · 렌더러 `tools/spec/screens-to-html.mjs`(공통 부품 `html-page.mjs`의 틀 · CSP · CLI 계약을 그대로 쓴다). 스킬 19 → 20 · 절차 25 → 26.
- ② **묻는 자리** — `spec.md`를 처음 쓴 뒤, 관문 전, **화면이 있는 프로그램에서만 한 번**(추천: 예). 관문의 질문이 아니고 그 답은 승인이 아니다 — 관문의 「질문은 정확히 하나」는 그대로다. 관문은 미리보기가 있으면 그 위치를 함께 보인다(`approval-gates.md` 한 줄).
- ③ **미리보기는 `spec.md`의 뷰** — 해시 대상도 관문 입력도 아니다. 화면에서 고치자는 말은 설계 변경이라 `spec.md`가 먼저 바뀐다. 최신 유지의 신호는 파일 존재뿐(`state.json`에 기록 없음). 초안 · 최종은 HTML 사본(D-153)과 같은 시험.
- ④ **모델은 HTML을 쓰지 않는다** — 엄격한 화면 정의(JSON · 화면 4종 · 항목 8종 · 격자 · 분할 격자)를 쓰고 렌더러가 그린다. 모르는 키 · 없는 화면 참조 · 칸 수 불일치는 원소 경로를 담아 exit 1.
- ⑤ **표본 값은 지어낸 대표값** — 합격 예시가 1순위. 미리보기를 이유로 SAP 행을 읽지 않는다(P2 불변).
- ⑥ **피드백 수확** — 2026-12-07 (b)를 `create-program` Phase 3에 「화면 배치」 한 줄로 반영(같은 패키지 리포트를 한 번 보고 따르거나, 정하고 「제가 정한 것」에 싣는다). 2026-12-07 (a)(절차형 템플릿에 선택 화면 예시)는 **미반영** — 템플릿 작업은 별건이고, 이제 미리보기가 승인 전에 배치를 보인다. 2026-10-26 두 건(활성화 거짓 성공 · 워크리스트 미등록 가설)과 2026-12-07 ④(인클루드 단독 활성화 `not_executed` 재발)는 `engine-backlog.md` §2-e에 **등재만** — 엔진 수리는 다음 별건으로 추천. 레슨(LESSONS→RULES) 쪽 새 기록은 D-152 이후 없다.
- ⑦ 플러그인 **0.15.0** — 새 스킬이라 둘째 자리를 올린다(판H 0.12.0 · 판Q 0.14.0과 같은 급).

**기각.** (a) 관문의 질문에 합치기 — 「질문은 하나」를 깨고, 미리보기 여부와 승인이 한 답에 섞인다. (b) 모델이 HTML을 직접 쓰기 — 실행마다 모양이 갈리고, 오프라인 · CSP 보장이 모델의 성실성에 걸리며, 토큰이 크다. (c) `md-to-html` 확장(설계서 문장에서 화면을 기계로 뽑기) — 설계서의 화면 서술은 기계로 뽑을 만큼 정형이 아니다. (d) 늘 만들기 — 소유자가 「만들지 말지 물음은 넣어 달라」로 정했다. (e) 참고 매뉴얼처럼 캡처를 붙이기 — 설계 단계에는 캡처할 화면이 없다. (f) 실제 행을 표본으로 — P2.

**계측.** L-20 적재(판L 측정기 · 커밋 전 작업 트리를 `git stash create`로 고정): 전체 **594,602 B**(판Q 592,540 B에서 +2,062 B — 그중 이 변경분은 **+1,866 B**(`create-program` +1,752 · `approval-gates.md` +114 · 줄끝 정규화 바이트)이고, 나머지 196 B는 D-179가 `project-context.md`에 더한 한 줄을 측정기가 함께 센 것이다 — 독립 리뷰가 바로잡았다) · 판L 선 ①②③ 통과(③ 변경 전 618,534 B 대비 여유 23,932 B). 새 절차는 `create-program`이 링크하지 않고 **이름으로만** 가리킨다(D-172의 교훈) — 묻고 예라고 답할 때만 읽힌다.

**skill-creator 시험(1회차).** 가상 설계서 3건(ALV 리포트 · 분할 화면 CRUD + 팝업 · 영어 업로드 — 고객 프로젝트 설계서는 식별 정보 누출 사고 이력 때문에 쓰지 않았다)을 스킬 있음 / 없음으로 각 1회, 검증 문장 12개씩. **있음 36/36 · 없음 30/36.** 갈린 것은 둘뿐이다 — 소유자가 요청한 SAP 기본 파랑(없음은 회색 · Belize풍 흰색) · 승인 전 초안 표시. 나머지 10개는 없음도 다 맞췄다(바탕 모델이 설계서를 충실히 그린다). 실익은 **일관성과 속도**다 — 평균 202초 대 514초(약 2.5배) · 토큰은 비슷(133k 대 130k) · 없음은 실행마다 생김새가 달랐다. 시험이 드러낸 렌더러 결함 둘(번호 배지가 단추 글자를 가림 · 팝업 아래 창의 배지가 비침)과 절차 한 줄(표본 줄은 3~8개)을 반영했다. 시험 작업 폴더는 제품에 싣지 않으려고 레포 밖(세션 임시 폴더)에 두었다 — 그래서 기록의 정본은 이 항목이다.

**정직 유보.** ⑴ SAP GUI와 픽셀 동일이 아니다(글꼴 · 간격 근사 — 페이지가 밝힌다). ⑵ 묻는 자리와 최신 유지는 절차 규범이다 — 실사용 0. 시험은 변환 전용 갈래만 쟀고 `create-program` 안의 묻는 자리는 재지 않았다. ⑶ 블록 폭은 글자 폭 근사라 아주 긴 라벨은 넘칠 수 있다. ⑷ 화면 정의는 모델이 설계서에서 옮겨 쓴 것이라 둘의 어긋남을 기계로 대조하지 않는다 — 사람이 보는 그림이 그 대조 장치다.

**독립 리뷰 회수.** 새 컨텍스트의 읽기 전용 리뷰어(general-purpose)가 diff를 대조하고 적대 입력(문자열 칸 59곳) · 이상 입력 · 헤드리스 브라우저 클릭 탐침을 직접 돌려 **R-FAIL · 차단 2 · 권고 8**을 냈다. 안전(CSP · 이스케이프 · 관문의 질문 하나 · 해시 결합 · 행 추출 금지)은 전부 통과였다. **차단 둘 다 반영** — ⒜ 창 틀이 `data-back`을 들고 있어서 `back`이 있는 창(대표적으로 결과 목록)에서 **아무 곳이나 누르면 앞 화면으로 돌아갔다**(클릭 처리기가 가장 가까운 `[data-back]`을 찾는다). 창의 표지를 `data-up`으로 바꾸고, 시험이 그 원인 속성을 고정하고 있던 단언을 고쳤으며, 「창 · 팝업 틀에 클릭 표지가 없다」를 새 단언으로 넣었다(브라우저 탐침으로 칸 · 툴바 · 창 바탕 클릭은 제자리 · 뒤로 아이콘과 F3은 되돌아감을 확인). ⒝ `HANDOFF.md` 505/500 — 판L 블록 7줄을 `handoff-archive/HANDOFF-archive-2026-09.md`로 이사(499/500). **권고 반영 7** — 관문 뒤에 설계서가 바뀌면 바뀐 줄을 다시 보인다(A1) · 승인 때는 `approval.json`을 쓴 뒤 다시 그린다(A2) · 「다시 묻지 않는다」는 기록이 없어 재개된 실행은 한 번 더 물을 수 있다고 밝혔다(A3) · 시험이 이스케이프를 **모든 문자열 칸**에서 잰다(A4) · 적재 귀속 정정(A5 — 위 계측) · `single` 범위의 `high`와 같은 열을 두 번 준 객체 줄을 거부한다(A6) · `source`는 파일 이름만 싣고 `system`은 중립 표지로 쓰라고 형식에 적었으며 제품 설계서에서 소유자 회사 제품명을 뺐다(A7). A8(잘못된 `#` 조각에서 던지는 예외 · 두 문서의 끝 줄바꿈 소실)도 고쳤다. 렌더러 게이트 58 → **64**.

**영향.** 위 세 파일 + 렌더러 게이트 `interactive/scripts/test-screens-html.mjs`(CI `node-gates`) · `create-program.md`(Phase 3 한 줄 · 묻는 자리 절 · 관문 · 보고 · 산출물) · `approval-gates.md` 한 줄 · `plugin-metadata.json` 0.15.0과 생성물 · `interactive/DESIGN.md` §14와 절차 트리 · `CLAUDE.md` 음성시험 목록 · `engine-backlog.md` §2-e · 위키 부기 · `HANDOFF.md` 재개점(판L 블록은 `handoff-archive/HANDOFF-archive-2026-09.md`로 이사). 브랜치 `feat/screen-preview`. P0(SAP 무접속).

## D-182 — 화면 미리보기 2판: 프로그램 보기(탭 · 오른쪽 기능 안내) · 시작 화면 · 주소가 곧 상태 · 여러 문서 묶음 입력 · 플러그인 0.16.0 (2026-12-15)

**맥락.** 소유자: 「(다른 프로젝트의) 화면 매뉴얼 `DESIGN.md` 기준으로 `/sapkit:screen-preview` 수정해줘 — 스킬」. 그 문서는 소유자가 실무 프로젝트에서 화면 정의 여덟 부를 한 장의 사용자 매뉴얼로 묶으며 쓴 설계 문서다(구현은 그 프로젝트 전용 Python). 문서 스스로 항목마다 「범용 / 프로젝트 전용」을 가르고 §4에 범용 이식 범위를 적어 두었다 — 기존 형식 검사 · 국제화 · 초안 · 출처 표시는 유지 · 화면 그리기와 목차 배치 분리 · 단일 프로그램은 현재 화면과 탭이면 충분 · 유형이 여럿이면 비교 화면 · 문서 사이에 겹칠 수 있는 id는 문서까지 넣어 구분 · 어느 질문으로 나눌지는 호출 측이 준다(라벨 · 프로그램 번호를 해석하지 않는다). 같은 날 다른 세션이 정의 형식 확장(`group` · `tags` · `edition` · `roster` · 칸 단위 `tag` / `hint` · 라디오 `muted` · 셀 객체 · `pinLast`)을 작업 트리에 미커밋으로 남겼다 — 손대지 않고 따로 커밋했고(`0ebcbdcd`) 이 결정은 그 위에 놓인다. 판 큐 밖의 직접 요청이라 판 밖 집행이다.

**결정.**
- ① **프로그램 보기** — 왼쪽 화면 목록 · 설명과 위쪽 범위 띠를 걷고, 프로그램(`group`, 없으면 문서 전체)마다 보기 하나를 둔다: 머리글(방식 `edition` · 첫 화면의 범위 표지 · 그 프로그램을 여는 `roster` 항목의 상태 「기본 사용 / 조건부」와 조건 `sub`) · 제목 · 번호 탭(01부터 · 팝업 포함 · 번호는 위치이지 실행 순서가 아니다) · **왼쪽 SAP 창 · 오른쪽 기능 안내**(`about` 상자 + 번호 목록 · 그림과 목록의 같은 번호를 양쪽에서 강조) · 아래 단축키 안내와 「화면 넓게 보기」(안내를 접는다). 번호 끄기 토글은 없앴다 — 넓게 보기가 그 자리를 대신한다. `about`이 없는 팝업은 그 팝업을 여는 단추의 `note`를 빌린다.
- ② **시작 화면** — 프로그램이 둘 이상이거나 `roster`가 있거나 문서가 여럿일 때만 둔다. 방식(`edition`)마다 열 하나(머리 띠 = 방식 이름 · 색 · 선택적 요약 한 줄), 문서의 `roster` 구역이 행이 되고 칩은 상태대로 그린다(`go`가 있으면 링크 › · `opt` 황갈색 · `ext` 회색 상자 · `off` 취소선). `roster`가 없으면 프로그램 목록을 보이고, `roster`가 있어도 어떤 `go`도 열지 않는 프로그램은 그 뒤 「그 밖의 화면」 줄에 싣는다(모든 화면에 닿게). 프로그램 하나에 `roster`도 없으면 시작 화면 없이 바로 프로그램 보기다(종전처럼 한 번에 그림).
- ③ **주소가 곧 상태** — 화면마다(팝업 포함) 주소(`#키`)가 있다. 모든 이동은 주소 변경이라 링크 · 새로고침 · 브라우저 뒤로 가기가 그 상태를 그대로 보인다. `#home`과 빈 주소 · 모르는 주소는 시작 화면이다. 팝업은 `over` 창(없으면 바로 앞의 창) 위에 뜨고 그 창은 흐려지며 조작이 막힌다(`inert`). F8 = 실행 또는 팝업의 첫 단추 · F3 = `back` → 없으면 시작 화면 · Esc = 팝업 닫기(`over`로). 화면을 바꾸면 넓게 보기를 풀고 스크롤을 처음으로 되돌린다.
- ④ **여러 문서 묶음 입력** — 렌더러가 화면 정의 대신 묶음 `{ title, question?, summary?, documents }`도 받는다. 경로는 묶음 파일 기준 상대 경로이고 문서마다 기존 검사를 그대로 돌린다(오류에 `documents[i] (경로)`를 붙인다). 묶음에서는 주소에 문서 번호가 붙는다(`2-sel`) — id는 문서 안에서만 유일하면 된다. 시작 화면이 있는 단일 문서에 id가 `home`인 화면이 있을 때도 번호를 붙인다(`#home`과 겹치지 않게). `edition`은 모든 문서에 있거나 아무 문서에도 없어야 하고, `summary`의 열쇠는 어느 문서의 방식이어야 한다. 묶음이 읽는 문서를 출력 경로로 주면 거부한다(정의가 HTML로 덮이지 않게). **어느 질문으로 나누고 무엇을 함께 묶을지는 사용자가 준다** — 렌더러는 라벨이나 프로그램 번호를 해석해 분류하지 않는다.
- ⑤ **그리기와 배치 분리** — SAP 창을 그리는 코드(창 · 팝업 · 블록 · 격자 · 고정 열)는 주소 열쇠를 함수로 받는 것 말고는 바꾸지 않았다. 바꾼 것은 그 둘레(머리글 · 탭 · 안내 · 시작 화면 · 스크립트 · 조립)다.
- ⑥ **형식은 그대로** — 기존 정의는 검사도 화면도 전부 그대로 통과한다(어느 화면에도 닿는다). `roster.newLine`은 받아들이되 효과가 없다(시작 화면은 구역마다 한 줄이다).
- ⑦ 플러그인 **0.16.0** — 새 스킬은 아니지만 입력이 하나 늘고(묶음) 페이지 구조가 바뀌어 둘째 자리를 올린다.

**기각.** (a) 그 프로젝트의 Python 구현을 옮겨 오기 — 자료가 고정돼 있고 방식 이름 조합 · 전용 프로그램 찾기 같은 그 프로젝트 전용 규칙이 섞여 있다. 문서 스스로 범용 범위를 갈라 두었다. (b) 질문 · 비교 축을 `roster` 라벨이나 프로그램 번호에서 추론 — 문서 §4가 금지했고, 라벨의 언어와 회사 관례에 묶인다. (c) 묶음 대신 문서마다 HTML + 시작 파일 — 그 매뉴얼의 이전 형태였고, 파일 여러 개는 메일 · 메신저로 보내기 어렵다. (d) 번호 끄기 토글 유지 — 넓게 보기와 겹치는 조작 둘이 된다. (e) 시작 화면을 늘 두기 — 프로그램 하나에서는 한 번 더 누르게만 만든다.

**계측.** 렌더러 게이트 `test-screens-html.mjs` **106 → 149**(그 앞 다른 세션 몫 64 → 106 · 새 단언: 탭 · 시작 화면 유무 · 팝업 `over` 기본값 · 빌린 설명 · 머리글 상태 · 묶음 주소 · 열 · 요약 · 문서 사이 번호 열쇠 비충돌 · 묶음 거부 8종 · CLI 3종 · id `home` 충돌 2종 · 3언어 문구 · 페이지 9종의 **도달성**(시작 화면에서 링크 · 탭 · 단추를 따라 모든 화면에 닿는다)과 **참조 실재** · 묶음 · 방식 · `roster` · `group` · 화면 이름까지 모든 문자열 칸에 표지를 넣은 묶음 페이지의 이스케이프). 렌더러 사본을 일부러 망가뜨린 **오염 사본 14종을 게이트가 전부 잡는다**(이스케이프 7 · 묶음 주소 3 · 「그 밖의 화면」 줄 · 머리글 상태 우선순위 · 출력 경로 가드 · 팝업 `over` 기본값 — 사본은 세션 임시 폴더). 헤드리스 Chrome 클릭 탐침 **18/18**(합성 묶음 · 시작 화면 → `roster` 링크 → 툴바로 팝업 · 아래 창 `inert` → Esc · ✕ · F3 · F8 · 팝업 F8 · `back` 없는 F3 → 시작 화면 · 브라우저 뒤로 · 탭으로 팝업 직행 · 넓게 보기 접힘과 화면 이동 시 풀림 · 번호 양방향 강조 · 모르는 주소 — 탐침은 세션 임시 폴더에 두고 싣지 않았다). 그 프로젝트의 실제 정의 여덟 부를 묶어 1366×768 · 1600×800 · 800×900으로 찍어 기준 문서의 배치와 대조했다(로컬 전용 · 레포에 넣지 않음). L-20 적재는 재지 않았다 — `create-program`도 그 링크 대상도 바꾸지 않았고, `screen-preview.md`는 이름으로만 가리켜진다(D-172).

**정직 유보.** ⑴ 브라우저 동작은 게이트가 아니라 일회성 탐침이 쟀다 — 게이트는 DOM을 돌리지 않으므로 스크립트 회귀는 정적 단언(표지 · 속성)으로만 잡힌다. ⑵ 묶음 입력은 절차에 「사용자가 한 장을 원할 때」로만 적었다 — 실사용 0. ⑶ 시작 화면 열은 둘을 기준으로 짰다 — 방식이 셋 이상이면 열이 좁아진다(1,120px 이하는 한 열). ⑷ 화면 정의와 설계서의 대조는 D-181 ⑷ 그대로 사람 몫이다. ⑸ 팝업으로 시작하는 `group`은 그 팝업의 `over`가 앞 묶음의 창이면 그 창 위에 자기 머리글을 띄운다 — 형식이 막지 않고, 정의를 쓸 때 묶음의 첫 화면을 창으로 두는 것이 자연스러워 그대로 둔다.

**독립 리뷰 회수.** 새 컨텍스트의 읽기 전용 리뷰어(general-purpose)가 diff를 대조하고 CDP 탐침 26단계(전부 기대대로 · JS 오류 0) · 적대 문자열 · 오염 사본을 직접 돌려 **R-FAIL · 차단 2 · 권고 5**를 냈다. CSP · 외부 참조 · 묶음 주소 참조 150개 · 정보 누출(추가된 Z 식별자는 `ZTEST01` · `ZT01`뿐)은 통과였다. **차단 둘 다 반영** — ⒜ `roster`가 있으면 `go`가 열지 않는 프로그램에 닿을 길이 없었다(왼쪽 화면 목록을 걷은 뒤라 종전보다 퇴보 · 「기존 정의 전부 통과」가 검사 단계에서만 참이었다). 「그 밖의 화면」 줄을 더하고 게이트에 도달성 단언을 넣었다. ⒝ 새 출력 자리를 게이트가 지키지 못했다 — 이스케이프 7곳과 묶음 주소 3곳을 빼도 131이 초록이었다. 모든 문자열 칸에 표지를 넣은 묶음 페이지 시험 · 참조 실재 단언을 넣고 오염 사본 14종으로 확인했다(처음 12/14 — 블록 단추 `to`가 묶음 자료에 없었고 머리글 상태 시험이 우선순위를 가르지 못했다 — 보강 뒤 14/14). **권고 반영 4** — 묶음 문서를 출력 경로로 주면 거부(R1) · 절차서에 묶음 위치 · 초안 판정 · 최신 유지 · 산출물(R3) · 머리글 상태는 첫 화면을 여는 항목이 정한다(R4 — 종전엔 `roster` 순서에 따라 바뀌었다) · 읽을 수 없는 문서 오류에 `documents[i]` · 낡은 주석(R5 일부). R2(`HANDOFF.md` 미갱신)는 병합 전 갱신으로 닫았다. R5의 「팝업으로 시작하는 묶음」은 유보 ⑸로 남겼다.

## D-183 — 선택 훅 `block-forbidden-tables`: 예시 설명 행이 규칙으로 읽혀 모든 Z 테이블에 확인창 — 그 행을 걷는다 · 플러그인 0.16.1 (2026-12-20)

**맥락.** 소유자가 다른 SAP 프로젝트에서 쓴 수정 요청서: `GetSqlQuery`·`GetTableContents`로 Z 테이블(개인정보 없는 지급 헤더)을 읽을 때마다 확인창이 뜨고, 프로젝트 `blocklistProfile`을 `standard`로 바꿔도 그대로다. 원인은 `interactive/core/policies/data-protection/custom-patterns.md`(등급 `minimal` · 동작 `warn`)의 첫 행 `` `Z*` / `Y*` with PII content ``다. 훅은 표의 첫 칸을 규칙으로 읽고 첫 토큰만 쓰므로(동결된 파서 — 훅 머리 주석) 그 칸이 `^Z[A-Z0-9_]*$`가 되어 **모든 Z 테이블이 모든 프로필에서 ask**였다(등급 `minimal`은 셋 다에 들어간다). 같은 행의 셋째 칸은 「Must be listed here case by case」, 파일 머리 문단은 「어느 것이 개인정보인지는 프로젝트마다 판단해 구체 이름을 적어라」로 반대를 말한다. 레포 안 실측(세 프로필 × 11개 이름): Z 이름은 전부 ask · `YFOO`는 통과 — `Y*`는 첫 토큰이 아니라 **애초에 컴파일되지 않았다**(요청서의 「`Y*`도 같다」는 이 부분만 틀렸다. 이 틈은 판3.6 재저작 때 `copy-baseline.md`에 「`Y*` 커버리지 0 — 동결·별건」으로 적혀 있었다). 정본 층인 서버 blocklist(`sapkit-engine/src/safety/blocklist.ts`)에는 Z/Y 규칙이 없다.

**결정.** 메인이 정했다.
- ① **그 행을 걷는다**(요청서는 첫 칸을 산문으로 바꾸자고 했다). 산문 첫 칸이 규칙이 되지 않는 것은 `exactNamesIn`이 괄호·공백 토큰을 버리는 덕이라 우연에 기대고, 같은 안내는 이미 파일 머리 문단에 있다. 그 자리에 「일부러 포괄 행을 두지 않는다 — 두면 훅이 모든 고객 테이블을 잡는다」 한 문장을 남겼다. 훅 코드는 그대로다.
- ①-b **구체 패턴 세 행을 한 칸 하나씩 여섯 행으로 나눈다**(독립 리뷰 차단 회수 — 아래). `ZHR_*, ZPA_*` · `ZCUST_*, ZKNA_*` · `ZLFA_*, ZVEND_*`는 파서가 칸의 첫 토큰만 등록하므로 `ZPA_*` · `ZKNA_*` · `ZVEND_*`가 **원래부터 규칙이 아니었고**, 지운 포괄 행이 그 셋을 우연히 덮고 있었다(레포는 이를 `docs/reference/run-archive/RUN-PLAN-briefs-2026-08.md`에 「`ZPA_*`류는 `^Z…`가 우연 커버」로 적어 두었다). 행을 나눠 여섯이 모두 제 행으로 묻게 했다 — 이 변경 전과 같은 판정이다. `table_exception.md`의 패턴 문법에 「한 칸 여러 이름은 정확한 이름만 · 와일드카드는 한 행에 하나」를 한 줄 더했다.
- ② **판정 시험 9케이스**(`test-hook-decisions.mjs` 93 → 102): `ZFOO`가 `standard`와 `strict`(내장 등급 전부)에서 통과 · `YFOO` `strict` 통과 · SQL 소문자 `FROM zfoo_hdr` 통과 · `ZHR_X` · `ZPA_X` · `ZKNA_X` · `ZVEND_X`는 ask · extend 목록에 적은 Z 테이블은 deny. **음성 확인**: 옛 행을 되살리면 앞의 셋이 실패한다(`YFOO`는 옛 행에서도 통과하므로 앞으로 `Y*` 행이 생기는 것을 지키는 몫이다). 행을 나누기 전(포괄 행만 지운 상태)에는 `ZPA_X` · `ZKNA_X` · `ZVEND_X` 셋이 통과했다 — 그 셋의 시험이 그 퇴행을 잡는다.
- ③ **훅 README에 프로필 절**: 프로필은 누적이다(`standard` ⊃ `minimal`) · Z/Y는 이름만으로는 걸리지 않는다 · 개인정보 Z 테이블은 훅 `.sapkit/blocklist-extend.txt`와 서버 `MCP_BLOCKLIST_EXTEND`(프로파일 `sap.env`)에 직접 적는다 · 내장 목록을 통째로 끄는 것은 `custom`이고 그것은 **훅 층의 이야기**다(서버는 `custom`을 모르고 기본 `standard`로 작동한다).
- ④ 플러그인 **0.16.1** — 판 밖 수정은 하나마다 끝자리를 올린다(D-180의 관례).

**기각.** (a) **포괄 행을 살리고 `Y*`까지 컴파일되게 고치기**(판3.6 기록이 읽은 방향) — 모든 고객 테이블이 모든 프로필에서 ask가 되면 SAP 개발 대부분이 일어나는 Z 영역에서 확인창이 일상이 되고, 정말 민감한 구체 패턴의 ask와 구별되지 않는다. 행 자체가 「with PII content」라는, 파서가 판단할 수 없는 조건을 달고 있다. 정본 층(서버)과도 어긋난다. (b) 요청서대로 첫 칸을 산문으로 — ① 근거. (c) 그대로 두고 `custom`을 안내 — `custom`은 내장 목록 전부(은행 · 인증 · 인사)를 훅에서 버리는 것이라 Z 하나 때문에 쓰기에는 너무 넓다.

**안전 판단.** 이 변경이 푸는 것은 **구체 패턴 여섯 계열 밖의 Z 테이블에 대한 선택 훅의 확인창**뿐이다(여섯 계열은 ①-b로 이 변경 전과 같이 묻는다 — 시험이 잰다). 훅은 D-062 이후 기본 미설치이고, 배포 기본값에서 실데이터 2종은 권한 템플릿에 없어 하네스 권한창이 호출마다 따로 묻는다 — 이 변경과 무관하다. 소유자 머신(D-043)의 바닥선은 서버 blocklist이고 거기엔 처음부터 Z 규칙이 없었다 — 훅이 서버보다 넓게 묻던 것을 서버와 맞춘 것이다. 에이전트가 읽는 정책(L1 — 행 추출 전 범위 · 필드 · 행 상한을 보이고 승인받기 · CLAUDE.md 안전 규칙)은 바뀌지 않았다.

**정직 유보.** ⑴ 개인정보가 든 Z 테이블은 이제 **누군가 적어야** 막힌다 — 적지 않은 개인정보 Z 테이블은 훅에서도 서버에서도 이름으로 걸리지 않는다(서버는 처음부터 그랬다). 파일 끝 문장 「새 Z 테이블이 나오면 추출 전에 판단해 적어라」는 사람 · 에이전트 규범이지 기계가 아니다. ⑵ 훅 파서의 「첫 토큰만」 동결은 그대로다. 같은 틈이 다른 파일에 **두 곳** 남아 있다(이 변경 전부터 — 범주 파일 전수 스캔으로 확인): `hr-payroll.md`의 `PA9* / PB9* / PD9*` 칸(`PB9*` · `PD9*` 미등록)과 `audit-security-logs.md`의 `SWNCMONI` 칸(`SWNCT*` 미등록). 행을 나누면 그 테이블들이 새로 거부되는 **조이는** 변경이라 이 요청의 범위 밖으로 두고 별건으로 남긴다. ①-b의 문법 한 줄은 이제 그 두 칸이 문법 위반임을 적고 있다. ⑶ `core/project-context.md`의 `blocklistProfile` 행(`custom` 누락 · 「hook/server guard가 읽는다」 — 서버는 이 키를 읽지 않는다)은 이번 범위 밖이라 고치지 않았다.

**독립 리뷰 회수.** 새 컨텍스트의 읽기 전용 리뷰어(general-purpose)가 main과 이 브랜치의 파서 등록 목록을 뽑아 대조하고 훅을 직접 돌려 **R-FAIL · 차단 1 · 권고 2**를 냈다. 진단 · 서버 안전 · 게이트 · 보관소 이사(724 B 동일) · 정보 누출은 통과였다. **차단 반영** — ⒜ 포괄 행만 지우면 `ZPA_*` · `ZKNA_*` · `ZVEND_*`가 모든 프로필에서 조용히 통과했다(main에서는 ask). 원래 결정문이 「구체 패턴 행은 그대로다」라고 적은 것이 거짓이었다 — ①-b · 시험 3건 · 안전 판단과 유보 ⑵ 정정. **권고 둘 다 반영** — ⒝ `table_exception.md`의 「`/`나 `,`로 여러 이름」이 와일드카드 칸에서는 거짓 → 문법 한 줄. ⒞ 훅 README의 「`custom`이면 그 파일이 없을 때 무엇이든 통과」가 부정확(extend 목록은 여전히 얹히고 동적 참조는 여전히 묻는다) → 문장 정정.

**영향.** `custom-patterns.md` 포괄 행 삭제 · 한 문장 · 구체 패턴 세 행 → 여섯 행 · `table_exception.md` 문법 한 줄 · `test-hook-decisions.mjs`(fixture 한 줄 + 9케이스) · 훅 README 절 · `plugin-metadata.json` 0.16.1과 생성물 4파일 · CI 단계 이름과 주석 · `CLAUDE.md` 음성시험 계수 · 위키 부기 · `HANDOFF.md` 재개점. 엔진 · 번들 · 서버 게이트 무변경. 브랜치 `fix/z-table-blanket-ask`. P0(SAP 무접속).

## D-184 — 행 데이터 조회 방식을 셋업의 질문 하나로: 「민감 테이블은 매번 승인 / 전부 바로 조회(DEV/QA만)」 — 스위치는 `sap.env`의 `MCP_BLOCKLIST_PROFILE` 한 줄 (2026-12-20)

**맥락.** D-183 직후 소유자: 「내가 원한 건 select 쿼리를 옵션에 따라 승인도 받아야 하지만 아예 다 조회도 될 수 있는 옵션도 할 수 있게 해 달라고 한 건데 … 이 부분이 해결된 게 맞아?」 · 「이걸 처음 셋업할 때 결정할 수 있는 거냐고」 · 「응 그렇게 바꿔줘」. 실측: 소유자가 「전부 조회」로 맞춰 둔 프로파일 하나의 조회 경로를 층마다 쟀다(SAP 무접속 — 훅 실행 · 서버 blocklist 소스 직접 실행). 훅 테이블 차단(`custom`)과 `SELECT *` 확인(`wideReadGuard: off`)은 열려 있었지만 ⒜ 서버는 `sap.env`의 `MCP_BLOCKLIST_PROFILE=custom`을 모르는 값으로 보고 **조용히 `standard`**로 읽어 BKPF · VBAK을 묻고 LFA1 · USR02를 거부했다(서버의 「전부 열기」 단어는 `off`) ⒝ 에이전트가 읽는 `data-extraction-policy.md`에는 프로필 개념이 없어 「목록에 있으면 거절」이 무조건이었다 ⒞ 셋업은 서버 강도를 「몇 단계 중 하나」로만 물었고, 훅의 값(`config.json`)은 따로, `wideReadGuard`는 아예 쓸 수 없었다(`setup-state.mjs`의 `CONFIG_KEYS`에 없음) · 값 검사도 없어 `custom`이 그대로 적혔다. 같은 뜻에 이름이 둘(`custom` / `off`)이고 자리가 셋이라, 한 군데만 열려 있었다. **D-183은 이 요청을 풀지 못했다** — 그것은 `standard`에서 Z 테이블에 묻던 결함 하나였다.

**결정.** 소유자가 정한 것 — 셋업에서 질문 하나로 고른다 · 「전부 바로 조회」는 운영(PRD)에서 막는다. 메인이 정한 것:
- ① **스위치는 한 줄** — 활성 프로파일 `sap.env`의 `MCP_BLOCKLIST_PROFILE`(`standard` = 매번 승인 · `off` = 전부 바로 조회). 서버가 이미 읽는 줄이라 엔진은 바꾸지 않고, **선택 훅 둘이 같은 줄을 읽게** 했다: `block-forbidden-tables`는 `off`면 내장 · custom 목록을 쓰지 않고(extend 목록은 그대로 거부), `prefer-sqlquery-explicit-fields`는 `SELECT *` 확인창을 끈다. 둘 다 **같은 `sap.env`의 `SAP_TIER`가 정확히 DEV/QA일 때만**이다(PRD · 못 읽음 · 줄끼리 다름 → 열지 않는다). 읽는 규칙은 공용 해석기의 새 함수 `readServerKeys` · `readOpenReads` 하나로 모았다 — `SELECT *` 훅이 D-179에서 따로 갖던 tier 읽기도 이리로 옮겼다(판정 불변 — 기존 31케이스 그대로 통과).
- ② `config.json`의 `blocklistProfile: "off"`도 훅에서 같은 뜻으로 받는다 — DEV/QA가 아니면 strict로 떨어진다(오타와 같은 대우). 셋업은 같은 단어를 여기에 **거울로** 적어, 에이전트가 프로젝트 문맥에서 고른 방식을 볼 수 있게 한다.
- ③ **셋업 질문 하나**(`setup.md` Step 2-b): 연결 키를 다 받은 뒤 「민감 테이블은 매번 승인(권장 · 기본) / 전부 바로 조회(DEV/QA일 때만 제시)」. ②를 고르기 전에 무엇을 내려놓는지(개인정보 테이블도 묻지 않음 · extend 목록만 남음)를 말한다. 훅 값은 따로 묻지 않는다. 기존 프로파일에 서버가 모르는 값(`custom`)이 있으면 「서버는 줄곧 ①로 읽어 왔다」고 알리고, 스크립트는 값이 있는 줄을 덮어쓰지 않으므로 **고칠 한 줄을 보여 주고 손으로** 고치게 한다(DEV/QA 규칙을 함께 말한다 — 손 편집은 아무것도 검사하지 않는다). ②를 고를 때 하네스 자체의 권한 확인창은 별개라는 것(행 데이터 두 도구는 플러그인이 까는 권한 목록에 없다 — 사용자가 자기 설정에서 허용하지 않는 한 호출마다 물을 수 있다)도 말한다.
- ④ **`setup-state.mjs`가 거부한다** — `MCP_BLOCKLIST_PROFILE`이 서버가 아는 넷(`minimal` · `standard` · `strict` · `off`) 밖이면(`custom`에는 「서버에서 전부 조회는 off」 안내), `off`인데 **쓰고 난 `sap.env`를 서버처럼 읽어**(`export ` 접두 · 따옴표 한 쌍) `SAP_TIER` 줄이 없거나 하나라도 DEV/QA가 아니면 — 기존 값은 덮어쓰지 않으므로 입력의 tier가 아니라 파일에 남을 tier를 본다 —, `blocklistProfile`이 훅이 아는 다섯 밖이면, 그리고 `config.json`의 `off`인데 활성 프로파일의 결과 `sap.env`가 off · DEV/QA가 아니면(거울이 어긋나지 않게). 서버는 tier를 보지 않으므로 **셋업이 쓰는 길에서 PRD 프로파일에 `off`가 들어가는 것을 막는 기계 층은 셋업이다** — 손 편집은 막지 못한다.
- ⑤ **에이전트 정책** — `data-extraction-policy.md` Core Rule에 예외 절: 「전부 바로 조회」(`blocklistProfile: "off"`)면 내장 목록 · `warn` 알림 · 건별 질문을 하지 않고 바로 읽는다. 남는 셋: extend 목록은 거부 · 운영 시스템이면 기본(`standard`)으로 대한다 · **서버가 마지막 말** — 그래도 `deny`/`ask`가 오면 서버 줄이 `off`가 아니므로 서버를 따르고(`acknowledge_risk` 규칙 그대로) 고칠 줄을 알린다. `approval-gates.md` Gate B에 **(b2)** 「셋업에서 고른 전부 조회」를 (a) 건별 승인 · (b) D-043 바닥선 옆에 세웠다 — 그 절이 두 층만 알면 에이전트가 여전히 건별로 물어 처음 불만이 그대로 남는다. 절차 둘이 이름으로 인용하는 (c)(서브에이전트 · 배치 금지)는 이름을 그대로 두고 (b2)에도 걸린다. `vocabulary.md`의 「항상 건별」은 「기본값으로 건별」. `table_exception.md` 프로필 목록 · `project-context.md`(D-183 유보 ⑶의 `blocklistProfile` 행 정정 포함) · 훅 README 같은 내용.
- ⑥ 플러그인은 **0.16.1 그대로** — D-183과 같은 미배포 판에 싣는다(둘 다 아직 `main` 밖).

**기각.** (a) **서버가 `custom`을 `off`로 읽게** — 서버의 「모르는 값은 기본값 아래로 못 파고든다」를 깨고, 오타 하나가 바닥선을 없앨 수 있다. (b) **셋업이 세 자리(`sap.env` · `config.json`의 `blocklistProfile` · `wideReadGuard`)를 따로 맞춰 적기** — 처음 구상이었다. 프로파일 쪽 `config.json`이 있으면 훅은 그것을 읽고 셋업이 쓰는 프로젝트 쪽은 가려진다(공용 해석기의 `locate` — 소유자 프로파일 셋이 실제로 그렇다). 자리가 셋이면 갈라지는 것이 이번 사고 자체다. (c) **엔진에 tier 한정을 지금 넣기** — 재번들 · 출처 핀 · 서버 게이트 박제가 따르는 별건이다. 셋업과 훅이 한정을 지고, 엔진은 `engine-backlog.md` §2-f에 등재했다. (d) 「전부 조회」 때도 에이전트가 한 줄 알리게 — 소유자가 원한 것은 묻지 않는 조회다. 대신 정책은 extend 목록과 서버의 거부를 남겼다.

**안전 판단.** 배포 기본값은 그대로 잠겨 있다 — 셋업의 권장 · 기본은 ①(`standard`)이고, `off`는 사용자가 셋업에서 고른 DEV/QA 프로파일에서만 생긴다(「여는 쪽이 옵트인」 — D-043 ③). D-043은 소유자 머신의 건별 승인을 서버 바닥선으로 대체했는데, `off`는 **그 바닥선까지 사용자가 직접 걷는 선택**이다 — 그래서 질문 앞에 무엇을 내려놓는지 말하게 했고, extend 목록(사람이 손으로 적은 거부)은 어느 층에서도 남는다. **이 레포의 개발 세션 규칙(`CLAUDE.md` 「안전 규칙」 · `AGENTS.md` P2)은 바꾸지 않았다** — 그것은 이 공방의 세션이 지킬 더 엄한 규칙이고, 이번 변경은 제품 사용자가 고르는 옵션이다.

**정직 유보.** ⑴ **서버는 PRD에서도 `off`를 따른다** — 사람이 PRD 프로파일 `sap.env`에 손으로 `off`를 쓰면 서버가 연다(훅은 열지 않는다). 셋업이 자기가 쓰는 길을 막을 뿐이고, `standard` → `off` 전환 · 기존 `custom` 정정은 손 편집이라 검사가 없다 — `engine-backlog.md` §2-f-1. ⑵ 에이전트가 정책 예외를 실제로 따르는지는 재지 않았다(실사용 0) — 문서 규범이다. ⑶ 셋업 질문은 절차 문서이고 그 대화를 재는 시험은 없다 — 기계로 재는 것은 `setup-state.mjs`의 값 검사(시험 120 → 152)와 훅 판정(102 → 123)이다. ⑷ 소유자 프로파일의 `custom`은 고치지 않았다 — 사용자 머신의 프로파일 파일이고 바닥선을 여는 변경이라 소유자 확인 뒤에 한다. ⑸ Codex는 행 데이터 2종이 `disabled_tools`로 막혀 있어 이 옵션과 무관하다. ⑹ **「전부 바로 조회」는 플러그인 자신의 질문만 걷는다** — 하네스의 권한 확인창은 배포 기본이 잠긴 채라(두 도구는 어떤 권한 목록에도 없다) 사용자가 자기 설정에서 두 도구를 허용하지 않는 한 남는다. 셋업은 그것을 대신 열지 않는다 — 배포 기본값 잠금(D-043 ③)을 셋업이 풀면 그것이 곧 자동 승인이다. 소유자가 「그래도 묻는다」를 다시 볼 수 있는 자리가 여기다.

**계측.** 훅 판정 시험 **123/123**(테이블 16 · `SELECT *` 5 신설). 변이 일곱 — 테이블 훅이 `sap.env`의 `off`에 tier를 안 보면 4건, `off`를 무시하면 5건, `SELECT *` 훅이 그것을 무시하면 3건, 중복 줄을 서버처럼 마지막으로 읽으면 4건, 별칭 부재 가드를 빼면 2건, `export` 뒤 탭도 접두로 보면 1건이 실패한다. `setup-state` 시험 **152/152**(모르는 값 · `custom` · PRD의 `off` · tier 없는 `off` · 훅 값 오타 거부 · DEV/QA의 `off` 적용 · **기존 PRD 파일 + 입력 DEV의 `off` 거부 · `export SAP_TIER=PRD` 거부 · 기존 DEV 파일에 `off`만 적용 · 거울 불일치 거부 · 거울 일치 적용 · 손으로 적힌 PRD + `off`는 거부 없이 경고**). 그 변이 셋 — 입력 tier만 보면 6건, `export`를 모르면 1건, 거울 검사를 빼면 2건이 실패한다. 서버 판정(소스 직접 실행): `standard` / `custom` → BKPF 확인 · LFA1 · USR02 거부, `off` → 전부 통과.

**독립 리뷰 회수.** 새 컨텍스트의 읽기 전용 리뷰어(general-purpose)가 **R-FAIL · 차단 1 · 권고 5**를 냈다. 설계 · 서버와 같은 `sap.env` 읽기 · 훅의 fail-closed · extend 거부 · D-096(훅은 프로세스 env를 보지 않는다) · D-179 불변 · 정보 누출 없음은 통과였다. **차단** — 셋업이 **입력의** tier만 봐서, 기존 PRD 프로파일(서버 줄 빈칸)에 입력 `SAP_TIER=DEV` · `off`를 주면 PRD는 덮어쓰지 않고 `off`만 채워 **운영 프로파일이 전부 열렸다**(리뷰어 실측). 반영: 쓰고 난 파일을 서버처럼 읽어 판정하고 시험 3건. **권고 반영** — ⒜ 셋업 문서가 「고쳐 쓰기를 권한다」고 했지만 스크립트는 값이 있는 줄을 덮어쓰지 않는다 → 「한 줄을 보여 주고 손으로」로 고치고 손 편집 무검사를 유보 ⑴에 ⒝ 하네스 권한 확인창이 남는다 → 셋업 문서 · 훅 README · 유보 ⑹, 그리고 같은 자리에서 찾은 `approval-gates.md` Gate B (b2) ⒞ `config.json`의 `off`가 서버 줄과 어긋날 수 있다 → 셋업이 거울 불일치를 거부 ⒟ 시험이 주장보다 얇다 → 훅 6건 · 셋업 5건 추가와 위 변이 ⒠ 쓰지 않는 반환 필드 제거 · `export` 접두를 서버와 글자 그대로(`export ` 공백 하나). 리뷰어의 탐침 스크립트를 고친 코드에 다시 돌렸다 — 기존 PRD 파일 둘은 거부, PRD의 거울 `off`도 거부, 이미 손으로 적힌 PRD + `off`는 셋업이 쓴 것이 아니라 거부하지 않되 **경고**를 더했다(시험 1건).

**영향.** `adapters/claude/lib/profile-resolve.mjs`(새 함수 둘) · 훅 둘 · `setup-state.mjs` · `setup.md` Step 2-b와 Step 3 · `troubleshooting.md` §5의 `off` 설명(「권장하지 않음 · I UNDERSTAND」 → 셋업의 답 · DEV/QA만) · `data-extraction-policy.md` · `approval-gates.md` Gate B (b2) · `vocabulary.md` 한 줄 · `table_exception.md` · `project-context.md` · 훅 README · 시험 둘 · CI 주석 · `CLAUDE.md` 음성시험 계수 · `engine-backlog.md` §2-f · 위키 · `HANDOFF.md`. 엔진 · 번들 무변경. 같은 브랜치 `fix/z-table-blanket-ask`. P0(SAP 무접속).

## D-185 — SAP GUI 화면 UX 규칙을 제품 지식으로: 한 고객 프로젝트의 화면 체크리스트에서 범용분만 `sap-gui-screen-ux.md`로 · `create-program`이 ALV나 화면이 있으면 늘 읽고 화면 미리보기도 같은 규칙으로 그린다 · 플러그인 0.16.2 (2026-12-20)

**맥락.** 소유자 요청 두 마디: 「(다른 프로젝트의) `.claude/skills/sap-gui-screen-ux/SKILL.md` 참고해서 SAP GUI UI용 스킬도 ABAP ALV 만들 때 항상 참고하게끔」, 이어서 「`/sapkit:screen-preview`에도 같이 연결되어 반영되고 ABAP 프로그램 만들 때도 따라서 호출되게」. 원본은 소유자의 다른 SAP 프로젝트(원천세 CBO) 전용 스킬(406줄 · 한국어)로, 2026-08~12에 고친 화면 결함 대부분이 문법오류·덤프 없이 **화면에서만** 드러났다는 기록이다(칸 제목 공란·중복 · 버튼 안 보임 · 편집 칸이 잠겨 보임 · 금액 100배 · 내부코드 노출). 제품에는 이미 `alv-rules.md`(조용한 실패의 기계 규칙)가 4·6단계에 걸려 있었고, 원본 기술 함정의 절반가량(칸 폭 · F4 등록 순서 · 셀 색 · CUA `<BUT>` · F4 값 표 · 선택화면 F4 · 텍스트 테이블 · 이벤트 순서 · KRW 내부 단위)은 거기와 `include-structure` · `clean-code`에 있었다. 빠진 것은 **사용자가 보는 화면** 쪽이었고, `screen-preview`(D-181)는 설계서만 읽어 이런 규칙을 몰랐다.

**결정.** 메인이 정했다.
- ① 새 지식 파일 `interactive/core/knowledge/abap/conventions/sap-gui-screen-ux.md`(영어 — plain-language § Scope). 원본에서 어느 프로젝트에도 통하는 것만 옮겼다: 화면 문구(내부코드 · 테이블명 · 예외번호 금지 · 코드는 도메인 고정값 텍스트의 이름으로 · 실패와 0건은 할 일을 말하는 메시지) · 칸 제목(세 길이 · 짧은 라벨까지 구별) · 통화/단위 참조 · 목록 제목 · 줄무늬 · 정보표 툴바 · 신호등+이름 · 전표번호 핫스폿 · 위치 유지 새로고침 · 저장 방식별 표준 편집 버튼 걸러내기 표 · 저장이 받지 않는 칸 닫기 · `check_changed_data` · 툴바 핸들러 순서 · 선택화면 `SMP_DYNTXT` · 외부 코드값 대문자 · 선택화면 이벤트 시점 · F11 = 저장만 · 확인 창 기본 「아니오」 · 상태별 버튼 끄기 · 개인정보 가리기(설계서가 정할 때만) · 끝내기 전 화면 확인. 겹치는 것은 「Covered Elsewhere」 표로 가리키기만 한다. 필수 OOP 견본이 못 미치는 세 곳은 「Where the OOP Sample Falls Short」 절로 밝혔다.
- ② `create-program` 배선: 공통 규약 표(3·4·6·8단계 · ALV 또는 화면이 있을 때) · 3단계 필독 · 4단계 위임 문장(워커에게 이름으로) · 4단계 적용 문장 · 8단계 보고 입력(사용자가 화면에서 볼 확인 목록). `sap-executor` 규칙 표 한 행 · `sap-code-reviewer` 묶음 예시 · 리뷰 점검표 §1(상황 묶음 + 점검 한 줄 — 틀린 금액 · 입력 유실 · 되돌리기 어려운 동작의 확인 창 = MAJOR, 나머지 MINOR · 화면이 있는 모든 프로그램).
- ③ `screen-preview` Step 2에 「화면 규칙의 말로 그린다」 문단: 규칙은 **설계서가 이름 댄 요소를 어떻게 보일지만** 정하고 열·팝업·버튼을 더하지 않는다. 규칙을 따르려면 설계서에 없는 요소가 필요한 자리(확인 창 없는 삭제 등)는 **모순**으로 이름 대고, 그리기는 설계서를 넘지 않는다(D-181의 「Draw, don't decide」 보존). Step 5 보고에 모순 열거.
- ④ 플러그인 **0.16.2** — 판 밖 수정은 하나마다 끝자리를 올린다(D-180 관례).

**기각.** (a) **별도 스킬로**(원본처럼) — 스킬은 설명 문구가 맞을 때 뜨는 것이라 「항상」을 보장하지 못하고 스킬 수 · 매니페스트가 바뀐다. 절차가 읽는 지식이 「ALV를 만들 때 늘」의 정확한 모양이다. (b) **`alv-rules.md`에 합치기** — 그 파일은 조용한 실패의 기계 규칙 자리이고, 이 내용은 대부분 설계 선택(문구 · 모양 · 확인 창)이라 성격이 다르다. 합치면 alv-rules가 두 배가 되고 리뷰 MAJOR 기준이 섞인다. (c) **원본 그대로** — 원천세 · 객체 이름 · ADR · 그 시스템의 우회가 섞여 있다. 특히 선택화면 라벨을 `COMMENT`+변수로 만드는 방식과 예시의 한글 문자열 직접 쓰기는 제품 `text-element-rule`과 반대라 옮기지 않았다. (d) **이번에 OOP 견본까지 고치기**(리뷰어 제안) — 견본은 필수 뼈대라 행 타입에 `WAERS`를 더하면 데이터 클래스 조회 · 시험 인클루드 · abapGit XML로 번지고, SAP 실기 없이 바꾸면 검증된 뼈대를 흔든다. 모자란 세 곳을 이름 대는 절로 대신하고 견본 수리는 별건으로 남긴다(유보 ⑵).

**정직 유보.** ⑴ 옮긴 항목은 원본 프로젝트의 화면에서 확인된 것이다. 일반화하며 더한 문장(`set_toolbar_interactive` 대안 · 합계 줄의 `rowtype` · `MESSAGE ... WITH`의 50자 · `SMP_DYNTXT`의 원인)은 제품 쪽에서 SAP 실기로 다시 확인하지 않았다 — P0. ⑵ **필수 OOP 견본(`zsapkit_oop_ex*`)이 새 MAJOR 기준 둘과 3.5에 못 미친다**: `NETPR`에 통화 칸 · `cfieldname` 없음 · 편집 그리드 새로고침 전 `check_changed_data` 없음 · 표시 트랜잭션 호출에 `CATCH` 없음(권한 없으면 덤프). 이번에는 새 파일이 그 셋을 밝히고 「베끼면 더하라」고 적었을 뿐이다 — 견본 수리는 SAP 실기를 낀 별건 추천. 견본의 편집 그리드에 `it_toolbar_excluding`이 없는 것(alv-rules가 이미 요구)과 트리 카탈로그의 영어 `coltext` 직접 쓰기도 선재 불일치로 같은 별건에 든다. ⑶ **적재**: D-172 ⓔ대로 L-20을 다시 돌렸다(작업 트리 스냅숏 — 임시 `GIT_INDEX_FILE` + `commit-tree`, 어떤 ref도 움직이지 않음). ① 2,290토큰 통과 · ② 0파일 통과(쪽지가 대신하는 파일은 대괄호 이름 표기로 1-hop 밖) · ③ 596,430 → **608,952 B(+2.1%) 미달**. ③은 다이어트 판의 선이라 내용을 더하는 변경은 넘을 수 없다. 계측은 선택군의 가장 큰 원소 하나만 세므로(새 파일이 대표가 되고 alv-rules가 「대안」으로 빠진다) 실제로 ALV 프로그램 한 번에 더 읽는 양은 그보다 크다 — 새 파일 약 20.9 KB(≈5.2k 토큰)와 본문 · 페르소나 · 점검표 몇 KB. 소유자 요청의 직접 비용이라 유지한다. ⑷ `modify-object`(기존 프로그램 작은 수정) · `analyze-code`는 배선하지 않았다 — 요청 범위(만들 때)가 아니다. 원본 스킬의 본래 쓰임은 화면 고치기였으므로 필요하면 별건. ⑸ 원본 「개선 목록」의 미적용 항목(줄 상태 아이콘 · 정렬/소계/고정 열 · 회사코드 목록상자)은 그 프로젝트에서도 만든 적이 없어 옮기지 않았다 — 위치 유지 새로고침만 견본이 이미 하고 있어 규칙으로 넣었다. ⑹ 렌더러는 그리드 칸 머리를 숨기는 방법이 없어 정보표(3.3)는 미리보기에서 머리를 단 채 그려진다 — 렌더러 무변경. ⑺ `screen-preview`는 지금도 **묻고**(추천 예) 부른다(D-181). 묻지 않고 늘 그릴지는 소유자에게 물었고 답을 기다린다.

**독립 리뷰 회수.** 새 컨텍스트의 읽기 전용 리뷰어(general-purpose)가 두 차례에 걸쳐 **R-FAIL · 차단 4 · 권고 11**을 냈다(둘째 차례는 미리보기 배선을 범위에 더한 것). 일반화 품질 · 프로젝트 고유 정보 누출 없음 · 가리킨 자리의 정확성 · 렌더러 키 실재는 통과였다. **차단 넷 모두 반영** — ⒜ 1.4가 문장을 `S_UNIFIED_CON 000`의 `&1`로 보내게 했다 — `SY-MSGV1`은 50자라 뒤가 잘린다 → `MESSAGE TEXT-xxx TYPE` 형태와 그 이유. ⒝ 필수 OOP 견본이 새 MAJOR 둘과 3.5에 못 미친다 → 「Where the OOP Sample Falls Short」 절(견본 수리는 기각 (d) · 유보 ⑵). ⒞ 8단계 보고 입력에 화면 확인 목록이 없었다 → 한 줄. ⒟ 미리보기 문단이 「설계서를 넘지 않는다」를 흐렸다 — 규칙이 확인 창 같은 **요소를 더하는** 것으로 읽혔고, 「아니오가 기본」 note가 설계서에 없는 사실이었다 → 규칙은 이름 댄 요소의 표시만 정하고, 빈 요소는 모순으로 이름 댄다 · Step 2 두 갈래에 규칙을 넣었다. **권고 반영** — 예시의 리터럴을 상수로 · 1.2 예시를 형식 있는 SORTED 표로(작법 쪽지 Core 두 줄) · 3.5 예시를 견본의 모양(`is_own_grid` · `is_row_no` · `gc_parid_*`)으로 · 4.4의 「Either way」 삭제 · 1.4 `set_optimize`가 alv-rules와 모순처럼 읽히던 것 해명 · 2.1 같은 도메인 새 데이터 요소가 검색 도움말 · 파라미터 ID를 잃는다는 것과 카탈로그 덮어쓰기 우선 · 5.1 원인 서술 완화 · 3.2 「can」 · 점검표에서 §4.1을 MAJOR로 · 화면 UX 줄을 화면이 있는 모든 프로그램에 · `sap-code-reviewer` 예시 · §8의 SAP GUI 스크립팅 문단 삭제(제품에 없는 능력) · 원본 E1에서 빠졌던 「선택화면 이벤트 시점」을 5.3으로 · 「Covered Elsewhere」 표에서 쪽지 대체 파일 둘을 링크 대신 이름으로(D-172 표기). **재확인 R-PASS** — 차단 넷이 닫혔다고 판정하고 권고 다섯을 남겼다. 넷 반영: 점검표 색인 행도 「화면이 있는 모든 프로그램」으로 · `&1` 금지를 `MESSAGE` 문으로 한정(데이터 변경 프로토콜은 메시지 클래스가 필수 — 그때는 변수마다 50자 이하) · 미리보기의 「아니오가 기본」은 렌더러에 기본 표시가 없어 버튼 `note`로, 설계서가 말하지 않으면 가정으로 이름 댄다 · 줄바꿈 둘. 다섯째(후속 과제 미기록)는 이 항목의 유보 ⑵ · ⑶이 그 기록이다.

**영향.** 새 파일 1 · `create-program.md` 5곳 · `screen-preview.md` Step 2 · Step 5 · `review-checklist.md` 3곳 · `sap-executor.md` 1행 · `sap-code-reviewer.md` 1줄 · `plugin-metadata.json` 0.16.2와 생성물 4파일 · `HANDOFF.md` 재개점(D-181 블록 8줄 보관소 이사) · 위키 부기. 엔진 · 번들 · 렌더러 · 훅 · 게이트 무변경. 브랜치 `feat/sap-gui-screen-ux`. P0(SAP 무접속).

## D-186 — `CLAUDE.md`를 200줄 이하로: 하위 프로젝트 작업 규칙은 경로 한정 규칙(`.claude/rules/`)으로 · 이력 서사와 상태 계수는 걷는다 (2026-12-20)

**맥락.** 소유자: 「200줄 넘기지 말라는 게 국룰인데 줄일 게 있어?」. 실측: 루트 `CLAUDE.md` 350줄 + 그것이 import하는 `AGENTS.md` 74줄 = 매 세션 424줄. Claude Code 공식 문서(memory 페이지)는 「Size: target under 200 lines per CLAUDE.md file. Longer files consume more context and reduce adherence.」라고 적고, import는 「don't reduce its context cost」라고 적는다. 같은 날 prompt-audit이 이 문서에서 낡은 사실 셋(번들 크기 · 훅 경로 · 취소선으로 남은 소멸 조항 — `89d8acad`)과, 「상태 수치를 복제하지 않는다」는 자기 규칙과 음성시험 계수 복제의 충돌을 찾았다(계수는 D-184에서도 손으로 갱신됐다).

**결정.** 소유자가 정한 것 — 줄인다 · 안전 규칙은 거의 그대로. 메인이 정한 것:
- ① `sapkit-engine/`·`interactive/server/` 작업 규칙과 엔진 자체 게이트는 `.claude/rules/sapkit-engine.md`로, `sapkit-cli/`·`interactive/checker/` 것은 `.claude/rules/sapkit-cli.md`로 옮긴다. `paths` frontmatter가 있어 일치하는 파일을 Read/Write/Edit할 때만 로드된다.
- ② 날짜·판 이름·D-번호로 엮은 서사와 상태 계수(도구 수 · 증거 계수 · 음성시험 계수 · 번들 바이트)는 걷는다 — 이력은 git과 이 로그가, 계수는 정본(`HANDOFF.md` 📌표 · 대장 · 각 시험의 출력)이 갖는다.
- ③ 본문에 남기는 것 — 안전 규칙 8항(출처 꼬리표 「구 R-xxx」만 뺌) · 묻는 자리 셋 · 제품 게이트 목록(CI 주석과 `check-doc-size` 주석이 「CLAUDE.md 게이트 절」을 가리킨다) · 위키 앵커(`check-wiki` ⑥) · 은퇴한 게이트·잡의 「되살리지 말 것」(한 줄로).
- ④ `.gitignore`에 `!.claude/rules/`를 더한다 — `.claude/*`가 막고 있어 그대로면 이 머신에만 남는다(두 머신).
- ⑤ 문서 계약의 `CLAUDE.md` 행에 「200줄 이하」와 `.claude/rules/`를 적는다.
결과: `CLAUDE.md` 350 → 183줄 · 규칙 파일 57 + 34줄(해당 폴더를 열 때만) · 매 세션 로드 424 → 257줄(`AGENTS.md` 포함).

**기각.** (a) **import로 쪼개기** — 공식 문서대로 같이 로드되어 비용이 그대로다. (b) **`AGENTS.md`도 줄이기** — 다른 하네스가 직접 읽는 정책 원문이고 D-025의 값 고정이 걸려 있다. (c) **별도 문서(`docs/GATES.md` 등)로 빼고 링크만** — 필요한 순간에 자동으로 읽히지 않는다. 경로 규칙은 해당 파일을 열면 읽힌다. (d) **200줄을 지금 CI 게이트로** — 요청 밖이다. 규범으로 먼저 둔다(기계화 기준은 안전 규칙 절 끝).

**정직 유보.** ⑴ 경로 규칙은 일치하는 파일을 열 때만 로드된다 — 파일을 열지 않고 `sapkit-engine`에서 `npm run gates`만 돌리는 세션은 규칙을 못 본다. 본문에 「규칙은 `.claude/rules/`」 포인터를 남겼다. ⑵ Codex·Antigravity는 `.claude/rules/`를 읽지 않는다 — 옮긴 내용은 원래도 Claude 전용(`CLAUDE.md`)이었다. ⑶ 줄인 뒤 지시 준수가 나아졌는지는 재지 않았다. ⑷ 걷은 서사 일부(판7-b 교체 · M2 인증 배선 경위 · 은퇴 사유)는 이 로그와 위키에만 남는다. ⑸ 세션을 `sapkit-engine/` 같은 하위 폴더에서 시작했을 때 루트의 `.claude/rules/`가 발견되는지와, 그때 `paths` glob이 루트 기준으로 맞는지는 확인하지 않았다(루트에서 시작하는 것이 이 레포의 관행이다).

**리뷰.** 독립 새-컨텍스트 리뷰(read-only) **R-FAIL — 차단 1**: 엔진 규칙 파일이 `sapkit-engine/` 안에서 도는 코드 블록 밖에서 `harness/…`를 맨 경로로 적어 루트 기준으로 풀리지 않던 5곳 → `sapkit-engine/harness/…`로(규칙 파일이 적은 경로 19개 실재를 기계로 확인). 안전 규칙 8항은 「의미 동일」, 제품 게이트 블록은 바이트 동일로 판정됐다. **권고 9 중 8 채택** — ① `record-attended.mjs`가 게이트가 아니라는 경고를 본문에도 한 줄(규칙 파일을 읽지 않는 세션이 CI에 넣지 않게) ② D-082 「증거 대기 ≠ 완료 · 요구 급 인하분은 실 SAP 미검증」을 보고 규약 옆에 한 줄 ③ 수술 목표치 `(300·200)` 복원(「200줄 이하」와 혼동 방지) ④ U-gate 인용을 「D-034에 보존 · 배선 우선순위는 D-040」으로 ⑤ 안전 규칙의 `(R-xxx)` 꼬리표 복원 — `docs/ARCHITECTURE.md` · `docs/PRD.md` · 템플릿 · 위키가 그 번호로 이 문서를 찾는다(「구」만 뺐다) ⑥ `check-migration-coverage`의 은퇴 근거를 D-027(계획)에서 D-029(집행)로 · 이식 장부 계열에 D-072 ⑦ 낡은 위치를 가리키던 파생 문서 셋(`checker-lineage.md` 머리말 · `docs-organ-history.md` 머리말 · `docs/ARCHITECTURE.md` 게이트 절) ⑧ superpowers 항이 여기 있는 이유 한 구절. **기록만 1** — ⑨ 하위 폴더에서 시작한 세션의 로드 여부는 확인하지 않아 유보 ⑸로 남겼다.

**영향.** `CLAUDE.md` · `.claude/rules/` 2파일 신설 · `.gitignore` · `docs/ARCHITECTURE.md` 게이트 절 포인터 · 위키(`docs-organ-history.md` §12와 머리말 · `checker-lineage.md` 머리말 · `INDEX.md`). 제품 · 엔진 · 번들 · 게이트 무변경. P0(SAP 무접속).
