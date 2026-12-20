---
name: project-context
description: Runtime project state contract — where SAP connection, version, modules, industry/country, and work-in-progress state live
---

# Project Context (`.sapkit/`)

Every persona and procedure resolves the current SAP environment from these files
**before** making recommendations or writing code. This is the fifth core element —
knowledge/personas/procedures/policies are static; this is the per-project runtime state.

## Machine-level (once per machine)

```
~/.sapkit/profiles/<alias>/sap.env     ← connection profile (NEVER committed to git)
```

The machine home is resolved in this order: `SAPKIT_HOME_DIR` env var (if set)
→ `~/.sapkit`. A `SAPKIT_HOME_DIR` that is set but points nowhere is a hard
error, never a silent fall-through.

The **project-level** state directory is `.sapkit/`.

Keys (exact list verified against the server bundle in Phase L2 — see
[credential-handling](policies/credential-handling.md)):

- `SAP_URL`, `SAP_CLIENT`, `SAP_USERNAME` — connection coordinates
- `SAP_PASSWORD` or OS-keyring storage (preferred — see credential-handling)
- `SAP_TIER=dev|qas|prd` — **required.** The MCP server's built-in readonly guard
  reads this; on `qas`/`prd` write tools are blocked server-side. If unset, do not
  use connected mode.
- `SAP_ACTIVE_MODULES` — comma-separated canonical codes (FI, CO, MM, SD, PP, PM,
  QM, WM, HCM, PS, TR, TM, BW, Ariba). See
  [active-modules](knowledge/modules/common/active-modules.md) for cross-module
  integration impact.
- `MCP_BLOCKLIST_PROFILE` / `MCP_BLOCKLIST_EXTEND` — server-side table blocklist
  (see [data-protection](policies/data-protection/data-extraction-policy.md)).
  `MCP_BLOCKLIST_PROFILE` is `minimal` \| `standard` (default) \| `strict` \|
  `off`; any other value — `custom` included — is read as `standard`. Setup
  writes it from one question: `standard` (ask for sensitive tables) or `off`
  (read everything without asking — DEV/QA only, and the optional hooks follow
  it too). D-184.

## Project-level (once per project)

```
.sapkit/active-profile.txt   ← one line: profile alias to use
.sapkit/config.json          ← environment descriptor
```

`config.json` fields — **personas MUST check these before any recommendation**:

| field | values | drives |
|---|---|---|
| `sapVersion` | `S4` \| `ECC` \| `S4_CLOUD_PUBLIC` \| `S4_CLOUD_PRIVATE` | table world (ACDOCA vs BKPF/BSEG), API choice, Dynpro/RAP eligibility |
| `abapRelease` | e.g. `750`, `756`, `758` | allowed syntax (inline decl ≥740, RAP ≥754) |
| `activeModules` | array of module codes | cross-module concerns in design |
| `industry` | key into [knowledge/industry/](knowledge/industry/) | triggered industry knowledge |
| `country` | ISO key into [knowledge/country/](knowledge/country/) | triggered localization knowledge |
| `blocklistProfile` | `minimal` \| `standard` \| `strict` (default) \| `custom` \| `off` | table blocklist scope read by the optional data-protection hook (the server reads `MCP_BLOCKLIST_PROFILE` instead); setup mirrors the server line's word here — `off` = open reads (DEV/QA only) |
| `wideReadGuard` | `"off"` \| `false` \| absent (default: on) | the optional credit-saving hook's wide-read prompt (`SELECT *` / `GetTableContents`) — honored on DEV/QA only; PRD always asks |
| `referenceLibraries` | array of `{name, path, note}` (optional) | local best-practice knowledge vaults — consulted by **any persona or procedure answering a business-practice question**, not only [ask-consultant](procedures/ask-consultant.md) — see below |

### `referenceLibraries` (optional, D-050)

Registers personal/company knowledge vaults (directories of `.md` files — e.g. an
Obsidian wiki distilled from another live server) so consultant personas can
consult them before falling back to the bundled generic knowledge:

```json
"referenceLibraries": [
  { "name": "jnc-e2e", "path": "D:/Claude for SAP/JNC/e2e-ontology/20. Wiki",
    "note": "manufacturing E2E best practices from a live implementation" }
]
```

Rules: the plugin ships only this **slot** — vault content is never bundled,
committed, or copied into any artifact (same principle as connection profiles:
slot distributed, values local). Absent field or unreadable path → silent
fallback, nothing else changes. Consumers read **at most 2–3 matching docs per
vault per question** (keyword match on filenames + grep), never bulk-load.

A registered library is a **standing instruction for every entry point**, not a
feature of one skill — it is rung L3 of the consumption contract below. Matching
and budget mechanics live in [ask-consultant](procedures/ask-consultant.md)
§ Reference Libraries; ranking and obligations in
[knowledge-sourcing](policies/knowledge-sourcing.md).

## Work-in-progress state (created by procedures)

