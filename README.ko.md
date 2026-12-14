<p align="center">
  <a href="README.md">English</a> | 한국어
</p>

# SAPKIT

SAP ABAP 개발과 컨설팅을 돕는 AI 플러그인입니다. 설치하면 AI가 여러분의 SAP 시스템에
직접 붙어서 소스를 읽고, 코드를 만들고, 덤프를 파고, 명세서를 뽑습니다.

Claude Code · Codex CLI · Antigravity 세 곳에서 같은 방식으로 씁니다.

## 뭘 할 수 있나

**만들기**

- `/sapkit:create-program` — 리포트든 ALV든 배치 프로그램이든, 요구사항 인터뷰부터
  시작해 명세서를 쓰고 **사람 승인을 받은 뒤에** 코드를 올립니다. Main+Include 구조로
  짓고, 다 만든 뒤엔 별도 세션이 리뷰합니다.
- `/sapkit:create-object` · `/sapkit:modify-object` — 클래스·테이블·CDS 같은 개별
  오브젝트 하나를 만들거나 고칩니다. 작은 수정은 후자가 가볍습니다.

**읽기와 파악하기**

- `/sapkit:program-to-spec` — 남이 짜 놓은 ABAP 프로그램을 거꾸로 읽어 기능/기술
  명세서로 만듭니다. Markdown이나 Excel로 나옵니다.
- `/sapkit:package-to-process` — CBO 패키지 하나를 통째로 훑어 업무 흐름
  (구매요청 → 발주 → 입고 → 송장 같은)을 복원하고, 프로세스 맵 그림까지 그려 줍니다.
- `/sapkit:compare-programs` — 비슷한 일을 하는 프로그램 두세 개가 업무적으로 뭐가
  다른지 비교합니다. MM 버전과 CO 버전, 한국 버전과 유럽 버전 같은 것들이요.
- `/sapkit:analyze-code` — 코드 리뷰. 14가지 관점으로 보고 심각도를 매겨 알려 줍니다.

**문제 생겼을 때**

- `/sapkit:analyze-symptom` — 덤프, 로그, 이송 이력, where-used를 직접 뒤져 원인을
  좁힙니다. 필요한 것만 물어보고 SAP Note 검색 키워드까지 뽑아 줍니다.
- `/sapkit:ask-consultant` — 모듈 컨설턴트에게 묻듯 물어보면 됩니다. 여러분 시스템의
  버전·업종·국가 설정을 보고 답합니다.

**마무리**

- `/sapkit:release` — 이송 요청 릴리스. 릴리스 전 조건을 확인하고 넘깁니다.
- `/sapkit:handoff` — 오늘 어디까지 했는지를 프로젝트 폴더에 적어 둡니다. 다음 세션이
  그걸 읽고 이어서 합니다.

전체 목록은 `/sapkit:` 을 치면 나옵니다.

## 설치

**Claude Code**

```text
claude plugin marketplace add agentic-sap/sapkit
claude plugin install sapkit@agentic-sap --scope user
```

새 세션을 열거나 `/reload-plugins` 한 뒤 `/sapkit:setup` 을 실행하세요.

**Codex CLI**

```text
codex plugin marketplace add agentic-sap/sapkit
codex plugin add sapkit@agentic-sap
```

새 세션에서 `$sapkit:setup`.

`setup`이 SAP 접속 설정을 대화로 안내합니다. 비밀번호는 여러분이 직접 파일에 넣고,
플러그인은 그 값을 어디에도 기록하지 않습니다. **접속 설정 없이도** 지식·상담 기능은
바로 씁니다.

SAP에 붙는 MCP 서버는 플러그인에 들어 있습니다. 따로 받거나 등록할 것이 없습니다.

## 안전장치

SAP은 잘못 건드리면 되돌리기 어렵습니다. 그래서 다음은 설정이 아니라 **기본 동작**입니다.

- **쓰기는 DEV 시스템에만** 갑니다. 접속 설정에 QA나 운영으로 잡혀 있으면 생성·수정·
  활성화 요청이 서버 단에서 거부됩니다. 티어를 판별하지 못해도 막습니다.
- **테이블 데이터 조회는 건별 승인**입니다. 보호 대상 테이블은 서버가 먼저 거부하고,
  그 바닥선을 푸는 것은 여러분이 접속 설정 파일에 직접 적을 때뿐입니다. 배치로 돌리거나
  하위 에이전트에게 대신 시키는 길은 열려 있지 않습니다.
- **"저장됐습니다"를 그대로 믿지 않습니다.** SAP에 뭔가 쓴 뒤에는 소스를 다시 읽어
  보낸 것과 대조합니다. 그 대조와 별도 세션의 리뷰가 **둘 다** 끝나야 완료로 칩니다.
