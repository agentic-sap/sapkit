---
name: interview-sweep
description: The dig-out stage — a shared sub-procedure that surfaces the decisions an interview leaves tacit before any planning or creation starts, and the single home of the questioning criterion its callers apply to their fixed slots. Called by create-program (after the technical interview, before planning), deep-interview (after its own dimensions close), and create-object (a short variant inside the confirm step). Draw the program map, enumerate every blank, ask only what the closed list names, take the rest from a source or decide it and show it under "What I decided for you", and record every blank with who decided it under a fixed section marker in the artifact the run already owns. No skill wrapper — it has no entry point of its own.
---

# Interview Sweep — the Dig-Out Stage

An interview closes the slots someone thought to put on a list. This stage closes
the ones nobody thought to put on a list — and those are the decisions that, left
unasked, end up being made silently by whoever writes the code.

This is a **shared sub-procedure**. It carries no skill wrapper and no entry point
of its own: three procedures call it, and it only ever runs inside one of their
runs.

> **The rule behind every question here**: enumerate everything; ask only what
> the closed list in Step ③ names — in short, what only the user can answer and
> what is expensive to undo; decide the rest and show it under "What I decided
> for you".
> Nothing is decided silently. The interview slots collect what the procedure
> knew to ask; the dig-out collects what this particular program turns out to
> need. Finishing the slots is not the same as knowing what to build.

## Language — this file vs. the conversation

This file is written in English because it is product instruction. **Nothing in it
is a script to paste.** Every element list below names *what to cover*; you render
it as sentences in the user's language, in plain words, at the moment you say it.
If an element list reaches the user as a table of internal terms, it has been
mis-rendered.

How many questions ride in one message, how a recommendation is attached, how a
rule question starts from one concrete case, and what a decision question may not
look like are all set by the
[plain-language policy](../policies/plain-language.md). Follow it. Those rules are
deliberately **not** restated here, so that the two cannot drift apart.

## Callers and entry conditions

| Caller | Where the dig-out runs | Variant |
|---|---|---|
| [create-program](./create-program.md) | After the technical interview (Phase 1B) closes, **before** planning (Phase 2) starts | Full |
| [deep-interview](./deep-interview.md) | After its own dimensions close, before the brief is written | Full |
| [create-object](./create-object.md) | Inside the confirm step, before anything is created | Short — see below |

**The dig-out always runs.** A design document the user brought in, a
specification they pasted, a [deep-interview](./deep-interview.md) brief, or a
recorded `KD-`/`KS-` knowledge atom does not cancel it. What such a source
answers closes as `source` (Step ③) — not re-asked, not restated item by item. A
blank it does not reach goes through Step ③ like any other: its silence is not
agreement.

A document that looks complete is the most common way a decision goes unmade: it
answers what its author happened to think of, which is a different set from what
this build needs.

### A source's answer, site by site

The callers point here. Nothing below is restated item by item or waited on.

