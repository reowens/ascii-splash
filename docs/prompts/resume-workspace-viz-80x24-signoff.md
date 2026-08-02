---
type: prompt
status: pending
created: 2026-07-29T09:11:18Z
updated: 2026-08-02T02:36:53Z
dotmd_version: 0.70.3
context: 'Resume Workspace Viz 80x24 Signoff'
related_plans:
  - docs/planning/enhancement-proposals/WORKSPACE_VIZ.md
---

Resume: **workspace-viz real-terminal visual sign-off**. The narrow Phase A
feature implementation is done; acceptance still needs a human verdict. The
plan audit also found follow-up hardening and Phase B contract work, so do not
describe the visual verdict as the only remaining engineering concern.

**Next concrete action:** first run `npm run build`, then run
`node dist/main.js watch --fixture tests/fixtures/tree-medium.json` in a real
80×24 terminal and call **KEEP, PIVOT, or KILL**.

An 80×24 terminal gives the pattern an **80×23 viewport** because the status bar
uses the bottom row; the automated legibility tests use an 80×24 pattern buffer.
Optionally test an 80×25 terminal as the exact automated-buffer comparison.
The medium fixture is synthetic, not a snapshot of this repository; Phase B is
needed before `splash watch` can scan this repo directly.

In-app: `.`/`,` cycle presets, `t` cycles themes, `d` toggles the debug overlay.
Judge four things: (1) does structure read now that edges are lines and `·` means
only a cold file; (2) is `maxStretch` 1.45 the right amount of ellipse — that is
the one aesthetic call made without you; (3) do the label culls drop anything you
wanted; (4) does it hold at 200×60 and in a narrow split pane.

Repeat at 200×60 and one recorded narrow split-pane size. Note emulator, font,
and whether preset 2's intentional focus clipping remains acceptable.

**If KEEP** → lock the Phase B readiness addendum before coding: workspace clock,
event sink/history, normalizer state machine including `system:storm`, scan/watch
startup race, ignore/path semantics, dynamic loading, metrics, and cleanup. **If
PIVOT** → retain the model/event architecture and prototype a replacement view.
**If KILL** → stop workspace-viz work and archive the proposal.

**Already landed since the last baton** (all on `main`, CI green):
`e2bbbae` legibility fixes — line edge glyphs (`─ │ ╱ ╲`), bounding-box camera
framing, collision-aware labels. `c134fad` `maxStretch` (default 1.45,
`patterns.workspaceViz.maxStretch`) reclaiming the width a height-bound isotropic
fit leaves empty: 80×24 width fill 44% → 63%. `53eb0ed` de-flaked the
SymbolRenderer perf bound (best-of-5, not a single sample) and pinned the no-clip
rule. `0e5e451` + PRs #5–#8 dependency bumps. `2273c02` doc refresh.

**Gotchas:** model epoch is set by the first `modelTime()` call — never call it
with 0 before real render time in tests. Pattern-config spread means explicitly
undefined keys override presets (`PatternCatalog` guards with `!== undefined`;
tests must too). `applyPreset()` replaces config wholesale, so `~/.splashrc`
values only seed the initial view. Whole-tree presets provably cannot clip at any
`maxStretch`; the focus preset already overflows by design (`zoomBias > 1`) —
do not "fix" that. This working tree is shared by concurrent sessions: never
`git stash`, and stage explicit paths rather than `git add -A`.

**Optional prep that does not depend on the verdict:** add pathological layout
tests (depth-50 chain, very wide siblings, insertion stability). The absence of
an extra workspace slot in plain mode is already covered by the base
`PatternCatalog` test. A static frame hash may harden rendering, but it does not
close the Phase E replay criterion until an event log and virtual clock exist.

**Known pre-existing, not yours to fix unless you want to:** 23 high
devDependency-only advisories, all one `brace-expansion` root reached via
`minimatch` in the ESLint/Jest trees (`npm audit --omit=dev` is clean, which is
what CI gates). `CODECOV_TOKEN` is still unset — the upload step is now non-fatal
but no coverage actually reaches Codecov. Dependabot will re-raise `@types/node`
26.1.2 and `lint-staged` 17.2.0; they were rebased to those targets as I closed
them. Git: commit directly to main, NEVER create or suggest PRs.
