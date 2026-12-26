"use client";
import { useState } from "react";
import { compareSnapshots } from "../lib/regression.mjs";
import { downloadReport } from "../lib/download.mjs";
import { experiments } from "../lib/experiments.mjs";
export default function AdvancedRegression() {
  const [before, B] = useState(""),
    [after, A] = useState(""),
    [required, T] = useState(""),
    [canonical, C] = useState(""),
    [indexable, I] = useState(true),
    [report, R] = useState(null),
    [error, E] = useState("");
  const set = (s) => (e) => {
    s(e.target.value);
    R(null);
    E("");
  };
  const load = async (s, e) => {
    if (e.target.files?.[0]) {
      s(await e.target.files[0].text());
      R(null);
      E("");
    }
  };
  const run = () => {
    try {
      const b = JSON.parse(before),
        a = JSON.parse(after),
        expectations = {
          requiredText: required,
          canonical: canonical || undefined,
          indexable,
        };
      R({
        before: b,
        after: a,
        expectations,
        ...compareSnapshots(b, a, expectations),
      });
      E("");
    } catch (e) {
      E(e.message);
      R(null);
    }
  };
  return (
    <section id="advanced-regression">
      <h2>Deployment assertion report</h2>
      <p>
        Capture HTTP and browser snapshots locally with the documented
        Playwright CLI. Upload both JSON snapshots here; no server-side URL
        fetching. Synthetic experiments below illustrate the same assertion
        engine.
      </p>
      <div className="grid">
        <label>
          Baseline snapshot JSON
          <input type="file" accept=".json" onChange={(e) => load(B, e)} />
          <textarea value={before} onChange={set(B)} />
        </label>
        <label>
          Candidate snapshot JSON
          <input type="file" accept=".json" onChange={(e) => load(A, e)} />
          <textarea value={after} onChange={set(A)} />
        </label>
      </div>
      <label>
        Expected canonical (defaults to candidate final URL)
        <input value={canonical} onChange={set(C)} />
      </label>
      <label>
        Essential visible text
        <input value={required} onChange={set(T)} />
      </label>
      <label>
        <input
          type="checkbox"
          checked={indexable}
          onChange={(e) => {
            I(e.target.checked);
            R(null);
          }}
        />{" "}
        Expected indexable
      </label>
      <button onClick={run}>Evaluate deployment</button>
      {error && <p role="alert">{error}</p>}
      {report && (
        <div>
          <h3>Verdict: {report.verdict}</h3>
          {report.checks.map((c) => (
            <details key={c.id}>
              <summary>
                {c.severity} — {c.id}
              </summary>
              <pre>{JSON.stringify(c, null, 2)}</pre>
            </details>
          ))}
          <p>
            {report.changes.length} changed evidence fields.{" "}
            {report.limitations}
          </p>
          <button
            onClick={() => downloadReport("regression-evidence.json", report)}
          >
            Download regression report
          </button>
        </div>
      )}
      <h3>Controlled indexing experiments</h3>
      {experiments.map((x) => (
        <details key={x.id}>
          <summary>{x.name}</summary>
          <p>{x.explanation}</p>
          <p>
            Expected Google outcome: not observed. Test only technical behavior.
          </p>
          <button
            onClick={() => {
              B(JSON.stringify(x.before, null, 2));
              A(JSON.stringify(x.after, null, 2));
              T(x.expectations.requiredText);
              C(x.expectations.canonical);
              I(x.expectations.indexable);
              R(null);
              E("");
            }}
          >
            Load {x.name} fix
          </button>
        </details>
      ))}
    </section>
  );
}
