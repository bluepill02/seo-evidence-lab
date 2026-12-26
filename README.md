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