- 이송 요청이 필요한 자리에서 빠져 있으면 알려 줍니다.

ABAP 오프라인 검사기도 같이 들어 있어서, SAP에 붙지 않고도 로컬에서 코드를 검사할 수
있습니다.

## 세션이 끊겨도 이어서 하기

SAP 작업은 하루에 안 끝납니다. `/sapkit:handoff` 를 실행하면 프로젝트 폴더에
`HANDOFF.md`(지금 상태)와 `RUN-PLAN.md`(할 일 순서)를 만들어 둡니다. 오브젝트마다
**SAP에 보내기만 한 것**과 **되읽어 확인까지 끝난 것**을 구분해 적기 때문에, 다음 세션이
어디까지 믿어도 되는지 알 수 있습니다.

이미 같은 이름의 파일을 쓰고 계신다면 걱정 안 하셔도 됩니다. sapkit은 자기가 만든
파일에만 손을 대고, 그 표시가 없는 파일은 읽지도 고치지도 않습니다. 반대로 그 표시를
지우면 그때부터 손을 뗍니다.

## 업데이트

```text
claude plugin marketplace update agentic-sap
claude plugin update sapkit@agentic-sap
```

Codex는 `codex plugin marketplace upgrade agentic-sap` 뒤에 `codex plugin add`를 다시
실행합니다. 어느 쪽이든 적용하려면 재시작이 필요합니다.

## 잘 안 될 때

`/sapkit:troubleshooting` 이 접속 문제를 단계별로 짚어 줍니다. 그래도 안 되면
`node "<플러그인 경로>/scripts/doctor.mjs"` 를 실행해 나온 내용을 이슈로 남겨 주세요.

## 구조

