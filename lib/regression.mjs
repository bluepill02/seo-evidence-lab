const normalized = (v) => JSON.stringify(v ?? null);
export function compareSnapshots(b, a, expectations = {}) {
  if (
    !b ||
    !a ||
    !b.raw ||
    !a.raw ||
    !b.rendered ||
    !a.rendered ||
    !Number.isInteger(b.status) ||
    !Number.isInteger(a.status)
  )
    throw Error("Both snapshots require status, raw and rendered signals");
  const checks = [];
  const add = (id, severity, actual, expected, detail) =>
    checks.push({ id, severity, actual, expected, detail });
  const check = (id, ok, actual, expected, severity = "FAIL") =>
    add(id, ok ? "PASS" : severity, actual, expected);
  const optional = (id, value, expected, severity = "FAIL") =>
    value == null
      ? add(id, "UNKNOWN", value, expected, "Not captured")
      : check(id, value === expected, value, expected, severity);
  const url = expectations.canonical ?? a.finalUrl;
  const indexable = expectations.indexable !== false;
  const canonical = (s) => s?.canonical ?? [];
  const noindex = (s) =>
    /(?:^|[\s,;:])(?:noindex|none)(?:$|[\s,;])/i.test(String(s) + " ");
  const blocked = noindex(
    [a.raw.robots, a.rendered.robots, a.xRobotsTag].join(", "),
  );
  check("http-status", a.status >= 200 && a.status < 300, a.status, "2xx");
  check(
    "redirect-chain",
    !a.redirects?.length,
    a.redirects ?? null,
    [],
    "WARN",
  );
  optional("robots-access", a.robotsAllowed, true);
  optional(
    "sitemap-membership",
    a.sitemapIncluded,
    expectations.sitemapIncluded ?? indexable,
    "WARN",
  );
  check(
    "index-directive",
    indexable ? !blocked : blocked,
    blocked ? "noindex" : "no noindex",
    indexable ? "no noindex" : "noindex",
  );
  for (const view of ["raw", "rendered"]) {
    check(
      view + "-canonical",
      !!url && canonical(a[view]).length === 1 && canonical(a[view])[0] === url,
      canonical(a[view]),
      url,
    );
    for (const field of ["title", "description", "headings"]) {
      const actual = a[view][field],
        prior = b[view][field];
      check(
        view + "-" + field,
        !!actual?.length && normalized(actual) === normalized(prior),
        actual,
        prior,
        "WARN",
      );
    }
    if (expectations.requiredText)
      check(
        view + "-required-content",
        String(a[view].body ?? "").includes(expectations.requiredText),
        String(a[view].body ?? "").includes(expectations.requiredText),
        true,
        view === "raw" ? "WARN" : "FAIL",
      );
    else
      add(
        view + "-required-content",
        "UNKNOWN",
        null,
        null,
        "Supply essential text to assert its presence",
      );
  }
  const fields = [
    "status",
    "finalUrl",
    "redirects",
    "xRobotsTag",
    "robotsAllowed",
    "robotsTxt",
    "sitemapIncluded",
    "sitemapUrls",
    "raw",
    "rendered",
  ];
  const changes = fields
    .filter((k) => normalized(b[k]) !== normalized(a[k]))
    .map((k) => ({ field: k, before: b[k] ?? null, after: a[k] ?? null }));
  return {
    verdict: checks.some((c) => c.severity === "FAIL")
      ? "FAIL"
      : checks.some((c) => c.severity === "WARN" || c.severity === "UNKNOWN")
        ? "REVIEW"
        : "PASS",
    checks,
    changes,
    limitations:
      "Technical assertions only; not a guarantee of Google indexing. Robots and sitemap unknown values require investigation.",
  };
}

// Basic RFC-style path matching for explicit Googlebot or wildcard groups.
// Unknown when input is absent; HTTP robots failure is handled by capture.
export function robotsAllowed(text, url) {
  if (typeof text !== "string") return null;
  const path = new URL(url).pathname + new URL(url).search;
  const groups = [];
  let group = null,
    rulesStarted = false;
  for (const line of text.split(/\r?\n/)) {
    const clean = line.replace(/#.*$/, "").trim();
    const idx = clean.indexOf(":");
    if (idx < 0) continue;
    const field = clean.slice(0, idx).trim().toLowerCase(),
      value = clean.slice(idx + 1).trim();
    if (field === "user-agent") {
      if (!group || rulesStarted) {
        group = { agents: [], rules: [] };
        groups.push(group);
        rulesStarted = false;
      }
      group.agents.push(value.toLowerCase());
    } else if (group && ["allow", "disallow"].includes(field)) {
      rulesStarted = true;
      if (value) group.rules.push({ field, value });
    }
  }
  const exact = groups.filter((g) => g.agents.includes("googlebot")),
    selected = exact.length
      ? exact
      : groups.filter((g) => g.agents.includes("*"));
  const matches = selected
    .flatMap((g) => g.rules)
    .filter(({ value }) => {
      const end = value.endsWith("$"),
        pattern = (end ? value.slice(0, -1) : value)
          .split("*")
          .map((x) => x.replace(/[.*+?^$${}()|[\]\\]/g, "\\$&"))
          .join(".*");
      return new RegExp("^" + pattern + (end ? "$" : "")).test(path);
    })
    .sort(
      (a, b) =>
        b.value.replace(/[*$]/g, "").length -
          a.value.replace(/[*$]/g, "").length || (a.field === "allow" ? -1 : 1),
    );
  return matches.length ? matches[0].field === "allow" : true;
}
