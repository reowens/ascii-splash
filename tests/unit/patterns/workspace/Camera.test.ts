import { describe, expect, test } from '@jest/globals';
import { Camera, CELL_ASPECT } from '../../../../src/patterns/workspace/Camera.js';

describe('Camera', () => {
  test('snaps to the initial target', () => {
    const camera = new Camera();
    camera.snapTo({ x: 2, y: -1, zoom: 3 });
    expect(camera).toMatchObject({ x: 2, y: -1, zoom: 3, initialized: true });
  });

  test('uses frame-rate-independent exponential damping', () => {
    const one = new Camera();
    const two = new Camera();
    one.moveToward({ x: 10, y: 5, zoom: 2 }, 16, 100);
    two.moveToward({ x: 10, y: 5, zoom: 2 }, 8, 100);
    two.moveToward({ x: 10, y: 5, zoom: 2 }, 8, 100);
    expect(two.x).toBeCloseTo(one.x, 10);
    expect(two.zoom).toBeCloseTo(one.zoom, 10);
  });

  test('ignores non-positive delta and tau', () => {
    const camera = new Camera();
    camera.moveToward({ x: 5, y: 5, zoom: 5 }, 0, 10);
    camera.moveToward({ x: 5, y: 5, zoom: 5 }, 10, 0);
    expect(camera).toMatchObject({ x: 0, y: 0, zoom: 1 });
  });

  test('world/screen transforms are inverses with cell aspect correction', () => {
    const camera = new Camera();
    camera.snapTo({ x: 1, y: 2, zoom: 3 });
    const size = { width: 80, height: 24 };
    const screen = camera.worldToScreen(4, 6, size);
    expect(screen.x).toBe(40 + 3 * 3 * CELL_ASPECT);
    expect(camera.screenToWorld(screen.x, screen.y, size)).toEqual({ x: 4, y: 6 });
  });

  test('fitZoom is finite for zero radius and tiny screens', () => {
    expect(Number.isFinite(Camera.fitZoom(0, { width: 1, height: 1 }))).toBe(true);
    expect(Camera.fitZoom(2, { width: 80, height: 24 })).toBeGreaterThan(0);
  });

  test('fitBounds frames a box from its half-extents on both axes', () => {
    const size = { width: 80, height: 24 };
    // Tall, narrow box: height is the binding constraint.
    expect(Camera.fitBounds(1, 10, size)).toBeCloseTo((24 / 2 - 2) / 10, 6);
    // Wide, flat box: width binds, and cell aspect halves the budget.
    expect(Camera.fitBounds(20, 1, size)).toBeCloseTo((80 / 2 - 2) / (20 * CELL_ASPECT), 6);
  });

  test('fitZoom is the square case of fitBounds', () => {
    const size = { width: 80, height: 24 };
    expect(Camera.fitZoom(3, size)).toBe(Camera.fitBounds(3, 3, size));
  });

  test('fitBounds stays finite for a degenerate box and a 1x1 screen', () => {
    expect(Number.isFinite(Camera.fitBounds(0, 0, { width: 1, height: 1 }))).toBe(true);
    expect(Camera.fitBounds(0, 0, { width: 80, height: 24 })).toBeGreaterThan(0);
  });
});
