export default function sitemap() {
  const base = process.env.SITE_URL;
  return base ? [{ url: new URL("/", base).href }] : [];
}
