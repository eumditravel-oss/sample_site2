import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vite";

import { publishedProfile } from "./scripts/profile.mjs";
import sample from "./ops/profile.sample.json";

const mode = process.env.VITE_SITE_MODE || "preview";
const approved = publishedProfile({
  mode, site: "sample_site2", sample, project: import.meta.dirname,
  url: process.env.VITE_SITE_URL, file: process.env.SITE_PROFILE_FILE,
  pages: process.env.PAGES_REVIEW === "1",
});

export default defineConfig({
  define: {
    __DELIVERY_MODE__: JSON.stringify(mode),
    __PUBLIC_PROFILE__: JSON.stringify(approved),
  },
  base: process.env.VITE_SITE_URL
    ? new URL(process.env.VITE_SITE_URL).pathname.replace(/\/+$/, "") + "/"
    : process.env.GITHUB_ACTIONS === "true"
      ? "/sample_site2/"
      : "/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  envDir: path.resolve(import.meta.dirname),
  root: path.resolve(import.meta.dirname, "client"),
  publicDir: path.resolve(import.meta.dirname, "client", "public"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist", "public"),
    emptyOutDir: true,
  },
  server: {
    host: true,
    allowedHosts: ["localhost", "127.0.0.1"],
    fs: { strict: true, deny: ["**/.*"] },
  },
});
