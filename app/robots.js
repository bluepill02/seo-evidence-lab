import { siteRoot } from "../lib/site-url.mjs";
export const dynamic = "force-static";
export default function robots() {
  const base = siteRoot();
  return {
    rules: { userAgent: "*", allow: "/" },
    ...(base ? { sitemap: new URL("sitemap.xml", base).href } : {}),
  };
}
