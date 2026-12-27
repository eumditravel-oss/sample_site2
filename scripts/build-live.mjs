import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createServer } from "vite";

process.env.VITE_SITE_MODE = "live";
if (!process.env.VITE_SITE_URL) throw Error("VITE_SITE_URL must point to the approved HTTPS origin");
function run(...args) {
  const job = spawnSync(process.execPath, args, { stdio: "inherit", env: process.env });
  if (job.error || job.status !== 0) throw Error("Release check failed: " + args[0]);
}
// Preflight before touching dist/public. A failed approval check leaves the preview intact.
run("scripts/check-launch.mjs");
run(fileURLToPath(import.meta.resolve("typescript/bin/tsc")), "--noEmit");
run("scripts/verify-source.mjs");
run("--test", "scripts/publication.test.mjs", "ops/inbox.test.mjs");
run(fileURLToPath(new URL("bin/vite.js", import.meta.resolve("vite/package.json"))), "build");
run("scripts/prerender.mjs");
run("scripts/audit-seo.mjs");
run("scripts/check-launch.mjs", "--artifact");
run("scripts/verify-site.mjs", "--quick");
const vite = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false },
  appType: "custom",
  mode: "production",
  optimizeDeps: { noDiscovery: true, include: [] },
});
const { company } = await vite.ssrLoadModule("/src/config/company.ts").finally(() => vite.close());
const config = {
  site: "sample_site2",
  build: "live",
  origin: new URL(process.env.VITE_SITE_URL).origin,
  mode: company.delivery,
  days: company.inboxDays,
  policy: company.policyEffectiveDate,
};
writeFileSync("dist/inquiry.json", JSON.stringify(config, null, 2) + "\n");
console.log("PASS live build. Serve dist/public only. Check the actual receiver before opening.");
