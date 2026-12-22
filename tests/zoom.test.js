import test from 'node:test';
import assert from 'node:assert/strict';
import { rayDir, keepAim, fit } from '../src/zoom.js';
test('le zoom garde sous le curseur ce qui est visé', () => {
  for (const [nx, ny] of [[0, 0], [0.6, -0.4], [-0.7, 0.5]]) { const d = rayDir(-1.6, 0.85, 0.8, 1.5, nx, ny), [a, b] = keepAim(-1.6, 0.85, 0.8, 0.6, 1.5, nx, ny), e = rayDir(a, b, 0.6, 1.5, nx, ny); assert.ok(Math.hypot(...d.map((v, i) => v - e[i])) < 1e-3, `${nx},${ny}`); }
});
test('le cadrage occupe la zone libre', () => {
  const f = fit(0.5, { l: 330, t: 80, r: 1130, b: 780 }, 1200, 900), ppm = 450 / (Math.tan(0.4) * f.dist); assert.ok(Math.abs(ppm * 0.5 - 700) < 1e-6); assert.ok(Math.abs(f.dx * ppm - 130) < 1e-6); assert.ok(Math.abs(f.dy * ppm - 20) < 1e-6);
});
