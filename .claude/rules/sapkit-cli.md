---
paths:
  - "sapkit-cli/**"
  - "interactive/checker/**"
---

# sapkit-cli — 동봉 검사기 작업 규칙

`sapkit-cli/`는 오프라인 ABAP 검사기의 소스 정본이다(명령 `lint`·`parse`·`analyze`·`check`). 구
`vsp/`(Go 포크)가 하던 로컬 검사를 대체하며, **SAP 접속도 MCP 모드도 코드에 없다** — 루트 안전 규칙
「SAP 접점을 이원화하지 않는다」가 이 성질에 기대므로 접속하는 경로를 넣지 않는다. 이 파일은 루트
`CLAUDE.md`에서 옮겨 왔다(D-186).

- 소스의 번들이 `interactive/checker/`로 제품에 동봉되므로 설치가 완전 오프라인이다(내려받는 단계 없음).
  훅 `interactive/adapters/claude/hooks/offline-code-analysis.mjs`가 그 번들을 띄운다.
- 구 판정과의 **의도적 차이는 `sapkit-cli/DIVERGENCES.md`(append-only)에 등재**한다. 등재 없는 차이는
  결함이다.
- 구 `vsp/`는 레포에서 은퇴했고 Go 툴체인도 빠졌다 — **구 판정을 다시 뜰 수 없다.**
  `sapkit-cli/fixtures/baseline/`의 채록본과 `sapkit-cli/harness/RECORDING.md`가 「구 vsp가 무엇을 어떻게
  판정했는가」의 유일한 잔존 형태이고, 코퍼스 대조 게이트가 그 기준을 상시 지킨다. **기준선은 고치지 않는다.**
- 소스를 고쳤으면 **재번들까지가 한 커밋**이다 — `interactive/checker/UPDATE-RUNBOOK.md`를 따르고 제품 쪽
  `node interactive/scripts/verify-checker.mjs`로 닫는다(반쪽이면 배포되는 번들이 조용히 낡는다).

## 게이트 (`sapkit-cli/` 안에서)

```bash
npm run verify        # build + typecheck + jest
npm run gates         # 자체 게이트 (코퍼스 판정 대조 등)
node harness/test-corpus-gate.mjs      # 게이트 음성시험 (코퍼스 게이트가 정말 거부하는지)
node harness/test-compare-baseline.mjs # 음성시험 (판정 비교기가 갈림을 정말 잡는지)
```

CI는 `sapkit-cli` 잡(verify + 게이트 + 그 음성시험 + exit 계약 양극 assert)이 맡고, `verify-checker`와 그
음성시험은 소스 커밋 대조에 전체 이력이 필요해 `node-gates` 잡에 있다.
