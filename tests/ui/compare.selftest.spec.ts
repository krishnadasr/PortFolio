import { expect, test } from '@playwright/test';
import { PNG } from 'pngjs';
import { diffPngs } from '../helpers/compare';

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== 'mobile-360', 'self-test runs once');
});

const canvas = (w: number, h: number) => {
  const p = new PNG({ width: w, height: h });
  p.data.fill(255);
  return p;
};

test('identical PNGs → ratio 0', () => {
  expect(diffPngs(canvas(1000, 1000), canvas(1000, 1000)).ratio).toBe(0);
});

test('100×100 red square on 1000×1000 → ratio 0.01', () => {
  const b = canvas(1000, 1000);
  for (let y = 0; y < 100; y++)
    for (let x = 0; x < 100; x++) {
      const i = (y * 1000 + x) * 4;
      b.data[i + 1] = 0;
      b.data[i + 2] = 0;
    }
  const { ratio, sideBySide } = diffPngs(canvas(1000, 1000), b);
  expect(ratio).toBeCloseTo(0.01, 3);
  expect(sideBySide.width).toBe(3000 + 32);
});

test('size mismatch counts as diff', () => {
  expect(diffPngs(canvas(100, 100), canvas(100, 110)).ratio).toBeGreaterThan(0.09);
});
