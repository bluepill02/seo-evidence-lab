import "./style.css";
export const metadata = {
  ...(process.env.SITE_URL
    ? { alternates: { canonical: new URL("/", process.env.SITE_URL).href } }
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
          <a href="/">
            SEO<span> Evidence Lab</span>
          </a>
          <nav>
            <a href="/#ctr">CTR analysis</a>
            <a href="/#regression">Regression</a>
            <a href="/#lab">Indexing lab</a>
            <a href="https://github.com/bluepill02/seo-evidence-lab">GitHub</a>
          </nav>
        </header>
        {children}
        <footer>SEO Evidence Lab · Open source · No account required</footer>
      </body>
    </html>
  );
}
