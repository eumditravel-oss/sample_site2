import assert from "node:assert/strict";
import fs from "node:fs";

// Isolate intentional network failures from the normal zero-error browser run.
export async function verifyRecovery({ browser, options, go, base, siteUrl, firstInput, formPath, newsPage, breakpoint, nextSlide }) {
  const isCivil = newsPage === "notices";
  const hero = isCivil ? ".sj-hero__media img.is-active" : ".s2-home-hero__media img.is-active";
  const page = await browser.newPage(options);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/assets/index-*.js", route => route.abort());
  await go(page, formPath);
  const retry = page.locator(".load-recovery button");
  assert.ok(await retry.isVisible());
  assert.ok(await page.locator("main form").isHidden());
  assert.ok(await page.locator(".load-recovery + nav a").count() >= 5);
  assert.ok(await page.locator("main .s2-inquiry-disabled").isVisible());
  await page.unroute("**/assets/index-*.js");
  await Promise.all([page.waitForEvent("load"), retry.click()]);
  await page.locator(firstInput + ":enabled").waitFor();
  assert.equal(await retry.count(), 0);

  await page.route("**/assets/SeoInspector-*.js", route => route.abort());
  await go(page, formPath + "?seo=1");
  await page.locator(".inspector-error button").click();
  assert.ok(!new URL(page.url()).searchParams.has("seo"));
  await page.fill(firstInput, "QA_TEMP");
  await page.locator("#draft-privacy").click();
  await page.waitForURL(base + "privacy/");
  await page.waitForFunction(() => document.activeElement?.id === "main-content");
  await page.goBack();
  await page.waitForFunction(() => document.activeElement?.id === "draft-privacy");
  assert.equal(await page.inputValue(firstInput), "QA_TEMP");
  assert.equal(await page.locator(".inspector-error").count(), 0);
  if (isCivil) {
    await page.fill("#sj-title", "QA_TITLE");
    await page.locator('[aria-label="전체 메뉴 열기"]').click();
    await page.locator('[role=dialog] nav a[href$="/gallery/"]').first().click();
    await page.locator(".sj-gallery-card__btn").first().click();
    await page.locator('dialog a[href$="/consultation/"]').click();
    await page.waitForURL(base + formPath);
    assert.equal(await page.inputValue("#sj-title"), "QA_TITLE");
  }

  const detail = page.locator("form textarea:not([readonly])");
  await detail.fill("한글 문의 초안");
  await page.locator('form input[type="checkbox"]').check();
  const clear = page.getByRole("button", { name: "입력 내용 지우기" });
  page.once("dialog", dialog => dialog.dismiss());
  await clear.click();
  assert.equal(await page.inputValue(firstInput), "QA_TEMP");
  const save = page.getByRole("button", { name: /초안 파일 저장/ });
  page.once("dialog", dialog => dialog.accept());
  const [file] = await Promise.all([page.waitForEvent("download"), save.click()]);
  const txt = fs.readFileSync(await file.path(), "utf8");
  assert.ok(txt.includes("QA_TEMP") && txt.includes("한글 문의 초안"));
  assert.ok(!file.suggestedFilename().includes("QA_TEMP"));
  await file.delete();
  page.once("dialog", dialog => dialog.accept());
  await clear.click();
  assert.equal(await page.inputValue(firstInput), "");
  assert.equal(await detail.inputValue(), "");
  assert.ok(!(await page.locator('form input[type="checkbox"]').isChecked()));
  assert.ok(await clear.isDisabled() && await save.isDisabled());
  assert.ok(await page.locator(firstInput).evaluate(el => el === document.activeElement));

  await page.route("**/*.avif", route => route.abort());
  await go(page);
  const webpLoaded = async (previous = "") => {
    await page.waitForFunction(([selector, previous]) => {
      const el = document.querySelector(selector);
      return el?.complete && el.naturalWidth > 0 && el.currentSrc !== previous && el.currentSrc.endsWith(".webp");
    }, [hero, previous]);
  };
  await webpLoaded();
  const initial = await page.locator(hero).first().evaluate(el => el.currentSrc);
  await page.locator(nextSlide).first().click();
  await webpLoaded(initial);
  assert.notEqual(await page.locator(hero).first().evaluate(el => el.currentSrc), initial);
  await page.unroute("**/*.avif");
  await page.setViewportSize({ width: breakpoint + 1, height: 372 });
  await go(page);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const nav = page.locator(isCivil ? ".sj-gnb__item > a" : ".s2-nav-item > a");
  const panels = page.locator(isCivil ? ".sj-megamenu__col" : ".s2-nav-item__panel");
  assert.ok(await nav.count() >= 5);
  assert.ok(await nav.first().isVisible(), "Desktop transition at " + (breakpoint + 1));
  for (const [index, trigger] of (await nav.all()).entries()) {
    await trigger.focus();
    await page.keyboard.press("ArrowDown");
    const first = panels.nth(index).locator("a").first();
    await first.waitFor();
    await page.waitForFunction(selector => document.activeElement?.matches(selector),
      isCivil ? ".sj-megamenu__col a" : ".s2-nav-item__panel a");
    assert.ok(await first.evaluate(el => {
      const b = el.getBoundingClientRect();
      return el === document.activeElement && b.left >= 0 && b.right <= innerWidth;
    }), "Desktop submenu " + index);
    await page.keyboard.press("Escape");
    await first.waitFor({ state: "hidden" });
    assert.ok(await trigger.evaluate(el => el === document.activeElement));
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
  }
  await page.locator("footer button").first().click();
  assert.ok(await page.evaluate(() => document.activeElement?.matches("header a")));
  await page.context().close();
  assert.deepEqual(errors, [], "Isolated failures must not break the app");

  const article = await browser.newPage(options);
  await article.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => { throw Error("denied"); } } });
  });
  await go(article, newsPage + "/");
  const link = article.locator(".reading-link:visible").first();
  const href = await link.getAttribute("href");
  await link.click();
  await article.locator(".reading h1").waitFor();
  const canonical = siteUrl + href.slice(new URL(base).pathname.length);
  await article.waitForFunction(url => document.querySelector('link[rel="canonical"]')?.href === url, canonical);
  assert.equal(await article.locator(".reading-body li").count(), 3);
  await article.getByRole("button", { name: "링크 복사" }).click();
  assert.equal(await article.locator(".reading-tools input").inputValue(), canonical);
  await article.locator(".reading-next a").first().click();
  await article.locator(".reading-link:visible").first().waitFor();
  await article.context().close();
  console.log("PASS script, panel and image recovery, desktop keyboard, privacy return, TXT, erasure and article links");
}
