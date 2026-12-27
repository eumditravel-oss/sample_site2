import { testDelivery, testEndpoint } from "./verify-delivery.mjs";
import { verifyRecovery } from "./verify-recovery.mjs";
const formPath = "contact/",
  firstInput = "#organization",
  workSelect = "#projectType",
  breakpoint = 1100,
  newsPage = "news",
  nextSlide = '[aria-label="다음 슬라이드"]';
const guides = ["business/civil/", "business/architecture/", "business/field/"];
const firstGuide = guides[0];
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import { createServer } from "node:http";
import { chromium, webkit, firefox } from "playwright-core";

const root = path.resolve("dist/public");
const home = fs.readFileSync(path.join(root, "index.html"), "utf8");
const prefix = home.match(/<script type="module"[^>]*src="([^"]*\/)assets\/[^"]+"/)[1];
const siteUrl = home.match(/<link rel="canonical" href="([^"]+)"/)[1];
const types = {
  html: "text/html; charset=utf-8",
  js: "text/javascript",
  css: "text/css",
  avif: "image/avif",
  webp: "image/webp",
  woff2: "font/woff2",
  jpg: "image/jpeg",
  svg: "image/svg+xml",
  png: "image/png",
  xml: "application/xml",
  txt: "text/plain",
};
const server = createServer((req, res) => {
  if (req.url === "/api/inquiries" && testEndpoint.handle) return testEndpoint.handle(req, res);
  try {
    const { pathname, search } = new URL(req.url, "http://localhost");
    if (!pathname.startsWith(prefix)) throw Error("Unexpected base");
    const relative = decodeURIComponent(pathname.slice(prefix.length));
    let file = path.resolve(root, relative);
    if (file !== root && !file.startsWith(root + path.sep)) throw Error("Invalid URL");
    if (fs.statSync(file).isDirectory()) {
      if (!pathname.endsWith("/")) {
        res.writeHead(301, { location: pathname + "/" + search });
        return res.end();
      }
      file = path.join(file, "index.html");
    }
    const data = fs.readFileSync(file);
    res.writeHead(200, { "Content-Type": types[path.extname(file).slice(1)] ?? "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404, { "Content-Type": types.html });
    res.end(fs.readFileSync(path.join(root, "404.html")));
  }
});
const shots = process.env.SCREENSHOT_DIR;
if (shots) fs.mkdirSync(shots, { recursive: true });
const shot = async (p, name) => {
  if (shots) await p.screenshot({ path: path.join(shots, name + ".png") });
};
const mobile = { width: 390, height: 844 };
const views = [
  ...[
    320, 344, 360, 375, 390, 412, 430, 690, 720, 721, 760, 761, 768, 884, 1079, 1080, 1081, 1099, 1100, 1101,
  ].map(width => ({ width, height: width >= 690 ? 1024 : 844 })),
  { width: 844, height: 390 },
  { width: 932, height: 430 },
  { width: 568, height: 320 },
];
const quick = process.argv.includes("--quick");
const errors = [];
const targets = Array.from(
  fs.readFileSync("client/src/App.tsx", "utf8").matchAll(/<Route path="([^"]+)"/g),
  m => m[1]
).filter(p => p !== "/404");
const href = route => (route === "/" ? "" : route.slice(1) + "/");
const legal = ["privacy", "terms", "email-policy"];
const missing = "does-not-exist-qa/";
const menuOpen = '[aria-label="전체 메뉴 열기"]',
  menuClose = '[aria-label="전체 메뉴 닫기"]';
const menu = '[role="dialog"][aria-label="전체 메뉴"]';
const monitor = page => {
  page.setDefaultTimeout(30000);
  page.setDefaultNavigationTimeout(45000);
  page.on("pageerror", e => errors.push([page.url(), e.message]));
  page.on("console", m => {
    if (m.type() === "error" && !m.text().includes("404 (Not Found)"))
      errors.push([page.url(), m.text().slice(0, 240)]);
  });
  page.on("response", r => {
    if (r.status() >= 400 && !r.url().endsWith(missing)) errors.push([r.status(), r.url()]);
  });
};
let browser, staticContext;
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const base = "http://127.0.0.1:" + server.address().port + prefix;
const go = async (page, route = "") => {
  const response = await page.goto(base + route, { waitUntil: "load" });
  assert.equal(response.status(), route === missing ? 404 : 200, route);
  if (page.context() !== staticContext) await page.waitForFunction(() => document.fonts.status === "loaded");
};
const waitFrames = page =>
  page.evaluate(
    () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))
  );
