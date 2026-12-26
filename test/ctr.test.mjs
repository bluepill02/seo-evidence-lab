import test from "node:test";
import assert from "node:assert/strict";
import { decompose } from "../lib/ctr.mjs";
test("pure impression mix", () => {
  const r = decompose([
    { segment: "a", i0: 8000, c0: 800, i1: 8000, c1: 800 },
    { segment: "b", i0: 2000, c0: 40, i1: 12000, c1: 240 },
  ]);
  assert.ok(Math.abs(r.mix + 0.032) < 1e-10);
  assert.ok(Math.abs(r.within) < 1e-10);
  assert.ok(Math.abs(r.after - r.before - r.mix - r.within) < 1e-10);
});
test("invalid counts", () =>
  assert.throws(() =>
    decompose([{ segment: "a", i0: 0, c0: 1, i1: 10, c1: 1 }]),
  ));
