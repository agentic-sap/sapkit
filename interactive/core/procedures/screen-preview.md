---
name: screen-preview
description: Draw a program's screens from its design document as one offline HTML page that looks like SAP GUI (Blue Crystal, default blue) — the selection screen with SAP's fixed columns, the ALV result list, custom screens, and pop-ups — each program's screens as numbered tabs, with the numbered explanations beside the window. create-program offers it once, right after the design document is written; it also turns an existing design document into a screen preview on request. Behind "화면 미리보기", "설계서 화면을 SAP 화면처럼", "화면 HTML로", "UI로 보여줘", "screen mockup", "show me the screens". Draws only what the design document says; values are invented examples, never SAP rows.
---

# Screen Preview — 화면 미리보기

Turn the screens a design document describes into a page the user can look at
the way they will meet the program in SAP: the selection screen, the result
list, any custom screen and any pop-up, drawn in SAP GUI's look and joined by
the buttons that move between them. A reading and drawing procedure: it never
connects to SAP and never writes to it.

## Purpose

A design document says "radio group *view*: by document / by invoice" in a
table. A business reader approves that line and only later, on the real
screen, notices the radio buttons stacked vertically, the status painted as a
red row instead of a light in the first column, or a pop-up nobody pictured.
Those are design mistakes that are cheap before the build and expensive after.
A drawing in SAP's own look lets the reader check the screen as a screen.

The preview is a **view of `spec.md`**, never a second source of truth. It is
generated from the document, it is never hashed, and it is never a gate input:
approval stays bound to the SHA-256 of `spec.md` alone. Whatever the drawing
shows must be readable in the document.

## Use When

- [create-program](./create-program.md) has just written `spec.md` and the user
  said yes to its one screen-preview question.
- The user asks for the screens of a design document — "화면 미리보기
  만들어줘", "설계서 화면을 SAP 화면처럼 보여줘", "UI로 보여줘", "show me the
  screens" — naming a file or pointing at "last time's" one (conversion-only:
  no SAP connection, no interview, no other phase).

## Do Not Use When

- The user wants the design document itself as an easy-to-read page — that is
  create-program's HTML copy of the design document.
- The program already runs and the user wants its real screens captured —
  this procedure draws from a document; it does not photograph SAP.
- There is no design document — draw nothing from a conversation alone; the
  document comes first (create-program).

## Safety

- **P0 offline.** No SAP connection is needed or made here.
- **Values are invented.** Sample rows are representative values written for
  the drawing — the acceptance criteria's worked examples are the first choice,
  since the user already approved them. Never fetch rows from SAP for a
  preview (`GetTableContents`, `GetSqlQuery`, or any other route): a preview is
  not a reason to extract real data.
- **Draw, don't decide.** The drawing shows what the document says. Where the
  document is silent about something the drawing needs, see Step 2.

## Step 1 — Identify the design document

In a create-program run it is the run's own `.sapkit/program/{PROG}/spec.md`.
On a conversion-only request: the file the user names; otherwise list the
candidates found under `.sapkit/program/*/spec.md` and let the user pick (a
picker where the host has one, prose otherwise).

## Step 2 — Decide the screens

One screen entry for each screen the document describes, in the order the user
meets them:

- the **selection screen** (blocks, fields, radio groups, checkboxes, buttons);
- the **result list** (ALV columns in order, key columns, status icon column,
  totals, buttons, what a double-click does);
- any **custom screen** (dynpro) with its fields and table;
- any **pop-up** — confirmation, message, input, a detail list;
- the **status-bar message** of a screen, where the document names one.

Read layout off the document: which fields share a line, how a row shows its
status, which columns are hidden by default. Where the document is silent
about a detail the drawing cannot avoid (the order of two columns, whether a
radio group is one line or stacked):

- **inside a create-program run, before approval** — decide it the simplest
  way that matches the screen rules below, the package convention or SAP's
  default, write it into the document's "What I decided for you" part, then
  draw it (the document is still
  a draft at this point, so this is part of writing it). If the gate has
  already shown the front section (the preview was asked for at the gate),
  show the lines that changed again before taking the gate's answer, as a
  change to the document at the gate is handled;
- **otherwise** (conversion-only, or an approved document) — draw SAP's
  default, or the screen rules' choice where they settle how a named element
  is shown; do not touch `spec.md`, and name each such assumption in the reply.

**Draw in the terms of the screen rules.** Before writing the definition, read
[sap-gui-screen-ux.md](../knowledge/abap/conventions/sap-gui-screen-ux.md) — the
same rules create-program builds the screens by, so the drawing shows the
screen that will be built. The rules settle **only how an element the document
names is shown**; they never add a column, a pop-up or a button the document
lacks. Where they settle a detail the document leaves open, it is one of the
open details above and is handled the same way: inside a run, written into the
document first; otherwise drawn and named in the reply as an assumption. What
they settle:

