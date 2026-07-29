---
type: prompt
status: archived
created: 2026-07-22T05:34:41Z
updated: 2026-07-29T04:22:14Z
dotmd_version: 0.70.3
context: 'Resume Workspace Viz 80x24 Gate'
related_plans:
---

Resume: **workspace-viz 80×24 visual gate** — the kill/pivot decision blocking
Phase B and the rest of the roadmap.

**Next concrete action:** run `splash watch --fixture tests/fixtures/tree-medium.json`
in a real 80×24 terminal and tune until it earns a keep/kill verdict. Three known
issues from the headless render, fix in this order:

1. Edge dots `·` indistinguishable from cold-file glyphs — pick a distinct edge glyph/color.
2. Heat-centroid pull drifts the tree off-center (bottom rows empty) — damp or re-center.
3. Label overlap near hot clusters — collision-aware label placement or priority culling.

Proposal + gate criteria: `docs/planning/enhancement-proposals/WORKSPACE_VIZ.md`.
If the gate passes → draft a Phase B (live filesystem events) plan; if not, pivot/kill
per the proposal rather than polishing further.

**Gotchas (inherited from Phase A):** model epoch is set by the first `modelTime()`
call — never call it with 0 before real render time in tests; pattern-config spread
means explicitly-undefined keys override presets (main.ts filters; tests must too).
Git: commit directly to main, NEVER create/suggest PRs.

**Context:** v0.6.0 "Solid Ground" shipped 2026-07-22 (npm + GitHub Release) via
OIDC trusted publishing — NPM_TOKEN secret deleted, don't look for it. Main is clean;
all remediation plans archived. `docs/PROJECT_STATUS.md` still says "latest release
v0.5.0" — one-line refresh worth folding into the first gate commit.
