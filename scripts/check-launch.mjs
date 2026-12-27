import { createServer } from "vite";
import { launchIssues, verifyPublication } from "./publication.mjs";

const vite = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: "custom", mode: "production",
});
const [{ company, isLive }, { seoConfig }] = await Promise.all([
  vite.ssrLoadModule("/src/config/company.ts"),
  vite.ssrLoadModule("/src/config/seo.ts"),
]).finally(() => vite.close());

const {siteUrl} = seoConfig;
const checkArtifact = process.argv.includes("--artifact");
const issues = launchIssues(company, siteUrl);
if (!isLive) issues.push("정식 운영 모드");
console.log(isLive ? "정식 운영" : "검토용 시안", siteUrl);
if (issues.length) {
  console.log("정식 운영 전에 확인할 항목", issues.join(", "));
  if (isLive || !checkArtifact) process.exitCode = 1;
}
if (!Object.values(seoConfig.verification).some(Boolean))
  console.info("검색 도구 메타 인증값 미등록. 다른 인증 방식은 해당 서비스에서 확인하세요.");
if (checkArtifact && !process.exitCode) {
  const pages = verifyPublication("dist/public", {company, isLive, siteUrl});
  console.log("PASS deployment gate", isLive ? company.delivery : "preview", pages, "HTML files");
}
