const test = require("node:test");
const assert = require("node:assert");
const S = require("../../assets/js/snake.js");

test("samplePerimeter returns a non-empty closed sampling inside the box", () => {
  const pts = S.samplePerimeter(120, 44, 22, 5.5, 5);
  assert.ok(Array.isArray(pts) && pts.length > 8, "many sample points");
  for (const [x, y] of pts) {
    assert.ok(x >= 0 && x <= 120 && y >= 0 && y <= 44, "point within box");
  }
});

test("cumulative grows monotonically and reports a positive total", () => {
  const pts = S.samplePerimeter(120, 44, 22, 5.5, 5);
  const { cum, total } = S.cumulative(pts);
  assert.strictEqual(cum[0], 0);
  for (let i = 1; i < cum.length; i++) assert.ok(cum[i] >= cum[i - 1], "non-decreasing");
  assert.ok(total > cum[cum.length - 1], "total includes the closing segment");
});

test("waveK matches max(4, round(total/wavelen)) * 2π / total", () => {
  const total = 260, wavelen = 13;
  const expected = Math.max(4, Math.round(total / wavelen)) * 2 * Math.PI / total;
  assert.ok(Math.abs(S.waveK(total, wavelen) - expected) < 1e-9);
  assert.ok(S.waveK(20, 13) > 0, "floors at 4 waves for tiny perimeters");
});

test("buildPath yields a closed quadratic path that responds to phase", () => {
  const pts = S.samplePerimeter(120, 44, 22, 5.5, 5);
  const { cum, total } = S.cumulative(pts);
  const K = S.waveK(total, 13);
  const a = S.buildPath(pts, cum, K, 4, 0);
  const b = S.buildPath(pts, cum, K, 4, 1.5);
  assert.ok(a.startsWith("M"), "starts with moveto");
  assert.ok(a.includes("Q"), "uses quadratic beziers");
  assert.ok(a.trim().endsWith("Z"), "closed path");
  assert.strictEqual(a, S.buildPath(pts, cum, K, 4, 0), "deterministic for fixed phase");
  assert.notStrictEqual(a, b, "phase shift changes geometry");
});