| Site | How it closes |
|---|---|
| A brought-in document's coverage notice (create-program's document-entry rule) | One **statement**, made once: how the document was read, and that the user can say where it is wrong. A slot it answers is `source`; a slot the user corrects is `user` |
| Slot 1A-6 in a document-entry run | create-program's 1A-6 default: always reviewed; asked only where a usable standard alternative exists ((c) below) |
| A `KD-` atom | `source`, its id in Source; shown as grounds in the "what was decided, and why" part |
| A `KS-` atom | As `KD-` where its `scope:` matches this run's profile/SID/client; otherwise only a hint — the blank goes through Step ③ from the start |
| A line under `## Pending` | No grounding — through Step ③ from the start (most are (a) and get asked) |
| A later run reading a deep-interview brief (create-program intake · create-object's freeze step) | The brief's `user`/`source` entries close as `source`; its `model` entries stay `model` and go under "What I decided for you" again |
| The user contradicts a recorded atom | Unchanged — the knowledge procedure's `Correct` |

## Step ① — Show the program map

Before asking anything, draw what you believe you are about to build, out of the
interview answers you already hold — for [create-program](./create-program.md)
that is the Phase 1A business slots together with the Phase 1B technical slots;
for [deep-interview](./deep-interview.md) it is its own dimensions.

One screen. In the user's language, in plain words: someone on the business side
who has never opened SE38 has to be able to spot a mistake in it.

Cover these elements:

- **What it reads** — which business documents and which tables, named the way the
  user names them and not only by technical name
- **What it writes or changes** — and what it deliberately leaves alone
- **Who runs it, when, and how** — which role, on what occasion, on demand or
  scheduled
- **What comes out** — the result the user actually receives
- **Where the result goes** — screen, file, mail, another system, the next step of
  the process

Then hand it back and invite a correction. Take the correction into the map before
Step ② — a wrong map enumerates wrong blanks, and every question after it is spent
on the wrong program.

This is a drawing to be corrected, not a plan to be signed. Do not turn it into an
approval gate, and do not attach the rest of the stage to a single "looks good?".

## Step ② — Enumerate the blanks

For each actor on the corrected map — each document, each table, each role, each
run, each output — generate the "what should happen in this case?" candidates.

The kinds below are a **floor, not a ceiling**. Where the program touches
something none of them names, add the kind that fits it; the list is there to stop
you forgetting, not to bound what you may ask.

- **Exception situations** — nothing in scope · a closed period · a partially
  processed set · duplicates
- **Error handling** — skip, stop, log, or message; and who is the one who sees it
- **Authorization** — who is allowed to run it, and which authorization object
  that check goes through
- **Data volume and performance** — what a normal run holds, and what the worst
  case holds
- **Run mode** — run in dialog or as a background job · what happens when the same
  run goes twice · what happens when it is re-run after an abort
- **Locking and concurrent runs** — two people at once, or the run colliding with
  the business transaction it reads
- **Currency, unit, language, text** — conversion and rounding, which unit the
  figures are in, which language the output speaks
- **Output detail** — sort order, totals and subtotals, download to a spreadsheet,
  which messages appear and where
- **Log and audit** — what is kept, for how long, and who reads it afterwards
- **Acceptance criteria** — one or two worked examples in the shape "given this
  input, this result"

A kind drops off the list only where this program raises **no candidate under it at
all** — a program that moves no amount anywhere raises no currency blank. That is
the whole of the exemption. It is not an exemption for a candidate whose answer you
believe you already know: enumerate it whether you are sure or not; Step ③ decides
how each blank closes.
A blank the corrected map already states closes from wherever the map took it —
an answer the user gave, or a source, is `source`; your own assumption on the map
is `model`. The map is a drawing the user corrected, not a decision record they
signed: an assumption left uncorrected does not become the user's.

A candidate removed here never reaches Step ③ and never reaches the stopping
criterion, which is scoped to what this step enumerated. Removal is the one move
this stage cannot take back, so it is reserved for the kind that has nothing to ask
about.

## Step ③ — Close each blank

This step is the **single home of the questioning criterion**. Every blank
enumerated in Step ② closes by it, and so does every fixed slot of the caller
(create-program's 14, deep-interview's 6): a fixed slot must be closed and
recorded, not necessarily asked. The callers point here instead of restating it.

**The four ways.** Each blank closes by exactly one of these, checked in this
order, and is recorded (Step ④):

1. **From a source — `source`.** The user's request · a brought-in document · a
   deep-interview brief's `user`/`source` entries · a `KD-` atom or a
   scope-matching `KS-` atom (see [knowledge](./knowledge.md) and the table above)
   · configuration · a SAP **metadata** lookup. Take it without asking and name
   the source. A SAP lookup is a source only as metadata. Reading real rows is
   never a way to close a blank: every such read stays a stop that needs the
   user's approval call by call, never runs in a subagent, a batch, or under
   auto-approval — under "just decide for me" too.
2. **Ask — `user`.** Only where the blank is on the closed list below.
3. **Decide it yourself — `model`.** Neither of the above. Take the simplest
   option (below) and put it under "What I decided for you".
4. **Not applicable.** A dig-out *kind* that raises no candidate here (Step ②) is
   not an enumerated blank — no entry, no part in the stopping criterion. A
   *fixed slot* that does not apply (a screen slot for a program with no screen,
   Phase 1A under its skip rule) is still recorded, with the answer "N/A —
   reason", and closes as `source` or `model` by what grounds that judgement.

Being sure of an answer is never the reason to ask; it is the grounds for way 1 or
way 3.

**The closed list — what is asked.** Ask where a blank is one of these; nothing
else is asked. The four lines under (b) are its whole membership, not examples.

- **(a) What only the user knows** — a business fact, rule, or value no source
  holds ("when this value comes in, which field does it go to?"), including the
  basics the request left unsaid and nothing else reveals (which module, what the
  program is for).
- **(b) What the user plausibly has an opinion on and is expensive to undo once
  built:**
  - what gets stored or changed — the write target · a new table and its key ·
    whether existing data is overwritten;
  - **the technical-choices bundle** — in create-program: paradigm (OOP or
    procedural) · display mode (SALV, grid, …) · whether a screen and GUI status
    are needed; in deep-interview: technical pattern · object scope (which objects
    come into being); create-object has none (the object's shape is the request).
    One bundle, asked once, with a recommendation. A slot the request already
    answered drops out of it; when every slot is answered it does not go out;
  - for a program that writes data, re-runs and concurrent runs — what happens
    when the same data arrives twice or two people run it at once — as **one**
    question whose recommendation is the simplest option, which may be no
    protection at all;
  - the delivery route, where the routes involve a trade-off or there is no
    connection (create-program slot 1B-8).
- **(c) A standard SAP alternative**, where a usable one exists. The review itself
  always happens (create-program slot 1A-6); only the question is conditional.
- **(d) Always the user's** — package and transport request; on the abapGit route
  also the target system (SID · client) and its DEV-tier confirmation. Only a
  value the user said or confirmed is used. Proposing one with a recommendation is
  fine (`$TMP` for a trial; create-object's propose-and-confirm-once); adopting one
  unconfirmed is not. A value the user already gave in the request is not asked
  again — it is shown where the caller shows what will be built.
- **(e) Industry and country, when the configuration lacks them** — once per
  project, offering to remember them.

**Tie-break.** Unsure whether a blank is (b) or yours to decide? If a wrong answer
would be fixed by **rework** — deleting an object, changing a table, correcting
data — ask. If it would be fixed by **one line of the design document**, decide and
show it.

**The callers' fixed slots** take their default dispositions from the caller —
create-program sets its 14 in its Phase 1A/1B. Deep-interview's six: package and
transport → (d) · technical pattern and object scope → the technical-choices
bundle · data model → the write target under (b) · integration points → from the
request and metadata, else (a) · testing requirements → `model` by default.

**The simplest option.** A recommendation, and any value you decide, is the
simplest option that meets the stated need. Protection or extras nobody asked for
— re-send protection, a history table, an extra status, an extra button — are not
put in by default; they become an option only where a stated requirement needs
them. Authorization checks the conventions note requires (`AUTHORITY-CHECK` and
the like) are not extras; the convention rules apply as written.

- **Wording and bundling** follow the [plain-language policy](../policies/plain-language.md),
  including starting a rule question from one concrete case. Only the blanks to be
  asked go out, in bundles of at most four; a single remaining item goes out alone
  rather than being padded. Do not invent a second cadence here.
- **Persona.** A blank on the business side — exception rules, who may run it,
  acceptance criteria, what a currency or unit means in this process — is asked in
  the matching module consultant persona (see the [personas INDEX](../personas/INDEX.md)).
  A blank on the technical side — run mode, locking, volume, output mechanics, log
  retention — is asked as [sap-analyst](../personas/sap-analyst.md) /
  [sap-architect](../personas/sap-architect.md). A blank that is genuinely both is
  asked once, from the business side, with the technical consequence stated inside
  that same question.
- **There is no cap on the number of questions.** A program with many blanks on
  the closed list gets many questions, and that is correct — what shrinks is the
  criterion, not a quota. The stopping criterion below ends this stage — not a
  budget, not fatigue, not the turn count. Tell the user how many bundles remain
  after the one on screen, so that the end is visible from inside.
- **"Just decide for me."** When the user hands over the rest ("just decide",
  "rough it out", …): every (b) and (c) blank is decided with its recommended
  answer and goes under "What I decided for you". The (a) and (d) blanks are still
  asked — first say, in the user's language, how many must-ask items remain, then
  ask them in bundles of at most four. The map (Step ①) is still shown. The one
  thing forbidden is filling (a) or (d) blanks yourself and asking only "approve?".

## Step ③′ — Size check

Before closing the dig-out, count what has accumulated — statuses · buttons · new
tables and their fields · run modes. Where a part is bigger than the stated need,
propose the option that removes it, first and once. Where nothing can go, say
nothing.

## Step ④ — Record

**Every blank enumerated in Step ②** — not only the ones asked — goes into **the
artifact the run already owns**, as its own section. **No new file** — this stage
never creates an artifact of its own. Which artifact that is depends on the
caller:

| Caller | Where the record goes |
|---|---|
| [create-program](./create-program.md) | `interview.md`, alongside the slot answers |
| [deep-interview](./deep-interview.md) | the brief it is about to write — the marked section sits *beside* the front matter described at the end of this file, not instead of it |
| [create-object](./create-object.md) | see the short variant below |

The section opens with this exact marker, alone on its line:

```
<!-- SAPKIT:DIG-OUT -->
```

**Do not translate this marker, do not reword it, do not drop it.** It is the
machine handle on this section — a later step greps for it to establish that the
dig-out actually ran, and a translated or reworded marker reads to that check as
a dig-out that never happened. It is an HTML comment, so it stays invisible in the
rendered document: the user never sees it and never needs to.

A visible heading follows on the next line, rendered in the user's language like
the rest of the artifact. Under it, one entry per blank, carrying five fields:

- **Question** — as it was actually asked; for a blank not asked, the blank in
  one line
- **Answer** — the user's answer, or the value taken or decided ("N/A — reason"
  for a fixed slot that does not apply)
- **Decided by** — `user` | `source` | `model`
- **Recommendation?** — for `user` only: whether the answer taken was the one you
  recommended
- **Source** — for `user`: `user` · for `source`: which one (the brought-in
  document and its section · the [deep-interview](./deep-interview.md) brief file ·
  the `KD-`/`KS-` id · the request · configuration · the metadata lookup) · for
  `model`: one line of why

The marker and the three `Decided by` values are fixed English and never
translated; the rest of the body is in the user's language.

The caller's fixed-slot Q&A blocks carry the same **Decided by**. The source
values those blocks already use stay as their Source: `interview` is decided by
`user`; `user-spec §x` and `deep-interview <file>` are `source` — or `model` where
that brief's entry was `model`. A record written before `Decided by` existed reads
as `user`.

Where a dug-out answer contradicts a slot recorded earlier in `interview.md`,
correct the earlier slot as well and say so in the entry. Two answers left
standing in one artifact is precisely the defect this stage exists to prevent.

## Stopping criterion

The dig-out is over when **nothing is left that you would decide silently on the
user's behalf**. Observably, both of these hold:

1. Every blank enumerated in Step ② is closed as `user`, `source`, or `model`, and
   recorded.
2. No blank on the closed list (Step ③) was closed by you, and every `model` entry
   within the scope of "What I decided for you" appears there.

Both, or the stage is not over. Question count, elapsed turns, and user impatience
move neither condition.

**Nothing downstream starts without this record.** In
[create-program](./create-program.md), planning refuses to run where `interview.md`
carries no dig-out section. In [deep-interview](./deep-interview.md), the brief is
not written until both conditions hold — the marked section goes in as part of
writing it, so a brief carrying no dig-out section is a brief that went out early.
In [create-object](./create-object.md), nothing is created before it.

### Ways this stage gets faked

Each of these has the shape of a finished dig-out and is not one. Treat any of
them as "not yet closed":

- **The map was never corrected.** It went out, the user said "yes", and the
  blanks were enumerated off your own assumptions rather than theirs.
- **A closed-list blank was closed by you.** An (a) or (d) blank was filled in and
  the user was asked only "approve?" — or never asked at all.
- **A `model` entry is missing from "What I decided for you".** It was decided,
  and the user was never shown it.
- **A brought-in document's silence was read as agreement.** A blank it does not
  reach was closed as `source` instead of going through Step ③.
- **The record has no "decided by".** An enumerated blank is missing from the
  section, or an entry carries no `Decided by`, so nobody downstream can tell a
  user decision from yours.

## "What I decided for you"

This box is defined here once; the callers point to it. Render its title in the
user's language, meaning "decisions I made on your behalf — tell me if any is
wrong".

**What goes in** — the `model` decisions the user could hold an opinion about.
Always included:

- the standard-alternative review, where no usable alternative was found;
- every reuse match — the asset's name and one line of why, above all where the
  program writes to an existing table;
- the names that show on the program's screens — program title · selection-screen
  texts · button and menu names · status value names · column headings, several to
  a line;
- what was decided under "just decide for me", and any extra deliberately left out
  under the simplest-option rule ("no re-send protection");
- test scope, "no reference asset", and anything else the tie-break sent to
  "decide and show".

Technical detail the user holds no preference about — variable naming, how the
logic splits across includes — stays out. Each item is the decision plus one line
of why, the most expensive to undo first. There is no line cap; when it runs long,
group it by topic.

| Caller | Where it appears | Confirmed by | A correction |
|---|---|---|---|
| create-program | third part of the design document's front matter | the approval gate | a design revision before approval: fix it, show the front matter again |
| deep-interview | the same place in the brief, **and** in the chat in the closing message, beside the **draft acceptance examples** (this flow has no approval screen) | one statement line there — tell me if anything is wrong. Not a gate | fix the brief and the record (and any HTML copy), say so in one line; do not re-ask |
| create-object | the pre-create confirmation | that one confirmation | fix the confirmation, show it again |

A corrected `model` item becomes the user's answer; its `Decided by` becomes
`user`.

**It stays the model's decision.** `Decided by` stays in the brief and in the
interview record, and a later run reading them keeps it: a `model` entry is never
promoted to `source` — it goes under "What I decided for you" again. A `model`
entry is never a candidate for a project-knowledge offer; knowledge holds only
what the user said or confirmed.

**The writer's self-check.** When writing the design document or the brief, check
every `Decided by: model` entry in scope against this box. Nothing else checks it.

## The `create-object` short variant

[create-object](./create-object.md) has no design document and no approval gate.
Its confirm step is where this stage lives, and the dig-out scales to the object
rather than to the ceremony.

- **Scale by the object.** For a single table the dig-out is about: the key fields
  and their order · client dependency (`MANDT` or not) · the delivery class, and
  what it implies for transport and for the customer's own data · the rationale
  behind each field's type, following the priority in
  [field-typing-rule](../knowledge/abap/conventions/field-typing-rule.md) (standard
  data element → existing CBO data element → new CBO data element → a primitive
  type and length as the last resort). A class, a function module, or a CDS view
  gets the blanks its own shape raises; the kinds in Step ② still name where to
  look.
- **Steps ① and ② compress but do not vanish.** The map is a sentence or two —
  what this object is for, who or what uses it, what it holds or does — and the
  blanks come off it the same way.
- **The stopping criterion is unchanged.** It is the one above.
- **One confirmation, at the end.** The rules you dug out, and the `model` items
  under "What I decided for you", are shown *together with* the pre-create
  confirmation — name, package, transport, description, the confirmed module
  integration fields — and confirmed in a single pass. Proposing package and
  transport there and having them confirmed is what (d) requires. That
  confirmation is the only gate this procedure has, so do not split it into a
  second approval, and create nothing before it clears.
- **Where the record goes.** A `create-object` run that keeps an `interview.md` —
  one reached from a [deep-interview](./deep-interview.md) brief, or running inside
  a larger run that owns one — records the five fields there under the marker
  above, exactly as in Step ④. A standalone `create-object` run writes no
  `interview.md` and none is created for this stage; there, the confirmation
  message itself is the record, and the marker does not apply. An existence check
  aimed at the marker therefore belongs to the runs that own an `interview.md`, not
  to every `create-object` run.

## How a `deep-interview` brief carries this result

When [deep-interview](./deep-interview.md) writes its brief, the dig-out result
does not sit in an appendix. The brief opens with **human-readable front matter**
— the part a business reader can read on its own, before any object list,
package, or transport strategy appears. In the user's language, in plain words,
five parts in this order:

1. **At a glance** — what this is, who it is for, when it runs, and input →
   output. Around five lines; short enough that someone can read it standing up.
2. **What was decided, and why** — the decisions the user made or a source
   settled, in plain words, each with the reason behind it, including the standard
   SAP alternatives that were put on the table and turned down and why.
3. **What I decided for you** — the box defined above.
4. **Business rules and exceptions** — the dig-out result itself: the "in this
   case, do this" list, one line per rule, drawn from the Step ④ entries.
5. **Acceptance criteria** — the worked examples in the shape "given this input,
   this result", drafted from the cases exchanged in the interview (invented
   representative values or the user's own material — never built by reading real
   rows), so the finished program can be checked against something the user
   approved rather than against the code.

The design document's sixth part, what will be built, has no counterpart in the
brief. The technical body of the brief follows unchanged underneath. The front
matter is not a summary written afterwards — it is the narrative face of what the
dig-out established. A later [create-program](./create-program.md) or
[create-object](./create-object.md) run reading the brief closes its `user` and
`source` entries as `source` and carries its `model` entries as `model` — nothing
is re-asked, nothing is restated item by item.

**The front matter does not stand in for the record.** The same brief also carries
the `<!-- SAPKIT:DIG-OUT -->` marker and the five-field entries of Step ④. The
front matter says *what was decided*; the marked section says *what was asked, what
was answered, who decided it, whether the answer taken was the one recommended,
and where it came from*. A later run reading a rule needs the second to tell the
user's decision from yours, and the marker is what lets a check find the section
at all. Neither stands in for the other.

## Related

- [create-program](./create-program.md) · [deep-interview](./deep-interview.md) ·
  [create-object](./create-object.md) — the three callers
- [knowledge](./knowledge.md) — how `KD-`/`KS-` atoms count as a source, and how a
  user's contradiction of one is routed
- [plain-language](../policies/plain-language.md) — the wording, bundling, and
  recommendation rules this stage asks under
