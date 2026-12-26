"use client";
import { useState } from "react";
import Papa from "papaparse";
import { decompose } from "../lib/ctr.mjs";
const sample =
  "segment,i0,c0,i1,c1\nBrand,8000,800,8000,800\nDiscovery,2000,40,12000,240";
const beforeSample =
  '<html><head><title>Product</title><meta name="robots" content="index,follow"><link rel="canonical" href="https://example.com/product"></head><body><h1>Product</h1></body></html>';
function inspect(html) {
  const d = new DOMParser().parseFromString(html, "text/html");
  return {
    title: d.title,
    canonical: [...d.querySelectorAll('link[rel="canonical"]')]
      .map((x) => x.getAttribute("href"))
      .join(" | "),
    robots: [
      ...d.querySelectorAll('meta[name="robots"],meta[name="googlebot"]'),
    ]
      .map((x) => x.name + ": " + x.content)
      .join(" | "),
    description: d.querySelector('meta[name="description"]')?.content || "",
    headings: [...d.querySelectorAll("h1")]
      .map((x) => x.textContent)
      .join(" | "),
    body: d.body.textContent.trim().replace(/\s+/g, " ").slice(0, 2000),
  };
}
export default function Tools() {
  const [csv, S] = useState(sample),
    [result, R] = useState(null),
    [error, E] = useState(""),
    [before, B] = useState(beforeSample),
    [after, A] = useState(
      beforeSample.replace("index,follow", "noindex,follow"),
    ),
    [diff, D] = useState(null);
  function run() {
    try {
      const parsed = Papa.parse(csv, {
        header: true,
        skipEmptyLines: "greedy",
      });
      if (parsed.errors.length) throw new Error(parsed.errors[0].message);
      const rows = parsed.data.map((row) => {
        const counts = Object.fromEntries(
          ["i0", "c0", "i1", "c1"].map((key) => [
            key,
            row[key]?.trim() ? Number(row[key]) : NaN,
          ]),
        );
        return { segment: row.segment, ...counts };
      });
      R(decompose(rows));
      E("");
    } catch (error) {
      E(error.message);
      R(null);
    }
  }
  const pct = (n) => (n * 100).toFixed(2);
  return (
    <>
      <section id="ctr">
        <h2>Search Console CTR mix shift calculator</h2>
        <p>
          Why did CTR drop despite increasing impressions? Compare two periods
          using matched segments. The example below is synthetic.
        </p>
        <label>CSV: segment, i0, c0, i1, c1</label>
        <p className="muted">
          i = impressions, c = clicks; 0 = earlier, 1 = later. Join your two
          exports by the same segment first.
        </p>
        <input
          aria-label="Upload CSV"
          type="file"
          accept=".csv,text/csv"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) {
              S(await f.text());
              R(null);
            }
          }}
        />
        <textarea
          aria-label="CSV data"
          value={csv}
          onChange={(e) => {
            S(e.target.value);
            R(null);
          }}
        />
        <button onClick={run}>Calculate decomposition</button>{" "}
        <button
          onClick={() => {
            S(sample);
            R(null);
            E("");
          }}
        >
          Load example
        </button>
        {error && <p role="alert">{error}</p>}
        {result && (
          <div aria-live="polite" className="grid">
            {[
              ["Earlier CTR", pct(result.before) + "%"],
              ["Later CTR", pct(result.after) + "%"],
              ["Impression mix", pct(result.mix) + " pp"],
              ["Within-segment CTR", pct(result.within) + " pp"],
              ["Total change", pct(result.after - result.before) + " pp"],
              [
                "Impressions",
                result.impressionsBefore + " → " + result.impressionsAfter,
              ],
            ].map(([k, v]) => (
              <div className="metric" key={k}>
                {k}
                <strong>{v}</strong>
              </div>
            ))}
          </div>
        )}
      </section>
      <section id="regression">
        <h2>Next.js SEO regression snapshot test</h2>
        <p>
          Paste before and after HTML from source or rendered DOM. Compare the
          same capture method for both deployments.
        </p>
        <div className="grid">
          <label>
            Before HTML
            <textarea
              value={before}
              onChange={(e) => {
                B(e.target.value);
                D(null);
              }}
            />
          </label>
          <label>
            After HTML
            <textarea
              value={after}
              onChange={(e) => {
                A(e.target.value);
                D(null);
              }}
            />
          </label>
        </div>
        <button onClick={() => D([inspect(before), inspect(after)])}>
          Compare snapshots
        </button>
        {diff && (
          <div aria-live="polite">
            {Object.keys(diff[0]).map((k) => (
              <details key={k} open={diff[0][k] !== diff[1][k]}>
                <summary>
                  {k}: {diff[0][k] === diff[1][k] ? "unchanged" : "changed"}
                </summary>
                <pre>{"Before: " + diff[0][k] + "\nAfter: " + diff[1][k]}</pre>
              </details>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
