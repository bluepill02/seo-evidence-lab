const pages = process.env.PAGES_EXPORT === "1";
const basePath = pages ? "/seo-evidence-lab" : "";

/** @type {import('next').NextConfig} */
const config = {
  ...(pages ? { output: "export", basePath, trailingSlash: true } : {}),
};
export default config;
