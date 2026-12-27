import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { readFileSync, mkdtempSync, unlinkSync, rmdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { openInbox, dbPath } from "./store.mjs";

const origin = "https://site.invalid";
const valid = {
  agreed: true,
  policy: "2026-06-14",
  fields: {
    organization: "검수용 기관",
    manager: "예제 담당자",
    phone: "02-000-1234",
    projectType: "토목사업 (도로·교량·부지조성·관로)",
    region: "가상 지역",
    timing: "일정 협의",
    details: "가상 자료\nQA local",
  },
};
const settings = () => ({
  origin,
  policy: valid.policy,
  days: 14,
  file: ":memory:",
  keyHex: randomBytes(32).toString("hex"),
});

async function withStore(fn, options = {}) {
  let t = Date.parse("2026-07-03T12:00:00Z");
  const s = openInbox({ ...settings(), now: () => t, ...options });
  const server = createServer(s.handle);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const post = (data = valid, headers = {}, method = "POST", suffix = "") =>
    fetch("http://127.0.0.1:" + server.address().port + "/api/inquiries" + suffix, {
      method,
      headers: { origin, "content-type": "application/json", "idempotency-key": randomUUID(), ...headers },
      ...(method === "POST" && { body: typeof data === "string" ? data : JSON.stringify(data) }),
    });
  try {
    await fn(s, post, ms => {
      t += ms;
    });
  } finally {
    server.close();
    await once(server, "close");
    s.close();
  }
}

test("receipt follows storage, concurrent retries are idempotent, no public read and no PII in response", async () => {
  await withStore(async (s, post, advance) => {
    const h = { "idempotency-key": randomUUID() };
    const res = await Promise.all([post(valid, h), post(valid, h), post(valid, h)]);
    assert.deepEqual(res.map(r => r.status).sort(), [200, 200, 201]);
    assert.ok(res.every(r => r.headers.get("cache-control") === "no-store"));
    const data = await Promise.all(res.map(r => r.json()));
    assert.ok(data.every(d => d.accepted && d.receipt === data[0].receipt));
    assert.deepEqual(Object.keys(data[0]).sort(), ["accepted", "receipt"]);
    const id = data[0].receipt;
    assert.match(id, /^[0-9A-F]{16}$/);
    assert.equal(s.list().length, 1);
    assert.deepEqual(s.read(id).fields, valid.fields);
    assert.equal(s.read(id).consent.policy, valid.policy);
    assert.equal(
      (await post({ ...valid, fields: { ...valid.fields, phone: "02-000-1000" } }, h)).status,
      409
    );
    assert.equal((await post(valid, {}, "GET")).status, 405);
    assert.equal((await post(valid, {}, "GET", "/" + id)).status, 404);
    assert.equal((await post(valid, {}, "POST", "?foo=1")).status, 404);
    advance(14 * 86400000);
    assert.equal(s.read(id), null);
    assert.equal(s.list().length, 0);
    assert.equal((await post(valid, h)).status, 201);
    assert.equal(s.list().length, 1);
    advance(14 * 86400000);
    assert.equal(s.cleanup(), 1);
    assert.equal(s.cleanup(), 0);
  });
});
test("origin, request size, consent, version and field checks", async () => {
  await withStore(async (s, post) => {
    const entries = [
      [valid, { origin: "https://other.invalid" }, 403],
      [valid, { "sec-fetch-site": "cross-site" }, 403],
      [valid, { "content-type": "text/plain" }, 415],
      [valid, { "idempotency-key": "BAD" }, 400],
      ["{", {}, 400],
      ["x".repeat(37000), {}, 413],
      [{ ...valid, agreed: false }, {}, 422],
      [{ ...valid, agreed: "true" }, {}, 422],
      [{ ...valid, policy: "2026-01-01" }, {}, 409],
      [{ ...valid, fields: { ...valid.fields, extra: "unknown" } }, {}, 422],
      [{ ...valid, fields: { ...valid.fields, phone: "000-0000-0000" } }, {}, 422],
      [{ ...valid, fields: { ...valid.fields, phone: "12" } }, {}, 422],
      [{ ...valid, fields: { ...valid.fields, phone: "       " } }, {}, 422],
      [{ ...valid, fields: { ...valid.fields, projectType: "unlisted" } }, {}, 422],
      [{ ...valid, fields: { ...valid.fields, details: "가".repeat(4001) } }, {}, 422],
      [{ ...valid, fields: { ...valid.fields, details: "\u001b[31m" } }, {}, 422],
    ];
    for (const [payload, headers, code] of entries) {
      const r = await post(payload, headers);
      assert.equal(r.status, code);
      assert.deepEqual(await r.json(), { accepted: false });
    }
    assert.equal(s.list().length, 0);
  });
});
test("bounded submissions, proxy trust and retry after cooldown", async () => {
  await withStore(
    async (s, post, advance) => {
      assert.equal((await post()).status, 403);
      const ip = { "x-real-ip": "192.0.2.17" };
      for (let i = 0; i < 5; i++) assert.equal((await post(valid, ip)).status, 201);
      const busy = await post(valid, ip);
      assert.equal(busy.status, 429);
      assert.equal(busy.headers.get("retry-after"), "600");
      advance(601000);
      assert.equal((await post(valid, ip)).status, 201);
      assert.equal(s.list().length, 6);
    },
    { trustProxy: true }
  );
});
test("private encrypted store survives restart and refuses a different key or site", async () => {
  const dir = mkdtempSync(join(tmpdir(), "inbox-qa-"));
  const file = join(dir, "qa.sqlite");
  const opts = { ...settings(), file, now: () => Date.parse("2026-07-03T12:00:00Z") };
  let id;
  try {
    assert.throws(() => dbPath(file, dir));
    await withStore(async (s, post) => {
      id = (await (await post()).json()).receipt;
    }, opts);
    assert.ok(!readFileSync(file).includes(Buffer.from(valid.fields.phone)));
    assert.throws(() => openInbox({ ...opts, keyHex: settings().keyHex }));
    assert.throws(() => openInbox({ ...opts, origin: "https://different.invalid" }));
    const s = openInbox(opts);
    try {
      assert.deepEqual(s.read(id).fields, valid.fields);
    } finally {
      s.close();
    }
  } finally {
    try {
      unlinkSync(file);
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
    rmdirSync(dir);
  }
});

test("only the selected receipt is erased by the operator", async () => {
  await withStore(async (s, post) => {
    const first = (await (await post()).json()).receipt;
    const second = (await (await post()).json()).receipt;
    assert.equal((await post(valid, {}, "DELETE", "/" + first)).status, 404);
    assert.throws(() => s.erase(""), /Receipt required/);
    assert.equal(s.list().length, 2);
    assert.equal(s.erase(first), true);
    assert.equal(s.erase(first), false);
    assert.equal(s.read(first), null);
    assert.deepEqual(s.read(second).fields, valid.fields);
    assert.equal(s.list().length, 1);
  });
});
