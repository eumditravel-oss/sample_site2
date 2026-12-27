import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, readdir, unlink } from "node:fs/promises";
import path from "node:path";
import React from "react";
import { launchIssues, verifyPublication } from "./publication.mjs";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";

const output = path.resolve("dist/public");
const template = (await readFile(path.join(output, "index.html"), "utf8"))
  .replace(/<meta name="robots" content="noindex,follow"\s*\/?>/, "");
const recovery = (await readFile("scripts/recover-static.js", "utf8")).replaceAll("\r\n", "\n").trim();
const recoveryHash = createHash("sha256").update(recovery).digest("base64");
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: "custom",
  mode: "production",
});
const escape = value =>
  value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

try {
  const [
    { default: App },
    { seoConfig, seoPages, seoAliases, seoForPath, indexableRoutes, structuredData, siteUrl },
    { corporateNews },
  ] = await Promise.all([
    server.ssrLoadModule("/src/App.tsx"),
    server.ssrLoadModule("/src/config/seo.ts"),
    server.ssrLoadModule("/src/data/news.ts"),
  ]);

  const { company, isLive } = await server.ssrLoadModule("/src/config/company.ts");
  if (isLive) {
    const issues = launchIssues(company, siteUrl);
    if (issues.length) throw new Error("정식 운영 불가 · " + issues.join(", "));
  }
  const base = server.config.base.replace(/\/$/, "");
  const routes = [...Object.keys(seoPages), ...Object.keys(seoAliases)];

  const publicUrl = new URL(siteUrl);
  if (
    publicUrl.protocol !== "https:" ||
    publicUrl.username ||
    publicUrl.password ||
    publicUrl.search ||
    publicUrl.hash ||
    ((process.env.GITHUB_ACTIONS === "true" || process.env.VITE_SITE_URL) && publicUrl.pathname !== base + "/")
  ) {
    throw new Error(
      "VITE_SITE_URL must be an HTTPS address with the same path as the build, without credentials, search or hash."
    );
  }
  // Vite copies public files verbatim. Keep workshop-only files out of the deployment.
  for (const folder of ["__manus__", "manus-storage"]) {
    const dir = path.join(output, folder);
    for (const file of await readdir(dir, { withFileTypes: true }).catch(e => {
      if (e.code === "ENOENT") return [];
      throw e;
    })) {
      if (!file.isFile()) throw new Error("Unexpected nested public asset in " + folder);
      await unlink(path.join(dir, file.name));
    }
  }
  for (const file of await readdir(output)) {
    if (/^(field|seonjin)-\d+\.jpg$/.test(file)) await unlink(path.join(output, file));
  }

  function verificationTags() {
    if (!isLive) return "";
    const tags = [];
    if (seoConfig.verification.naver) {
      tags.push(`<meta name="naver-site-verification" content="${escape(seoConfig.verification.naver)}" />`);
    }
    if (seoConfig.verification.google) {
      tags.push(`<meta name="google-site-verification" content="${escape(seoConfig.verification.google)}" />`);
    }
    if (seoConfig.verification.bing) {
      tags.push(`<meta name="msvalidate.01" content="${escape(seoConfig.verification.bing)}" />`);
    }
    return tags.join("\n    ");
  }

  function htmlFor(route, page) {
    const fullPath = route === "/" ? `${base}/` : `${base}${route}/`;
    const markup = renderToString(React.createElement(App, { ssrPath: fullPath }));
    const body = markup.replace(/^(?:<link [^>]*>)+/, "");
    const preloads = markup.slice(0, markup.length - body.length);
    if (!body.includes("<h1") || !body.includes("<main")) throw new Error(`Missing main content for ${route}`);
    const h1 = body
      .match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1]
      ?.replace(/<[^>]*>/g, "")
      .replace(/\s/g, "");
    const expectedHeading = (page?.heading ?? "요청한 페이지를 찾을 수 없습니다.").replace(/\s/g, "");
    if (h1 !== expectedHeading) throw new Error(`Wrong page content for ${route}: ${h1} != ${expectedHeading}`);

    const title = page?.pageTitle ?? `페이지를 찾을 수 없습니다 | ${seoConfig.siteName}`;
    const description = page?.description ?? "요청한 페이지가 존재하지 않습니다.";
    const keywords = page?.keywordString ?? seoConfig.defaultKeywords.join(", ");
    const ogImageUrl = page?.ogImageUrl ?? `${siteUrl}${seoConfig.ogImage}`;
    const tag = (selector, value, html) =>
      html.replace(
        new RegExp(`(<meta ${selector} content=")[^"]*("\\s*/>)`),
        (_, before, after) => before + escape(value) + after
      );

    let html = template.replace(/<title>[^<]*<\/title>/, `<title>${escape(title)}</title>`);
    html = tag('name="description"', description, html);
    html = tag('name="keywords"', keywords, html);
    html = tag('property="og:title"', title, html);
    html = tag('property="og:description"', description, html);
    html = tag('property="og:url"', page?.url ?? "", html);
    html = tag('property="og:image"', ogImageUrl, html);
    html = tag('name="twitter:title"', title, html);
    html = tag('name="twitter:description"', description, html);
    html = tag('name="twitter:image"', ogImageUrl, html);
    html = html.replace(
      /<link rel="canonical" href="[^"]*"\s*\/>/,
      page ? `<link rel="canonical" href="${escape(page.url)}" />` : ""
    );
    html = html.replace(
      /<link rel="alternate" hreflang="ko" href="[^"]*"\s*\/>/,
      page ? `<link rel="alternate" hreflang="ko" href="${escape(page.url)}" />` : ""
    );

    html = tag('property="og:type"', page?.socialType ?? "website", html);
    html = tag('property="og:site_name"', seoConfig.siteName, html);
    html = tag('name="author"', seoConfig.siteName, html);
    html = tag('property="og:image:alt"', seoConfig.ogImageAlt, html);
    html = tag('name="twitter:image:alt"', seoConfig.ogImageAlt, html);
    html = html.replace(
      /<link rel="alternate" type="application\/rss\+xml"[^>]*>/,
      () => !isLive ? "" :
        '<link rel="alternate" type="application/rss+xml" title="' +
        escape(seoConfig.siteName) +
        ' 안내 RSS" href="' +
        escape(siteUrl + "rss.xml") +
        '" />'
    );
    if (route === "/") {
      const primary = body.match(/<picture><source media="([^"]+)" srcSet="([^"]+)"/);
      if (!primary) throw new Error("Missing first mobile image");
      html = html.replace(
        '<link rel="preload" as="font"',
        () =>
          '<link rel="preload" as="image" type="image/avif" fetchpriority="high" media="' +
          primary[1] +
          '" href="' +
          primary[2] +
          '" />\n    <link rel="preload" as="font"'
      );
    }
    const policy =
      "default-src 'self'; base-uri 'none'; object-src 'none'; script-src 'self' 'sha256-" + recoveryHash + "'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; form-action 'none'";
    html = html.replace(
      '<meta charset="UTF-8" />',
      () => '<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="' + policy + '" />'
    );
    html = html.replace("</head>", () => preloads + "\n  </head>");
    const robotsValue = page ? page.robots : "noindex,follow";
    const jsonLd = page
      ? `<script id="seo-structured-data" type="application/ld+json">${JSON.stringify(structuredData(page)).replaceAll("<", "\\u003c")}</script>`
      : "";
    const verifyMeta = verificationTags();

    html = html.replace(
      "</head>",
      `${verifyMeta ? `${verifyMeta}\n    ` : ""}<meta name="robots" content="${robotsValue}" />\n    ${jsonLd}\n  </head>`
    );
    if (!html.includes('<div id="root"></div>'))
      throw new Error("Root placeholder is missing from the Vite build");
    // Keep a working navigation path even when a stale cached page references a missing bundle.
    const nav = body.match(/<noscript>(<nav [\s\S]*?<\/nav>)<\/noscript>/)?.[1];
    const styles = template.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1];
    if (!nav || !styles) throw new Error("Missing static navigation or styles");
    const main = body.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? "";
    const sections = Array.from(main.matchAll(/<noscript>([\s\S]*?)<\/noscript>/g),
      match => '<template data-static-section>' + match[1] + "</template>");
    const fallback = [
      '<template id="static-menu">',
      styles,
      '<aside class="load-recovery" aria-label="연결 안내">',
      '페이지를 모두 불러오지 못해 읽기 전용으로 표시합니다. 메뉴와 본문은 계속 이용할 수 있습니다. ',
      '<button type="button">다시 불러오기</button></aside>',
      nav,
      "</template>",
      ...sections,
      "<script>" + recovery + "</script>",
    ].join("");
    html = html.replace("</body>", () => fallback + "</body>");
    return html.replace('<div id="root"></div>', () => '<div id="root">' + body + "</div>");
  }

  for (const route of routes) {
    if (!/^\/(?:[a-z0-9-]+\/?)*$/.test(route)) throw new Error(`Unsafe route: ${route}`);
    const directory = route === "/" ? output : path.join(output, route.slice(1));
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, "index.html"), htmlFor(route, seoForPath(route)));
  }

  await writeFile(path.join(output, "404.html"), htmlFor("/404", null));
  await writeFile(path.join(output, ".nojekyll"), "", "utf8");

  // Dates are intentionally omitted unless individual publication dates are verified.
  const urls = indexableRoutes().map(route => seoForPath(route).url);
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(url => "  <url><loc>" + escape(url) + "</loc></url>"),
    "</urlset>\n",
  ];
  await writeFile(path.join(output, "sitemap.xml"), sitemap.join("\n"));

  const rss = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>',
    "<title>" + escape(seoConfig.siteName) + " 안내</title>",
    "<link>" + escape(siteUrl) + "</link>",
    "<description>" + escape(seoForPath("/").description) + "</description>",
    "<language>ko</language>",
    '<atom:link href="' + escape(siteUrl + "rss.xml") + '" rel="self" type="application/rss+xml" />',
    ...(isLive ? corporateNews : []).map(post => {
      const url = escape(siteUrl + "news/" + post.slug + "/");
      return [
        "  <item>",
        "    <title>" + escape(post.title) + "</title>",
        "    <link>" + url + "</link>",
        '    <guid isPermaLink="false">dongseong-news-' + escape(post.id) + "</guid>",
        "    <description>" + escape(post.summary) + "</description>",
        "  </item>",
      ].join("\n");
    }),
    "</channel></rss>\n",
  ];
  await writeFile(path.join(output, "rss.xml"), rss.join("\n"));
  const robots = [
    "# Only applies at the host root",
    "User-agent: *",
    "Allow: /",
    "",
    ...(isLive ? ["Sitemap: " + siteUrl + "sitemap.xml"] : ["# Preview pages use noindex. Keep them crawlable."]),
    "",
  ];
  await writeFile(path.join(output, "robots.txt"), robots.join("\n"));

  verifyPublication(output, { company, isLive, siteUrl });
  console.log(
    `Generated ${routes.length} route pages, a noindex 404 page, ${indexableRoutes().length} sitemap URLs, rss.xml, and robots.txt.`
  );
} finally {
  await server.close();
}
