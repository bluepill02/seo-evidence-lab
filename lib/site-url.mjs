// SITE_URL is the complete public site root, including any project subpath.
export function siteRoot(value = process.env.SITE_URL) {
  if (!value) return null;
  const root = new URL(value);
  if (!["http:", "https:"].includes(root.protocol) || root.search || root.hash)
    throw Error("SITE_URL must be an HTTP(S) site root");
  root.pathname = root.pathname.replace(/\/*$/, "/");
  return root;
}
