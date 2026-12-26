import test from "node:test";
import assert from "node:assert/strict";
import { siteRoot } from "../lib/site-url.mjs";
test("site root preserves Pages subpath", () => {
  const root = siteRoot("https://bluepill02.github.io/seo-evidence-lab");
  assert.equal(root.href, "https://bluepill02.github.io/seo-evidence-lab/");
  assert.equal(
    new URL("sitemap.xml", root).href,
    "https://bluepill02.github.io/seo-evidence-lab/sitemap.xml",
  );
  assert.equal(siteRoot("https://example.test").href, "https://example.test/");
});
