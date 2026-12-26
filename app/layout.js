import "./style.css";
import Link from "next/link";
import { siteRoot } from "../lib/site-url.mjs";
export const metadata = {
  ...(process.env.SITE_URL
    ? { alternates: { canonical: siteRoot().href } }
    : {}),
  title: "SEO Evidence Lab | Search Console diagnostics",
  description:
    "Decompose CTR changes and compare SEO deployment evidence with free, privacy-first tools.",
};
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>
        <header>
          <Link href="/">
            SEO<span> Evidence Lab</span>
          </Link>
          <nav>
            <a href="#ctr">CTR analysis</a>
            <a href="#regression">Regression</a>
            <a href="#lab">Indexing lab</a>
            <a href="https://github.com/bluepill02/seo-evidence-lab">GitHub</a>
          </nav>
        </header>
        {children}
        <footer>SEO Evidence Lab · Open source · No account required</footer>
      </body>
    </html>
  );
}