- a label, column heading or cell the document names shows a name, never an
  internal code, a table name or an abbreviation; where the document hides a
  code column behind its name column, only the name column is drawn;
- a status the document shows in a list is an icon column next to its name
  column;
- each grid of a split screen carries a `title`; a two-column key/value panel
  is drawn with `standard: false` (the renderer has no way to hide a grid's
  column headers, so the panel keeps them — say so where it matters);
- a confirmation pop-up the document names is drawn with `icon: "question"`;
  its "No" button is the default, and since the renderer has no mark for a
  default button, that is said in the button's `note` — taken from the
  document where it says so, otherwise named as an assumption;
- Save sits on F11 and nothing else does;
- a message the document names says what the user does next;
- an identifier the document masks is masked in the sample values too.

**A gap is a contradiction, not a detail.** Where following the rules would
need an element the document does not have — a deletion with no confirmation,
a status shown only as a code, a failure with no message — or where the
document states the opposite of a rule, draw what the document says (the
drawing never outruns the document) and name each such place: inside a
create-program run before approval, as a proposed change to the document;
otherwise in the reply.

## Step 3 — Write the screen definition

Write `.sapkit/program/{PROG}/{PROG}-screens.json`. Labels are the texts the
user will see — selection texts and column headings in the language the
document gives them. Put a `note` on each element the document says something
about (required, default, what it does, when it is hidden) — one short sentence
taken from the document, not a new fact; notes become the numbered
explanations. When one preview carries several programs, give each screen a
`group` (the program code and name): each program then gets its own view —
its screens as numbered tabs — and the page opens on a start page that lists
the programs. When the
screens serve different variants of one process (for example a path used only
with the standard SAP posting), declare top-level `tags` (`text`, `color` =
gray | blue | green | orange | purple, `about?` = one line for the legend) and
give each screen its `tag`. When a shared screen differs only in a part, put the
`tag` / `hint` on that field, radio option or cell rather than in `about` —
the reader must see it on the screen, not in the side text. `hint` is not a
`note`: it gets no number and stays on the screen, next to what it describes. Keep sample rows few — enough to show each status or case the
document names, usually three to eight; a count the document gives ("24 lines
checked") goes in the status-bar message, not into 24 rows.

The format (the renderer rejects any key not listed here, with the path of the
offending element):

```text
{ program, title, tcode?, system?, source?, edition?, roster?, tags?, screens: [screen, ...] }   first screen must not be a popup
         system = a neutral label such as "DEV" — never a host name or a customer's system id
         (the page is meant to be mailed) · source = the design document's file name
         edition = { text, color } when the screens document one variant of a process (e.g.
         one per way of working). It is shown above each program's title and in the browser
         tab; in a bundle (below) each edition becomes a column of the start page.
         roster = [{ label, items: [{ text, sub?, state, go? }] }] — the start page's list of what
         this variant uses, one row per section: state use | opt (only when it applies)
         | off (not used here, struck through) | ext (done outside these screens, e.g. a
         standard transaction). go = screen id to open; the program it opens shows the
         item's state (use / opt) and sub in its heading. (newLine? is accepted, no effect.)

screen   id, kind, name                       kind: selection | list | screen | popup
         group?                               the program the screen belongs to; screens of one
                                              group sit next to each other and form one program
                                              view (heading + numbered tabs); no group = the title
         tag?                                 one of the top-level tags: a coloured chip beside the
                                              window / pop-up title (the first screen's tag also
                                              marks the program's heading)
         hint?                                one short line drawn inside the window under the
                                              toolbar (no number) — a condition the reader must see
         title?, about?                       about = 1–2 sentences for the guide beside the window
                                              (a pop-up without one shows the note of the button
                                              that opens it)
         selection: next? (what F8/Execute opens), back?, menu?, toolbar?, blocks?, message?
         list / screen: back?, menu?, toolbar?, header? [lines], blocks?, grid?, message?
         popup: over? (window behind it; default: the window before it), icon? (question|info|warning|error), text? [lines],
                blocks?, grid?, buttons?
block    { title?, frame? (default true), items: [item, ...] }
item     param  { label, value?, len?, required?, display?, tag?, hint?, note? }
         range  { label, low?, high?, len?, required?, single? (no interval), tag?, hint?, note? }
         radio  { label?, options: [{ label, on?, muted?, tag?, hint? }, ...], inline? (one line), note? }
                muted: true dims that choice while keeping its tag and hint readable.
         check  { label, on?, tag?, hint?, note? }
         list   { label, value?, len?, tag?, hint?, note? }                             listbox
         (tag / hint on an item or option = a chip and a short line beside it on the screen)
         button { text, icon?, to?, does?, note? }
         text   { text, note? }    ·   skip {}  (blank line)
button   { text?, icon?, key?, to?, does?, note? }      to = screen id it opens · does = one line
                                                         it shows when pressed (anything off-page)
grid     { title?, columns: [col, ...], rows?: [row, ...], totals?: row, toolbar?: [button],
           standard? (ALV standard toolbar, default true), select? (row selector, default true),
           pinLast? (true pins the final column to the right during horizontal scrolling
                     and wraps long cell text without changing the column order) }
         or a list of grids — a split screen, drawn top to bottom
col      { label, name?, type? (text|num|date|icon|check), key?, len?, does?, color?
           (blue|green|yellow|orange|red), edit?, note? }
row      [cell, ...] in column order, or { <column name or label>: cell }
         a cell is a value, or { value, tag?, hint?, edit? } when that one cell needs a mark
         or its own edit state (edit overrides the column's)
         icon cells: green | red | yellow | gray (LED) · check cells: true / "X"
message  { type: S|W|E|I, text }
icon     execute enter save back cancel print find detail filter sum export create change
         display delete refresh upload download check mail lock unlock info warning error
         question grid help
```

`len` is the visible length in characters (1–132). A selection screen gets the
Execute (F8) button by itself; `next` says where it leads.

**Several documents in one page.** When the user wants one page for several
screen definitions — usually one per variant, each with its own `edition` —
write a bundle next to them and render the bundle instead:

```text
{ title, question?, summary?: { <edition text>: one line }, documents: [path, ...] }
         paths are relative to the bundle file, in the order the reader should see them
         · question = what tells the reader which column is theirs, in the user's words
         · editions are given in every document or in none
```

The start page sets each edition side by side; a screen's address carries its
document number, so ids only need to be unique inside one document. Which
question splits the variants and which documents go together comes from the
user, never from reading the labels. Write the bundle where the user says, or
next to the first definition it lists, as `{NAME}-screens-bundle.json`; its page
goes beside it with the same name ending in `.html` — never over one of the
definitions (the renderer refuses that).

## Step 4 — Render and open

```text
node PLUGIN_ROOT/tools/spec/screens-to-html.mjs .sapkit/program/{PROG}/{PROG}-screens.json \
     .sapkit/program/{PROG}/{PROG}-screens.html --lang <conversation language> [--draft] --open
```

A bundle renders the same way, with its path in place of the JSON's; its page
is final only when every design document behind its definitions passes the
test below, otherwise add `--draft`.

- **Draft or final** — the same test as the design document's HTML copy: if
  `approval.json` exists and its `spec_sha256` matches the current `spec.md`,
  the preview is final; otherwise add `--draft` (a "not yet approved" badge).
- **Exit 1** names the offending element (`screens[1].grid.rows[2]: has 12
  cells but the grid has 13 columns`). Fix the JSON and run again — never edit
  the HTML by hand. Exit 2 is a usage error.
- The renderer prints `WROTE <path>`, then `OPENED` (the browser launch was
  accepted — not proof a window appeared) or `OPEN-FAILED <reason>` (still
  exit 0). Add `--open` only the first time a preview is made in this run.

## Step 5 — Report

In the user's language and in plain words: that the screen preview was made
and opened in their browser (or could not be opened, and where it is), which
screens it shows, and — outside a create-program run — each assumption from
Step 2. Each place where the document contradicts the screen rules is named
too, in or out of a run. Always give the file path. Never the renderer's name,
its flags or the JSON's key names.

## Keeping it current

If `{PROG}-screens.html` exists next to `spec.md`, it follows the document:
every time `spec.md` is rewritten (a change request, the approval appended, a
later change), update `{PROG}-screens.json` to match and render again under the
draft-or-final test, then say in one line that the preview was updated too —
without reopening it. A bundle that lists that definition is rendered again
with it. At approval, render only after `approval.json` is written,
so the test sees the approval. The file's existence is the only signal; nothing
is recorded for it in `state.json`.

A change the user asks for while looking at the preview ("put those radio
buttons on one line") is a change to the design: it goes into `spec.md` first,
then into the drawing. Inside a create-program run before approval it is an
ordinary change request to the document.

## Artifacts

- `.sapkit/program/{PROG}/{PROG}-screens.json` — the screen definition (an
  intermediate drawn from `spec.md`; never hashed, never a gate input)
- `.sapkit/program/{PROG}/{PROG}-screens.html` — the screen preview, one
  offline file that can be sent by mail or chat
- `{NAME}-screens-bundle.json` and `{NAME}-screens-bundle.html` — only when the
  user asked for several definitions in one page
