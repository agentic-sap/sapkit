---
name: screen-preview
description: Draw a program's screens from its design document (spec.md) as one offline HTML page that looks like SAP GUI in its default blue — selection screen, ALV result list, custom screens and pop-ups, joined by the buttons that move between them, with numbered explanations beside them. Use it whenever the user wants to see how a designed program's screens will look in SAP — "화면 미리보기", "설계서 화면을 SAP 화면처럼 보여줘", "화면 HTML로 만들어줘", "UI로 보여줘", "show me the screens", "screen mockup of the spec" — and when create-program offers the preview after writing a design document. Draws only what the design document says, with invented example values; never connects to SAP.
---

# screen-preview (wrapper)

PLUGIN_ROOT = the directory two levels above this SKILL.md (it contains `core/`, `server/`,
`.claude-plugin/`, `.codex-plugin/`; on Claude Code it equals `${CLAUDE_PLUGIN_ROOT}`).

1. Resolve project context first: read `PLUGIN_ROOT/core/project-context.md` and the project's `.sapkit/config.json`.
2. Read `PLUGIN_ROOT/core/procedures/screen-preview.md` and follow it exactly, in order.
3. Policies in `PLUGIN_ROOT/core/policies/` override convenience.

Task: {{ARGUMENTS}}
