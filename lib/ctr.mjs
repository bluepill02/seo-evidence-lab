export function decompose(rows) {
  if (!rows.length) throw Error("No data rows");
  const seen = new Set();
  for (const r of rows) {
    const key = String(r.segment ?? "").trim();
    if (!key || seen.has(key)) throw Error("Use unique segment names");
    seen.add(key);
    for (const k of ["i0", "c0", "i1", "c1"])
      if (!Number.isSafeInteger(r[k]) || r[k] < 0)
        throw Error("Invalid counts");
    if (r.i0 <= 0 || r.i1 <= 0 || r.c0 > r.i0 || r.c1 > r.i1)
      throw Error(
        "Each matched segment needs positive impressions and valid clicks in both periods",
      );
  }
  const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
  const a = sum("i0"),
    b = sum("i1");
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b))
    throw Error("Invalid period totals");
  let mix = 0,
    within = 0;
  for (const r of rows) {
    const w0 = r.i0 / a,
      w1 = r.i1 / b,
      p0 = r.c0 / r.i0,
      p1 = r.c1 / r.i1;
    mix += ((w1 - w0) * (p0 + p1)) / 2;
    within += ((p1 - p0) * (w0 + w1)) / 2;
  }
  return {
    before: sum("c0") / a,
    after: sum("c1") / b,
    mix,
    within,
    impressionsBefore: a,
    impressionsAfter: b,
  };
}
