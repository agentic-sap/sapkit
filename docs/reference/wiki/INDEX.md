# 콜드 층 마스터 색인

> **재생성 가능한 파생물** — 이 색인은 위키 7편과 `docs/reference/` 콜드 층 파일들을
> 훑어 만든 지도이지, 그 자체로 사실의 정본이 아니다. 결정의 '왜'는
> [`../DECISIONS.md`](../DECISIONS.md)(append-only)가, 변경 이력은 git이 갖는다. 서술이
> 정본과 갈리면 **정본이 이긴다**. 합성 일자 **2026-08-26**.

이 문서는 `docs/reference/` 아래에 쌓인 콜드 층 기록을 찾아 들어오는 **입구**다. 네
부분으로 되어 있다 — ① 위키 페이지 7편(주제별로 엮은 서사) ② 콜드 층 전수 지도(파일
단위 포인터) ③ 아카이브 2종(디렉터리 단위 포인터) ④ 원본 층 안내.

## ① 위키 페이지 7편

주제별로 결정 로그·보관소를 엮어 서사로 합성한 페이지들이다. 사실이 아니라 **맥락**을
얻으려는 사람을 위한 것이고, 각 페이지 머리의 정본 포인터가 사실의 출처다.

- [엔진 교체의 전 역사](engine-replacement-history.md) — 제품 MCP 서버가 남의 포크였다가
  자체 저작 `sapkit-engine`으로 갈아탄 40여 일(편입 → 병행 제작 → 교체 → 구 포크 은퇴)의
  연대기. 「왜 갈아탔나」와 「그 대가로 무엇을 잃었나」에 답한다.
- [브랜드 단일화 전말](brand-unification-history.md) — 제품명이 `sc4sap`에서 `sapkit`으로
  바뀌기까지, 겉이름·속이름·SAP 오브젝트명 등 여섯 갈래에 걸쳐 열 번 넘게 이어진 개명
  작업과 「도달」 공표 뒤 세 번의 회수를 다룬다.
- [트랙 A의 일생](track-a-lifecycle.md) — 하네스 트랙이 vsp CLI 백엔드 확정 → 무인 실행
  리뷰 게이트 설계 → 3축 재기준 → `unattended=sealed` 봉인 → 실행 설비 철거(renew 1차)를
  거쳐 오늘 「라우팅 규약 한 장」만 남기까지의 경위. 끝에 §10이 붙어 있다 — 그 규약이
  이미 허용하던 **user-operated abapGit** 통로에 2026-08-26 판D가 절차를 놓은 일과,
  그때 「SAP 접점을 이원화하지 않는다」를 어떻게 통과했는가, 그리고 그 통로의
  `COMPLETE`를 2026-08-31 D-144가 MCP 지선과 같은 급으로 좁힌 일. 그 뒤에 §11이 하나 더
  붙어 있다 — 2026-09-18 판I가 **사람이 개입하는 자리의 배치**를 다시 그린 일(파내기 단계
  신설 · 승인이 목록 단어에서 「뜻이 분명한 긍정」으로 · 승인 뒤 멈추는 자리를 **닫힌
  일곱**으로)과, 「멈추는 자리에 이송 생성이 없는 것이 왜 P4를 푼 것이 아닌가」. §12는
  2026-11-05 판H — 산출 문서 다섯을 같은 레이아웃의 **HTML 사본**으로도 내주되 원본이 정본으로
  남고, 승인 전 사본에는 초안 띠가 붙는 일(D-153·D-154). §13은 2026-11-23 판Q — 인터뷰의 빈칸은 전부
  열거하되 묻는 것은 사용자만 아는 것으로 줄이고, 모델이 정한 것은 「제가 정한 것」 칸에 모아 승인 때 보이는 일
  (D-176·D-177 · 판I의 「전부 묻기」를 뒤집음). §14는 2026-12-08 — 설계서의 화면을 SAP GUI 모양 HTML로 그리는
  미리보기를 설계서 직후 한 번 묻는 일(D-181 · 관문 밖 · 해시 대상 아님)과, 그 2판 — 프로그램 보기 · 시작 화면 ·
  여러 문서 묶음(D-182 · 2026-12-15).
- [검사기 계보](checker-lineage.md) — 로컬 ABAP 검사기가 외부 Go 포크(`vsp`) 편입 →
  제품 동봉 → 역할 축소(오프라인 분석 전용) → 자작 TypeScript 검사기 교체 → 서브트리
  은퇴로 「되뜰 수 없는 채록본」이 된 경위.
