import { siteRoot } from "../lib/site-url.mjs";
export const dynamic = "force-static";
export default function sitemap() {
  const base = siteRoot();
  return base ? [{ url: base.href }] : [];
}
