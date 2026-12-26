"use client";
import { useState } from "react";
import { compareExports } from "../lib/gsc.mjs";
import { downloadReport } from "../lib/download.mjs";
const sample0 =
  "Top queries,Clicks,Impressions,Position\nBrand,800,8000,2\nDiscovery,40,2000,12\nRetired,10,100,8";
const sample1 =
  "Top queries,Clicks,Impressions,Position\nBrand,800,8000,2\nDiscovery,240,12000,12\nNew,5,500,18";
const percent = (n) => (n === null ? "Unknown" : (n * 100).toFixed(2) + "%");
const pp = (n) => (n * 100).toFixed(3) + " pp";
export default function AdvancedCtr() {
  const [before, B] = useState(sample0),
    [after, A] = useState(sample1),
    [dimension, D] = useState("query"),
    [complete, C] = useState(false),
    [p0, P0] = useState(""),
    [p1, P1] = useState(""),
    [period0, T0] = useState(""),
    [period1, T1] = useState(""),
    [filters, F] = useState(""),
    [result, R] = useState(null),
    [error, E] = useState("");
  const change = (setter) => (e) => {
    setter(e.target.value);
    R(null);
    E("");
  };
  const file = (setter) => async (e) => {
    if (e.target.files?.[0]) {
      setter(await e.target.files[0].text());
      R(null);
      E("");
    }
  };
  const run = () => {
    try {
      R(
        compareExports(before, after, {
          dimension,
          confirmedComplete: complete,
          propertyBefore: p0 === "" ? null : Number(p0),
          propertyAfter: p1 === "" ? null : Number(p1),
        }),
      );
      E("");
    } catch (e) {
      R(null);
      E(e.message);
    }
  };
  return (
    <section id="advanced-ctr">
      <h2>Two-period Search Console investigation</h2>
      <p>
        Upload matching, non-overlapping Search Console CSV exports. Keep
        dimensions, filters, search type and aggregation identical. Examples are
        synthetic. Missing rows are not assumed to be zero unless you confirm
        completeness.
      </p>
      <label>
        Dimension{" "}
        <select value={dimension} onChange={change(D)}>
          {["query", "page", "device", "segment"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <div className="grid">
        <div>
          <label>
            Earlier export{" "}
            <input type="file" accept=".csv,text/csv" onChange={file(B)} />
            <textarea
              aria-label="Earlier CSV"
              value={before}
              onChange={change(B)}
            />
          </label>
          <label>
            Earlier dates{" "}
            <input
              value={period0}
              onChange={change(T0)}
              placeholder="YYYY-MM-DD to YYYY-MM-DD"
            />
          </label>
          <label>
            Earlier property impressions (optional){" "}
            <input type="number" min="1" value={p0} onChange={change(P0)} />
          </label>
        </div>
        <div>
          <label>
            Later export{" "}
            <input type="file" accept=".csv,text/csv" onChange={file(A)} />
            <textarea
              aria-label="Later CSV"
              value={after}
              onChange={change(A)}
            />
          </label>
          <label>
            Later dates{" "}
            <input
              value={period1}
              onChange={change(T1)}
              placeholder="YYYY-MM-DD to YYYY-MM-DD"
            />
          </label>
          <label>
            Later property impressions (optional){" "}
            <input type="number" min="1" value={p1} onChange={change(P1)} />
          </label>
        </div>
      </div>
      <label>
        Search type / scope / filters{" "}
        <input
          value={filters}
          onChange={change(F)}
          placeholder="Web, all devices, same property"
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={complete}
          onChange={(e) => {
            C(e.target.checked);
            R(null);
          }}
        />{" "}
        I confirm absent segments are genuinely zero, not omitted or truncated.
      </label>
      <button onClick={run}>Analyze exports</button>
      {error && <p role="alert">{error}</p>}
      {result && (
        <div aria-live="polite">
          <p>
            <strong>Scope:</strong> {result.scope}. Export totals:{" "}
            {result.exportBefore.impressions} → {result.exportAfter.impressions}{" "}
            impressions; CTR {percent(result.exportBefore.ctr)} →{" "}
            {percent(result.exportAfter.ctr)}. Unmatched/zero segments:{" "}
            {result.unmatchedBefore} earlier, {result.unmatchedAfter} later.
          </p>
          <div className="grid">
            {[
              [
                "Analyzed CTR",
                percent(result.before.ctr) + " → " + percent(result.after.ctr),
              ],
              ["Mix", pp(result.mix)],
              ["Within", pp(result.within)],
              ["Entrants", pp(result.entrant)],
              ["Exits", pp(result.exit)],
              ["Total", pp(result.after.ctr - result.before.ctr)],
              ["Reconciliation residual", pp(result.residual)],
            ].map(([k, v]) => (
              <div className="metric" key={k}>
                {k}
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          <p>
            Analyzed share of export:{" "}
            {percent(result.coverageBefore.analyzedShare)} →{" "}
            {percent(result.coverageAfter.analyzedShare)}. Export share of
            comparable property impressions:{" "}
            {percent(result.coverageBefore.propertyShare)} →{" "}
            {percent(result.coverageAfter.propertyShare)}. Unknown coverage is
            not proof of completeness; query privacy and export limits can omit
            rows.
          </p>
          <h3>Largest segment contributions</h3>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "Segment",
                    "Device",
                    "Impressions",
                    "Clicks",
                    "Mix",
                    "Within",
                    "Entrant / exit",
                    "Net",
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.rows.slice(0, 100).map((r) => (
                  <tr key={JSON.stringify([r.segment, r.device])}>
                    <td>{r.segment}</td>
                    <td>{r.device || "—"}</td>
                    <td>
                      {r.i0} → {r.i1}
                    </td>
                    <td>
                      {r.c0} → {r.c1}
                    </td>
                    <td>{pp(r.mix)}</td>
                    <td>{pp(r.within)}</td>
                    <td>{pp(r.entrant + r.exit)}</td>
                    <td>{pp(r.contribution)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>Showing up to 100 rows; report includes all.</p>
          <h3>Position and device context (observational)</h3>
          {result.positionGroups.map((g) => (
            <p key={g.device}>
              {g.device}: {g.position0?.toFixed(2) ?? "unknown"} →{" "}
              {g.position1?.toFixed(2) ?? "unknown"} (position coverage{" "}
              {percent(g.positionCoverage0)} → {percent(g.positionCoverage1)})
            </p>
          ))}
          <h4>
            Position buckets (row-average position, not individual impressions)
          </h4>
          {result.positionBuckets.map((g) => (
            <p key={g.label}>
              {g.label}: {g.impressions0} → {g.impressions1} impressions; CTR{" "}
              {percent(g.impressions0 ? g.clicks0 / g.impressions0 : null)} →{" "}
              {percent(g.impressions1 ? g.clicks1 / g.impressions1 : null)}
            </p>
          ))}
          <p>
            Position is impression-weighted over rows with position data.
            Average position, changes in query mix and devices do not establish
            a causal ranking effect.
          </p>
          <button
            onClick={() =>
              downloadReport("ctr-evidence.json", {
                schemaVersion: 1,
                dates: [period0, period1],
                filters,
                dimension,
                confirmedComplete: complete,
                inputs: {
                  before,
                  after,
                  propertyBefore: p0,
                  propertyAfter: p1,
                },
                result,
              })
            }
          >
            Download CTR evidence
          </button>
        </div>
      )}
    </section>
  );
}
