import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { createServer } from "vite";

const folder = path.resolve("dist/public");
const read = name => fs.readFileSync(path.join(folder, name), "utf8");
const exists = name => fs.existsSync(path.join(folder, name));
assert.ok(exists("index.html"), "Build the site before running the audit.");
const vite = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: "custom",
  mode: "production",
});
const [seo, { company }] = await Promise.all([
  vite.ssrLoadModule("/src/config/seo.ts"),
  vite.ssrLoadModule("/src/config/company.ts"),
]).finally(() => vite.close());
const { seoPages, seoAliases, indexableRoutes, seoForPath, siteUrl, seoConfig } = seo;
const published = new URL(siteUrl);
const routes = Object.keys({ ...seoPages, ...seoAliases });
const defined = Array.from(
  fs.readFileSync("client/src/App.tsx", "utf8").matchAll(/<Route path="([^"]+)"/g),
  m => m[1]
).filter(p => p !== "/404");
assert.deepEqual(defined.sort(), [...routes].sort(), "App routes and generated static routes must agree");
const home = read("index.html");
const base = home.match(/<script type="module"[^>]*src="([^"]*\/)assets\/[^"]+"/)?.[1];
assert.ok(base && base.startsWith("/"), "Missing build base");
assert.ok(
  base === published.pathname || (base === "/" && process.env.GITHUB_ACTIONS !== "true"),
  "Build path differs from published base"
);
const relativeToBuild = value => {
  const url = new URL(value, "https://build.invalid");
  const prefix = url.host === "build.invalid" ? base : published.pathname;
  assert.ok(
    url.host === "build.invalid" || url.origin === published.origin,
    "Unexpected external resource " + value
  );
  assert.ok(url.pathname.startsWith(prefix), "Path outside project " + value);
  return url.pathname.slice(prefix.length);
};
const escape = s =>
  s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const pages = new Map(),
  titles = new Set(),
  descriptions = new Set(),
  linked = new Set();
let links = 0,
  images = 0;