```
sap-agentic-harness/
├── CLAUDE.md                       # Claude가 이 레포에서 지켜야 할 규칙과 안전 수칙
├── AGENTS.md                       # 작업 종류에 따른 진행 방식과 SAP 작업의 위험 등급(P0~P4)
├── HANDOFF.md                      # 지금까지 진행한 내용과 다음에 할 일을 적은 인수인계 문서
├── README.md                       # 레포를 소개하는 문서 (영문)
├── README.ko.md                    # 레포를 소개하는 문서 (한국어)
├── LICENSE                         # MIT 라이선스
├── .gitattributes                  # 서버 파일이 줄바꿈 변환 때문에 손상되지 않도록 막는 설정
├── .gitignore                      # 접속 정보처럼 내 컴퓨터에만 있어야 할 파일을 올리지 않도록 막는 목록
├── .claude/                        # 이 레포를 개발할 때 사용하는 Claude 설정 (사용자에게는 배포하지 않음)
│   ├── hooks/                      # 위험한 명령을 차단하고 세션 시작 시 안내하는 자동 점검과 그 테스트
│   └── settings.json               # 자동 점검을 실행하도록 연결하는 설정
├── .codex/                         # 이 레포를 Codex로 개발할 때 사용하는 설정
├── .claude-plugin/
│   └── marketplace.json            # Claude에서 플러그인을 설치할 때 읽는 목록 (자동으로 생성됨)
├── .agents/plugins/
│   └── marketplace.json            # Antigravity에서 플러그인을 설치할 때 읽는 목록 (자동으로 생성됨)
├── .github/workflows/
│   └── offline-gates.yml           # 변경 사항을 올릴 때마다 GitHub에서 자동 검사를 실행하는 설정
├── scripts/                        # 문서를 점검하는 스크립트
│   ├── check-wiki.mjs              # 위키 문서에서 깨진 링크와 연결되지 않은 문서를 찾는 검사
│   └── test-check-wiki.mjs         # 위의 검사가 문제를 실제로 찾아내는지 확인하는 테스트
│
├── interactive/                    # ★ 사용자에게 배포하는 sapkit 플러그인
│   ├── plugin-metadata.json        # 버전과 구성 요소 개수를 기록하는 원본 파일 (설치 파일들을 여기서 생성함)
│   ├── plugin.json                 # Antigravity용 설치 정보 (자동으로 생성됨)
│   ├── .claude-plugin/plugin.json  # Claude용 설치 정보 (자동으로 생성됨)
│   ├── .codex-plugin/plugin.json   # Codex용 설치 정보 (자동으로 생성됨)
│   ├── .mcp.json                   # Claude가 SAP 접속 서버를 실행할 때 읽는 설정 (자동으로 생성됨)
│   ├── DESIGN.md                   # 플러그인의 설계 문서
│   ├── README.md                   # 플러그인의 사용 안내
│   ├── THIRD_PARTY_NOTICES.md      # 참고한 외부 프로젝트와 그 라이선스를 밝힌 문서
│   ├── MIGRATION-MANIFEST.md       # 이전 프로젝트에서 내용을 옮겨 온 기록 (더 이상 수정하지 않음)
│   ├── core/                       # 어떤 AI 도구에서든 똑같이 사용하는 핵심 내용
│   │   ├── knowledge/              # SAP 지식 (ABAP, 모듈, 업종, 국가)
│   │   ├── personas/               # AI가 맡는 역할 (FI·MM 컨설턴트, 코드 리뷰어, 설계자 등)
│   │   ├── procedures/             # 작업 절차서 (각 기능이 실제로 따르는 진행 순서)
│   │   ├── policies/               # 승인, 검증, 개인정보 보호에 관한 공통 원칙
│   │   ├── project-context.md      # 고객 프로젝트의 정보를 기입하는 양식
│   │   └── vocabulary.md           # 용어 해설
│   ├── skills/                     # 사용자가 호출할 수 있는 기능 (프로그램 생성, 반영 확인 등)
│   ├── agents/                     # 작업을 나누어 맡는 보조 AI (구현 담당, 검토 담당)
│   ├── adapters/                   # AI 도구마다 다르게 필요한 연결 설정
│   │   ├── claude/                 # Claude용 자동 점검과 권한 설정 (자동 점검은 원하는 경우에만 설치)
│   │   ├── codex/                  # Codex용 설정과 플러그인을 켜고 끄는 스크립트
│   │   ├── antigravity/            # Antigravity용 안내 문서
│   │   └── compatibility.json      # 도구별로 지원하는 범위
│   ├── server/                     # SAP에 접속해서 데이터를 읽고 쓰는 서버
│   │   ├── server.bundle.cjs       # 실제로 실행되는 서버 파일 (sapkit-engine 소스를 하나로 묶은 결과)
│   │   ├── launch.cjs              # 서버를 시작하는 파일
│   │   ├── integrity.json, VERSION # 서버 파일이 변조되지 않았는지 확인하는 기록
│   │   ├── tool-catalog/           # 서버가 제공하는 기능의 목록 (자동으로 생성됨)
│   │   ├── sap-assets/             # 처음 설정할 때 SAP 개발 서버에 설치하는 보조 ABAP 프로그램
│   │   ├── runtime-deps/keyring/   # 비밀번호를 안전하게 저장하는 데 필요한 구성 요소
│   │   └── UPDATE-RUNBOOK.md       # 서버 파일을 새로 만들 때 따라야 하는 절차
│   ├── checker/                    # SAP에 접속하지 않고 ABAP 코드를 검사하는 도구
│   │   ├── sapkit-checker.bundle.cjs  # 실제로 실행되는 검사기 파일 (sapkit-cli 소스를 하나로 묶은 결과)
│   │   ├── integrity.json, VERSION # 검사기 파일이 변조되지 않았는지 확인하는 기록
│   │   └── UPDATE-RUNBOOK.md       # 검사기를 새로 만들 때 따라야 하는 절차
│   ├── tools/                      # 명세서를 엑셀과 HTML로 만들고 화면 그림을 그리는 보조 스크립트
│   ├── assets/                     # 인수인계 문서와 명세서 엑셀의 양식
│   ├── scripts/                    # 배포하기 전에 플러그인이 정상인지 확인하는 검사 모음
│   ├── provenance/                 # 이전 프로젝트에서 내용을 옮겨 올 때 남긴 기록
│   └── docs/research/              # 초기에 조사한 내용의 기록
│
├── sapkit-engine/                  # SAP 접속 서버의 원본 소스 (사용자에게는 하나로 묶은 파일만 배포함)
│   ├── src/
│   │   ├── tools/                  # 서버가 제공하는 기능 (조회, 수정, 실행 분석 등)
│   │   ├── adt/                    # SAP 개발 인터페이스(ADT)와 통신하는 부분
│   │   ├── rfc/                    # SAP 함수(RFC)를 호출하는 부분
│   │   ├── auth/                   # 로그인을 처리하는 부분
│   │   ├── safety/                 # 운영 서버에 대한 수정을 금지하고 민감한 테이블의 조회를 차단하는 부분
│   │   ├── profile/                # 접속 정보를 읽어 오는 부분
│   │   └── server/                 # AI 도구와 데이터를 주고받는 통신 방식 3가지
│   ├── gates/                      # 서버가 정상적으로 동작하는지 확인하는 검사
│   ├── harness/                    # 실제 SAP의 동작을 녹화하고 재생하는 도구, 이전 서버와 달라진 점의 기록
│   ├── evidence/                   # 실제 SAP에서 동작을 확인한 결과
│   ├── fixtures/                   # 시험에 사용하는 예제 데이터
│   ├── tools/bundle.mjs            # 소스를 파일 하나로 묶는 스크립트
│   ├── TOOL-LEDGER.md              # 기능마다 검증이 어디까지 되었는지 정리한 표 (자동으로 생성됨)
│   └── ADDING-A-TOOL.md            # 기능을 하나 새로 추가하는 방법
│
├── sapkit-cli/                     # 코드 검사기의 원본 소스
│   ├── src/                        # 문법 검사와 코드 분석 규칙 (SAP에 접속하는 기능은 없음)
│   ├── bin/sapkit.js               # 명령줄에서 실행하는 파일
│   ├── fixtures/                   # 시험용 ABAP 코드와 이전 검사기의 판정 기록 (다시 만들 수 없음)
│   ├── harness/                    # 이전 판정과 현재 판정을 비교하는 도구
│   ├── gates/                      # 현재 판정이 이전 판정과 어긋나지 않는지 확인하는 검사
│   └── DIVERGENCES.md              # 이전 검사기와 의도적으로 다르게 판정하는 항목 (항목을 추가만 하고 수정하지 않음)
│
└── docs/
    ├── PRD.md, ARCHITECTURE.md     # 제품 요구사항과 전체 구조를 설명한 문서
    ├── DESIGN.md                   # 초기 설계 문서 (현재와 다른 부분이 있어 참고용으로만 사용)
    ├── BLUEPRINT.md                # 외부에서 가져온 구성 요소를 직접 만든 것으로 교체한 계획
    ├── RUN-PLAN.md                 # 앞으로 진행할 작업의 순서
    ├── superpowers/specs/          # 초기 설계 문서의 사본
    └── reference/                  # 지난 기록을 보관하는 폴더
        ├── DECISIONS.md            # 중요한 결정과 그 이유 (항목을 추가만 하고 수정하지 않음)
        ├── wiki/                   # 주제별로 정리한 요약 (INDEX.md부터 읽으면 됨)
        ├── designs/                # 설계서
        ├── audits/                 # 점검과 실측의 기록 (파일 대부분은 원자료)
        ├── templates/              # 검토할 때 사용하는 양식
        ├── handoff-archive/        # 이전 인수인계 문서
        ├── run-archive/            # 이전 작업 계획
        ├── engine-backlog.md       # 서버에서 고쳐야 할 문제의 목록
        └── ADR.md, LEGACY-CATALOG.md, copy-baseline.md   # 그 밖의 참고 기록
```

