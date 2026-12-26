import Tools from "./tools";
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
          segments. Both components sum to the total CTR change. Segment by
          query, page or position bucket consistently. This is descriptive, not
          causal: ranking, snippets, devices and SERP features can influence
          within-segment CTR. New or disappearing segments require separate
          analysis.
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
