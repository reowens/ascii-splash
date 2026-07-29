import { describe, expect, jest, test } from '@jest/globals';
import { WorkspaceModel } from '../../../../src/patterns/workspace/WorkspaceModel.js';
import { WorkspaceVizPattern } from '../../../../src/patterns/workspace/WorkspaceVizPattern.js';
import { Mulberry32 } from '../../../../src/utils/random.js';
import { createMockBuffer, createMockTheme } from '../../../utils/mocks.js';
import { buildPatternSlots } from '../../../../src/patterns/PatternCatalog.js';
import { createDefaultConfig } from '../../../../src/config/defaults.js';
import { RuntimeController } from '../../../../src/engine/RuntimeController.js';
import type { Pattern } from '../../../../src/types/index.js';
import { readFileSync } from 'node:fs';
import { parseWorkspaceFixture } from '../../../../src/patterns/workspace/fixture.js';

function populatedModel(): WorkspaceModel {
  const model = new WorkspaceModel({ heatHalfLifeMs: 10000 });
  model.addFile('src/hot/deep/leaf.ts', { bytes: 10 });
  model.addFile('src/cold.ts');
  model.addFile('docs/readme.md');
  model.touch('src/hot/deep/leaf.ts', 0, 10);
  return model;
}

describe('WorkspaceVizPattern Phase A', () => {
  test.each([
    { width: 1, height: 1 },
    { width: 20, height: 5 },
    { width: 80, height: 24 },
  ])('renders within $width x $height bounds', size => {
    const pattern = new WorkspaceVizPattern(populatedModel(), createMockTheme(), new Mulberry32(1));
    const buffer = createMockBuffer(size.width, size.height);
    expect(() => pattern.render(buffer, 0, size)).not.toThrow();
    expect(buffer).toHaveLength(size.height);
    expect(buffer.every(row => row.length === size.width)).toBe(true);
  });

  test('handles resize and forces a new bounded LOD pass', () => {
    const pattern = new WorkspaceVizPattern(populatedModel(), createMockTheme(), new Mulberry32(1));
    pattern.render(createMockBuffer(20, 5), 0, { width: 20, height: 5 });
    pattern.onResize();
    pattern.render(createMockBuffer(80, 24), 600, { width: 80, height: 24 });
    expect(pattern.getMetrics().visibleNodes).toBeLessThanOrEqual(150);
  });

  test('exposes three presets and resets view state when applying one', () => {
    const pattern = new WorkspaceVizPattern(populatedModel(), createMockTheme(), new Mulberry32(1));
    expect(WorkspaceVizPattern.getPresets().map(preset => preset.id)).toEqual([1, 2, 3]);
    expect(pattern.applyPreset(2)).toBe(true);
    expect(pattern.applyPreset(99)).toBe(false);
    expect(pattern.getMetrics().visibleNodes).toBe(0);
  });

  test('reset clears view transients but preserves model and camera state', () => {
    const model = populatedModel();
    const pattern = new WorkspaceVizPattern(model, createMockTheme(), new Mulberry32(1));
    pattern.render(createMockBuffer(40, 12), 0, { width: 40, height: 12 });
    const camera = model.camera;
    const zoom = camera.zoom;
    pattern.reset();
    expect(model.fileCount()).toBe(3);
    expect(model.camera).toBe(camera);
    expect(model.camera.zoom).toBe(zoom);
  });

  test('renders deterministically with equal model state and seed', () => {
    const size = { width: 40, height: 12 };
    const a = new WorkspaceVizPattern(populatedModel(), createMockTheme(), new Mulberry32(42));
    const b = new WorkspaceVizPattern(populatedModel(), createMockTheme(), new Mulberry32(42));
    const bufferA = createMockBuffer(size.width, size.height);
    const bufferB = createMockBuffer(size.width, size.height);
    a.render(bufferA, 100, size);
    b.render(bufferB, 100, size);
    expect(bufferA).toEqual(bufferB);
  });

  test('Focus preset never selects root when non-root activity exists', () => {
    const model = populatedModel();
    const pattern = new WorkspaceVizPattern(model, createMockTheme(), new Mulberry32(1));
    pattern.applyPreset(2);
    const size = { width: 20, height: 5 };
    pattern.render(createMockBuffer(size.width, size.height), 0, size);
    const metrics = pattern.getMetrics();
    expect(metrics.focusedNodeId).not.toBe(model.getRoot().id);
    expect(metrics.focusedNodeId).toBeGreaterThanOrEqual(0);
    expect(metrics.focusDepth).toBeGreaterThan(0);
  });

  test('equal-heat focus selection is stable by path order', () => {
    const make = () => {
      const model = new WorkspaceModel();
      model.addFile('b.ts');
      model.addFile('a.ts');
      model.touch('b.ts', 0, 1);
      model.touch('a.ts', 0, 1);
      return model;
    };
    const size = { width: 40, height: 12 };
    const firstModel = make();
    const secondModel = make();
    const first = new WorkspaceVizPattern(firstModel, createMockTheme(), new Mulberry32(1));
    const second = new WorkspaceVizPattern(secondModel, createMockTheme(), new Mulberry32(1));
    first.applyPreset(2);
    second.applyPreset(2);
    first.render(createMockBuffer(size.width, size.height), 0, size);
    second.render(createMockBuffer(size.width, size.height), 0, size);
    expect(first.getMetrics().focusedNodeId).toBe(firstModel.getNode('a.ts')?.id);
    expect(second.getMetrics().focusedNodeId).toBe(secondModel.getNode('a.ts')?.id);
  });

  test('applies a replacement theme without rebuilding the model', () => {
    const model = populatedModel();
    const pattern = new WorkspaceVizPattern(model, createMockTheme('first'), new Mulberry32(1));
    const replacement = createMockTheme('second');
    replacement.getColor = jest.fn(replacement.getColor);
    pattern.onThemeChange(replacement);
    pattern.render(createMockBuffer(20, 5), 0, { width: 20, height: 5 });
    expect(replacement.getColor).toHaveBeenCalled();
    expect(model.fileCount()).toBe(3);
  });

  test('runtime theme rebuild replaces the view but preserves model and camera', () => {
    const model = populatedModel();
    const themes = [createMockTheme('one'), createMockTheme('two')];
    const build = (theme: (typeof themes)[number]) =>
      buildPatternSlots({
        config: createDefaultConfig(),
        theme,
        workspaceModel: model,
        seedFactory: () => 1,
      });
    const initialSlots = build(themes[0]);
    const workspaceIndex = initialSlots.findIndex(slot => slot.key === 'workspace');
    let active: Pattern = initialSlots[workspaceIndex].pattern;
    const engine = {
      getPattern: () => active,
      setPattern: (pattern: Pattern) => {
        active = pattern;
      },
      getFps: () => 30,
      setFps: () => {},
    };
    const runtime = new RuntimeController({
      engine,
      themes,
      initialSlots,
      initialPatternIndex: workspaceIndex,
      initialThemeIndex: 0,
      initialQuality: 'medium',
      rebuildSlots: theme => build(theme),
    });
    const firstView = runtime.getCurrentPattern();
    firstView.render(createMockBuffer(40, 12), 0, { width: 40, height: 12 });
    const camera = model.camera;

    runtime.changeTheme(1);
    const replacement = runtime.getCurrentPattern();
    replacement.render(createMockBuffer(40, 12), 0, { width: 40, height: 12 });

    expect(replacement).not.toBe(firstView);
    expect(model.camera).toBe(camera);
    expect(model.fileCount()).toBe(3);
  });
});