```
.sapkit/program/{PROG}/      ← create-program artifacts: platform.md, module-interview.md,
                               interview.md, plan.md, spec.md, state.json, report.md, review-request/review-result JSON
                               + approval/review/verification records per procedures/schemas/
.sapkit/abapgit/<SID>/<PACKAGE>/  ← develop-abapgit: the local abapGit mirror for one cycle
                               (re-seeded from a fresh export each cycle, never reused across
                               sessions) + the built <PACKAGE>-<stamp>.zip beside it
.sapkit/abapgit/<work-name>/  ← develop-abapgit standalone entry: scope.md (confirmed object
                               list + intended change + DEV-tier affirmation). Keep <work-name>
                               distinct from a bare 3-character system id
.sapkit/cbo/<MODULE>/<PACKAGE>/  ← CBO inventory artifacts (analyze-cbo-obj)
.sapkit/spro-config.json · .sapkit/customizations*  ← optional extraction artifacts (may be absent —
                               procedures must fall back to knowledge/modules/<MOD>/). Generated by the
                               user with tools/extract/{extract-spro,extract-customizations}.mjs — a P2
                               action: see procedures/spro-lookup.md · customization-lookup.md
.sapkit/RULES.md              ← lesson procedure artifact: distilled rules
.sapkit/LESSONS.md            ← lesson procedure artifact: failure log
.sapkit/knowledge/domain.md · system.md  ← knowledge procedure artifacts: what this project
                               had to find out. `domain.md` (**KD-ids**) holds business facts
                               that outlive the program; `system.md` (**KS-ids**, each carrying
                               the profile/SID it was established against) holds facts true only
                               of a named system. Prefixes avoid the bare-letter space because
                               sapkit's own `D-0xx` decision ids appear in the shipped core.
                               Read before asking by procedures/knowledge.md "Read points";
                               absent directory → continue silently.
```

Two more live at the **project root**, not under `.sapkit/` — they are meant to be
read by a person opening the folder, so they sit where a person looks:

```
HANDOFF.md    ← handoff procedure artifact: where the work got to (a snapshot,
                rewritten in place). Carries `<!-- sapkit:continuity -->` on line 1.
RUN-PLAN.md   ← handoff procedure artifact: the work queue, exactly one `next` row.
                Same marker on line 1.
archive/      ← where records relocated out of those two go once they pass their
                size caps (500 / 300 lines). Relocated, never deleted.
```

**The marker is what makes them ours.** A same-named file without it — someone's own
`HANDOFF.md` — is out of scope: sapkit neither creates, updates, nor measures it, and
a read failure resolves the same way. Removing the marker is how a user takes the file
back. Full rules: procedures/handoff.md.

## Consumption contract — the layers that mature

The state above is not an archive; it is the project getting smarter. Every
persona and procedure honors this ladder — full contract (precedence, conflict,
budgets, citation, write-back): [knowledge-sourcing](policies/knowledge-sourcing.md).

| Read | Layer | Mandatory when |
|---|---|---|
| L0 | `.sapkit/RULES.md` — a scope-matched rule is a **hard constraint** | any SAP-facing action (write, diagnosis, advice) |
| L1 | `.sapkit/knowledge/` KD/KS atoms (KS only when `scope:` matches the profile) | stating a fact about this business / this system |
| L2 | `spro-config*` · `customizations/` · `cbo/` snapshots (via their protocols) | customizing / enhancement / reuse questions |
| L3 | `referenceLibraries` vaults (§ above) | practice questions — "how is this actually done" |
| L4 | bundled `core/knowledge/` | generic names, tables, syntax |
| L5 | model general knowledge — **flag as unverified** | last resort |

Live MCP readings (within tier / P2 gates) outrank every stored layer for
current-state facts; policies bind above everything. Higher layer wins
conflicts; a vault never overrides this system's facts or any policy. Absent
layer → skip silently. When work verifies a new fact or failure, **offer** the
[knowledge](procedures/knowledge.md) / [lesson](procedures/lesson.md) write-back
— that offer is what makes the next session cheaper than this one.

## How this talks to the user

Chat and every user-facing file (spec, report, brief, the continuity pair above) are
written in the user's language, in plain words, with the plugin's machinery kept out
— no decision ids, policy grades, phase numbers, or schema/file names; the user gets
the effect. Status words and SAP terms are glossed on first use. Questions go out in
bundles of up to 4 related items, each with a reason, a progress marker, and options that
lead with a recommendation. Full contract: [plain-language](policies/plain-language.md).

## Rules

1. `.sapkit/` and `sap.env` are **git-ignored** — never commit runtime state or credentials.
2. No `SAP_TIER` → no connected mode. No `.sapkit/config.json` → ask the user to
   establish it before version-dependent work.
3. Switching systems = switching the profile alias in `active-profile.txt`, never
   editing credentials inline in a project.
4. `.sapkit/RULES.md`, `.sapkit/LESSONS.md`, and `.sapkit/knowledge/**` are
   local-only — never shared across machines — and a `setup` re-run does not
   overwrite them. See [lesson](procedures/lesson.md) ·
   [knowledge](procedures/knowledge.md). Moving accumulated knowledge somewhere
   shared (a committed path, a team wiki) is the product user's call; the plugin
   ships no path override and copies nothing out.
