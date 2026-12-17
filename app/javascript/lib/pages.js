// The app's own admin pages, keyed by the component name Inertia Rails renders:
// "controller_path/action", e.g. Madmin::ReportsController#index → "madmin/reports/index".
// Accepts a plain map ({ "madmin/reports/index": Reports }), Vite's
// import.meta.glob("./pages/madmin/**/*.jsx", { eager: true }), or an esbuild-rails glob
// (import pages from "./pages/madmin/**/*.jsx", entries of { filename, module }).
// A file path becomes its name by dropping everything up to "pages/" and the extension.
// @return [Object] component name => page component
export function pageMap(pages) {
  const entries = Array.isArray(pages)
    ? pages.map(({ filename, module }) => [filename, module])
    : Object.entries(pages)
  return Object.fromEntries(entries.map(([key, value]) => [
    key.replace(/^\.?\/?/, "").replace(/^(.*\/)?pages\//, "").replace(/\.[jt]sx?$/, ""),
    value?.default ?? value,
  ]))
}
