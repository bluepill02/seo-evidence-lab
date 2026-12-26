import { test, expect } from "@playwright/test";
import { createServer } from "node:http";
import { capture } from "../scripts/capture.mjs";
import { compareSnapshots } from "../lib/regression.mjs";
import { mkdir, writeFile } from "node:fs/promises";
test("captures real controlled HTTP and rendered regression evidence", async () => {
  let broken = true;
  const server = createServer((req, res) => {
    const host = "http://" + req.headers.host;
    if (req.url === "/robots.txt") {
      res.end(
        "User-agent: *\n" +
          (broken ? "Disallow: /product" : "Allow: /") +
          "\nSitemap: " +
          host +
          "/sitemap.xml",
      );
      return;
    }
    if (req.url === "/sitemap.xml") {
      res.setHeader("content-type", "application/xml");
      res.end(
        "<urlset xmlns='http://www.sitemaps.org/schemas/sitemap/0.9'>" +
          (broken ? "" : "<url><loc>" + host + "/product</loc></url>") +
          "</urlset>",
      );
      return;
    }
    if (req.url === "/redirect") {
      res.writeHead(301, { location: "/product" });
      res.end();
      return;
    }
    if (req.url !== "/product") {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    res.setHeader("content-type", "text/html");
    if (broken) res.setHeader("x-robots-tag", "noindex");
    res.end(
      "<html><head><title>Product</title><meta name='description' content='Details'><link rel='canonical' href='" +
        host +
        (broken ? "/category" : "/product") +
        "'></head><body><h1>Product</h1><main>" +
        (broken ? "Loading" : "durable cotton") +
        "</main><script>document.querySelector('main').textContent='durable cotton'</script></body></html>",
    );
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const origin = "http://127.0.0.1:" + server.address().port,
      url = origin + "/product";
    const before = await capture(origin + "/redirect");
    expect(before.redirects[0].status).toBe(301);
    expect(before.raw.body).not.toContain("durable cotton");
    expect(before.rendered.body).toContain("durable cotton");
    expect(before.robotsAllowed).toBe(false);
    expect(before.sitemapIncluded).toBe(false);
    broken = false;
    const after = await capture(url);
    const expectations = {
      canonical: url,
      indexable: true,
      requiredText: "durable cotton",
    };
    const brokenReport = compareSnapshots(before, before, expectations),
      fixedReport = compareSnapshots(before, after, expectations);
    expect(brokenReport.verdict).toBe("FAIL");
    expect(fixedReport.verdict).toBe("PASS");
    await mkdir("test-results/evidence", { recursive: true });
    await writeFile(
      "test-results/evidence/controlled-http.json",
      JSON.stringify(
        { synthetic: true, before, after, brokenReport, fixedReport },
        null,
        2,
      ),
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
test("advanced CTR and fixture analysis browser flow", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Analyze exports" }).click();
  await expect(page.locator("#advanced-ctr")).toContainText(
    "matched positive-impression segments only",
  );
  await page.getByRole("checkbox", { name: /confirm absent/ }).check();
  await page.getByRole("button", { name: "Analyze exports" }).click();
  await expect(page.locator("#advanced-ctr")).toContainText(
    "confirmed export union",
  );
  await page
    .locator("#advanced-regression")
    .getByText("Canonical conflict", { exact: true })
    .click();
  await page
    .getByRole("button", { name: "Load Canonical conflict fix" })
    .click();
  await page.getByRole("button", { name: "Evaluate deployment" }).click();
  await expect(page.locator("#advanced-regression")).toContainText(
    "Verdict: PASS",
  );
});
test("configured site exposes canonical, robots and sitemap", async ({
  page,
  request,
}) => {
  await page.goto("./");
  const canonical = await page
    .locator("link[rel=canonical]")
    .getAttribute("href");
  const expected =
    process.env.PAGES_TEST === "1"
      ? "https://bluepill02.github.io/seo-evidence-lab/"
      : "https://seo-evidence-lab.example/";
  expect(canonical).toBe(expected);
  const robots = await request.get("./robots.txt"),
    sitemap = await request.get("./sitemap.xml");
  expect(await robots.text()).toContain(expected + "sitemap.xml");
  expect(await sitemap.text()).toContain(canonical);
});