- [문서 기관의 역사](docs-organ-history.md) — 이 프로젝트가 결정 로그·상태 문서·판 큐를
  세우고 옮기고 잘라 온 방식. 로그 1종 신설 → 2종 확장 → 디렉터리 이전 → 규칙 이관 →
  이 위키 신설까지. 끝에 §11이 붙어 있다 — **반대 방향의 통로**(사용 현장의 교훈이
  제품으로 돌아오는 길 · D-058~D-152)와, 그 통로가 4차에서 「등재」를 넘어 수리로 가고 5차에서
  함정의 뿌리(조용히 버려지던 인자)를 고친 일. 7차(D-185)는 다른 프로젝트의 화면 체크리스트를
  범용 화면 규칙으로 옮겨 프로그램 만들기와 화면 미리보기에 걸었다(0.16.2). §12(D-186)는 핫 층
  `CLAUDE.md`를 200줄 이하로 줄이며 하위 프로젝트 규칙을 경로 한정 규칙(`.claude/rules/`)으로 옮겼다.
- [ABAP 자산 재저작사](abap-assets-reauthoring.md) — 제품이 사용자 SAP에 심는 ABAP 자산이
  상류 코드 무접촉에서 참조-재저작·개명 대상으로 뒤집힌 경위와, 그 뒤 실 SAP 검증이
  오프라인 검사기가 못 보던 결함을 두 번 잡아낸 기록. 세 번째는 실사용이 잡았다 — GUI 상태를
  읽고 쓰는 보조 함수의 결함 3곳(D-175 · 0.13.5).
- [배포·설치의 변천사](distribution-install-history.md) — 완전 오프라인 설치 · 안전 훅
  기본 미설치(서버 게이트로 무게 이전) · 제품을 단일 번들 파일로 묶는 세 가지 불변
  결정이 왜 지금 모양이 됐는가. D-148은 Codex 배선 수리와 설치 전 배포 복사본 시험을 더했다.
  D-179는 비용 조언 훅 하나를 DEV/QA에서 끌 수 있게 했다(PRD는 항상 묻는다).
  D-183은 선택 테이블 훅이 예시 설명 행 때문에 모든 Z 테이블에 묻던 것을 걷었고, D-184는 「승인 받기 /
  전부 바로 조회(DEV/QA)」를 셋업의 질문 하나 · `sap.env` 한 줄로 정하게 했다(0.16.1).
  2026-11-06 판J는 그 결정들을 측정 앞에 세웠고, 이 편의 장치에서는 걷어낼 근거가 나오지 않았다(D-157).

## ② 콜드 층 전수 지도

`docs/reference/` 직속 문서와 `designs/`·`audits/`·`templates/`의 파일 단위 포인터다.
날짜 접두 파일명은 작성일(YYYY-MM-DD)이다.

### 직속 (5)

- [ADR.md](../ADR.md) — 보조(로컬) 머신 줄기가 트랙 A "수행 레벨"(SAP 개발 작업) 결정을
  담던 ADR 로그. 분기 통합 후 활성 정본 자리를 `DECISIONS.md`에 넘기고 이력으로 보존됨
  (append-only, 무수정).
- [DECISIONS.md](../DECISIONS.md) — 레포 결정 로그의 **단일 정본**(append-only). 굵직한
  결정 1건 = 항목 1개, D-001부터 번호로 누적되며 정정도 새 항목으로 붙는다.
- [LEGACY-CATALOG.md](../LEGACY-CATALOG.md) — 옛 `phases/**`류 레거시 아티팩트가 "작업
  대기열"이 아니라 "증거 보관소"임을 사람이 읽는 분류표로 못박은 문서.
- [copy-baseline.md](../copy-baseline.md) — 차용(`class: copy`)으로 들어온 것을 자체
  문장·구현으로 재저작하는 사다리 ⑶-b의 진척 장부. 170/170 완주 기록으로 마감됨.
- [engine-backlog.md](../engine-backlog.md) — 엔진 결함 대장(**정본**). 실사용 프로젝트
  제보로 선 「엔진 백로그 13」의 15항 처분과 2026-09-09 신규 등재·소유자 결정 대기를 든다.
  ⚠ **이 층에서 드물게 정본인 파일**이다 — 콜드 층이지만 원본이 불변이 아니라, 처분이
  바뀔 때 갱신된다(신설 2026-09-09 · D-147).

### designs/ (14)