describe('WorkspaceVizPattern 80x24 visual gate', () => {
  /** Glyphs the scene draws: node markers plus the four edge directions. */
  const SCENE_GLYPHS = new Set([...'◉○◆◈◇★✦•·─│╱╲']);
  const EDGE_GLYPHS = new Set([...'─│╱╲']);

  /**
   * The gate is judged on the shipped medium fixture — the same tree
   * `splash watch --fixture tests/fixtures/tree-medium.json` renders.
   */
  function fixtureModel(): WorkspaceModel {
    const model = new WorkspaceModel({});
    const raw = readFileSync(`${process.cwd()}/tests/fixtures/tree-medium.json`, 'utf8');
    model.loadFixture(parseWorkspaceFixture(JSON.parse(raw)));
    return model;
  }

  /** Every node name as a label would be drawn (truncated the same way). */
  function labelTexts(model: WorkspaceModel): Set<string> {
    const names = new Set<string>();
    const walk = (node: { name: string; children?: Map<string, unknown> | undefined }): void => {
      names.add(node.name.slice(0, 16));
      const children = (node as { children?: Map<string, unknown> }).children;
      if (children) {
        for (const child of children.values()) walk(child as typeof node);
      }
    };
    walk(model.getRoot() as unknown as Parameters<typeof walk>[0]);
    return names;
  }

  function renderFrames(pattern: WorkspaceVizPattern, width: number, height: number) {
    const buffer = createMockBuffer(width, height);
    for (let f = 0; f < 60; f++) {
      const t = 1000 + f * 16;
      pattern.render(buffer, t, { width, height }, undefined, {
        appTime: t,
        deltaTime: 16,
        frame: f,
      });
    }
    return buffer;
  }

  /** Bounding box of scene ink only — labels excluded, they overhang. */
  function sceneBounds(buffer: { char: string }[][], width: number, height: number) {
    let minX = width;
    let maxX = -1;
    let minY = height;
    let maxY = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (!SCENE_GLYPHS.has(buffer[y][x].char)) continue;
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
    return { minX, maxX, minY, maxY };
  }

  test('draws edges as directed lines so a dot means only a cold file', () => {
    const pattern = new WorkspaceVizPattern(fixtureModel(), createMockTheme(), new Mulberry32(7));
    const chars = renderFrames(pattern, 80, 24)
      .flat()
      .map(cell => cell.char);

    // Structure is visible, and drawn with lines rather than dots.
    expect(chars.some(char => EDGE_GLYPHS.has(char))).toBe(true);
    // Dots now come only from cold-file nodes, so they cannot outnumber
    // the visible node set the way connective dots used to.
    const dots = chars.filter(char => char === '·').length;
    expect(dots).toBeLessThanOrEqual(pattern.getMetrics().visibleNodes);
  });

  test('labels never overlap each other or overwrite a node glyph', () => {
    const model = fixtureModel();
    const names = labelTexts(model);
    const pattern = new WorkspaceVizPattern(model, createMockTheme(), new Mulberry32(7));
    const buffer = renderFrames(pattern, 80, 24);

    // Every maximal run of non-scene ink must be exactly one label. Two
    // labels sharing a row used to splice into a run matching no name.
    const runs: string[] = [];
    for (const row of buffer) {
      let run = '';
      for (const cell of row) {
        if (cell.char === ' ' || SCENE_GLYPHS.has(cell.char)) {
          if (run) runs.push(run);
          run = '';
        } else {
          run += cell.char;
        }
      }
      if (run) runs.push(run);
    }

    expect(runs.length).toBeGreaterThan(0);
    for (const run of runs) expect(names).toContain(run);
  });

  test('frames the tree on center at 80x24 despite one-sided heat', () => {
    const pattern = new WorkspaceVizPattern(fixtureModel(), createMockTheme(), new Mulberry32(7));
    const { minX, maxX, minY, maxY } = sceneBounds(renderFrames(pattern, 80, 24), 80, 24);

    expect(maxX).toBeGreaterThanOrEqual(0);
    // Scene ink straddles the frame center instead of sliding toward the
    // hot side; fitting a circle round the centroid used to pull it off.
    expect(Math.abs((minX + maxX) / 2 - 39.5)).toBeLessThanOrEqual(3);
    expect(Math.abs((minY + maxY) / 2 - 11.5)).toBeLessThanOrEqual(2);
    // ...and it still fills the pane vertically rather than hugging the middle.
    expect(maxY - minY + 1).toBeGreaterThanOrEqual(Math.floor(24 * 0.8));
  });

  test('stretches a wide pane toward its width instead of leaving it empty', () => {
    const circular = new WorkspaceVizPattern(fixtureModel(), createMockTheme(), new Mulberry32(7), {
      ...WorkspaceVizPattern.getPreset(1)!.config,
      maxStretch: 1,
    });
    const stretched = new WorkspaceVizPattern(
      fixtureModel(),
      createMockTheme(),
      new Mulberry32(7),
      {
        ...WorkspaceVizPattern.getPreset(1)!.config,
      }
    );

    const circularBox = sceneBounds(renderFrames(circular, 80, 24), 80, 24);
    const stretchedBox = sceneBounds(renderFrames(stretched, 80, 24), 80, 24);

    const widthOf = (b: { minX: number; maxX: number }): number => b.maxX - b.minX + 1;
    const heightOf = (b: { minY: number; maxY: number }): number => b.maxY - b.minY + 1;

    // An isotropic fit is height-bound at this aspect, so the default
    // preset must claim materially more columns...
    expect(widthOf(stretchedBox)).toBeGreaterThan(widthOf(circularBox) + 6);
    // ...without spending any rows or sliding off center.
    expect(heightOf(stretchedBox)).toBe(heightOf(circularBox));
    expect(Math.abs((stretchedBox.minX + stretchedBox.maxX) / 2 - 39.5)).toBeLessThanOrEqual(3);
  });

  test('the battery/SSH preset stays circular', () => {
    expect(WorkspaceVizPattern.getPreset(1)!.config.maxStretch).toBeGreaterThan(1);
    expect(WorkspaceVizPattern.getPreset(3)!.config.maxStretch).toBe(1);

    const mono = new WorkspaceVizPattern(fixtureModel(), createMockTheme(), new Mulberry32(7));
    mono.applyPreset(3);
    const box = sceneBounds(renderFrames(mono, 80, 24), 80, 24);
    // A circular fit at 80x24 cannot exceed half the columns.
    expect(box.maxX - box.minX + 1).toBeLessThanOrEqual(40);
  });
  test.each([1, 3])('whole-tree preset %i never clips, whatever maxStretch is set to', presetId => {
    // The stretch cap is the width the height-bound fit left unclaimed,
    // so for zoomBias === 1 it can fill the pane but never overrun it.
    // (The focus preset is excluded on purpose: zoomBias > 1 zooms past
    // the whole-tree fit, so it already overflows by design.)
    expect(WorkspaceVizPattern.getPreset(presetId)!.config.zoomBias).toBe(1);

    for (const maxStretch of [1, 1.45, 3, 8]) {
      for (const [width, height] of [
        [80, 24],
        [40, 12],
        [200, 60],
      ]) {
        const pattern = new WorkspaceVizPattern(
          fixtureModel(),
          createMockTheme(),
          new Mulberry32(7),
          { ...WorkspaceVizPattern.getPreset(presetId)!.config, maxStretch }
        );
        const box = sceneBounds(renderFrames(pattern, width, height), width, height);
        const where = `preset ${presetId} @ ${width}x${height} stretch ${maxStretch}`;
        expect(`${where}: minX ${box.minX}`).toBe(`${where}: minX ${Math.max(box.minX, 1)}`);
        expect(`${where}: maxX ${box.maxX}`).toBe(
          `${where}: maxX ${Math.min(box.maxX, width - 2)}`
        );
      }
    }
  });
});