for (const route of routes) {
  const expected = seoForPath(route);
  const page = (route === "/" ? "" : route.slice(1) + "/") + "index.html";
  const html = read(page);
  pages.set(page, html);
  const head = html.split("</head>")[0];
  const match = (re, value) =>
    assert.deepEqual(
      Array.from(head.matchAll(re), item => item[1]),
      [value],
      route + " " + re
    );
  match(/<title>([^<]*)<\/title>/g, escape(expected.pageTitle));
  match(/<meta name="description" content="([^"]*)"/g, escape(expected.description));
  match(/<meta name="robots" content="([^"]*)"/g, expected.robots);
  match(/<link rel="canonical" href="([^"]+)"/g, expected.url);
  match(/<link rel="alternate" hreflang="ko" href="([^"]+)"/g, expected.url);
  match(/<meta property="og:url" content="([^"]*)"/g, expected.url);
  match(/<meta property="og:title" content="([^"]*)"/g, escape(expected.pageTitle));
  match(/<meta property="og:image" content="([^"]*)"/g, expected.ogImageUrl);
  match(/<meta name="twitter:image" content="([^"]*)"/g, expected.ogImageUrl);
  assert.ok(head.includes('lang="ko"') && !/maximum-scale|user-scalable\s*=\s*no/i.test(head));
  assert.ok(
    head.includes("Content-Security-Policy") && head.includes("form-action 'none'"),
    "Missing static form safeguard"
  );
  assert.ok(html.includes("<main") && html.includes('id="main-content"'), route + " missing main");
  const recovery = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(recovery && html.includes('<template id="static-menu">'), route + " static recovery");
  const recoveryHash = createHash("sha256").update(recovery).digest("base64");
  assert.ok(head.includes("script-src 'self' 'sha256-" + recoveryHash + "';"), route + " recovery policy");
  const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)];
  assert.equal(headings.length, 1, route + " H1 count");
  assert.equal(headings[0][1].replace(/<[^>]*>|\s/g, ""), escape(expected.heading).replace(/\s/g, ""), route);
  assert.ok(
    html.length > 1500 && !/010-0000-0000|서울특별시 ○○구|%BASE_URL%|undefined\/images\//.test(html),
    route
  );
  if (!seoAliases[route]) {
    assert.ok(
      !titles.has(expected.pageTitle) && !descriptions.has(expected.description),
      route + " duplicate metadata"
    );
    titles.add(expected.pageTitle);
    descriptions.add(expected.description);
  }
  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), m => m[1]);
  assert.equal(new Set(ids).size, ids.length, route + " repeated DOM id");
  const data = JSON.parse(
    head.match(/<script id="seo-structured-data" type="application\/ld\+json">([^<]+)<\/script>/)?.[1] ?? "{}"
  );
  assert.equal(data["@context"], "https://schema.org");
  const graph = data["@graph"];
  const get = type => graph.find(node => node["@type"] === type);
  assert.equal(get("WebSite")?.url, siteUrl, route);
  assert.equal(get("WebPage")?.url, expected.url, route);
  assert.equal(get("WebPage")?.description, expected.description, route);
  assert.ok(head.includes('<meta property="og:type" content="' + expected.socialType + '"'), route + " sharing type");
  const organization = get("GeneralContractor") ?? get("Organization");
  assert.equal(
    Boolean(organization),
    company.identityVerified && Boolean(company.legalName),
    "Publish approved identity only"
  );
  if (organization) {
    assert.equal(organization.name, company.name);
    assert.equal(organization.telephone, company.phone);
    assert.equal(organization.email, company.email);
    assert.equal(organization.faxNumber ?? null, company.fax);
    if (company.fax) assert.ok(html.includes(escape(company.fax)), "Visible fax");
    assert.equal(organization.areaServed, company.serviceRegion);
    assert.ok(html.includes(escape(company.serviceRegion)), route+" visible service region");
    assert.ok(!organization.founder && exists(relativeToBuild(organization.logo)));
    assert.equal(organization.address?.streetAddress ?? null, company.address);
  }
  const entity = get("WebPage").mainEntity;
  if (expected.socialType === "article") {
    assert.equal(entity?.["@type"], "Article");
    assert.equal(entity?.publisher?.["@id"], organization?.["@id"]);
  }
  const isGuide = html.includes("guide-answer");
  assert.equal(entity?.["@type"] === "Service", Boolean(organization && isGuide), route + " service markup");
  if (organization && isGuide) {
    assert.equal(entity.provider["@id"], organization["@id"]);
    assert.equal(entity.areaServed, organization.areaServed);
    assert.ok(html.includes(escape(entity.description)), route + " visible service description");
  }
  const trail = get("BreadcrumbList")?.itemListElement;
  if (expected.canonicalPath === "/") assert.equal(trail, undefined);
  else {
    assert.ok(
      trail?.length >= 2 && trail[0].item === siteUrl && trail.at(-1).item === expected.url,
      "Incorrect breadcrumb " + route
    );
    trail.forEach((p, i) => {
      assert.equal(p.position, i + 1);
      assert.ok(exists(relativeToBuild(p.item) + "index.html"));
    });
  }
  for (const [img] of html.matchAll(/<img\b[^>]*>/g)) {
    assert.ok(
      /\salt="/.test(img) && /\swidth=/.test(img) && /\sheight=/.test(img),
      route + " missing image dimensions or alt " + img
    );
    images++;
  }
  for (const [, value] of html.matchAll(/<(?:img|script|link)\s[^>]*?\s?(?:src|href)="([^"]+)"/g)) {
    const file = relativeToBuild(value);
    assert.ok(exists(file), route + " missing " + file);
  }
  for (const [, srcset] of html.matchAll(/\s(?:srcSet|imagesrcset)="([^"]+)"/gi)) {
    for (const entry of srcset.split(","))
      assert.ok(exists(relativeToBuild(entry.trim().split(/\s/)[0])), "Missing srcset variant " + entry);
  }
  for (const [, href] of html.matchAll(/<a\s[^>]*?\bhref="([^"]+)"/g)) {
    if (/^(?:tel:|mailto:)/.test(href)) continue;
    if (href.startsWith("https:") && new URL(href).origin !== published.origin) continue;
    const link = new URL(href, "https://build.invalid" + base + page.replace(/index\.html$/, ""));
    const target = relativeToBuild(link.href);
    const file = target + (target.endsWith("/") || !target ? "index.html" : "");
    assert.ok(exists(file) && fs.statSync(path.join(folder, file)).isFile(), route + " broken link " + href);
    if (link.hash)
      assert.ok(read(file).includes('id="' + link.hash.slice(1) + '"'), route + " missing anchor " + href);
    linked.add(file);
    links++;
  }
}
for (const page of pages.keys())
  if (!seoAliases["/" + page.replace(/\/?index\.html$/, "")])
    assert.ok(linked.has(page), "No internal link to " + page);
for (const key of ["privacy", "terms", "email-policy"]) {
  const html = read(key + "/index.html");
  assert.ok(
    html.includes('name="robots" content="noindex,follow"') && home.includes('href="' + base + key + '/"'),
    "Missing legal link " + key
  );
  if (!company.policiesApproved)
    assert.ok(html.includes("정식 문안과 시행일은 업체 확인 중"), "Unapproved policy shown " + key);
}
const sitemap = read("sitemap.xml");
const actual = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1]);
assert.deepEqual(
  actual,
  indexableRoutes().map(route => seoForPath(route).url)
);
assert.equal(new Set(actual).size, actual.length);
const feed = read("rss.xml"),
  ids = new Set();