- [2026-07-13-unattended-review-gate.md](../designs/2026-07-13-unattended-review-gate.md)
  — 무인 gated write 체인의 plan-레벨 리뷰 게이트 초기 설계(v0.17 legacy — v2 rebase가
  대체, 역사 증거로 보존).
- [2026-07-14-track-a-v019-rebase.md](../designs/2026-07-14-track-a-v019-rebase.md) —
  트랙 A 실행 모델을 상류 v0.19 3축(Direct/Guided/Engine attended)으로 재기준하는 초안
  설계서(v2가 대체).
- [2026-07-14-v019-engine-analysis.md](../designs/2026-07-14-v019-engine-analysis.md) —
  재기준 단계 1 산출물. v0.19 엔진 커밋을 Codex가 read-only로 정밀 분석한 파일:행 좌표
  근거 자료.
- [2026-07-15-codex-review-of-rebase-draft.md](../designs/2026-07-15-codex-review-of-rebase-draft.md)
  — 07-14 재기준 초안에 대한 Codex 교차검토 결과("PASS with fixes", MAJOR 8건).
- [2026-07-15-fresh-review-of-rebase-v2.md](../designs/2026-07-15-fresh-review-of-rebase-v2.md)
  — 재기준 v2 확정판에 대한 새-컨텍스트 독립 리뷰(Claude opus, read-only, "PASS with
  fixes").
- [2026-07-15-track-a-rebase-v2.md](../designs/2026-07-15-track-a-rebase-v2.md) — 트랙 A
  실행 모델 재기준 설계서 v2. 실행 구조 × SAP 권한 프로필 직교 모델의 확정판(D-025
  봉인) — 라우팅 규약의 원 정본.
- [2026-07-16-integration-hardening-roadmap.md](../designs/2026-07-16-integration-hardening-roadmap.md)
  — sap-agentic-harness·claude-fable-final·vsp-custom 통합 경계를 잇는 보강 실행
  설계(진행 순서 재정렬).
- [2026-07-17-phase3-review-gate.md](../designs/2026-07-17-phase3-review-gate.md) — 무인
  SAP write 직전 새-컨텍스트 리뷰를 강제하는 Phase 3 게이트 설계 스펙(harness-design
  인터뷰 산출물).
- [2026-07-22-sapkit-setup-skill.md](../designs/2026-07-22-sapkit-setup-skill.md) —
  `/sapkit:setup` 대화형 온보딩 설치 마법사 설계(원본 sc4sap `/setup` 하네스 중립
  복원).
- [2026-07-23-aegis-methodology-absorption.md](../designs/2026-07-23-aegis-methodology-absorption.md)
  — aegis "한 루프 세 강도" 방법론 흡수 설계 v2(Codex 교차 리뷰 반영, BLOCKER 0).
- [2026-08-01-runtime-path-rename-sapkit.md](../designs/2026-08-01-runtime-path-rename-sapkit.md)
  — 런타임 프로파일 경로 개명(`.sc4sap` → `.sapkit`) 설계. R-PRESERVE 방식(병존 후
  이행)의 구현 사양.
- [2026-08-02-claude-onboarding-codex-parity-no-engine.md](../designs/2026-08-02-claude-onboarding-codex-parity-no-engine.md)
  — 배포 온보딩·Codex 동등 UX 최종 구현 설계 v2. 훅 기본 미설치·엔진 소스 유지 등 사용자
  결정 3건 반영.
- [2026-08-04-execution-owner-activation.md](../designs/2026-08-04-execution-owner-activation.md)
  — `execution_owner` 위임이 기본 경로에서 실제로 발동하도록 하는 구조 수리 설계(실사용
  제보 대응).
- [2026-08-23-project-brain-design.md](../designs/2026-08-23-project-brain-design.md) —
  문서를 웜(핫 경로)/콜드(정본) 층으로 가르는 "프로젝트 두뇌" 설계. 다른 레포 원본에서
  편입된 문서(판B).

### audits/ (15)

- [2026-07-18-5-13-layer1-audit.md](../audits/2026-07-18-5-13-layer1-audit.md) — JNC
  교훈 팩 층1(엔진 표면 12항목)을 실코드 동작으로 대조한 감사·수리 기록.
- [2026-07-18-5-13-layer2-audit.md](../audits/2026-07-18-5-13-layer2-audit.md) — 같은
  팩 층2(지식, 8항목)를 `conventions/` 이식 목적지와 대조한 선결 판정 감사.
- [2026-07-18-5-13-layer3-audit.md](../audits/2026-07-18-5-13-layer3-audit.md) — 같은
  팩 층3(방법론, 8항목)을 트랙 A 시드와 대조하고 반영 목적지를 정한 감사.
- [2026-07-19-branch-divergence-assessment.md](../audits/2026-07-19-branch-divergence-assessment.md)
  — push 거부로 발견된 주/보조 머신 6일 분기의 전수 조사와 통합 작업 계획(정본).
- [2026-07-19-remaining-backlog-sweep.md](../audits/2026-07-19-remaining-backlog-sweep.md)
  — 잔여 백로그 전수 조사와 스프린트 웨이브 배치(소진 스프린트 W0 정찰 산출물).
- [2026-07-20-project-direction-assessment.md](../audits/2026-07-20-project-direction-assessment.md)
  — 저장소가 실제로 무엇을 담고 있는지 코드·구성·테스트 결과로 짚은 설계 전 객관 진단.
- [2026-08-15-rv-classification-record.md](../audits/2026-08-15-rv-classification-record.md)
  — RV1~RV4 분류와 V1~V5 블로킹 실측표를 은퇴하는 vsp 프로필 문서에서 한 글자도 고치지
  않고 옮긴 보존본.
- [2026-08-20-phase63-attended-record.md](../audits/2026-08-20-phase63-attended-record.md)
  — 판6.3의 attended 실기 46종 실측과 대장 요구 기준 인하 집행의 실행 기록(판단이 아니라
  기록).
- [2026-08-23-btp-abap-trial-grant-probe.md](../audits/2026-08-23-btp-abap-trial-grant-probe.md)
  — BTP ABAP trial 시스템에서 그랜트별 ADT 개방 범위를 실측한 채록(판M2-b, 재현 수단
  포함).
- [2026-11-05-harness-necessity-review.md](../audits/2026-11-05-harness-necessity-review.md)
  — 「모델이 좋아진 지금 어느 층이 과한가」를 오프라인 측정 5종으로 재고 층마다 처방을 적은
  판J 감사(D-156·D-157 · 마감 리뷰 회수 D-158 · 소유자 결정 D-159). 원자료는 같은 이름의 `-data/` 폴더(`.md` 없음)에 있다.
- [2026-11-08-harness-on-comparison.md](../audits/2026-11-08-harness-on-comparison.md)
  — 판J 표본 60 · 코드 5과제를 지식 팩 + 페르소나를 읽을 수 있는 조건으로 다시 응시해 맨 모델과 견준 판K 감사(착수 D-160 · 마감 D-161 · Codex 측정 불가). 원자료는 같은 이름의 `-data/` 폴더(`.md` 없음)에 있다.
- [2026-11-09-note-and-trim.md](../audits/2026-11-09-note-and-trim.md)
  — ABAP 작법 규칙을 지시서 본문의 쪽지로 싣고 상담가의 지식 통째 적재를 검색으로 낮춘 판L의 집행 · 측정 감사(착수 D-163 · 보정 D-164 · 완료 D-165 · 플러그인 0.13.0). 원자료는 같은 이름의 `-data/` 폴더(`.md` 없음)에 있다.
- [2026-11-11-first-real-use.md](../audits/2026-11-11-first-real-use.md)
  — 첫 제품 경로 실사용 1회(`create-program` → IDES · 미입고 구매오더 ALV `ZMMR10` · `COMPLETE`)의
  관측 기록. 판I·판H 시험대 질문의 답과 결함 7건(SAP 쪽 준비물 설치 입구 없음 · `RunUnitTest` 프로그램 대상 불가 ·
  쪽지 자릿수 누락 등). 판이 아니라 기록이다(D-163 「실사용 1회」). 결함 ①의 처분은 D-167(설치 입구) →
  D-168(생성 프로그램의 공용 클래스 의존 제거 — OOP 표본을 표준 클래스로). 결함 ②는 D-169(`RunUnitTest`
  프로그램 컨테이너 · 빈 실행은 오류 · 엔진 1.5.1 · 실기 확인). ③④⑤는 D-170(절차형도 시험 범위대로 · 쪽지
  번호 폭 다섯 자리 · 착수 안내 권한 문장은 세고 나서 말한다). 독립 리뷰 반영은 D-171. 그 수리가 판L 표기를
  어기고 단 링크 둘(적재 계측 +46 KB)은 D-172가 이름 표기로 고쳤다(재측정 ①②③ 통과 · 0.13.2).
  실사용 1회의 비용 구조를 센 D-173은 문서 몫이 약 10%라는 근거로 본문 다이어트를 판으로 세우지 않고
  정확성 손질만 했다(실리지 않는 문서 가리킴 13곳 · 위임 문장 2줄 · 0.13.3). 그때 남긴 데이터 보호 정책의
  낡은 방어 층 서술은 D-174가 현행에 맞췄다(0.13.4).
- [2026-11-20-sc4sap-upstream-borrow-review.md](../audits/2026-11-20-sc4sap-upstream-borrow-review.md)
  — 상류 sc4sap 1.0.1(갈라진 뒤 커밋 415 · 스킬 17→31)에서 무엇을 가져올지 Fable이 독립 평가한 기록(후보 40 = 가져옴 9 · 아이디어 16 · 보류 7 · 안 가져옴 8).
  규칙이 과한 자리도 따로 판정했고, 메인이 원문으로 확인한 물려받은 결함 2건(`customization-lookup` 없는 열 · `analyze-symptom` 진단 중 직접 수정)이 들어 있다.
  판도 결정도 아니고 착수 근거 후보다.
- [2026-11-23-create-program-real-use-friction.md](../audits/2026-11-23-create-program-real-use-friction.md)
  — `create-program` 실사용 2회차(업무 I/F 가져오기 ALV)에서 사용자가 불편하다고 한 7가지를 지시서 원문과 대조한 기록
  (착수 안내가 확인 요청 덩어리로 읽힘 · 파내기 크기를 되돌아보는 단계 없음 · 쉬운 말 정책이 화면 문구에 번짐 · 승인 관문 전체 표시 등).
  6건 사실 · 1건 추정. 기존 설계와 부딪히는 자리 셋은 D-결정이 먼저다. 판도 결정도 아니다.
  처분은 판Q(착수 D-176 · 완료 D-177 · 플러그인 0.14.0)다 — 감사 문서 없이 원자료 폴더
  `audits/2026-11-23-lighter-interview-data/`(적재 재측정 · 질문 자리 재계수 · 일관성 검색 · 게이트)만 남겼다.

### templates/ (3)

- [review-gate-plan-conventions.md](../templates/review-gate-plan-conventions.md) —
  harness-plan이 phase를 계획할 때 리뷰 스텝을 실제 게이트로 성립시키는 배선 규약.
- [review-step.md](../templates/review-step.md) — attended P3 write 직전 새-컨텍스트
  리뷰 게이트의 스텝 템플릿. run 계획 시 플레이스홀더를 채워 복사해 쓴다.
- [review-verdict.schema.json](../templates/review-verdict.schema.json) — **이 절에서
  유일한 비-`.md` 파일**(그래서 위키 게이트의 고아 검출 분모에도 들지 않는다 — 사람이
  적어 두지 않으면 기계가 영영 못 잡는 자리다). 위 리뷰 스텝이 쓰는
  `review-verdict.json`의 JSON Schema(draft-07 · run 축 v2)로, 판정 값·리뷰 대상 해시·
  reviewer의 P0/P1 경계 서약·발견 항목 형식을 필드 단위로 규정한다.

## ③ 아카이브 2종

두 디렉터리는 **의도적 고아**다 — 웜 문서(`HANDOFF.md`·`docs/RUN-PLAN.md`)가 비대해질 때
살아있는 재개점만 남기고 내린 과거 기록이 § 번호·블록인용 접두어를 보존한 채 여기로
옮겨졌다. 파일을 낱개로 열거하지 않고 디렉터리 단위로만 가리킨다 — 회수 경로는 이
포인터 하나다.

- `docs/reference/handoff-archive/` — `HANDOFF.md`에서 살아있는 재개점만 남기고 내린
  과거 판 기록 전량(판별 완료 블록·롤백 좌표·구 본문 절 포함).
- `docs/reference/run-archive/` — `docs/RUN-PLAN.md`의 판별 브리프 절 이하 전량(판1~판11
  시대의 판 브리프).

## ④ 원본 층 안내

이 위키와 색인은 파생물이다. 결정의 '왜'는 [`../DECISIONS.md`](../DECISIONS.md)
(append-only)가 유일 정본이고, 무엇이 실제로 바뀌었는지는 git 이력이 정본이다. 현행
상태·수치·게이트 목록은 이 콜드 층이 아니라 레포 루트 `HANDOFF.md`·`CLAUDE.md`가 가지며,
이 색인은 그것을 복제하지 않는다.
