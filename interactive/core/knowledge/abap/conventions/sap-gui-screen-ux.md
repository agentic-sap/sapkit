# SAP GUI Screen UX

This file holds the rules for **what the user sees** on a generated program's SAP GUI screens —
the selection screen, ALV lists, custom screens, the GUI status, confirmation popups and
messages. Its sibling [`alv-rules.md`](alv-rules.md) holds the ALV *mechanics* that fail
silently (field-catalog standard, registration order, cell colour, CUA buttons). Whenever a
program puts anything on screen, read the two together.

The items were promoted in 2026-12 from the screen checklist of one customer project. Almost
every screen defect fixed there between 2026-08 and 2026-12 showed up **only on the screen** —
no syntax error, no dump, no failed activation: a blank or doubled column heading, a button that
never appeared, an editable cell that looked locked, an amount shown a hundred times too small,
an internal code where a word belonged. A code check sees none of them. What was particular to
that project — its object names, its decisions, the workarounds its system forced — stayed
behind; what is here holds for any program.

## When It Applies

| create-program phase | What this file does there |
|---|---|
| Phase 3 — spec | The spec settles, per screen: the title, each list's title, how every status or code is shown (icon + name), the buttons and their keys, which actions ask for confirmation and what the question says, and whether any identifier is masked. Left open, Phase 4 improvises them. |
| Phase 4 — code | Every section below. |
| Phase 6 — review | Review checklist §1 reads this file together with `alv-rules.md`. |
| Phase 8 — report | Hand the user the screen check in [§ 8](#8-before-calling-it-done--look-at-the-screen) — the agent cannot see their SAP GUI. |

The screen preview (the `screen-preview` procedure, which create-program offers right after the
spec is written) draws the spec in these same terms and names any place where the
spec contradicts them — so the reader approves a picture of the screen that will be built.

## Covered Elsewhere

Followed where they stand, not restated here. The two named in brackets are carried by the
conventions note the procedure already applies — open them only when the note is not enough.

| Topic | Where |
|---|---|
| Column width — `cwidth_opt`; only editable columns state `outputlen` | [alv-rules § Column Width](alv-rules.md#column-width--delegate-to-cwidth_opt) |
| `register_f4_for_fields` after first display · `register_edit_event` · per-cell colour on editable grids | [alv-rules § Editable Grids](alv-rules.md#editable-grids--registration-order-and-cell-colour) |
| CUA `<BUT>` section · icon with `ICON_TEXT` · `it_toolbar_excluding` on editable grids | [alv-rules § GUI Status](alv-rules.md#gui-status-cua-and-the-application-toolbar) |
| Selection-screen F4 (`DYNP_VALUES_READ`) · value-tab DDIC typing · names from text tables | [alv-rules § Value Help](alv-rules.md#value-help-f4-on-the-selection-screen) · [§ Master-Data Texts](alv-rules.md#master-data-texts-live-in-a-language-dependent-text-table) |
| `POPUP_TO_CONFIRM` cuts its question by character count | [alv-rules § SALV and Dialog Popups](alv-rules.md#salv-and-dialog-popups--field-verified-limits) |
| Event blocks — after every declaration, in runtime order | [include-structure § Event Blocks](include-structure.md#event-blocks--placement-and-order) |
| Screen texts live in the text pool (`I` / `S` / `R`), never as literals | [text-element-rule.md] |
| Screen wording uses standard SAP business terms, no coined phrases | [plain-language § Scope](../../../policies/plain-language.md#scope) |
| CURR internal unit of a `CURRDEC = 0` currency | [clean-code.md § Currency Amounts — CURR Internal Unit ≠ Display Unit (TCURX)] |

## Where the OOP Sample Falls Short

The mandatory OOP sample predates this file. Three of its spots fail rules below that the
Phase 6 review treats as MAJOR, so a faithful copy has to add them:

- its item row carries `NETPR` with no currency column and no `cfieldname` — add the currency
  (`WAERS`) to the row type and point the amount at it (2.2);
- its user-command dispatcher refreshes the editable grid without `check_changed_data( )` first
  (4.3);
- its purchase-order jump calls the display transaction `WITH AUTHORITY-CHECK` but catches
  nothing, so a missing authorization dumps (3.5).

Everything else this file cites the sample for — the hotspot read from the bound table, the
position-keeping refresh, the per-row style table — it does right.

## 1. Words on the Screen

**1.1 No internal value reaches the screen.** Internal codes (a status value such as `DRAFT`),
table names, technical field names, abbreviations the program made up, and exception numbers
(the `sy-subrc` of `GUI_DOWNLOAD` in a failure message) stay off every selection label, column
heading, message, confirmation question, toolbar text and tooltip, title bar — and off any
domain fixed-value text the program displays. A user who cannot read a word cannot act on it.
Where a domain's own fixed-value text carries a table name, the program supplies the name
instead, from a text symbol.

**1.2 Show a code by its name; decide by the code.**

- Keep the table the logic reads apart from the table the grid shows. The display table carries
  a name column beside each code (`<code>_T`), and the code column itself is `no_out`.
- Read the names from the domain's fixed-value texts (`DD07T`, logon language, active version),
  so that a new value needs only the domain changed. Where no text is found, show the raw value —
  a blank cell is worse.
- The title bar follows suit: `SET TITLEBAR ... WITH` the name, not the code.
- A screen that switches between several tables titles its list with the table's description,
  not the table's name.

```abap
TYPES: BEGIN OF ty_domain_text,
         domvalue_l TYPE domvalue_l,
         ddtext     TYPE val_text,
       END OF ty_domain_text.
DATA lt_status_text TYPE SORTED TABLE OF ty_domain_text WITH NON-UNIQUE KEY domvalue_l.

SELECT domvalue_l, ddtext FROM dd07t
  WHERE domname    = @gc_dom_status
    AND ddlanguage = @sy-langu
    AND as4local   = @gc_as4local_active          " 'A' — a constant in the TOP include
  INTO TABLE @lt_status_text.

LOOP AT mt_view ASSIGNING FIELD-SYMBOL(<ls_view>).
  READ TABLE lt_status_text INTO DATA(ls_text) WITH TABLE KEY domvalue_l = <ls_view>-status.
  <ls_view>-status_t = COND #( WHEN sy-subrc = 0 AND ls_text-ddtext IS NOT INITIAL
                               THEN ls_text-ddtext
                               ELSE <ls_view>-status ).
ENDLOOP.
```

**1.3 Screen names are short business names** — the term the user would say, not a description
of the mechanics behind it. The mechanics belong in the first line of the program's
documentation. A rename moves four places together: the program title (`R`), the GUI title, the
transaction text, and the area-menu node — plus any manual or screenshot that shows the name.

**1.4 A failure or an empty result always ends in a message that says what to do next.** A run
that stops without a word reads as "the program does not work".

- Lead with the action, not the cause, and never point to a function the screen does not have.
- What the message carries, rendered in the logon language from a text symbol: what did not
  happen · what the user does next (select a row first, and how a row is selected · close the
  file that is open · undo the later step first).
- Several errors listed in a SALV popup: switch column optimisation on
  (`get_columns( )->set_optimize( abap_true )`) — at the default width the sentences are cut and
  nobody can act on half a sentence. It does take effect here, unlike the frozen widths in
  alv-rules § SALV and Dialog Popups: the popup is built with its rows already in the table.
- Send the sentence as a text symbol, `MESSAGE TEXT-m01 TYPE ...` (review checklist §2), and keep
  it to what fits on one status-bar line. **In a `MESSAGE` statement, do not pass the sentence
  through a message class as `&1`** — `MESSAGE ... WITH` hands each operand over in
  `SY-MSGV1`–`SY-MSGV4`, 50 characters each, and everything past the fiftieth character is
  silently dropped. Where a message class cannot be avoided (a data-change protocol entry needs
  an ID and a number), keep each variable to 50 characters or fewer.

```abap
IF mt_view IS INITIAL.
  MESSAGE TEXT-m01 TYPE 'S' DISPLAY LIKE 'W'.   " nothing found + what to change
  RETURN.
ENDIF.
```

## 2. Column Headings and Values

**2.1 Check every visible heading once the catalog has come out of the SALV factory.** It goes
wrong three ways: **blank** (a generic data element with empty labels such as `XFELD`, or a
built-in type), **wrong** (a data element whose label means something else), **doubled** (one
data element on two columns — `NAME1` on four columns reads the same heading four times).

- Fix it in step 2's `CASE FIELDNAME` block: set `coltext` and all three of `scrtext_s` /
  `scrtext_m` / `scrtext_l`. ALV picks among them by available width, so fixing one of the three
  brings the clash back at another width.
- Prefer that catalog override. Only where the structure is a DDIC one and the heading has to
  hold wherever it is used, give the column a dedicated data element on the **same domain** —
  type and fixed values carry over, but the old data element's search help and parameter ID do
  not, so set them on the new one where the column relied on them.
- Make the **short** labels distinct as well. A narrow column (a checkbox) shows the short label,
  and two short labels that agree collide there even when the long ones differ.
- A field the spec keeps on its standard data element keeps it
  ([field-typing-rule](field-typing-rule.md)); its heading is overridden in the catalog instead.

**2.2 An amount carries its currency, a quantity its unit.** Grid: `cfieldname` / `qfieldname`.
SALV: `set_currency_column( )` / `set_quantity_column( )` on the column. Without the reference, a
`CURRDEC = 0` currency (KRW, JPY) shows one hundredth of the real amount. An amount printed as
text — in a key/value panel — goes through `WRITE ... CURRENCY`.

```abap
WHEN gc_col_amount.
  <ls_fcat>-cfieldname = 'WAERS'.
...
WRITE lv_amount TO lv_text CURRENCY lv_waers.    " amount shown as text in a panel
CONDENSE lv_text.
```

## 3. List Look

**3.1 Every list on a split screen has a title** (`grid_title`). Two or three lists stacked
together are otherwise not told apart.

**3.2 Stripes (`zebra`) on read-only lists only.** On an editable list the striping can make input
cells look locked; on a list that colours its rows it fights the colour.

**3.3 A two-column key/value panel and a fixed-row list hide the toolbar** (`no_toolbar`); the
panel hides its column headers too (`no_headers`). On a panel the sort, filter and export
buttons cost three lines and push the real list down. On a fixed-row list — the lines of a form,
in the order the form prescribes — sorting or adding a row breaks that order.

```abap
ls_layout_list-grid_title  = TEXT-t01.     " 3.1
ls_layout_list-zebra       = abap_true.    " 3.2 — read-only list
ls_layout_panel-grid_title = TEXT-t02.
ls_layout_panel-no_toolbar = abap_true.    " 3.3 — key/value panel
ls_layout_panel-no_headers = abap_true.
```

**3.4 A status shows as a light or icon *and* its name.** In a list, the exception column
(`excp_fname`; `1` red, `2` yellow, `3` green). In a panel, an icon column next to the name
column. Map status to icon in one method, and take the name from the domain (1.2).

**3.5 A document number jumps to that document's display transaction** — a hotspot
(`hotspot = abap_true`) and a `hotspot_click` handler that sets the parameter IDs and calls the
display transaction (`FB03` for an accounting document) skipping its first screen.

- Read the clicked row from **the table bound to the grid**. The grid sorts that table in place,
  so any other copy is in a different order. The OOP sample does this — it reads the table it
  bound.
- A click on a total row finds no row: return without a word. Where the handler also receives
  the event's `e_row_id`, a non-initial `rowtype` marks a total or subtotal row — a sturdier test
  than the failed read.
- A missing authorization ends in a message, not a dump — catch it (the sample does not; see
  [Where the OOP Sample Falls Short](#where-the-oop-sample-falls-short)). Where the release's
  syntax check rejects `WITH AUTHORITY-CHECK`, call `AUTHORITY_CHECK_TCODE` first instead.

In the sample's own shape — its dispatcher guard, its row parameter, its parameter-ID constants:

```abap
METHOD on_hotspot_click.
  CHECK is_own_grid( io_sender ) = abap_true.

  READ TABLE mt_view INDEX is_row_no-row_id INTO DATA(ls_row).   " the table bound to the grid
  CHECK sy-subrc = 0 AND ls_row-belnr IS NOT INITIAL.            " a total row finds nothing

  IF is_column_id-fieldname = gc_col_belnr.
    show_document( ls_row ).
  ENDIF.
ENDMETHOD.

METHOD show_document.
  SET PARAMETER ID gc_parid_belnr FIELD is_row-belnr.
  SET PARAMETER ID gc_parid_bukrs FIELD is_row-bukrs.
  SET PARAMETER ID gc_parid_gjahr FIELD is_row-gjahr.
  TRY.
      CALL TRANSACTION gc_tcode_doc_display WITH AUTHORITY-CHECK AND SKIP FIRST SCREEN.
    CATCH cx_sy_authorization_error.
      MESSAGE TEXT-m02 TYPE 'S' DISPLAY LIKE 'E'.    " no authority to display the document
  ENDTRY.
ENDMETHOD.
```

**3.6 A refresh keeps the user's place.** Pass
`is_stable = VALUE lvc_s_stbl( row = abap_true col = abap_true )` to every
`refresh_table_display` — including the one inside the column-width re-optimisation of
alv-rules. Without it, every refresh throws the cursor and the scroll position back to the top.
The OOP sample's `refresh_grids` shows it.

## 4. Editable Lists

**4.1 Remove the standard edit functions the save logic does not know.** An editable grid
brings its own insert, delete, copy, paste and undo. A row changed through a path the save
logic does not know looks applied to the user and then drops out of the save or disappears.
`it_toolbar_excluding` is required (alv-rules); what goes into it depends on how the screen
saves:

| Screen shape | Exclude | Why |
|---|---|---|
| The GUI status has its own add-row / delete-row | every standard row function | Two paths doing the same thing behave differently |
| Fixed row count — saving changes values only | insert, append, delete, copy row, copy, cut, paste, paste as new row, undo | Any row change breaks the fixed set |
| The standard buttons are the only way to add or remove rows | copy row, copy, cut, paste, paste as new row, undo — keep insert, append, delete | Copy row copies hidden key columns too: two rows for one record, one of them silently lost on save |

```abap
DATA(lt_exclude) = VALUE ui_functions(
  ( cl_gui_alv_grid=>mc_fc_loc_copy_row ) ( cl_gui_alv_grid=>mc_fc_loc_copy )
  ( cl_gui_alv_grid=>mc_fc_loc_cut )      ( cl_gui_alv_grid=>mc_fc_loc_paste )
  ( cl_gui_alv_grid=>mc_fc_loc_paste_new_row ) ( cl_gui_alv_grid=>mc_fc_loc_undo ) ).
```

**4.2 Open only the cells the save accepts, and only while the object is editable.** Decide per
row with a style table (`stylefname`, `LVC_T_STYL` — the OOP sample's `CELLSTYL`). A cell left
open on a row the save ignores takes the user's input, looks saved, and loses it.

**4.3 The first statement of every button handler on an editable grid is
`check_changed_data( )`.** Without it the value just typed is still in the control, not in the
table, and the previous value is what gets saved.

**4.4 Grid toolbar handlers (`toolbar`, `user_command`) are set *before*
`set_table_for_first_display`** — the first draw raises `toolbar`, and a handler set afterwards
misses it unless `set_toolbar_interactive( )` is called after the handler is set (the order
SAP's `BCALV_GRID_05` uses). Setting them before the first draw is the reverse of the F4 order
in alv-rules — do not carry one order over to the other. An action on "the rows selected in
this list" fits a grid toolbar button better than a GUI-status function: the GUI status stays
untouched, and the button's place says which list it acts on.

## 5. Selection Screen

**5.1 Function-key text on the selection screen goes through `SMP_DYNTXT`** — text, icon, icon
text and tooltip set field by field, rather than a bare string assigned to
`sscrfields-functxt_0n`. In the project these rules come from, the bare-string form came out with
a meaningless box beside the text; the structure form gives the icon and the tooltip on purpose.

```abap
DATA ls_ftxt TYPE smp_dyntxt.
ls_ftxt-icon_id   = icon_xls.
ls_ftxt-icon_text = TEXT-s05.
ls_ftxt-quickinfo = TEXT-s05.
sscrfields-functxt_01 = ls_ftxt.
```

**5.2 Code values from an external file are upper-cased — code columns only.** A lower-case code
from Excel or CSV passes every check and then drops out of every result without an error. Leave
name and text columns as they were typed.

**5.3 Selection-screen events run before `START-OF-SELECTION`.** An object created there is not
bound yet in `AT SELECTION-SCREEN`, `... OUTPUT` or `... ON VALUE-REQUEST`: validation and value
help call static methods, or an object created in `INITIALIZATION`, never the one the main run
builds later. (Where the blocks sit and in what order: include-structure § Event Blocks.)

## 6. Buttons, Confirmations, GUI Status

**6.1 F11 (Ctrl+S) is Save and nothing else.** Another function on F11 is drawn only as the
standard toolbar's disk, and its application-toolbar button is ignored. Save on any other key
turns Ctrl+S into "select a valid function". Put other actions on other keys. F8 is also the
selection screen's Execute, so a user may press it by habit on the result screen: acceptable for
a reversible action, otherwise put a confirmation in front of it (6.2).

**6.2 Ask before anything hard to undo, and make "No" the default.** Confirming, reopening,
closing a period, any status change, any deletion. `default_button = '2'`, no cancel button, and
a closed or failed popup counts as "No" — an Enter pressed by mistake runs nothing. The question
says what will happen and the way back; where the risk depends on the current state, the
question changes with it. The question is cut by character count (alv-rules): the result goes
into the short question, the way back into the title or onto the screen beside the button.

```abap
METHOD confirm.    " RETURNING VALUE(rv_ok) TYPE abap_bool
  DATA lv_answer TYPE c LENGTH 1.
  CALL FUNCTION 'POPUP_TO_CONFIRM'
    EXPORTING titlebar              = iv_title
              text_question         = iv_question
              text_button_1         = TEXT-b01               " yes
              text_button_2         = TEXT-b02               " no
              default_button        = gc_popup_button_no     " '2'
              display_cancel_button = abap_false
    IMPORTING answer                = lv_answer
    EXCEPTIONS OTHERS               = 1.
  rv_ok = xsdbool( sy-subrc = 0 AND lv_answer = gc_popup_answer_yes ).   " '1'
ENDMETHOD.
```

**6.3 Switch off what cannot be done now.** Collect the function codes each state rules out and
`SET PF-STATUS ... EXCLUDING lt_excluded`. A button that is not there beats a button that
refuses after it is pressed.

## 7. Personal Identifiers — Only Where the Spec Masks Them

Masking is a design decision, not a default: raise it while the spec is written and build it
only once agreed.

- Mask the **display copy** only. Files, downloads and history keep the full value.
- One routine serves the whole program or package — not one per screen.
- Keep the length, so that a fixed-position preview does not shift. An example rule (KR):
  resident number → the first six digits and asterisks; account number → the last four digits.
  The reporting company's own numbers stay readable.
- Test by **position**, not by "the original value is gone". Where the digits just before the
  field happen to repeat its start, a replace-first approach masks the wrong place and leaves the
  real tail visible — while the loose test passes.

## 8. Before Calling It Done — Look at the Screen

A passing syntax check and a clean activation say nothing about the screen. Once the program is
active, it is opened and checked against:

- no heading blank or doubled (2.1);
- no internal code, table name or abbreviation — messages and confirmation questions included
  (1.1, 1.2);
- every application-toolbar button visible (6.1, alv-rules § GUI Status);
- amounts at their real size (2.2);
- editable cells not looking locked, Enter reacting, F4 opening (alv-rules § Editable Grids);
- identifiers masked where the spec masks them (7).

The agent does not see the user's SAP GUI. In Phase 8, give the user this list in their own
language as the screen check that is theirs to do.
