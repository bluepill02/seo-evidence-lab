# Editorial publication: baseline investigation (December 13, 2026)

**Evidence status: documented baseline, not a before/after outcome.** An anonymized
editorial-site investigation uses the owner's dated December 13 audit report and
crawl inventory. Source artifacts are private; these summarized figures are
reported observations from that audit, not a new live crawl.

- Web Search, November 14–December 11: 6 clicks / 772 impressions (0.78% recalculated CTR);
  reported average position 16.9.
- One article accounted for 463 impressions and one click (0.22% CTR, approximately
  60% of impressions). Investigate search intent and snippet relevance rather than
  infer a ranking loss.
- 35 public HTML pages crawled, 34 sitemap URLs; reported no site-wide
  status/robots/canonical/redirect blocker in sampled URLs.
- The indexing report had 22 indexed and five discovered-not-indexed URLs,
  with a different report date/population from the sitemap. Do not subtract one
  population from the other to infer additional exclusions.
- Hypothesis: improve the high-impression article's first answer and contextual
  linking. Verify a documented change with equivalent non-overlapping exports,
  segment coverage and post-change URL Inspection. No fix or traffic gain is claimed.

The older report covers an overlapping period and cannot supply a valid temporal
comparison. No complete paired Search Console exports or post-change observations
were available. Do not attribute the reported CTR decline to mix or rankings without
those inputs.

## Reproducible synthetic example

Use fixtures/earlier.csv and fixtures/later.csv. They are invented training data,
not the editorial site's metrics. With completeness unchecked, the calculator
restricts analysis to Brand and Discovery: CTR 8.40% → 5.20%, mix −3.20 pp,
within-segment 0.00 pp. Confirm completeness to see the additional New and Retired
contributions and the reconciliation residual. The automated tests independently
check both cases. The controlled HTTP test in CI captures and checks actual
browser and response evidence, but is not an observation of Google indexing.
