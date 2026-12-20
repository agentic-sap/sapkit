---
paths:
  - "sapkit-engine/**"
  - "interactive/server/**"
---

# sapkit-engine — 제품 엔진 작업 규칙

`sapkit-engine/`은 제품 MCP 서버의 소스 정본이고, 제품 번들
`interactive/server/server.bundle.cjs`가 그 산출물이다(버전·바이트·핀은 `HANDOFF.md` 📌표).
이 파일은 루트 `CLAUDE.md`에서 옮겨 왔다(D-186) — 안전 규칙은 여전히 루트에 있다.

## 짓기·고치기

- **도구 하나 짓는 절차의 정본**은 `sapkit-engine/ADDING-A-TOOL.md`다. 도구 1종 = 모듈 + 시험 +
  **등록점 배선** + 대장 갱신을 **한 커밋**에 넣는다 — 반쪽 상태는 다음 판이 같은 도구를 두 번 짓게 만든다.
- 엔진 수리 → 재번들 → 제품 반영은 `interactive/server/UPDATE-RUNBOOK.md` 절차로만 한다.
- **손으로 고치면 게이트가 거부하는 생성물·기준**:
  - `sapkit-engine/TOOL-LEDGER.md`(대장)
  - `interactive/server/tool-catalog/`의 `sapkit-mcp-tools*.md` 4파일 — 등록점에서
    `sapkit-engine/harness/render-tool-catalog.mjs`로 생성하고, 엔진 게이트 「카탈로그」가 대조한다
  - `sapkit-engine/harness/old-surface/m1-tools.json`·`sapkit-engine/harness/old-surface/handler-tree.json` — 구 포크 은퇴로
    재채록 수단이 없는 기준이다(`sapkit-cli/fixtures/baseline/`과 같은 지위)
- 도구 상태는 세 칸(`안 지음` / `지음·증거 대기` / `증거 있음`)이다. **`증거 대기`를 완료로 읽지
  않는다**(D-082). `증거 있음`에는 요구 급을 낮춰 옮긴 62종(D-092 ⓐ · 판6.3)이 섞여 있고, 그것은
  증거가 아니라 요구를 낮춘 것이다 — 실 SAP에서 검증된 적이 없다. 대장 머리말이 인하 전 수치를 병기한다.
- 구·신 차이는 두 곳에 등재한다 — 사람용 `sapkit-engine/harness/DIVERGENCES.md`(append-only)와 재생 러너가 읽는
  `sapkit-engine/harness/replay/divergences.ts`(재생 대조에 나타나는 것만). **등재되지 않은 차이는 결함이다.**
- 인증: `client_credentials`로는 ABAP ADT가 401을 낸다(D-115). `authorization_code`는
  `--auth-interactive` 옵트인이다(D-117).

## 롤백

구 포크 `engine/`은 은퇴했다(D-101) — 그래서 롤백은 두 걸음이다: ① `engine/`이 온전한 마지막 커밋
`2264f89d`에서 그 트리를 되뜨고 ② 그 위에서 교체분을 되돌린다. 롤백 번들이 지어지는지 확인하던 CI
`engine-tests` 잡도 함께 제거됐으므로 **롤백 가능성은 상시로 기계 확인되지 않는다.**

## 게이트 (`sapkit-engine/` 안에서)

```bash
npm run verify        # build:bundle + typecheck + jest (번들까지 만든다 — 제품에 실리는 물건)
npm run gates         # 표면 · 카탈로그 대조(tool-catalog 4파일 ↔ 등록점) · 안전 · 대장 · HTTP/SSE 기동
node gates/stdio-smoke.mjs             # dist 산출물 실기동
node gates/bundle-smoke.mjs            # 제품에 실리는 단일 파일 실기동 + 판 스탬프 + 표면
node gates/test-gates.mjs              # 게이트 음성시험 (게이트가 정말 거부하는지)
node gates/keyring-fallback-smoke.mjs  # keyring 부재 강등 스모크 (require-seam 차단)
node gates/test-refusal-vocab.mjs      # 거부 어휘 구·신 병행 인식 (D18 방어)
node gates/test-attended-guard.mjs     # attended 녹화 관문 음성시험 (저장 자리 3분기 · 무접속 어휘 · 신원 가리기)
node harness/render-ledger.mjs --check # 대장 ↔ 계산 결과
node harness/build-plan.mjs --check    # 제작 계획 ↔ 산식
```

⚠ **`sapkit-engine/harness/record-attended.mjs`(attended 실기 녹화)는 게이트가 아니다** — 실 SAP에 붙고 P3 write가
실제로 일어나는 attended 전용 도구다. 게이트 목록에 넣지 말 것. `--dry-run`만 접속 없이 돈다.

CI는 `sapkit-engine` 잡이 맡는다 — 자체 게이트 전종 · 대장 `--check` · 번들 스모크 · 번들 재현 빌드
(`check-engine-provenance --rebuild`) · 번들↔소스 대조 2종.
