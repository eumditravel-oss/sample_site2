import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { openInbox } from "../ops/store.mjs";

export const testEndpoint = { handle: null };

export async function testDelivery({ p, form, base, marker, long, firstInput, formPath }) {
  const mode = await form.getAttribute("data-delivery");
  const submit = form.locator("button[type=submit]");
  const phone = form.locator("input[type=tel]");
  if (mode === "inbox") {
    const posts = [];
    const policy = await p.locator("form[data-policy]").getAttribute("data-policy");
    const days = Number(await form.getAttribute("data-days"));
    const store = openInbox({
      file: ":memory:",
      keyHex: randomBytes(32).toString("hex"),
      origin: new URL(base).origin,
      policy,
      days,
    });
    // Exercise the actual same-origin browser request without rewriting its headers.
    // The first response simulates a proxy HTML fallback. The second masks a successful
    // write to test recovery when the acknowledgement is lost.
    testEndpoint.handle = (req, res) => {
      posts.push({ key: req.headers["idempotency-key"], origin: req.headers.origin, method: req.method });
      if (posts.length === 1) {
        req.resume();
        res.writeHead(200, { "content-type": "text/html" });
        return res.end("<!doctype html>");
      }
      if (posts.length === 2) {
        const finish = res.end.bind(res);
        res.end = () => finish(JSON.stringify({ accepted: false }));
      }
      return store.handle(req, res);
    };
    const send = async accept => {
      p.once("dialog", d => (accept ? d.accept() : d.dismiss()));
      await submit.click();
      await p.waitForFunction(
        () => document.querySelector("form[data-delivery]")?.getAttribute("aria-busy") === "false"
      );
    };
    try {
      await phone.fill("02-000-1234");
      await send(false);
      assert.equal(posts.length, 0);
      await send(true);
      await form.locator("output").filter({ hasText: "확인할 수 없습니다" }).waitFor();
      assert.equal(store.list().length, 0);
      await send(true);
      await form.locator("output").filter({ hasText: "확인할 수 없습니다" }).waitFor();
      assert.equal(store.list().length, 1);
      assert.equal(await p.locator(firstInput).inputValue(), marker);
      await send(true);
      await form.locator("output strong").waitFor();
      const id = store.list()[0].id;
      assert.ok((await form.locator("output").innerText()).includes(id));
      assert.equal(store.list().length, 1);
      assert.equal(posts[0].method, "POST");
      assert.equal(posts[0].origin, new URL(base).origin);
      assert.deepEqual(posts, [posts[0], posts[0], posts[0]]);
      assert.ok(Object.values(store.read(id).fields).includes(long.trim()));
      assert.equal(await p.locator(firstInput).inputValue(), "");
      assert.equal(await form.locator("input[type=checkbox]").isChecked(), false);
      console.log(
        "PASS isolated inbox: cancel, non-JSON response, dropped acknowledgement, deduplicated retry, receipt and erasure"
      );
    } finally {
      testEndpoint.handle = null;
      store.close();
    }
    return;
  }
  await phone.fill(mode === "preview" ? "000-0000-0000" : "02-000-1234");
  await submit.click();
  await p.locator("#draft-text").waitFor();
  assert.ok((await p.locator("#draft-text").inputValue()).includes(long.trim()));
  assert.ok(
    (await form.locator("output").innerText()).includes(mode === "preview" ? "전송되지 않습니다" : "길어")
  );
  if (mode === "preview") {
    const demo = form.getByRole("button", { name: "예시 채우기" });
    p.once("dialog", d => d.dismiss());
    await demo.click();
    assert.equal(await p.locator(firstInput).inputValue(), marker);
    p.once("dialog", d => d.accept());
    await demo.click();
    assert.equal(await form.locator("input[type=checkbox]").isChecked(), false);
    assert.ok((await p.locator(firstInput).inputValue()).includes("예시"));
    await form.locator("input[type=checkbox]").check();
    await submit.click();
    await p.locator("#draft-text").waitFor();
    assert.ok((await form.locator("output").innerText()).includes("전송되지 않습니다"));
    assert.equal(await p.locator('a[href^="mailto:"],a[href^="tel:"]').count(), 0);
    assert.ok(p.url() === base + formPath);
    console.log("PASS local-only preview, sample fill and cancel, opt-in preview");
  }
}
