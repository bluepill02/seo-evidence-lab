# seo-evidence-lab
Free Search Console diagnostics, SEO regression testing and reproducible indexing experiments.


## Reproduce locally

Use Node.js 22 (the CI version). Install the locked dependencies and run the verification suite:

```sh
npm ci
npm audit --audit-level=moderate
npm run format:check
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The browser smoke tests exercise the production server, the synthetic CTR calculation,
validation/reset behavior, and the HTML snapshot comparison. The synthetic example
must return 8.40% → 5.20% CTR, with -3.20 percentage points attributed to mix shift.

The Next.js 15 dependency currently requires a scoped PostCSS override to 8.5.35
to address the advisories identified by npm audit (including
[GHSA-6g55-p6wh-862q](https://github.com/advisories/GHSA-6g55-p6wh-862q)).
The lockfile fixes the resolved dependency tree; remove the override only after
a compatible Next.js update resolves the audit findings.

## P1 evidence workflows

- Two-export CSV analysis: select query, page, device or segment (English exported column labels). Optional Device column must be present in both files; Position is optional. Use equivalent date ranges, filters and aggregation. `fixtures/earlier.csv` and `fixtures/later.csv` are synthetic.
- By default missing segments are unknown: calculate only matched positive-impression rows and show their share of exported impressions. Confirm completeness only if absent rows are known zero. Full-union weights use total impressions each period; matched rows contribute symmetric mix and within terms, entrants contribute later click/impression-total and exits subtract earlier click/impression-total. All contributions reconcile to the analyzed CTR delta. Optional property impressions measure comparable export coverage; mismatched aggregation may invalidate that comparison. Search Console query privacy, row limits and aggregation can omit data. Position is impression-weighted among rows with positions, not a causal ranking model.
- Download JSON reports with original supplied data, date/filter notes, counts and all segment contributions. Review/redact before sharing.
- Deployment comparison: run Chromium locally with `npx playwright install chromium`, then `npm run capture -- capture https://YOUR-BASELINE/page before.json` and repeat for candidate. Compare via `npm run capture -- compare before.json after.json [expectations.json]` or upload snapshots in the UI. An optional expectations file contains canonical, indexable, sitemapIncluded and requiredText. Capture only URLs you are authorized to inspect. Snapshots contain raw/rendered HTML; redact sensitive content before sharing. No server fetch endpoint. Capture is a point-in-time Chromium observation, not Googlebot rendering; delayed content may need an adjusted wait. robots rules cover explicit Googlebot and wildcard groups, basic path matching, not full Google processing; sitemap traversal is bounded (20 files, depth 2), missing/failed captures are unknown. Redirects warn rather than automatically fail. Metadata changes require review; essential rendered text and canonical/status/directive/crawlability failures are explicit. No claims of Google indexing.
- Experiments: four deterministic synthetic snapshot pairs in `lib/experiments.mjs`; `e2e/evidence.spec.js` additionally captures a real local HTTP fixture with a redirect, noindex header, blocked robots, missing sitemap URL and raw/rendered content difference, then verifies the corrected version. The CI artifact `diagnostic-evidence` contains actual captures and reports.
- Self-SEO: set SITE_URL to the final public origin before production build. CI uses a reserved example origin only for self-audit assertions. Unconfigured production deliberately omits the canonical and sitemap URLs rather than inventing a host. Local e2e requires building with `SITE_URL=https://seo-evidence-lab.example npm run build`.

## Case study

See `docs/case-study.md` for a dated anonymized real-world baseline and a synthetic reproducible CTR experiment. The baseline is not a verified intervention outcome.

## GitHub Pages

The project deployment is https://bluepill02.github.io/seo-evidence-lab/ once Pages is enabled. Set Settings → Pages → Source to **GitHub Actions**. The Pages workflow validates the exact exported files at the repository subpath, then publishes only from main. To reproduce locally:

```sh
npm ci
PAGES_EXPORT=1 SITE_URL=https://bluepill02.github.io/seo-evidence-lab/ npm run build
npx playwright install chromium
PAGES_TEST=1 npm run test:e2e
```

The normal Next.js server workflow remains supported. All diagnostics are client-side; the capture CLI runs locally, not on the static host. The project sitemap is served at `/seo-evidence-lab/sitemap.xml`. The project also exports a robots.txt at its subpath, but crawlers consult the **origin-root** robots.txt at `https://bluepill02.github.io/robots.txt`; this repository cannot control the origin-root file. Submit the project sitemap directly in Search Console if appropriate.