## 더 보기

- [플러그인 안내](interactive/README.md) — 구조와 설계
- 하네스별 안내:
  [Claude Code](interactive/adapters/claude/README.md) ·
  [Codex](interactive/adapters/codex/README.md) ·
  [Antigravity](interactive/adapters/antigravity/README.md)

## 감사의 말

SAPKIT은 [superclaude-for-sap](https://github.com/babamba2/superclaude-for-sap)(백승현, babamba2)에서
시작했습니다. 지식·페르소나·절차의 기본 구조와 「사람이 승인하고 SAP이 검증한다」는 철학을
그 프로젝트에서 가져왔습니다. 지금은 대부분 다시 썼지만 그 구조는 그대로 유지하고 있습니다.

MCP 서버는 [abap-mcp-adt-powerup](https://github.com/hjaewon/abap-mcp-adt-powerup)(백승현이 만든
것을 포크한 것)과 그 원형인 [mcp-abap-adt](https://github.com/fr0ster/mcp-abap-adt)(fr0ster ·
mario-andreschak 원작)의 ADT-over-MCP 작업을 바탕으로 만들었습니다. 엔진은 새로 개발했습니다. 다만 어떤 도구가 필요하고 각 도구가 SAP과
무엇을 주고받아야 하는지는 이 두 프로젝트가 먼저 정해 두었습니다.

오프라인 ABAP 검사기는 [vibing-steampunk](https://github.com/oisee/vibing-steampunk)(Alice Vinogradova)와
그 원천인 [abaplint](https://github.com/abaplint/abaplint)(Lars Hvam Petersen)의 규칙과 판정 기준을
계승합니다.

superclaude-for-sap의 원저작자 고지는 [`interactive/LICENSE`](interactive/LICENSE)에 그대로 남아
있습니다. 각 프로젝트에서 어느 부분을 이어받고 어느 부분을 새로 썼는지는 라이선스와 함께
[THIRD_PARTY_NOTICES](interactive/THIRD_PARTY_NOTICES.md)에 정리되어 있습니다.

## 라이선스

[MIT](LICENSE) © 2026 Hong Jaewon
