import { compareSnapshots } from "./regression.mjs";
const url = "https://example.test/product";
const signal = {
  title: "Product",
  description: "Product details",
  canonical: [url],
  robots: "robots: index,follow",
  headings: ["Product"],
  body: "Product details: durable cotton",
};
const good = {
  schemaVersion: 1,
  synthetic: true,
  finalUrl: url,
  status: 200,
  redirects: [],
  xRobotsTag: null,
  robotsAllowed: true,
  robotsTxt: "User-agent: *\nAllow: /",
  sitemapIncluded: true,
  sitemapUrls: [url],
  raw: { ...signal },
  rendered: { ...signal },
};
const copy = () => structuredClone(good);
const cases = [
  [
    "blocked-noindex",
    "Blocked noindex",
    (s) => {
      s.robotsAllowed = false;
      s.robotsTxt = "User-agent: *\nDisallow: /product";
      s.raw.robots = s.rendered.robots = "robots: noindex";
    },
    (s) => {
      s.raw.robots = s.rendered.robots = "robots: noindex";
      s.sitemapIncluded = false;
      s.sitemapUrls = [];
    },
    "Unblock crawling while retaining noindex.",
    false,
  ],
  [
    "canonical",
    "Canonical conflict",
    (s) => {
      s.raw.canonical = s.rendered.canonical = [
        "https://example.test/category",
      ];
    },
    () => {},
    "Restore the expected self canonical.",
    true,
  ],
  [
    "javascript",
    "JavaScript content",
    (s) => {
      s.raw.body = "Loading";
      s.rendered.body = "Loading";
    },
    () => {},
    "Restore essential product content in both source and rendered output.",
    true,
  ],
  [
    "noindex",
    "Accidental noindex",
    (s) => {
      s.raw.robots = s.rendered.robots = "robots: noindex";
    },
    () => {},
    "Remove inherited production noindex.",
    true,
  ],
];
export const experiments = cases.map(
  ([id, name, breakIt, fixIt, explanation, indexable]) => {
    const before = copy(),
      after = copy();
    breakIt(before);
    fixIt(after);
    if (!indexable) {
      before.sitemapIncluded = false;
      before.sitemapUrls = [];
    }
    return {
      id,
      name,
      explanation,
      before,
      after,
      expectations: {
        canonical: url,
        requiredText: "durable cotton",
        indexable,
      },
      beforeReport: compareSnapshots(before, before, {
        canonical: url,
        requiredText: "durable cotton",
        indexable,
      }),
      afterReport: compareSnapshots(before, after, {
        canonical: url,
        requiredText: "durable cotton",
        indexable,
      }),
    };
  },
);
