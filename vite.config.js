import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: { sourcemap: false },
  // Only for `npm run dev`: /api runs on Vercel, so the local dev server borrows
  // the live endpoint to show real GitHub numbers. Production builds are not affected.
  server: { proxy: { "/api": { target: "https://tobolovska.no", changeOrigin: true } } },
});
