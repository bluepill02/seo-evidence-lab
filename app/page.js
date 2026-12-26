import Tools from "./tools";
import AdvancedCtr from "./advanced-ctr";
import AdvancedRegression from "./advanced-regression";
export default function Home() {
  return (
    <main>
      <section className="hero">
        <small>OPEN SOURCE / TECHNICAL SEO</small>
        <h1>
          Find the cause.
          <br />
          Prove the fix.
        </h1>
        <p>
          Diagnose search performance changes with transparent calculations and
          reproducible evidence, not generic SEO scores.
        </p>
        <a href="#ctr">Start a CTR investigation ↓</a>
      </section>
      <Tools />
      <AdvancedCtr />
      <AdvancedRegression />
      <section id="case-study">
        <h2>Case study: editorial publication baseline</h2>
        <p>
          Documented December 13, 2026 audit, anonymized; not a verified fix or
          traffic gain.
        </p>
        <p>
          November 14–December 11: 772 impressions and 6 clicks (0.78% CTR). A
          single article accounted for 463 impressions and one click (0.22%
          CTR). The crawl covered 35 public HTML pages and found no site-wide
          blocker among tested URLs.
        </p>
        <p>
          Hypothesis: improve the leading article’s answer and contextual links.
          Verify with equivalent, non-overlapping Search Console exports and URL
          Inspection. The historic periods overlap, so this baseline does not
          establish a causal explanation or post-fix improvement.
        </p>
        <a href="https://github.com/bluepill02/seo-evidence-lab/blob/main/docs/case-study.md">
          Read evidence and limitations
        </a>
      </section>
      <section id="lab">
        <h2>Indexing evidence lab</h2>
        <p>
          Illustrative synthetic cases — not observed Google indexing outcomes.
        </p>
        {[
          [
            "Blocked noindex",
            "robots.txt disallows crawling while the page contains noindex.",
            "Allow crawling so the crawler can read noindex. Verify using URL Inspection after recrawl.",
          ],
          [
            "Canonical conflict",
            "A unique product page points its canonical to an unrelated category.",
            "Use a self-referencing canonical and consistent internal links. Check Google-selected canonical.",
          ],
          [
            "JavaScript content",
            "Initial HTML contains an empty product container.",
            "Server-render essential content; compare initial response with rendered DOM.",
          ],
          [
            "Accidental noindex",
            "A production deployment inherits staging metadata.",
            "Remove noindex and add a production regression assertion.",
          ],
        ].map(([title, before, after]) => (
          <details key={title}>
            <summary>{title}</summary>
            <p>
              <b>Before:</b> {before}
            </p>
            <p>
              <b>Fix and verification:</b> {after}
            </p>
          </details>
        ))}
      </section>
      <section>
        <h2>Methodology and limitations</h2>
        <p>
          CTR is clicks divided by impressions. The symmetric decomposition
          separates changing impression shares from changing CTR within matched
          segments. For matched segments both components sum to the total CTR
          change; the two-export tool additionally accounts for confirmed
          entrants and exits. Segment by query, page or position bucket
          consistently. This is descriptive, not causal: ranking, snippets,
          devices and SERP features can influence within-segment CTR. New or
          disappearing segments require separate analysis.
        </p>
        <p>
          HTML comparison is based on supplied snapshots, not a live crawl or a
          guarantee of indexability.
        </p>
        <a href="https://developers.google.com/search/docs/crawling-indexing/overview">
          Google crawling and indexing documentation
        </a>
      </section>
    </main>
  );
}