const items = Array.from(feed.matchAll(/<item>([\s\S]+?)<\/item>/g), m => m[1]);
const posts = [...pages.values()].filter(html => html.includes('"@type":"Article"') &&
  html.includes('name="robots" content="index,follow,max-image-preview:large'));
assert.equal(items.length, seoConfig.isLive ? posts.length : 0, "Feed mode");
if (seoConfig.isLive) {
  assert.ok(items.length && actual.length > 0 && home.includes('type="application/rss+xml"'), "No public feed");
} else {
  assert.equal(actual.length, 0);
  assert.ok(!home.includes('type="application/rss+xml"'));
  for (const html of pages.values()) assert.ok(html.includes('name="robots" content="noindex,follow"'));
}
// Also verify articles that are deliberately withheld from review feeds.
for (const html of pages.values()) {
  const entity = JSON.parse(html.match(/<script id="seo-structured-data"[^>]*>([^<]+)<\/script>/)[1])["@graph"]
    .find(node => node["@type"] === "WebPage")?.mainEntity;
  if (entity?.["@type"] !== "Article") continue;
  const article = html.match(/<article class="reading"[^>]*>([\s\S]*?)<\/article>/)?.[1];
  assert.ok(article);
  for (const line of entity.articleBody.split("\n")) assert.ok(article.includes(escape(line)), line);
}
for (const item of items) {
  const link = new URL(item.match(/<link>([^<]+)<\/link>/)[1]);
  const guid = item.match(/<guid[^>]*>([^<]+)<\/guid>/)[1];
  const article = read(relativeToBuild(link.href) + "index.html");
  const graph = JSON.parse(article.match(/<script id="seo-structured-data"[^>]*>([^<]+)<\/script>/)[1])["@graph"];
  const page = graph.find(node => node["@type"] === "WebPage");
  assert.ok(!ids.has(guid) && !link.hash && actual.includes(link.href), link.href);
  assert.equal(page.url, link.href);
  assert.equal(page.mainEntity?.["@type"], "Article");
  assert.ok(item.includes("<title>" + escape(page.mainEntity.headline) + "</title>"));
  const rendered = article.match(/<article class="reading"[^>]*>([\s\S]*?)<\/article>/)?.[1];
  assert.ok(rendered, link.href);
  for (const line of page.mainEntity.articleBody.split("\n")) assert.ok(rendered.includes(escape(line)), line);
  assert.equal(graph.find(node => node["@type"] === "BreadcrumbList").itemListElement.length, 3);
  ids.add(guid);
}
assert.equal(read("robots.txt").includes("Sitemap: " + siteUrl + "sitemap.xml"), seoConfig.isLive);
assert.ok(!/^Disallow: +\//im.test(read("robots.txt")));
const error = read("404.html");
assert.ok(
  error.includes("noindex,follow") &&
    !error.includes('rel="canonical"') &&
    !error.includes('type="application/ld+json"')
);
const favicon = fs.readFileSync(path.join(folder, "favicon.png"));
assert.equal(favicon.readUInt32BE(16), 192);
assert.equal(favicon.readUInt32BE(20), 192);
const smallIcon = fs.readFileSync(path.join(folder, "favicon-48.png"));
assert.equal(smallIcon.readUInt32BE(16), 48);
assert.equal(smallIcon.readUInt32BE(20), 48);
assert.ok(home.includes('rel="apple-touch-icon"') && smallIcon.length < 6000);
assert.ok(exists(seoConfig.ogImage));
assert.ok(
  home.includes('as="image" type="image/avif" fetchpriority="high"') && home.includes('type="image/webp"'),
  "Responsive AVIF preload and WebP fallback"
);
const budget = { js: 115000, css: 18000, html: 22000 };
const compressed = { js: 0, css: 0, html: Math.max(...Array.from(pages.values(), doc => gzipSync(doc).length)) };
for (const [, uri] of home.matchAll(/<(?:script|link) [^>]*(?:src|href)="([^"]+\.(?:js|css))"/g)) {
  const file = relativeToBuild(uri);
  const text = read(file);
  const kind = file.split(".").pop();
  compressed[kind] += gzipSync(text).length;
  if (kind === "css")
    for (const [, addr] of text.matchAll(/url\(["']?(\/[^)'"]+)/g))
      assert.ok(exists(relativeToBuild(addr)), "Missing CSS asset " + addr);
}
for (const key of Object.keys(budget))
  assert.ok(compressed[key] > 0 && compressed[key] <= budget[key], key + " gzip budget " + compressed[key]);
console.log(
  "PASS",
  routes.length,
  "pages,",
  links,
  "links,",
  images,
  "images,",
  actual.length,
  "sitemap URLs,",
  items.length,
  "RSS items. Bytes (gzip)",
  compressed
);
