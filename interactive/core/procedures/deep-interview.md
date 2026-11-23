---
name: deep-interview
description: A step-by-step deep interview that pins down unclear SAP requirements before build work. Use when scope, business rules, or data sources are still unsettled ahead of create-program or other build/spec procedures — questions arrive in small bundles, only what the user alone can answer or is expensive to undo is asked while the rest is decided and shown for correction, and the run produces a requirements brief that the downstream run consumes. Also hands out an easy-to-read HTML copy of the brief on request, and converts an existing brief to HTML.
source:
  - sc4sap-custom/skills/deep-interview/SKILL.md
---

# Deep Interview

Run a staged interview so that SAP development requirements harden before any code is written. What it buys back is the execution cycles otherwise burned on an underspecified ABAP task.

## Purpose

Aim each question at something the SAP requirement still leaves open and only the
user can answer, or that is expensive to undo. Only once every dimension below is closed and recorded **and** the
dig-out has run does the interview write the requirements brief and offer to move on
to a build procedure (`create-program` / `create-object`).

## When to Use

- The requirement is still vague — no object names, no package, no transport, no system details
- The user says "deep interview", "ask me questions", "help me spec this", or "I'm not sure what I need"
- The task lands in a complex SAP scenario (RAP, BAdI, enhancement framework) where a wrong assumption is expensive
- The user does not know the SAP object types well enough to choose the right approach unaided
- The user only wants an HTML copy of a brief this procedure already wrote — that is the conversion-only branch under [HTML copy of the brief](#html-copy-of-the-brief-on-request): no interview, no SAP connection, only the copy

## When NOT to Use

- The requirements are already concrete (a specific class name, method signature, package) — go straight to `create-object`
- The user has a full program spec and wants it executed now — use `create-program`
- The task is a one-line fix — skip the interview entirely

## Knowledge Preflight (runs before the first question)

Read `.sapkit/knowledge/domain.md` and `.sapkit/knowledge/system.md` if they exist.
Absent directory → continue silently. See [knowledge](knowledge.md).

- A **`KD-` atom**, or a **`KS-` atom** whose `scope:` matches this run's
  profile/SID/client, closes what it answers as `source`, its id cited — not
  re-asked; spend the interview on what it does not cover.
- A non-matching `KS-` atom is only a hint, and anything under **`## Pending`** has
  no evidence behind it: that dimension goes through the four ways from the start
  (interview-sweep, table "A source's answer, site by site").
- If the user **contradicts** a recorded atom, route it to [knowledge](knowledge.md)
  `Correct`, which sets how a `KD-` rule and a `KS-` fact each change — never
  silently overwrite, and never let the contradiction pass unrecorded.

If `config.json` registers `referenceLibraries` vaults, keyword-match the topic
against them too (2–3 docs per vault max — mechanics in
[ask-consultant](ask-consultant.md) § Reference Libraries): the user's own
distilled practices shape which options you offer and which defaults you
propose. Cite `참조: {name}/{file}` when a vault doc shapes a question or a
proposed answer.

This is the point of accumulating: a second interview on the same system should be
shorter than the first.

## SAP Interview Dimensions

**All six are closed and recorded**, whatever you already believe the answer to be —
each by one of the four ways in interview-sweep § Step ③, which also sets their
default dispositions. Only what its closed list names is asked, bundled and worded
as the [plain-language policy](../policies/plain-language.md) sets it — no second
cadence here; the rest is taken from a source or decided and shown under "What I
decided for you". **"Just decide for me"** works as interview-sweep § Step ③ sets
out; package and transport are still asked.

**Object scope**: Which ABAP objects does this need? (class, interface, program, function module, BAdI implementation, CDS view, RAP business object)

**Package and transport**: Which development package? A new transport or an existing one? Which system landscape (DEV → QAS → PRD)?

**Technical pattern**: An OO class hierarchy? Procedural? RAP/OData? An enhancement spot/BAdI? Which release (ECC vs S/4HANA)?

**Integration points**: Which SAP modules does it touch? (FI, MM, SD, HCM, etc.) Are any BAPIs, RFCs, or IDocs in play?

**Data model**: Which tables get read and written? Custom Z-tables or standard SAP tables? Which authorization objects does it need?

**Testing requirements**: Are unit tests wanted? In which test classes? What test data strategy?

## The Dig-Out — after the dimensions close, before the brief

Once every dimension above is closed, run the full
[interview-sweep](interview-sweep.md) stage — **before the brief is written**. That
file owns the stage: the map, the blanks, how each closes, and where it is recorded.
It is not optional, and a document the user brought in does not cancel it.

## When this stage is over

When the interview-sweep § Stopping criterion holds for the six dimensions and the
dug-out blanks alike — both conditions, or the stage is not over. Turn count,
elapsed time, and the user's impatience move neither. The brief is not written
until then.

## Output

Once the stage is over:

1. Write the brief to `.sapkit/deep-interviews/sap-{timestamp}.md`.
2. **Open it with the human-readable front matter** that
   [interview-sweep](interview-sweep.md) defines at its end — five parts, the
   "What I decided for you" box third — before any object list, package,
   or transport strategy appears.
3. **Carry the dig-out record in the same brief**, under the fixed section marker
   and with the five fields per entry that [interview-sweep](interview-sweep.md)
   § Step ④ sets out — the front matter does not stand in for it.
4. The technical body follows underneath: object list, package, transport strategy, technical pattern, integration points, test requirements — each of the six carrying its `Decided by`
5. **Write the brief in the language the user has been talking in**, in plain words —
   the front matter above all, since a business reader has to be able to read it on
   its own. The section marker and the `Decided by` values stay exactly as
   [interview-sweep](interview-sweep.md) writes them.
6. Offer the next step in one line, in the user's language and in plain words: the design is
   settled, and they can go on to building a whole program or a single object. Say what each
   one produces, not which procedure runs it — no procedure names in what they read.
   In that same closing message, show the "What I decided for you" box and the
   draft acceptance examples as a statement, not a gate — as that section of
   interview-sweep sets out, correction path included. Say **where the brief was saved** and
   add **one statement line — not a question** — that you can make it into an
   easy-to-read HTML copy and open it in their browser. The rest of the brief is not
   shown in the chat, so this is the only pointer to it ([HTML copy of the brief](#html-copy-of-the-brief-on-request) below).
7. If the interview established a business or system fact — a company-specific rule, a non-obvious status meaning, a legacy table's real grain — grep the two knowledge files for its key terms first, and only if it is **not** already recorded offer one line, again in their language: name the fact, say it would be kept for this project so nobody has to ask again, and let them decline. A `model` item is never a candidate. On a clear yes, follow [knowledge](knowledge.md); do not print a literal reply form. Nothing newly established, or already recorded → no prompt.

The brief is standing input, not a one-shot handoff: a later `create-program` run reads `.sapkit/deep-interviews/*.md` (only `*.md` files are briefs — an HTML copy beside one is never read as a brief) at its [Intake Resolution](create-program.md#intake-resolution--spec-entry-forms) step (right after Phase 0) without re-asking: its `user` and `source` entries close as `source`; its `model` entries stay `model`, shown again under "What I decided for you". A follow-on `create-object` run consumes the brief the same way, as the input to its freeze step.

### HTML copy of the brief (on request)

The Markdown brief stays the document of record; the HTML copy is generated from
it so the user can read it comfortably or forward it by mail or chat as one file
that opens offline. Offer it only as the step-6 statement line — never ask about
it up front, and never make it unasked.

- **Making it.** On a yes, use the [HTML renderer](../../tools/spec/md-to-html.mjs):
  `node PLUGIN_ROOT/tools/spec/md-to-html.mjs .sapkit/deep-interviews/sap-{timestamp}.md .sapkit/deep-interviews/sap-{timestamp}.html --lang <conversation language> --open`
  — the same name as the brief, `.html` instead of `.md`. Add `--open` only the
  first time a copy is made in this run; a later regeneration in the same run
  just says the copy was updated.
- **Opening and reporting.** The renderer prints `WROTE <path>`, then `OPENED`
  when the browser launch was accepted (not proof a window appeared) or
  `OPEN-FAILED <reason>` (still exit 0 — a sandbox that blocks the browser lands
  here); exit 1 means the brief could not be read and nothing was written. Always
  give the file path too. Say it in the user's language and in plain words — that
  an easy-to-read HTML copy was made and opened in their browser, or that it could
  not be opened and here is where it is — never the renderer's name or its flags.
- **Conversion-only request.** When the user asks to turn an existing brief of
  this procedure into HTML — names a file, or points at "last time's" one — that
  is the whole task: no SAP connection, no Knowledge Preflight, no interview, no
  analysis. Identify the brief; if it cannot be identified, list the candidates
  found under `.sapkit/deep-interviews/*.md` and let the user pick (a picker where
  the host has one, prose otherwise). Write the copy next to it under the name
  above, open it, and report as above. `--lang`: the file name's `-<lang>` suffix
  if it carries one, else the language of the brief's body, else the conversation
  language.

## Related Procedures

- [interview-sweep](interview-sweep.md) — the questioning criterion, the dig-out stage, and the brief's front matter and record section
- [ask-consultant](ask-consultant.md) — when the question is operational Q&A rather than build-requirement clarification
- [program-to-spec](program-to-spec.md) — the reverse direction: existing program → spec
