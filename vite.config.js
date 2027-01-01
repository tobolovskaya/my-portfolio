import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { existsSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

// Article pages are generated into articles/ by scripts/build-articles.mjs; each index.html is a page.
function articlePages(dir = "articles") {
  if (!existsSync(dir)) return {};
  const pages = {};
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) Object.assign(pages, articlePages(path));
    else if (entry.name === "index.html") pages[relative(".", path).replace(/[\\/]/g, "_")] = path;
  }
  return pages;
}

export default defineConfig({
  plugins: [react()],
  build: {
    sourcemap: false,
    rollupOptions: { input: { main: "index.html", ...articlePages() } },
  },
  // Only for `npm run dev`: /api runs on Vercel, so the local dev server borrows
  // the live endpoint to show real GitHub numbers. Production builds are not affected.
  server: { proxy: { "/api": { target: "https://tobolovska.no", changeOrigin: true } } },
});