const checkBox = async (loc, label) => {
  const box = await loc.boundingBox();
  assert.ok(box && box.width >= 43.99 && box.height >= 43.99, label + " " + JSON.stringify(box));
};
const visibleInViewport = async el => {
  assert.ok(
    await el.evaluate(node => {
      const rect = node.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      return (
        rect.top >= -1 &&
        rect.bottom <= innerHeight + 1 &&
        rect.left >= -1 &&
        rect.right <= innerWidth + 1 &&
        node.contains(hit)
      );
    }),
    "Control is clipped or obscured " + el
  );
};
async function checkMenu(p, label) {
  const trigger = p.locator(menuOpen),
    dialog = p.locator(menu);
  assert.equal(await trigger.getAttribute("aria-expanded"), "false", label);
  await checkBox(trigger, label);
  const scroll = await p.evaluate(() => scrollY);
  await trigger.click();
  await dialog.waitFor();
  const { width, height } = p.viewportSize(),
    box = await dialog.boundingBox();
  assert.ok(
    Math.abs(box.width - width) <= 1 &&
      Math.abs(box.height - height) <= 1 &&
      Math.abs(box.y) <= 1 &&
      Math.abs(box.x) <= 1,
    label + " " + JSON.stringify(box)
  );
  assert.equal(await trigger.getAttribute("aria-controls"), await dialog.getAttribute("id"));
  assert.equal(await trigger.getAttribute("aria-expanded"), "true");
  assert.ok(await p.locator("#root").evaluate(el => el.inert));
  assert.ok(await p.locator(menuClose).evaluate(el => document.activeElement === el), label + " initial focus");
  await checkBox(p.locator(menuClose), label);
  await visibleInViewport(p.locator(menuClose));
  const navLinks = dialog.locator("nav a");
  assert.ok(
    await navLinks.evaluateAll(
      items =>
        items.length > 5 &&
        items.every(el => {
          const box = el.getBoundingClientRect();
          return box.width >= 43.99 && box.height >= 43.99 && parseFloat(getComputedStyle(el).fontSize) >= 14;
        })
    ),
    label + " navigation targets"
  );
  if ((width === 768 || width === 390 || width === 844) && ["top", "contact"].includes(label))
    await shot(p, "menu-" + label + "-" + width);
  const last = navLinks.last();
  await last.scrollIntoViewIfNeeded();
  await visibleInViewport(last);
  await last.focus();
  await p.keyboard.press("Tab");
  assert.ok(await dialog.evaluate(el => el.contains(document.activeElement)), label + " forward wrap");
  await p.keyboard.press("Shift+Tab");
  assert.ok(await last.evaluate(el => document.activeElement === el), label + " reverse wrap");
  await p.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
  assert.ok(await trigger.evaluate(el => el === document.activeElement), label + " focus restore");
  assert.ok(!(await p.locator("#root").evaluate(el => el.inert)), label + " background restored");
  assert.ok(Math.abs((await p.evaluate(() => scrollY)) - scroll) <= 1, label + " scroll restore");
}
try {
  const engine = process.env.BROWSER_ENGINE ?? "chromium";
  assert.ok(["chromium", "firefox", "webkit"].includes(engine));
  const binary =
    process.env.CHROME_BIN ??
    (process.platform === "win32" ? "C:/Program Files/Google/Chrome/Application/chrome.exe" : "/usr/bin/chromium");
  browser = await { chromium, webkit, firefox }[engine].launch({
    headless: true,
    ...(engine === "chromium" && { executablePath: binary }),
  });
  const options = { viewport: mobile, locale: "ko-KR", reducedMotion: "reduce" };
  console.log("Browser", engine, browser.version());
  const p = await browser.newPage(options);
  monitor(p);
  await p.addInitScript(() => {
    window.testCopies = [];
    window.denyCopy = true;
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async value => {
          window.testCopies.push(value);
          if (window.denyCopy) throw Error("QA clipboard denied");
        },
      },
    });
  });
  assert.ok(targets.length >= 24, "All routes must be included");
  for (const route of targets) {
    if (process.env.QA_TRACE) console.log("Route", route);
    await go(p, href(route));
    await waitFrames(p);
    const html = fs.readFileSync(path.join(root, href(route), "index.html"), "utf8");
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
    await p.waitForFunction(c => document.querySelector("link[rel=canonical]")?.href === c, canonical);
    assert.equal(await p.locator("link[hreflang=ko]").getAttribute("href"), canonical, route);
    assert.equal(await p.locator("main h1").count(), 1, route);
    assert.equal(await p.locator("meta[name=robots]").getAttribute("content"), html.match(/<meta name="robots" content="([^"]+)"/)[1], route + " robots");
    assert.ok(await p.locator("main h1").isVisible(), route);
    assert.ok(
      await p.evaluate(() =>
        [...document.querySelectorAll("footer nav a, main .s2-section-nav a")].every(
          a =>
            !a.getClientRects().length ||
            (a.getBoundingClientRect().height >= 43.99 && a.getBoundingClientRect().width >= 43.99)
        )
      ),
      route + " section and footer target sizes"
    );
    assert.equal(await p.locator('meta[property="og:url"]').getAttribute("content"), canonical, route);
    assert.equal(
      await p.evaluate(
        () =>
          JSON.parse(document.querySelector("#seo-structured-data").textContent)["@graph"].find(
            n => n["@type"] === "WebPage"
          ).url
      ),
      canonical
    );
    assert.ok(
      await p.evaluate(() => [...document.images].every(el => !el.complete || el.naturalWidth > 0)),
      route + " image decoding"
    );
    assert.ok(
      await p.evaluate(
        () =>
          !document.querySelector(".seo-inspector") &&
          !performance.getEntriesByType("resource").some(r => r.name.includes("SeoInspector-"))
      )
    );
    if (!quick && !route.startsWith("/consultation/list")) await checkMenu(p, route);
  }
  await go(p, missing);
  assert.equal(await p.locator("meta[name=robots]").getAttribute("content"), "noindex,follow");
  assert.equal(await p.locator("link[rel=canonical]").count(), 0);
  await p.locator("main a").first().click();
  await p.waitForFunction(c => document.querySelector("link[rel=canonical]")?.href === c, siteUrl);
  for (const key of legal) {
    await p
      .locator('footer a[href$="/' + key + '/"]')
      .first()
      .click();
    await p.waitForFunction(c => document.querySelector("link[rel=canonical]")?.href === c, siteUrl + key + "/");
    assert.equal(await p.locator("meta[name=robots]").getAttribute("content"), "noindex,follow");
    await p.reload({ waitUntil: "load" });
    assert.equal(await p.locator("main h1").count(), 1);
  }
  console.log("PASS", targets.length, "static and interactive routes, footer policies, 404 and recovery");
  const disabled = await browser.newPage({ ...options, javaScriptEnabled: false });
  staticContext = disabled.context();
  monitor(disabled);
  for (const route of targets) {
    if (process.env.QA_TRACE) console.log("Static", route);
    await go(disabled, href(route));
    assert.ok(
      (await disabled.locator("main").innerText()).trim().length > 60,
      route + " readable without scripts"
    );
    assert.ok(await disabled.locator("main h1").isVisible());
    assert.ok(await disabled.locator("noscript nav").first().isVisible(), route + " static navigation");
    if (href(route) === formPath) {
      assert.ok(await disabled.locator("main form").isHidden(), "Private form hidden without scripts");
      assert.ok(
        await disabled
          .locator("form input,form textarea,form select,form button")
          .evaluateAll(els => els.length > 0 && els.every(e => e.disabled))
      );
    }
  }
  await go(disabled, firstGuide);
  assert.equal(await disabled.locator(".guide-answer").count(), 2);
  await disabled.locator(".guide-related a").first().click();
  await disabled.waitForURL(url => url.href !== base + firstGuide);
  assert.ok(disabled.url().startsWith(base) && !disabled.url().endsWith(firstGuide));
  await disabled.close();
  console.log("PASS no-script pages, guides and safe forms");
  for (const scenario of ["top", "scrolled", "contact"]) {
    await go(p, scenario === "contact" ? formPath : "");
    for (const size of quick ? [mobile, { width: 844, height: 390 }] : views) {
      await p.setViewportSize(size);
      await p.evaluate(top => scrollTo({ top, behavior: "instant" }), scenario === "scrolled" ? 520 : 0);
      await waitFrames(p);
      if (size.width > breakpoint) assert.ok(await p.locator(menuOpen).isHidden());
      else await checkMenu(p, scenario);
    }
  }
  await p.setViewportSize(mobile);
  await p.locator(menuOpen).click();
  await p.locator(menu).waitFor();
  for (const size of [
    { width: 844, height: 390 },
    { width: 768, height: 1024 },
    { width: 344, height: 844 },
  ]) {
    await p.setViewportSize(size);
    await waitFrames(p);
    const box = await p.locator(menu).boundingBox();
    assert.ok(Math.abs(box.width - size.width) < 1 && Math.abs(box.height - size.height) < 1,
      "Menu after rotation " + JSON.stringify({ size, box }));
    for (const key of ["Tab", "Shift+Tab"])
      for (let i = 0; i < 26; i++) {
        await p.keyboard.press(key);
        assert.ok(await p.locator(menu).evaluate(el => el.contains(document.activeElement)));
      }
  }
  await p.setViewportSize({ width: breakpoint + 1, height: 840 });
  await p.locator(menu).waitFor({ state: "detached" });
  assert.ok(!(await p.locator("#root").evaluate(el => el.inert)));
  await p.setViewportSize(mobile);
  await p.locator(menuOpen).click();
  await p
    .locator(menu + " nav a")
    .first()
    .click();
  await p.waitForURL(base + "company/");
  await p.waitForFunction(c => document.querySelector("link[rel=canonical]")?.href === c, siteUrl + "company/");
  assert.equal(await p.locator("link[hreflang=ko]").getAttribute("href"), siteUrl + "company/");
  console.log("PASS menu geometry, rotation, focus loop, resizing, scroll restore and navigation");
  await go(p);
  const card = p.locator('main a[href*="/projects/#"]').nth(1);
  const cardId = await card.evaluate(a => a.hash.slice(1));
  await card.click();
  await p.waitForFunction(id => document.activeElement?.id === id, cardId);
  await p.reload({ waitUntil: "load" });
  await p.waitForFunction(id => document.activeElement?.id === id, cardId);
  await go(p, "?seo=1");
  await p.locator(".seo-inspector").waitFor();
  await p.locator(".seo-inspector button").first().click();
  await p.locator(".seo-inspector").waitFor({ state: "detached" });
  await go(p);
  const news = p.locator('main a[href*="/' + newsPage + '/#"]');
  const newsId = await news.last().evaluate(a => a.hash.slice(1));
  await news.last().click();
  const newsButton = p.locator("#" + newsId + " button").first();
  await p.waitForFunction(
    id => document.querySelector("#" + id + " button")?.getAttribute("aria-expanded") === "true",
    newsId
  );
  await p.waitForFunction(id => document.activeElement === document.getElementById(id)?.querySelector("button"), newsId);
  await visibleInViewport(newsButton);
  await newsButton.click();
  assert.equal(await newsButton.getAttribute("aria-expanded"), "false");
  await newsButton.click();
  await p.reload({ waitUntil: "load" });
  await p.waitForFunction(
    id => document.querySelector("#" + id + " button")?.getAttribute("aria-expanded") === "true",
    newsId
  );
  await p.waitForFunction(id => document.activeElement === document.getElementById(id)?.querySelector("button"), newsId);
  await visibleInViewport(newsButton);
  await go(p);
  const next = p.locator(nextSlide);
  await checkBox(next, "next slide");
  await p.waitForFunction(
    () => document.querySelector('button[aria-label*="슬라이드 자동"]')?.getAttribute("aria-pressed") === "true"
  );
  const heroControls = p.locator(".s2-home-hero__controls button:visible");
  for (const [width, height] of [[280, 570], [320, 460], [360, 653], [381, 580], [390, 664], [480, 540], [720, 720]]) {
    await p.setViewportSize({ width, height });
    await waitFrames(p);
    assert.ok(await heroControls.count() >= 3);
    for (const button of await heroControls.all()) {
      await checkBox(button, "slide control at " + width);
      await visibleInViewport(button);
    }
  }
  await p.setViewportSize(mobile);
  console.log("PASS first-screen slideshow controls on short phones and folds");
  await next.click();
  await p.waitForFunction(
    () =>
      document.querySelector("main picture img.is-active")?.complete &&
      document.querySelectorAll("main picture img").length > 1
  );
  // An already animated slide must also move when the device folds or rotates.
  for (const [width, height] of [[884, 705], [360, 540], [761, 658], [320, 548]]) {
    await p.setViewportSize({ width, height });
    await waitFrames(p);
    assert.ok(await p.evaluate(() => {
      const header = document.querySelector("header").getBoundingClientRect();
      const copy = document.querySelector(".s2-home-hero__copy").getBoundingClientRect();
      const controls = document.querySelector(".s2-home-hero__controls").getBoundingClientRect();
      return copy.top >= header.bottom && copy.bottom <= controls.top && controls.bottom <= innerHeight;
    }), "Second slide layout after resize to " + width);
  }
  await p.setViewportSize(mobile);
  const play = p.locator('button[aria-label*="슬라이드 자동"]');
  await play.click();
  assert.equal(await play.getAttribute("aria-pressed"), "false");
  await play.click();
  assert.equal(await play.getAttribute("aria-pressed"), "true");
  console.log("PASS optional SEO inspector, article deep links and manual slideshow with reduced motion");
  for (const [i, slug] of guides.entries()) {
    await go(p, slug);
    assert.equal(await p.locator(".guide-answer").count(), 2);
    await p.locator(".guide-actions a").first().click();
    await p.waitForURL(base + formPath);
    assert.equal(await p.locator(workSelect).evaluate(el => el.selectedIndex), i + 1, slug + " prefill");
  }
  await go(p, formPath);
  const marker = "QA_DRAFT_MARKER";
  const urls = [];
  p.on("request", r => urls.push(r.url()));
  const form = p.locator("main form"),
    copy = form.locator(".copy-draft");
  await copy.click();
  assert.ok((await form.locator("output").innerText()).includes("복사할 내용이 없습니다"));
  await p.locator(firstInput).fill(marker);
  await copy.click();
  assert.ok((await p.locator("#draft-text").inputValue()).includes(marker));
  await p.evaluate(() => (window.denyCopy = false));
  await copy.click();
  await p.waitForFunction(() => document.querySelector("form output")?.textContent.includes("클립보드에 복사"));
  assert.equal(await p.evaluate(() => window.testCopies.length), 2);
  for (const size of [
    { width: 344, height: 844 },
    { width: 884, height: 1024 },
    { width: 844, height: 390 },
    mobile,
  ]) {
    await p.setViewportSize(size);
    assert.equal(await p.locator(firstInput).inputValue(), marker);
    assert.ok(
      await form
        .locator("input:not([type=checkbox]),textarea,select")
        .evaluateAll(els => els.every(el => parseFloat(getComputedStyle(el).fontSize) >= 16))
    );
  }
  await form.locator('a[href$="/privacy/"]').click();
  await p.waitForURL(base + "privacy/");
  await p.goBack();
  await p.waitForURL(base + formPath);
  await p.waitForFunction(() => document.activeElement?.id === "draft-privacy");
  assert.equal(await p.locator(firstInput).inputValue(), marker);
  assert.ok(
    await p.evaluate(
      key =>
        ![localStorage, sessionStorage].some(store => Object.values(store).some(value => value.includes(key))),
      marker
    )
  );
  for (const field of await form.locator("input[required]:not([type=checkbox])").all()) {
    if (!(await field.inputValue())) await field.fill("검사 전용");
  }
  for (const select of await form.locator("select[required]").all()) await select.selectOption({ index: 1 });
  await form.locator("input[type=tel]").fill("12");
  const detail = form.locator("textarea:not([readonly])");
  const long = marker + "공사 준비 자료 검토 ".repeat(47);
  await detail.fill(long);
  await form.locator("input[type=checkbox]").check();
  assert.equal(await form.locator("input[type=tel]").inputValue(), "12");
  await form.locator("button[type=submit]").click();
  await p.waitForFunction(() => document.querySelector('main form input[type="tel"]')?.validity.customError);
  assert.ok(await form.locator("input[type=tel]").evaluate(el => !el.validity.valid && !!el.validationMessage));
  await testDelivery({p, form, base, marker, long, firstInput, formPath});
  assert.equal(await p.evaluate(() => window.testCopies.length), 2, "no copy on submit");
  assert.ok(!urls.some(url => url.includes(marker)) && !p.url().includes(marker));
  if ((await form.getAttribute("data-delivery")) === "preview") assert.ok(urls.every(url => !url.includes("/api/inquiries") && !url.startsWith("mailto:")));
  await p.reload({ waitUntil: "load" });
  assert.equal(await p.locator(firstInput).inputValue(), "");
  assert.ok(!(await form.locator("input[type=checkbox]").isChecked()));
  console.log(
    "PASS guide prefills, input retention, validation, clipboard denial/success, long text, no draft in storage or request URLs"
  );

  for (const size of [mobile, { width: 844, height: 390 }, { width: 1365, height: 900 }]) {
    await p.setViewportSize(size);
    for (const [url, id] of [
      ["business/architecture/", "architecture"],
      ["company/philosophy/", "philosophy"],
      ["quality/safety/", "safety"],
    ]) {
      await go(p, url + "#" + id);
      await p.waitForFunction(id => document.activeElement?.id === id, id);
      await waitFrames(p);
      assert.ok(
        await p.locator("#" + id).evaluate(el => {
          const rect = el.getBoundingClientRect();
          return (
            rect.top >= document.querySelector("header").getBoundingClientRect().bottom - 1 &&
            rect.bottom <= innerHeight
          );
        }),
        "Anchor hidden at " + url + size.width
      );
    }
  }
  await p.setViewportSize(mobile);
  await go(p, "business/civil/");
  assert.ok(await p.evaluate(() => scrollY < 5), "Direct guide starts at the top");
  await go(p);
  await p.locator(".s2-home-hero__copy a").click();
  await p.waitForURL(base + "business/civil/#civil");
  await p.waitForFunction(() => document.activeElement?.id === "civil");
  await go(p);
  await p.locator('[aria-label="다음 프로젝트"]').click();
  await p.waitForFunction(
    () => document.querySelector(".s2-projects-home__controls b").textContent.trim() !== "01"
  );
  await go(p, "projects/");
  const filters = p.locator(".s2-project-filters button");
  assert.equal(await filters.count(), 4);
  {
    await filters.nth(1).click();
    assert.equal(await p.locator(".s2-project-card-cta").count(), 2);
    await p.locator(".s2-project-card-cta").first().click();
    await p.waitForURL(base + formPath);
    assert.equal(await p.locator(workSelect).evaluate(el => el.selectedIndex), 1);
  }
  console.log("PASS keyboard anchors, full guide loading, article navigation, project controls");

  const blocked = await browser.newPage(options);
  monitor(blocked);
  await blocked.addInitScript(() =>
    Object.defineProperty(window, "sessionStorage", {
      get() {
        throw new Error("blocked by test");
      },
    })
  );
  await go(blocked, "?seo=1");
  await blocked.locator(".seo-inspector").waitFor();
  await blocked.locator(menuOpen).click();
  await blocked.locator(menu).waitFor();
  assert.ok(await blocked.locator(".seo-inspector").isHidden(), "Inspector hidden behind the menu");
  await blocked.keyboard.press("Escape");
  await blocked.locator(menu).waitFor({ state: "detached" });
  assert.ok(await blocked.locator(".seo-inspector").isVisible(), "Inspector restored after closing the menu");
  await go(blocked);
  await checkMenu(blocked, "Storage blocked");
  await blocked.close();
  // Check the compatibility path independently of the browser's native dialog support.
  const legacy = await browser.newPage({ ...options, viewport: { width: 280, height: 653 } });
  monitor(legacy);
  await legacy.addInitScript(() => {
    Reflect.deleteProperty(Object, "hasOwn");
    Reflect.deleteProperty(HTMLImageElement.prototype, "loading");
    Reflect.deleteProperty(HTMLElement.prototype, "inert");
    if (window.HTMLDialogElement) {
      Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
      Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
    }
  });
  const checkNarrow = async () => {
    await legacy.waitForFunction(() => document.documentElement.dataset.siteReady);
    assert.equal(await legacy.locator(".site-retry").count(), 0);
    assert.ok(await legacy.evaluate(() => document.documentElement.scrollWidth <= 281), "280px layout");
  };
  const checkFallback = async (trigger, panel) => {
    await trigger.focus();
    await trigger.click();
    await panel.waitFor();
    await visibleInViewport(panel.locator("button").first());
    assert.equal(await legacy.locator("#root").getAttribute("aria-hidden"), "true");
    await legacy.evaluate(() => document.querySelector("main a[href]")?.focus());
    assert.ok(await panel.evaluate((el) => el.contains(document.activeElement)), "Focus stays inside overlay");
    await legacy.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
    assert.ok(await trigger.evaluate((el) => document.activeElement === el), "Focus restored");
    assert.equal(await legacy.locator("#root[aria-hidden], #root[inert]").count(), 0);
    assert.ok(await legacy.evaluate(() => !document.body.style.overflow && !document.documentElement.style.overflow));
  };
  await go(legacy);
  await checkNarrow();
  await checkFallback(legacy.locator(menuOpen), legacy.locator(menu));
  const belowFold = legacy.locator('main img[loading="lazy"]').first();
  assert.ok((await belowFold.getAttribute("src"))?.endsWith("-480.webp"), "Small offscreen fallback");
  assert.equal(await belowFold.getAttribute("srcset"), null);
  await belowFold.scrollIntoViewIfNeeded();
  await legacy.waitForFunction(() => {
    const image = document.querySelector('main img[loading="lazy"]');
    return image?.srcset && image.complete && image.naturalWidth > 0;
  });
  console.log("PASS legacy image loading on scroll");
  await go(legacy, formPath);
  await checkNarrow();
  // Inputs stay disabled until the form's first effect has run after hydration.
  const legacyInput = legacy.locator(firstInput);
  await legacyInput.fill("화면 검사", { timeout: 10000 });
  assert.equal(await legacyInput.inputValue(), "화면 검사");
  await legacy.close();
  console.log("PASS narrow layout and missing Object.hasOwn, inert and native dialog APIs");
  await verifyRecovery({ browser, options, go, base, siteUrl, firstInput, formPath, newsPage, breakpoint, nextSlide });
  assert.deepEqual(errors, [], "Unexpected browser or network errors");
  console.log("PASS blocked session storage and zero browser errors");
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
