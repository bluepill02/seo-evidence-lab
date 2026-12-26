import { chromium } from "playwright";
import { robotsAllowed } from "../lib/regression.mjs";

export async function capture(url, { waitMs = 300, requiredText } = {}) {
  const target = new URL(url);
  if (
    !["http:", "https:"].includes(target.protocol) ||
    target.username ||
    target.password
  )
    throw Error("Use an HTTP(S) URL without credentials");
  const browser = await chromium.launch(
    process.env.CHROMIUM_EXECUTABLE
      ? { executablePath: process.env.CHROMIUM_EXECUTABLE }
      : {},
  );
  try {
    const context = await browser.newContext({ serviceWorkers: "block" }),
      page = await context.newPage();
    const response = await page.goto(target.href, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    if (!response) throw Error("No navigation response");
    if (requiredText)
      await page
        .getByText(requiredText, { exact: false })
        .first()
        .waitFor({ timeout: 3000 })
        .catch(() => {});
    await page.waitForTimeout(waitMs);
    const html = await response.text(),
      finalUrl = page.url();
    const redirects = [];
    let req = response.request().redirectedFrom();
    while (req) {
      const r = await req.response();
      redirects.unshift({ url: req.url(), status: r?.status() ?? null });
      req = req.redirectedFrom();
    }
    const renderedHtml = await page.content();
    const inspect = async (source) =>
      page.evaluate(
        ({ source, base }) => {
          const d = new DOMParser().parseFromString(source, "text/html");
          const resolve = (v) => {
            try {
              return new URL(v, base).href;
            } catch {
              return v;
            }
          };
          const canonical = [...d.querySelectorAll("link[rel]")]
            .filter((x) =>
              x.rel.toLowerCase().split(/\s+/).includes("canonical"),
            )
            .map((x) => resolve(x.getAttribute("href") ?? ""));
          const metas = [...d.querySelectorAll("meta[name]")];
          const robots = metas
            .filter((x) =>
              ["robots", "googlebot"].includes(x.name.toLowerCase()),
            )
            .map((x) => x.name + ": " + x.content)
            .join(", ");
          const description =
            metas.find((x) => x.name.toLowerCase() === "description")
              ?.content ?? "";
          d.querySelectorAll("script,style,template,noscript").forEach((x) =>
            x.remove(),
          );
          return {
            title: d.title,
            canonical,
            robots,
            description,
            headings: [...d.querySelectorAll("h1")].map((x) =>
              x.textContent.trim(),
            ),
            body: d.body.textContent.trim().replace(/\s+/g, " "),
          };
        },
        { source, base: finalUrl },
      );
    const fetchText = async (path) => {
      try {
        const r = await context.request.get(path, { timeout: 10000 });
        return { status: r.status(), text: await r.text() };
      } catch {
        return { status: null, text: null };
      }
    };
    const origin = new URL(finalUrl).origin;
    const robots = await fetchText(origin + "/robots.txt");
    const sitemapCandidates = [
      ...(robots.text ?? "").matchAll(/^sitemap:\s*(\S+)/gim),
    ].map((m) => m[1]);
    if (!sitemapCandidates.length)
      sitemapCandidates.push(origin + "/sitemap.xml");
    const sitemapUrls = [];
    const visited = new Set();
    let incomplete = false;
    async function sitemap(path, depth = 0) {
      if (depth > 2 || visited.size >= 20) {
        incomplete = true;
        return;
      }
      if (visited.has(path)) return;
      visited.add(path);
      const s = await fetchText(path);
      if (s.status !== 200) {
        incomplete = true;
        return;
      }
      const parsed = await page.evaluate((xml) => {
        const d = new DOMParser().parseFromString(xml, "application/xml");
        return {
          type: d.documentElement.localName,
          urls: [...d.getElementsByTagNameNS("*", "loc")].map((x) =>
            x.textContent.trim(),
          ),
        };
      }, s.text);
      if (parsed.type === "sitemapindex") {
        for (const u of parsed.urls) await sitemap(u, depth + 1);
      } else if (parsed.type === "urlset") sitemapUrls.push(...parsed.urls);
      else incomplete = true;
    }
    for (const u of sitemapCandidates) await sitemap(u);
    return {
      schemaVersion: 1,
      capturedAt: new Date().toISOString(),
      requestedUrl: target.href,
      finalUrl,
      status: response.status(),
      redirects,
      xRobotsTag: await response.headerValue("x-robots-tag"),
      robotsTxt: robots.status === 200 ? robots.text : null,
      robotsAllowed:
        robots.status === 200
          ? robotsAllowed(robots.text, finalUrl)
          : robots.status === 404
            ? true
            : null,
      sitemapIncluded: sitemapUrls.includes(finalUrl)
        ? true
        : incomplete
          ? null
          : false,
      sitemapUrls,
      rawHtml: html,
      renderedHtml,
      raw: await inspect(html),
      rendered: await inspect(renderedHtml),
    };
  } finally {
    await browser.close();
  }
}
