import test from "node:test";
import assert from "node:assert/strict";
import { compareSnapshots, robotsAllowed } from "../lib/regression.mjs";
import { experiments } from "../lib/experiments.mjs";
for (const e of experiments)
  test(e.name + " fails broken and passes fixed", () => {
    assert.equal(e.beforeReport.verdict, "FAIL");
    assert.equal(e.afterReport.verdict, "PASS");
  });
test("header noindex and 404 fail", () => {
  const e = experiments[1];
  const candidate = {
    ...e.after,
    status: 404,
    xRobotsTag: "Googlebot: noindex",
  };
  const r = compareSnapshots(e.before, candidate, e.expectations);
  assert.equal(r.verdict, "FAIL");
  assert.equal(
    r.checks.find((x) => x.id === "index-directive").severity,
    "FAIL",
  );
});
test("unknown sitemap or robots is not pass", () => {
  const e = experiments[1];
  const r = compareSnapshots(
    e.after,
    { ...e.after, robotsAllowed: null, sitemapIncluded: null },
    e.expectations,
  );
  assert.equal(r.verdict, "REVIEW");
});
test("robots longest rule, wildcard, precedence", () => {
  const robots =
    "User-agent: *\nDisallow: /\nUser-agent: Googlebot\nDisallow: /product*\nAllow: /product/public$";
  assert.equal(
    robotsAllowed(robots, "https://example.test/product/public"),
    true,
  );
  assert.equal(
    robotsAllowed(robots, "https://example.test/product/private"),
    false,
  );
  assert.equal(robotsAllowed(robots, "https://example.test/about"), true);
});
