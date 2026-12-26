import test from "node:test";
import assert from "node:assert/strict";
import { compareExports, parseExport } from "../lib/gsc.mjs";
const head = "Top queries,Clicks,Impressions,Position\n";
const a = head + "Old,10,100,2\nGone,4,100,6";
const b = head + "Old,10,100,4\nNew,1,100,20";
test("unconfirmed omissions restrict analysis and expose coverage", () => {
  const r = compareExports(a, b);
  assert.equal(r.rows.length, 1);
  assert.equal(r.coverageBefore.analyzedShare, 0.5);
  assert.equal(r.before.ctr, 0.1);
  assert.equal(r.after.ctr, 0.1);
});
test("confirmed union reconciles contribution and entrant/exit", () => {
  const r = compareExports(a, b, {
    confirmedComplete: true,
    propertyBefore: 250,
    propertyAfter: 400,
  });
  assert.equal(r.entrant, 0.005);
  assert.equal(r.exit, -0.02);
  assert.ok(Math.abs(r.residual) < 1e-12);
  assert.equal(r.coverageAfter.propertyShare, 0.5);
});
test("position context is weighted and not causal", () => {
  const r = compareExports(a, b);
  assert.equal(r.positionGroups[0].position0, 2);
  assert.equal(r.positionGroups[0].position1, 4);
});
test("fractional and duplicated counts are rejected", () => {
  assert.throws(() => parseExport(head + "Old,1.2,100,2"));
  assert.throws(() => parseExport(head + "Old,1,100,2\n Old ,2,100,2"));
  assert.throws(() => parseExport(head + "Old,101,100,2"));
});
test("zero clicks and zero-impression entrant", () => {
  const r = compareExports(
    head + "Old,0,10,1\nNew,0,0,",
    head + "Old,0,10,1\nNew,1,10,3",
    { confirmedComplete: true },
  );
  assert.equal(r.entrant, 0.05);
  assert.ok(Math.abs(r.residual) < 1e-12);
});
test("device dimensions must match", () => {
  assert.throws(() =>
    compareExports(
      "Query,Device,Clicks,Impressions\na,mobile,1,10",
      head + "a,1,10,2",
    ),
  );
});
test("property totals must be comparable", () =>
  assert.throws(() => compareExports(a, b, { propertyBefore: 100 })));
