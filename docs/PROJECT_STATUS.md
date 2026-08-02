---
type: doc
status: active
---

# Project Status — ascii-splash

**Last updated:** August 1, 2026

## Current Status

- **Latest release:** v0.6.1, “Workspace Legibility” — August 1, 2026
- **Previous release:** v0.6.0, “Solid Ground” — July 22, 2026
- **Current feature:** workspace visualization via `splash watch`
- **Workspace Phase A:** model, radial layout, camera, fixture parser, static
  renderer, CLI fixture mode, and unit/lifecycle coverage complete; the 80×24
  legibility pass has landed (line edge glyphs, bounding-box camera framing,
  collision-aware labels, and a `maxStretch` fit for wide panes)
- **Next gate:** the visual sign-off itself is still open. It is subjective by
  design and needs a real-terminal verdict at 80×24 (and 200×60) before the
  Phase B live-filesystem watcher starts.
- **Repository audit:** M0–M8 remediation complete; all findings resolved

## Verified Statistics

| Metric              |     Current value |
| ------------------- | ----------------: |
| Procedural patterns |                23 |
| Procedural presets  |               138 |
| Photo presets       |                18 |
| Color themes        |                 5 |
| Test suites         |                70 |
| Tests               |      2403 passing |
| Statement coverage  |            94.79% |
| Branch coverage     |            87.83% |
| Function coverage   |            94.77% |
| Line coverage       |            95.32% |
| Runtime audit       | 0 vulnerabilities |
| Full npm audit      | 23 high, dev only |

Workspace-viz coverage is 97.37% statements, 90.16% branches, 98.78%
functions, and 99.79% lines.

The 23 full-audit advisories all trace to one root — `brace-expansion` DoS
reached through `minimatch` in the ESLint and Jest trees. They are
devDependency-only, so `npm audit --omit=dev` (the CI gate) reports zero and
no published artifact is affected.

## Product Surface

- **Procedural mode:** 23 interactive patterns with six presets each.
- **Photo mode:** `splash --photo <path>` adds `PhotoPattern`, supporting
  half-block, braille, and chafa-style symbol rendering.
- **Layered mode:** `splash --photo <path> --pattern <name>` composes a photo
  background with a procedural overlay.
- **Shareable scenes:** `splash share`, `splash play <code>`, and in-app
  `Shift+S` use seeded procedural state and 12-character share codes.
- **Workspace fixture mode:**
  `splash watch --fixture tests/fixtures/tree-medium.json` renders the Phase A
  static workspace view. Live filesystem events are planned for Phase B.

## Runtime Architecture

The active runtime is organized around:

- `PatternCatalog` for construction of stable pattern slots;
- `RuntimeController` as the single authority for pattern, preset, theme,
  quality, FPS, and seed state;
- `AnimationClock` for pause-aware scene-relative and application-relative
  timing;
- `AnimationEngine` for the frame loop and pattern lifecycle;
- `Buffer` and `TerminalRenderer` for final-cell diffing and terminal output;
- `TransitionManager` for immutable snapshot transitions;
- buffer-based status, toast, and help overlays;
- import-safe CLI/bootstrap boundaries with idempotent cleanup.

### Legacy cleanup

The unused `SceneGraph`, `SpriteManager`, `ParticleSystem`, EventBus, and Buffer
persistent-overlay experiments were removed in July 2026 after package-surface
review. Current patterns render directly into `Cell[][]`; `LayeredPattern`
composes sequentially; UI overlays use the ordinary frame buffer.

See [Architecture](ARCHITECTURE.md) and the
[architecture triage](status/reports/2026-07-11-architecture-triage.md).

## Quality Gates

The Node 20 CI job enforces:

1. runtime dependency audit;
2. build and strict typecheck;
3. ESLint and Prettier;
4. Jest coverage thresholds;
5. Codecov upload from the generated `coverage/lcov.info`.

Node 22 runs compatibility build/tests. Release additionally blocks publishing
on runtime advisories and audits the package tarball. Weekly Dependabot checks
npm and GitHub Actions dependencies.

The latest local verification passed build, typecheck, lint, formatting,
2403/2403 tests, coverage thresholds, and the runtime npm audit. The full
audit reports 23 devDependency-only advisories (see above), which the runtime
gate excludes by design.

## Release History

### v0.6.1 — Workspace Legibility

- Made the Phase A radial view legible at the visual-gate size with directed
  edge glyphs, bounding-box framing, collision-aware labels, and configurable
  horizontal stretch.
- Stabilized the SymbolRenderer performance regression test and updated runtime
  and development dependencies.
- Reconciled active planning with the current runtime and documented the Phase B
  contracts that must be locked after the visual acceptance verdict.

### v0.6.0 — Solid Ground

- Completed the M0–M8 repository remediation pass and enforced the release
  quality gates that were previously reported but not enforced.
- Added `RuntimeController` as the single owner of active scene state.
- Landed workspace-viz Phase A (`splash watch --fixture`) with full coverage.
- Removed the unused experimental engine primitives.
- Moved publishing to npm trusted publishing (OIDC).

### v0.5.0 — Shareable Scenes

- Injected seeded randomness across every procedural pattern.
- Added versioned Crockford base32 share codes and config drift fingerprints.
- Added CLI and in-app share/play workflows.
- Added deterministic complete-buffer replay tests.

### v0.4.0 — Photos in the Terminal

- Added optional Photo and Layered pattern slots.
- Added half-block, braille, dither, edge, and symbol renderers.
- Added 18 photo presets.

### v0.3.0 — Next-Generation Terminal Graphics

- Added five scene-style procedural patterns and the enhanced Metaball pattern.
- Added status, toast, help, and transition UI components.
- Introduced experimental scene/sprite/particle primitives, now classified as
  legacy because production patterns ultimately used direct rendering.

## Roadmaps

- [Workspace Visualization](planning/enhancement-proposals/WORKSPACE_VIZ.md)
- [v0.5.0 roadmap](archived/v0.5.0-ROADMAP.md) — released
- [v0.4.0 roadmap](planning/v0.4.0-ROADMAP.md) — released phases 1–4; remaining
  graphics/export ideas deferred
- [Repository remediation plan](archived/2026-07-09-repository-remediation-plan.md)

## Quick Links

- [User guide](../README.md)
- [Architecture](ARCHITECTURE.md)
- [Testing guide](guides/TESTING.md)
- [Configuration guide](guides/CONFIGURATION.md)
- [Documentation index](README.md)
