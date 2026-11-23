---
name: create-object
description: ABAP object creation procedure — freeze package and transport intent, then create, write the initial implementation, and activate under attended P3 (MCP success = PROVISIONAL_WRITE, not completion)
source:
  - sc4sap-custom/skills/create-object/SKILL.md
  - sc4sap-custom/skills/create-object/workflow-steps.md
  - sc4sap-custom/skills/create-object/dispatch-prompts.md
---

# Create Object

ABAP object creation, run by a single agent. Under the attended Track A
Policy: pin the target and the transport intent down interactively, then — with a
human operator present (P3) — create the object, write its initial code, and activate
it. One confirmation does not auto-complete an object creation; see "Track A Policy
Alignment" below.

## Purpose

Carry a new ABAP object through its whole creation lifecycle: settle on the right object type, confirm the package and transport assignment, create the object through MCP, generate a well-structured initial implementation, and activate it. What Direct produces is a DRAFT; the SAP-write steps run attended P3, and their success reads as PROVISIONAL_WRITE (not completion).

## Track A Policy Alignment (attended-only)

This procedure is one of Track A's mutation paths (the P0–P4 profile legend is in
[development-loop](../policies/development-loop.md#orthogonal-to-track-a)). Apply the
Policy — not a one-shot auto-run:

- **Freeze first (P0/P1).** Object type, name, DEV tier, package, object allowlist,
  and transport intent all get confirmed and frozen before any `Create*` call goes out.
- **Apply is P3, and attended.** `Create*` / `Update*` / `ActivateObjects` run only
  while a human operator is present. Unattended completion does not exist here
  (`unattended` is sealed — D-025 §7), and a single confirmation does not auto-complete
  the object.
- **MCP success means PROVISIONAL_WRITE, not done.** An ACTIVE result out of
  `GetInactiveObjects` proves the object links — it is not a completion stamp.
- **COMPLETE arrives by handing off to a Guided run** that records an exact-subject
  review `R-PASS`, paired with a machine check of what SAP is actually holding —
  the source read back and compared against the source that was intended, plus
  syntax and active-state confirmation — per [verify-applied](verify-applied.md). The
  Step 7 report labels the state to match.

## Use When

- The user says "create", "new class", "new program", "create object", "add a function module", "new table", and the like
- A new ABAP development artifact has to be built from scratch
- The user knows what they want built but needs the creation scaffolded correctly

## Do Not Use When

- A minor modification to an object that already exists — reach for the [modify-object](./modify-object.md) procedure (Minimal intensity)
- Several interdependent objects, or a full program with includes — reach for the `create-program` procedure
- The user just wants to know which type applies — answer from the matching module consultant persona (see [personas INDEX](../personas/INDEX.md))

## Supported Object Types

| Type | MCP Create Tool | Description |
|------|----------------|-------------|
| Class | `CreateClass` | OO class in ABAP (local or global) |
| Interface | `CreateInterface` | OO interface in ABAP |
| Program | `CreateProgram` | Executable program (a report) |
| Function Module | `CreateFunctionModule` + `CreateFunctionGroup` | Function module, RFC-capable |
| Table | `CreateTable` | Database table, transparent |
| Structure | `CreateStructure` | ABAP structure (a type definition) |
| Data Element | `CreateDataElement` | Data element built on a domain |
| Domain | `CreateDomain` | Value domain carrying fixed values or ranges |
| CDS View | `CreateView` | View in Core Data Services |
| Service Definition | `CreateServiceDefinition` | Service definition for OData |
| Service Binding | `CreateServiceBinding` | Service binding for OData (UI5/API) |
| Behavior Definition | `CreateBehaviorDefinition` | Behavior definition for RAP |
| Screen | `CreateScreen` | Dynpro screen (a selection screen or a dialog) |
| GUI Status | `CreateGuiStatus` | PF-Status (menu bar, toolbar, function keys) |

## Mandatory Rule Reads

- **ECC DDIC fallback**: Read [ecc-ddic-fallback](../knowledge/abap/conventions/ecc-ddic-fallback.md) before any Table / Data Element / Domain is created. It sets out when the ECC branch fires, how helper programs are named, the strict template format (which mirrors the [ecc templates](../knowledge/abap/templates/ecc/)), and the hard constraints (`$TMP` only, no activate, no CTS).
- **Field typing**: Read [field-typing-rule](../knowledge/abap/conventions/field-typing-rule.md) for every field-type decision on a Table / Structure / Table Type (the standard MCP flow **and** the ECC helper-program fallback). Priority: **Standard DE (1)** → **existing CBO DE (2)** → **new CBO DE (3)** → **Data Type + Length (4, last resort)**. Raw primitives on the order of `LIFNR CHAR 10` / `MATNR CHAR 40` / `BUKRS CHAR 4` are forbidden when an authoritative SAP data element exists. Before each field, run `SearchObject` against `DTEL` and check `.sapkit/cbo/<MODULE>/<PACKAGE>/inventory.json`.
- **Function module signature**: Read [function-module-rule](../knowledge/abap/conventions/function-module-rule.md) for every `UpdateFunctionModule` source emission. An FM's signature lives inline in the `FUNCTION` statement source (SAP parses it on write and updates TFDIR/FUPARAREF by itself). No separate "parameters" endpoint exists. Every FM source MUST declare its `IMPORTING / EXPORTING / CHANGING / TABLES / EXCEPTIONS` clauses directly between `FUNCTION {name}` and the first `.`. Never emit the placeholder `" You can use the template 'functionModuleParameter' ...` line, never put `*"*"Local Interface:` blocks in its place, never declare shadow locals such as `lv_iv_xxx TYPE ...` to stand in for parameters that are missing. The Remote-Enabled (RFC) flag is a separate matter — it sits in TFDIR.FMODE rather than in source, and at present it takes a manual SE37 Properties update — flag that in the completion report, and say whether the group carries a SOAP service: one defined on the whole group exposes its RFC-enabled modules ([odata-gateway-rules](../knowledge/abap/conventions/odata-gateway-rules.md) § The Same RFC Exposed as SOAP).
- **RAP / OData artifacts**: Read [rap-odata-rules](../knowledge/abap/conventions/rap-odata-rules.md) before any Behavior Definition / Behavior Implementation / Service Definition / Service Binding / Metadata Extension (DDLX) or OData-exposed CDS view is created or edited. It lists the field-verified **silent** failure modes — projection `use etag` non-inheritance, DDLX facet scope, conversion-exit fields, backend cache masking `$metadata`, `/srvd/` vs `/srvd_a2x/`, on-premise publish paths — that activation, syntax check, and ATC all wave through without a warning. When the RAP/EML or ABAP syntax itself is what you need, pull the official ABAP Keyword Documentation through [help-portal-fetch](help-portal-fetch.md) — if that fetch cannot be completed, say so plainly rather than reciting the syntax from memory.
- **SEGW / Gateway OData services**: Read [odata-gateway-rules](../knowledge/abap/conventions/odata-gateway-rules.md) before touching a Service Builder model or its `..._MPC_EXT` / `..._DPC_EXT` classes. The model can be declared entirely in ABAP (only the empty project and *Generate Runtime Objects* need the GUI); the two failure modes that show up at runtime are date/time properties left non-nullable (`00000000` is not a representable `Edm.DateTime`) and `set_maxlength( )` given the DDIC length instead of the converted external length. This is the SEGW generation — RAP artifacts go to `rap-odata-rules` above. The same file covers exposing the function modules as a classic SOAP service instead — defined on a function group, it exposes every RFC-enabled module in it.
- **Naming conventions**: Read [naming-conventions](../knowledge/modules/common/naming-conventions.md) (the module-aware reference) and [naming-conventions (conventions)](../knowledge/abap/conventions/naming-conventions.md) before any object is created. What they cover: the general rules (prefix, case, character set, length limits); the module codes (SD/MM/FI/CO/...) behind the `Z{MODULE}_...` pattern; the object-specific patterns — Classes (ZCL_/ZIF_/ZCX_), Programs (ZR_), Function Groups/Modules, Data Dictionary (ZT_/ZDE_/ZDO_), UI (Dynpro/GUI Status), OData/RAP (Z_I_/Z_C_/Z_BP_/Z_SB_), Enhancements, IDoc/ALE; naming down at code level (variables LV_/LS_/LT_/IV_/EV_/MV_; constants GC_/LC_; types TY_; methods); and the validation rules.
- **Project rules**: Read `.sapkit/RULES.md` where it is present — apply whichever rules bear on this task; a rule that matches is a hard constraint. Where it is absent, carry on silently.

**Quick naming validation checklist (applied before every create):**

1. Begins with `Z` or `Y` (the customer namespace)
2. UPPERCASE only, every character inside `[A-Z0-9_]`
3. Inside the max length (30 chars for most objects)
4. Nothing generic (ZTEST/ZTEMP/ZDUMMY forbidden)
5. The object-type prefix follows the reference (e.g., `ZCL_` for a class, `ZIF_` for an interface)
6. Screen = a 4-digit number (e.g., 0100); GUI Status = an uppercase identifier (e.g., STATUS_0100) — both require a parent program

Where the name the user supplied breaks any rule, put a compliant alternative forward before going on.

## Attended Flow

**Freeze** (interactive — a human confirmation gate before any create; an operator
present, DEV tier only):

Where `.sapkit/deep-interviews/*.md` holds a brief (only `*.md` is a brief — an HTML copy beside it is never read as one) whose object scope matches this
request, read that first as the freeze input — confirm the match with the user in
a single line, then close what the brief already answers (object type, package,
transport strategy, …) without asking again: its `user` and `source` entries close
as `source`, its `model` entries stay `model` and go under "What I decided for you"
(interview-sweep, table "A source's answer, site by site"). Package and transport
still appear in the Step 2 confirmation. It is the same consumption pattern as
create-program's
[Intake Resolution](./create-program.md#intake-resolution--spec-entry-forms).

- Object name (enforce the Z/Y prefix, max 30 chars, uppercase)
- Package assignment (search with `GetPackage` where unsure)
- Transport intent (list the open transports via `ListTransports`, or create a new one) —
  freeze the request / intent before anything is applied
- A short description
- The [interview-sweep](interview-sweep.md) dig-out, short variant — run inside this
  step, before anything is created; its rules and the `model` items under "What I
  decided for you" are shown together with the values above in a single
  confirmation (Step 2)

**Apply** (attended P3 — only while the operator is present; not an unattended
auto-run):

- Create the object through whichever MCP `Create*` tool fits
- Generate the initial implementation (a skeleton with proper structure)
- Bring the object active
- Verify the activation via `GetInactiveObjects` — an ACTIVE result is
  **PROVISIONAL_WRITE**, not completion (see "Track A Policy Alignment" above)
- Read it back out of SAP with [verify-applied](verify-applied.md) — automatically,
  read-only, and without asking for a second confirmation

## Workflow Steps

### Step 1 — Classify Object Type

- Read the user's request to settle the object type (class / interface / program / function module / table / structure / data element / domain / CDS view / service definition / service binding / behavior definition / screen / GUI status).
- Where it is ambiguous: ask one clarifying question and stop.

### Step 2 — Confirm the values (one screen, one pass)

This step does not interrogate the user field by field. Work out a **proposed value
for every field below**, run the dig-out, and then put it all in front of them as
**one confirmation screen**. Every line on that screen says, in plain words, what
the field is and what setting it this way means; the recommendation comes first and
carries one line of why. Wording, bundling, the option limits, and the open slot on
a business question follow the
[plain-language policy](../policies/plain-language.md) — that is where those rules
live, and this step does not restate them.

Work out the proposals first:

- **Object name**: propose one off the description; enforce the `Z`/`Y` prefix, ≤ 30 chars, uppercase, no special characters beyond the underscore. Reject generic names (`ZTEST` / `ZTEMP` / `ZDUMMY`).
- **Short description**: one line, ≤ 60 chars.
- **Package**: show the recent packages, or search via `GetPackage`; where `$TMP` is what you are proposing, the screen has to say what it costs — the object stays local and cannot travel to the next system.
- **Transport**: list the open transports the current user owns via `ListTransports`; where none of them fits, propose creating one and say so on the screen rather than creating it first.
- **Module-integration fields** (conditional): where the object aims at a specific module (an MM table, an SD structure, a PS data element, …), read `SAP_ACTIVE_MODULES` out of `sap.env` / `config.json` and consult `active-modules.md`. Where companion modules are active, propose integration fields (e.g., an MM table in a landscape with PS active → `PS_POSID` / `AUFNR`). Do NOT add silently — each proposed field goes on the screen with what it is for, the user accepts or declines it there, and the confirmed list carries into Step 4.

**Then the dig-out, short variant.** Before anything is created, run the
[interview-sweep](interview-sweep.md) stage in its `create-object` short variant —
sized to the object rather than to the ceremony. That file owns what a table, a
class, a function module, or a CDS view raises, how each blank closes (Step ③ —
only what its closed list names is asked; the rest is taken from a source or
decided), and when the stage is over. Skipping it because the object looks small is
exactly the case it exists for.

**Then confirm, once.** The rules the dig-out produced, and the `model` items under
"What I decided for you", are shown **together with** the proposed values above —
name, description, package, transport, the proposed module-integration fields — and
confirmed in a single pass. Package and transport are used only as confirmed there;
that confirmation is what interview-sweep's closed list item (d) requires. A
corrected item is fixed and the confirmation shown again. This procedure has no
design document and no separate approval gate: **that confirmation is the gate.** Do
not split it into a second approval, and create nothing before it clears.

A standalone `create-object` run keeps no `interview.md`, and this stage never
creates one: there, the confirmation message itself is the record of what was dug
out and agreed. Where the run does own an `interview.md` — reached from a
[deep-interview](deep-interview.md) brief, or running inside a larger run that owns
one — every enumerated blank is recorded there with the five fields, exactly as
[interview-sweep](interview-sweep.md) § Step ④ sets out.

### Step 3 — Pre-Creation Check

- Call `SearchObject(<name>, <type>)` to confirm the name does NOT already exist.
- Where it exists: *"Object {name} already exists. Modify via direct MCP `Update*` calls (`UpdateClass`, `UpdateProgram`, `UpdateInclude`, etc.)."* Stop.
- Where the object exists because an earlier run of this procedure was interrupted, skip the Create and pick up with `Update*`/`ActivateObjects` instead of stopping.

### Step 3.5 — Version Branch Decision

- Read `SAP_VERSION` out of `.sapkit/config.json` (or `sap.env`).
- Where `SAP_VERSION = ECC` **and** the object type ∈ {Table, Data Element, Domain} → go to Step 4-ECC.
- Otherwise → go to Step 4 (the standard flow).

### Step 4 — Create + Implement + Activate (standard flow)

Adopt the [sap-executor](../personas/sap-executor.md) persona for this step. The standard flow (S/4HANA, or non-DDIC on ECC) takes object creation, the initial implementation code, and activation in one continuous pass.

The implementation inside this step stays on the main conversation. It is delegated only where the user asks for that, under the `execution_owner` convention in [development-loop.md](../policies/development-loop.md); reviewer independence and main-only control artifacts hold regardless. Do not ask which it should be. Launching a worker is adapter-specific ("구현 위임" in [adapters/claude/README.md](../../adapters/claude/README.md), [codex](../../adapters/codex/README.md), [antigravity](../../adapters/antigravity/README.md)); where no worker mechanism exists, say so and carry on as `main`.

Inputs carried in from Steps 2–3: name, type, description, package, transport (`TRKORR` or `$TMP`), `extra_fields` (the confirmed per-module integration fields — Tables/Structures only), `fm_signature` (IMPORTING/EXPORTING/CHANGING/TABLES/EXCEPTIONS — FunctionModule only).

**Conventions note — applies only when the object is a code object** (class, interface, program, include, function module): the source written in IMPLEMENT below follows it. For a DDIC object (table, structure, data element, domain) and for the Step 4-ECC path it does not apply — those follow the field-typing and ECC fallback rules named in their own steps.

This block is a copy of the canonical conventions note (clean-code-note, in the ABAP conventions folder) — edit the canonical note and let the gate bring the copies in line; never edit a copy.

<!-- sapkit:conventions-note:begin -->
**Core**
- No `SELECT *` — an explicit field list instead [clean-code.md § Open SQL]
- No `SELECT` inside `LOOP` — reach for `FOR ALL ENTRIES` or a join [clean-code.md § Open SQL]
- Every statement that sets `SY-SUBRC` is followed by a check of it (SELECT SINGLE, READ TABLE, CALL FUNCTION with EXCEPTIONS) [clean-code.md § Open SQL]
- The internal table type fits the access pattern (HASHED / SORTED / STANDARD), with no DEFAULT KEY [clean-code.md § Internal Tables]
- No `SORT itab.` / `DELETE ADJACENT DUPLICATES FROM itab.` without `BY` / `COMPARING` on a `WITH EMPTY KEY` table — syntax check only warns, offline checker is silent [clean-code.md § Variables and Types]
- Secondary key on an itab filled from a transactional / large table when downstream access runs on non-primary fields [clean-code.md § Open SQL]
- Large-table SELECTs: `COUNT(*)` first, tuning plan when > 1M [clean-code.md § Open SQL]
- STRING values carry backtick literals; `|...|` templates do the assembly [clean-code.md § Strings]
- Booleans: `ABAP_BOOL`, compared with `abap_true` / `abap_false`, set via `XSDBOOL( )` [clean-code.md § Booleans]
- Conditions phrased positively, `IS NOT` in place of `NOT IS`, and no IF branch left empty [clean-code.md § Conditions and IFs]
- Explicit typed itabs over inline `INTO TABLE @DATA(...)` for SELECTs feeding further logic [clean-code.md § Open SQL]
- Inline declarations / modern syntax used where `ABAP_RELEASE` permits — never newer than the configured release [clean-code.md § Version Awareness]
- No commented-out code, no leftover debug statement (`BREAK-POINT`, `MESSAGE 'TEST'`) [clean-code.md § Comments]
- No ratio/percentage arithmetic assigned into narrow DEC/CURR fields (`COMPUTE_BCD_OVERFLOW` is runtime-only) [clean-code.md § Variables and Types]
- Reconciliation outputs never treat absent values as 0 (empty lookup must not assert "difference = 0") [clean-code.md § Reconciliation Logic — Null vs Zero]
- Descriptive full-word names, no abbreviations; single letters only for loop counters; booleans `is_*` / `has_*`; methods verbs, classes nouns [clean-code.md § Naming]
- Guard clauses first; extract past 3 `IF` levels; `CASE` over an `IF/ELSEIF` chain on one variable; no `EXIT` / `CHECK` mid long loop, no unexplained `CONTINUE` [clean-code.md § Control Flow]
- CURR of a `CURRDEC = 0` currency (KRW, JPY) is stored as display ÷ 100: scale display-unit thresholds before comparing, never store an external amount in CURR unconverted [clean-code.md § Currency Amounts — CURR Internal Unit ≠ Display Unit (TCURX)]
- Integer `/` rounds, `DIV` truncates; move `NUMC` / `DATS` into a `TYPE i` local before comparing with an arithmetic expression [clean-code.md § Arithmetic and Initial Values]
- No verdict in a type whose initial value is valid (`SYMSGNO` `'000'`) — use a boolean; guard blank `DATS` with `IS INITIAL OR <d> CO ' 0'` [clean-code.md § Arithmetic and Initial Values]
- Fixed-width record structures type dates `NUMC(8)`, never `DATS`; offsets count characters, layouts bytes [clean-code.md § Fixed-Width File Serialization — Keep `DATS` Out of the Record Structure]
- Code after a `RETURN` never runs — find the routine's `RETURN`s before appending above `ENDFORM` / `ENDMETHOD` [clean-code.md § Editing Existing Code — Two Silent Traps]
- Renaming a shared type component: send definition and use sites together, then `GrepPackages` + `CheckSyntax` every consumer [clean-code.md § Editing Existing Code — Two Silent Traps]
- All user-visible text via text elements or message classes — no hardcoded language literals in logic [clean-code.md § Text and User Interaction]
- `AUTHORITY-CHECK` at every entry point; user input never concatenated into `EXEC SQL` / dynamic `WHERE`; mask PII in logs and messages [clean-code.md § Security and Data Handling]

**OOP**
- Classes `FINAL` unless designed for inheritance; members `PRIVATE` by default [clean-code-oop.md § Object Orientation — Scope and Design]
- One job per method, at most 30 lines, one abstraction level, at most 3 IMPORTING parameters [clean-code-oop.md § Method Body] [clean-code-oop.md § Methods — Parameters and Calls]
- A method returns one value (`RETURNING` over `EXPORTING`); no boolean input parameter [clean-code-oop.md § Methods — Parameters and Calls]
- `NEW #( ... )` over `CREATE OBJECT`; several static creation methods over optional constructor params [clean-code-oop.md § Constructors]
- Exceptions: class-based only, from the project's own super class, foreign `CX_SY_*` wrapped, raised with `RAISE EXCEPTION NEW` [clean-code-oop.md § Error Handling — Detail]
- Formatting: 120-char lines, consistent alignment, one statement per line [clean-code-oop.md § Formatting]
- Tests: given-when-then names, publics only, doubles injected through the constructor, `LOCAL FRIENDS` only for constructor access [clean-code-oop.md § Testing — Detail]
- Comments above the statement, not trailing; no version notes or begin/end markers; ABAP Doc only on public APIs; pragmas over `"#EC` [clean-code-oop.md § Comments — Detail (beyond main file)]

**Procedural**
- Main program structure matches template main-program.abap — REPORT statement, INCLUDE order (t/c/s/o/i/a/f, optional `_tst` last — never `e`), event block layout, PBO/PAI modules as one-line `PERFORM` delegators; deviations justified in `spec.md` [clean-code-procedural.md § Mandatory Main Program Template (MUST match)]
- All globals declared in the TOP include only; no `DATA` in PBO/PAI/FORM/EVENT includes [clean-code-procedural.md § Global vs Local Discipline (TOP include)]
- Globals `g*`, locals `l*` — told apart on sight; no local shadows a global [clean-code-procedural.md § Global vs Local Discipline (TOP include)]
- Every FORM parameter typed (`USING p_a TYPE ...`); inputs via `USING`, in/out via `CHANGING`; no boolean `USING` [clean-code-procedural.md § FORM / PERFORM — Parameters and Signatures]
- Screen-bound FORMs end with the `_{screen_no}` suffix; utility FORMs have no suffix [clean-code-procedural.md § FORM Body]
- A PBO/PAI module body is one `PERFORM f_...` line; the logic lives in the FORM [clean-code-procedural.md § FORM Body]
- `sy-subrc` checked after every statement that sets it; `CALL FUNCTION` uses the `EXCEPTIONS` clause with `CASE sy-subrc` [clean-code-procedural.md § Procedural Error Handling]
- `EXIT` / `STOP` / `LEAVE PROGRAM` never stand in for error handling [clean-code-procedural.md § Procedural Error Handling]
- One-line header comment above each FORM: inputs / outputs / global side effects [clean-code-procedural.md § Comments — Procedural-Specific]
- Where the spec calls for tests, testable logic is pulled out into `LCL_HELPER`, not left inside FORMs [clean-code-procedural.md § Procedural Testing — Limits and Workarounds]
- FORM for program-local logic, FM for cross-program or RFC reuse; never share logic via includes or create an FM just for length [clean-code-procedural.md § Modularization Boundaries]

**House rules**
- Magic literals in logic (status/type codes, screen numbers, GUI status names, thresholds, compared return codes) become `CONSTANTS` in the TOP include [constant-rule.md § 1. What must become a constant] [constant-rule.md § 3. Where the declaration goes]
- Numbered objects `Z{MODULE}{TYPE}{NN}` (R report, S structure, T table, Y table type, E data element, D domain, V view); `{NN}` is 5 zero-padded digits (`00010`); prove it free via `SearchObject`, take last + 10, one `{NN}` per feature [naming-conventions.md § 3. Numbered objects — `Z{MODULE}{TYPE}{NN}`] [naming-conventions.md § 2. Claim the sequence number before you propose a name — MANDATORY]
- `Z{MODULE}FG_{PURPOSE}` / `Z{MODULE}FM_{PURPOSE}` (never `Z_MM_...`); `ZCL_` / `ZIF_` / `ZCX_{MODULE}_{PURPOSE}`; CDS `ZI_` / `ZR_` / `ZC_` / `ZP_{MODULE}_{Name}` [naming-conventions.md § 4. Unnumbered objects — patterns keyed by purpose]
- Write every applicable text-pool type (`R` title, `I` per `TEXT-xxx`, `S` per selection field, `H` only for WRITE lists) in the logon language and in `'E'` [text-element-rule.md § Scope — Four Text Pool Types (MUST verify ALL that apply)] [text-element-rule.md § Language Strategy (MANDATORY — two passes)]
- An `S` label starts at offset 8: via the MCP text tools `text` begins with 8 reserved characters; in an abapGit `TPOOL` they stay out of `ENTRY` [text-element-rule.md § Selection Texts — the Label Starts at Offset 8]
- Main program = `REPORT` + `INCLUDE`s + delegating event blocks; only the includes needed, never `e` in Procedural; no declaration after an event block [include-structure.md § Main Program Body] [include-structure.md § Event Blocks — Placement and Order]
- Activation does not cascade: activate main + every include (one `ActivateObjects`), then confirm `GetInactiveObjects` is empty [include-structure.md § Activation Protocol — MANDATORY (matches every skill that creates includes)]
- OOP split: `LCL_DATA` (`{PROG}c`) extracts data, no UI; `LCL_ALV` (`{PROG}a`) displays it; ALV follows the OOP sample on standard classes, never a global class the program does not ship; messages `S_UNIFIED_CON`, no new `ZMC` [oop-pattern.md § Two-Class Split (Mandatory)] [oop-pattern.md § ALV Requirement (Mandatory)]

**Release and function modules**
- Never emit syntax newer than the configured `ABAP_RELEASE`; if it is unset, stop and ask [abap-release-reference.md § 5. Checklist before emitting ABAP]
- Release `< 740`: no inline declarations, constructor expressions (`NEW`, `VALUE`, `COND` …), table expressions, string templates or chained method calls [abap-release-reference.md § 3. Feature matrix — the release each feature arrives in]
- FM signature inline in the `FUNCTION` statement — never a `*"` comment block or the `functionModuleParameter` placeholder [function-module-rule.md § HARD RULE — Inline signature only]
- No shadow locals (`lv_iv_xxx`) standing in for FM parameters — declare the real parameter [function-module-rule.md § Required source template (every FM)]

Not covered here? Open the section named in the rule's tag, in that file of the ABAP conventions folder.
<!-- sapkit:conventions-note:end -->

Execute in this order:

1. **CREATE** — call the matching MCP tool (`CreateClass` / `CreateProgram` / `CreateFunctionGroup` + `CreateFunctionModule` / `CreateTable` / ...). For an FM: make sure the parent Function Group is there first. For a Service Binding: the Service Definition must exist first. For a Screen / GUI Status: the parent program must exist.
2. **IMPLEMENT** — write the initial implementation through the matching `Update*` MCP tool; run the bundled checker's 13-rule offline analysis over the source first (`node "<plugin root>/checker/sapkit-checker.bundle.cjs" analyze <file> --format json`) — optional, not a gate; on the Claude adapter the `offline-code-analysis` hook fires it automatically after each source write ([troubleshooting §7](troubleshooting.md#7-sapkit-checker--local-offline-analysis-bundled)). For Class / Program / Interface, `CheckSyntax` with `source_code` compiles the proposed source server-side **without writing anything** — a cheap pre-write check that saves an activation round-trip (those three object types only; the include/FM variants check the server's inactive version instead, field-verified 2026-07):
   - Class: constructor, method signatures, and exception handling per the conventions note above
   - Program: the REPORT statement, the basic structure, and an include scaffold where applicable ([include-structure](../knowledge/abap/conventions/include-structure.md))
   - Function Module: IMPORTING/EXPORTING/CHANGING/TABLES/EXCEPTIONS inline in the FUNCTION statement per [function-module-rule](../knowledge/abap/conventions/function-module-rule.md) — never `*"*"Local Interface:` blocks, never shadow-local placeholders
   - Table / Structure: the key fields, the client field (MANDT where client-dependent), and each field typed per [field-typing-rule](../knowledge/abap/conventions/field-typing-rule.md) (priority Standard DE → CBO DE → new CBO DE → primitive data-type+length, a last resort carrying inline justification). Read its § DDIC Writes Through MCP before the first table write: a field type cannot be shrunk through the tools once the table holds data, technical settings stay a manual SE11 step, `skeleton: "client-fallback"` needs a follow-up `UpdateTable`, and `CheckSyntax` does not judge DDIC objects
   - Interface: method signatures drawn from the purpose as described
   - Screen: PROCESS BEFORE OUTPUT / PROCESS AFTER INPUT plus the basic module stubs
   - GUI Status: the standard function key layout (Back/Exit/Cancel) plus the application toolbar

   **Keep what goes into `source_code` small.** The tool takes no file path, so the source has to be copied into the call argument character for character, and at tens of thousands of characters (on the order of 100 KB) that copy can break off — the truncated text is checked as sent and the error lands at the cut, not in the code (field-verified in real project work, 2026-10: a `period missing` error on the exact line where the copied argument stopped, the file itself intact). For a large program, check only the changed statements, carried in a small program passed as `source_code` (still nothing is written), then, once the write is done, run `CheckSyntax` without `source_code` against the server's version.
3. **ACTIVATE** — `ActivateObjects`, then `GetInactiveObjects` to verify (where the IMPLEMENT write already carried `activate: true`, this step confirms rather than activates). Retry once when activation fails. Where it still fails, record status FAILED along with the error message. One exception to the retry: a run whose `activated` / `checked` flags are both false did not execute — do not retry it and do not send it to SE38; rewrite the whole source with `activate: true` ([troubleshooting](troubleshooting.md) § 8, `ActivateObjects`).
4. **READ BACK** — run [verify-applied](verify-applied.md) over the object automatically, without asking first. It is read-only (P1 connected-read): it fetches the source SAP is actually serving, compares it against what was sent, and confirms syntax and active state. The confirmation the user gave in Step 2 **is** the confirmation that procedure's first step asks for — it says so itself — so name the object you are checking, say which confirmation you are running on, and run. Where activation came back FAILED, skip this and report the failure instead.

Note the outcome down for Step 7 (JSON-like):

```
{
  "object_name"           : "<NAME>",
  "object_type"           : "<TYPE>",
  "package"               : "<PACKAGE>",
  "transport"             : "<TRKORR or $TMP>",
  "flow"                  : "standard",
  "activation_status"     : "ACTIVE" | "FAILED",
  "read_back"             : "MATCHED" | "MISMATCH" | "NOT_COMPARED" | "SKIPPED",
  "field_typing_decisions": [{field, type, rollname, priority, justification}],  // Tables/Structures only
  "warnings"              : ["..."],
  "errors"                : ["..."]                                              // only on FAILED
}
```

Rules:

- Screen / GUI Status / Text Element availability: those three tool families dispatch through the server-side `ZSAPKIT_ADT_DISPATCH` / `ZSAPKIT_ADT_TEXTPOOL` FMs. Where those FMs are absent on the target system OR the RFC backend is not configured, treat the affected object as **SKIPPED** (an environment gap, not a failure): report it as SKIPPED in Step 7 with the reason, do not retry, and send the user to the [install-sap-assets](install-sap-assets.md) procedure for remediation ([setup](setup.md#step-7--sap-side-helper-objects) Step 7 is the entry that offers it). Where the work feeds a review request (inside `create-program`, say), the skip must additionally be recorded under `environment_context.known_outages` per that procedure's Phase 6.
- Field typing: always follow [field-typing-rule](../knowledge/abap/conventions/field-typing-rule.md) — run `SearchObject(DTEL)` + check `.sapkit/cbo/<MODULE>/<PACKAGE>/inventory.json` before any fall back to primitives.
- FM signature: always inline within the FUNCTION statement per [function-module-rule](../knowledge/abap/conventions/function-module-rule.md).
- Naming: validated already in Step 2, but run a second-pass check and refuse on a violation.
- On a FAILED activation: surface the error verbatim through the Step 7 report (flow = failed); do not silently retry past the single retry above.

### Step 4-ECC — DDIC Helper Program (ECC fallback)

Adopt the [sap-executor](../personas/sap-executor.md) persona for this step. The ECC branch only (`SAP_VERSION = ECC` + Table/DTEL/DOMA). On ECC the DDIC object itself cannot be created through MCP; generate a helper ABAP program instead, for the user to run in SE38.

Inputs: `ddic_target_name`, `ddic_target_type` (Table | DataElement | Domain), the description, and `field_list` (Tables only; per [field-typing-rule](../knowledge/abap/conventions/field-typing-rule.md)).

Execute in this order:

1. Read the template that matches:
   - Table → [table_create_sample.abap](../knowledge/abap/templates/ecc/table_create_sample.abap)
   - DataElement → [element_create_sample.abap](../knowledge/abap/templates/ecc/element_create_sample.abap)
   - Domain → [domain_create_sample.abap](../knowledge/abap/templates/ecc/domain_create_sample.abap)
2. Work the helper program name out from the naming table in [ecc-ddic-fallback](../knowledge/abap/conventions/ecc-ddic-fallback.md). Verify it is ≤ 30 chars.
3. Call `CreateProgram` with `program_name = <helper>`, `package_name = "$TMP"`, `program_type = "executable"`, `description = "Create DDIC <type> <name> on ECC"`.
4. Call `UpdateProgram` with the generated source — substituting ONLY the target DDIC object name; the field list / fixed values / labels; and the description line. Every add_field call MUST use rollname wherever priority 1–3 (Standard DE / CBO DE) applies; a primitive data-type+length requires inline justification. Keep the template skeleton verbatim.
5. Bring the helper program active (activate = true).

**DO NOT attempt `CreateTable` / `CreateDataElement` / `CreateDomain` on ECC — they are disallowed.**

Note the outcome down for Step 7:

```
{
  "object_name"           : "<NAME>",
  "object_type"           : "<TYPE>",
  "flow"                  : "ecc-helper",
  "activation_status"     : "ECC_DEFERRED",
  "helper_program_name"   : "<HELPER_NAME>",
  "field_typing_decisions": [...],
  "warnings"              : ["..."]
}
```

### Step 7 — Completion Report

Adopt the [sap-writer](../personas/sap-writer.md) persona for this step. It is formatting and nothing else, off the Step 4 outcome record — localized into the user's current conversation language.

Render rules:

- flow = "standard" AND activation_status = "ACTIVE": a 5–7 line block — object name · type · package · transport · the state · plus a 1-line next-step hint. **Say the state as what it actually is: provisionally applied, and read back out of SAP and confirmed — before any independent review.** Say that in the user's language, in plain words; where a status word has to appear as it is written, gloss it on first use as `term(meaning)` per the [plain-language policy](../policies/plain-language.md). **Do NOT report it as COMPLETE, or as "완료 / done"** — this procedure has no review gate, and COMPLETE additionally needs an independent fresh-context review (`R-PASS`) on exactly this subject. Where `read_back` is anything other than MATCHED, say that plainly instead of claiming confirmation: a mismatch, or a read-back that had nothing to compare against, is the finding, and the next step is repair rather than release. Next-step examples: "Add methods with direct `UpdateClass` MCP calls", "Hand this object to an independent fresh-context review", or "Release with the [release](release.md) procedure".
- flow = "standard" AND activation_status = "FAILED": the error message, a suggested fix, and a retry hint.
- flow = "ecc-helper" AND activation_status = "ECC_DEFERRED": say this in the user's
  language, in plain words. Every element below has to come across; none of it is a
  block to paste, and the order is the order the user needs it in.

  - **Why there is no DDIC object yet** — on this release the table / data element /
    domain cannot be created from here, so a helper program was written instead.
    State it as a fact about the system, not as a failure of the run.
  - **What was created** — the helper program's name, that it sits in the local,
    non-transportable package `$TMP`, and that it is active.
  - **What it is aimed at** — the DDIC object's name and its type.
  - **What the user does next, in their own system, in this order** — run the helper
    in SE38, where the first run only previews the field layout and changes nothing;
    turn that preview option off and run it again, which writes the object in an
    inactive state; then open the object in SE11 to activate it and give it its
    package and transport.
  - **What is still not true** — the DDIC object has not been created. Do NOT say or
    imply that it was, and put no follow-up automation forward until the user
    confirms in SE11 that it is active.

- Any warnings → append a "⚠️ Warnings" bullet list below the main block.
- Any field_typing_decisions carrying priority=4 (the primitive fallback) → append a "🔍 Field typing" note naming the field and its justification, so the user can inspect it.

## Safety Rails

- ECC DDIC: NEVER call `CreateTable` / `CreateDataElement` / `CreateDomain` while `SAP_VERSION = ECC`.
- Field typing: NEVER emit `LIFNR CHAR 10` / `MATNR CHAR 40` / `BUKRS CHAR 4`, or any other raw-primitive declaration, where an authoritative SAP Data Element exists — enforced by [field-typing-rule](../knowledge/abap/conventions/field-typing-rule.md).
- FM signature: NEVER emit the placeholder `" You can use the template 'functionModuleParameter' ..."` line, and never put `*"*"Local Interface:` blocks in its place — enforced by [function-module-rule](../knowledge/abap/conventions/function-module-rule.md).
- Naming: validated in Step 2 before any create; the second-pass check in Step 4 refuses on a violation.

## MCP Tools Used

- `SearchObject` — check whether objects already exist
- `ListTransports` — list the transports available
- `GetPackage` — confirm a package exists
- `CreateClass` / `CreateInterface` / `CreateProgram` / `CreateFunctionGroup` / `CreateFunctionModule` / `CreateTable` / `CreateStructure` / `CreateDataElement` / `CreateDomain` / `CreateView` / `CreateServiceDefinition` / `CreateServiceBinding` / `CreateBehaviorDefinition` / `CreateScreen` / `CreateGuiStatus`
- `UpdateClass` / `UpdateProgram` / `UpdateScreen` / `UpdateGuiStatus` / etc. — write the initial implementation
- `ActivateObjects` / `GetInactiveObjects` — activate, then verify
- **ECC DDIC fallback:** only `CreateProgram` + `UpdateProgram` (target `$TMP`). `CreateTable` / `CreateDataElement` / `CreateDomain` must NOT be attempted while `SAP_VERSION = ECC`.
