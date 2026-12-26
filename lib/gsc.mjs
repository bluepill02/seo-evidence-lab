import Papa from "papaparse";

const normalize = (s) => String(s ?? "").trim();
const numeric = (value, label) => {
  const s = normalize(value);
  if (!/^\d+(?:\.\d+)?$/.test(s)) throw Error("Invalid " + label + ": " + s);
  return Number(s);
};
export function parseExport(csv, dimension = "query") {
  const parsed = Papa.parse(csv, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim().toLowerCase(),
  });
  if (parsed.errors.length) throw Error(parsed.errors[0].message);
  const aliases = {
    query: ["query", "queries", "top queries"],
    page: ["page", "pages", "top pages"],
    device: ["device", "devices"],
    segment: ["segment"],
  };
  const fields = parsed.meta.fields ?? [];
  const key = aliases[dimension]?.find((h) => fields.includes(h));
  if (!key || !fields.includes("clicks") || !fields.includes("impressions"))
    throw Error("Expected selected dimension, Clicks and Impressions columns");
  const hasDevice = dimension !== "device" && fields.includes("device");
  const map = new Map();
  for (const row of parsed.data) {
    const segment = normalize(row[key]),
      device = hasDevice ? normalize(row.device) : "";
    if (!segment || (hasDevice && !device)) throw Error("Blank dimension");
    const id = JSON.stringify([segment, device]);
    if (map.has(id)) throw Error("Duplicate segment: " + segment);
    const impressions = numeric(row.impressions, "impressions"),
      clicks = numeric(row.clicks, "clicks");
    if (
      !Number.isSafeInteger(impressions) ||
      !Number.isSafeInteger(clicks) ||
      clicks > impressions
    )
      throw Error(
        "Expected nonnegative integer counts; clicks cannot exceed impressions",
      );
    const position = normalize(row.position)
      ? numeric(row.position, "position")
      : null;
    if (position !== null && (!Number.isFinite(position) || position < 1))
      throw Error("Position must be at least 1");
    map.set(id, { segment, device, impressions, clicks, position });
  }
  if (!map.size) throw Error("No data rows");
  return { map, hasDevice };
}
const totals = (rows) => {
  const impressions = rows.reduce((s, r) => s + r.impressions, 0),
    clicks = rows.reduce((s, r) => s + r.clicks, 0);
  if (
    !Number.isSafeInteger(impressions) ||
    !Number.isSafeInteger(clicks) ||
    !impressions
  )
    throw Error("Invalid or zero period totals");
  return { impressions, clicks, ctr: clicks / impressions };
};
export function compareExports(
  before,
  after,
  {
    dimension = "query",
    confirmedComplete = false,
    propertyBefore = null,
    propertyAfter = null,
  } = {},
) {
  const a = parseExport(before, dimension),
    b = parseExport(after, dimension);
  if (a.hasDevice !== b.hasDevice)
    throw Error("Both exports must use the same dimensions");
  const all0 = totals([...a.map.values()]),
    all1 = totals([...b.map.values()]);
  const matched = [...a.map.keys()].filter(
    (k) =>
      b.map.has(k) &&
      a.map.get(k).impressions > 0 &&
      b.map.get(k).impressions > 0,
  );
  const keys = confirmedComplete
    ? [...new Set([...a.map.keys(), ...b.map.keys()])]
    : matched;
  const t0 = totals(keys.map((k) => a.map.get(k)).filter(Boolean)),
    t1 = totals(keys.map((k) => b.map.get(k)).filter(Boolean));
  const rows = keys.map((k) => {
    const x = a.map.get(k),
      y = b.map.get(k),
      i0 = x?.impressions ?? 0,
      i1 = y?.impressions ?? 0,
      c0 = x?.clicks ?? 0,
      c1 = y?.clicks ?? 0;
    const w0 = i0 / t0.impressions,
      w1 = i1 / t1.impressions,
      p0 = i0 ? c0 / i0 : null,
      p1 = i1 ? c1 / i1 : null;
    const mix = p0 !== null && p1 !== null ? ((w1 - w0) * (p0 + p1)) / 2 : 0;
    const within = p0 !== null && p1 !== null ? ((p1 - p0) * (w0 + w1)) / 2 : 0;
    const entrant = p0 === null && p1 !== null ? w1 * p1 : 0,
      exit = p1 === null && p0 !== null ? -w0 * p0 : 0;
    return {
      segment: (x ?? y).segment,
      device: (x ?? y).device,
      i0,
      i1,
      c0,
      c1,
      p0,
      p1,
      mix,
      within,
      entrant,
      exit,
      position0: x?.position ?? null,
      position1: y?.position ?? null,
      contribution: mix + within + entrant + exit,
    };
  });
  const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
  const coverage = (t, total, p) => {
    if (p !== null && (!Number.isSafeInteger(p) || p < total.impressions))
      throw Error(
        "Property impressions must be an integer at least as large as exported impressions (same aggregation/filter)",
      );
    return {
      analyzedShare: t.impressions / total.impressions,
      propertyShare: p === null ? null : total.impressions / p,
      excludedImpressions: total.impressions - t.impressions,
    };
  };
  const groups = Object.create(null);
  for (const r of rows) {
    const group = r.device || (dimension === "device" ? r.segment : "All");
    const g = (groups[group] ??= {
      impressions0: 0,
      impressions1: 0,
      positionSum0: 0,
      positionSum1: 0,
      positionWeight0: 0,
      positionWeight1: 0,
    });
    for (const i of [0, 1]) {
      g["impressions" + i] += r["i" + i];
      if (r["position" + i] !== null) {
        g["positionSum" + i] += r["position" + i] * r["i" + i];
        g["positionWeight" + i] += r["i" + i];
      }
    }
  }
  const positionGroups = Object.entries(groups).map(([device, g]) => ({
    device,
    position0: g.positionWeight0 ? g.positionSum0 / g.positionWeight0 : null,
    position1: g.positionWeight1 ? g.positionSum1 / g.positionWeight1 : null,
    positionCoverage0: g.impressions0
      ? g.positionWeight0 / g.impressions0
      : null,
    positionCoverage1: g.impressions1
      ? g.positionWeight1 / g.impressions1
      : null,
  }));
  const positionBuckets = [];
  for (const [label, min, max] of [
    ["1–3", 1, 3],
    ["4–10", 3, 10],
    ["11–20", 10, 20],
    ["21+", 20, Infinity],
  ]) {
    const bucket = {
      label,
      impressions0: 0,
      impressions1: 0,
      clicks0: 0,
      clicks1: 0,
    };
    for (const r of rows)
      for (const i of [0, 1]) {
        const pos = r["position" + i];
        if (
          pos !== null &&
          (min === 1 ? pos >= min : pos > min) &&
          pos <= max
        ) {
          bucket["impressions" + i] += r["i" + i];
          bucket["clicks" + i] += r["c" + i];
        }
      }
    positionBuckets.push(bucket);
  }
  return {
    scope: confirmedComplete
      ? "confirmed export union"
      : "matched positive-impression segments only",
    before: t0,
    after: t1,
    exportBefore: all0,
    exportAfter: all1,
    coverageBefore: coverage(t0, all0, propertyBefore),
    coverageAfter: coverage(t1, all1, propertyAfter),
    unmatchedBefore: a.map.size - matched.length,
    unmatchedAfter: b.map.size - matched.length,
    mix: sum("mix"),
    within: sum("within"),
    entrant: sum("entrant"),
    exit: sum("exit"),
    residual: t1.ctr - t0.ctr - sum("contribution"),
    positionGroups,
    positionBuckets,
    rows: rows.sort(
      (x, y) => Math.abs(y.contribution) - Math.abs(x.contribution),
    ),
  };
}
