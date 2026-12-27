// Server-only module. Keep this directory, the key and the database outside the web root.
import { DatabaseSync } from "node:sqlite";
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { isIP } from "node:net";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { lstatSync, realpathSync } from "node:fs";

const limits = {
  organization: 100,
  manager: 80,
  phone: 25,
  projectType: 80,
  region: 255,
  timing: 100,
  details: 4000,
};
const choices = {
  projectType: [
    "토목사업 (도로·교량·부지조성·관로)",
    "건축사업 (업무·산업·근린·리모델링)",
    "외부인프라 (단지포장·외구·구조물보강)",
    "토목·건축 통합 도급 협의",
  ],
};
const site = "sample_site2";
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
const control = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/;
const maximum = 36 * 1024;
const interval = 10 * 60 * 1000;
const day = 86400000;

function fail(status) {
  throw Object.assign(new Error("Inquiry rejected"), { status });
}
function exact(value, keys) {
  return (
    value &&
    Object.getPrototypeOf(value) === Object.prototype &&
    Object.keys(value).length === keys.length &&
    keys.every(k => Object.hasOwn(value, k))
  );
}
function validate(body, policy) {
  if (
    !exact(body, ["fields", "policy", "agreed"]) ||
    body.agreed !== true ||
    !exact(body.fields, Object.keys(limits))
  )
    fail(422);
  if (body.policy !== policy) fail(409);
  const fields = {};
  for (const [name, limit] of Object.entries(limits)) {
    const raw = body.fields[name];
    if (
      typeof raw !== "string" ||
      !raw.trim() ||
      raw.length > limit ||
      control.test(raw) ||
      (limit < 4000 && /[\n\r]/.test(raw)) ||
      (choices[name] && !choices[name].includes(raw))
    )
      fail(422);
    fields[name] = raw.trim();
  }
  const phone = fields.phone.replace(/\D/g, "");
  if (!/^\+?[\d() .-]+$/.test(fields.phone) || !/^\d{7,15}$/.test(phone) || /^0+$/.test(phone)) fail(422);
  return fields;
}

export function dbPath(file, publicRoot) {
  if (!isAbsolute(file)) throw Error("INBOX_DB must be absolute");
  const folder = dirname(file);
  if (realpathSync(folder) !== resolve(folder)) throw Error("Use a physical data directory");
  const rel = relative(realpathSync(publicRoot), resolve(file));
  if (rel === "" || !(rel.startsWith(".." + sep) || isAbsolute(rel)))
    throw Error("Database in public directory");
  if (process.platform !== "win32" && lstatSync(folder).mode & 0o077)
    throw Error("Use a private 0700 directory");
  const existing = lstatSync(file, { throwIfNoEntry: false });
  if (
    existing &&
    (!existing.isFile() || existing.nlink !== 1 || (process.platform !== "win32" && existing.mode & 0o077))
  )
    throw Error("Use a private regular database file");
  return file;
}

export function openInbox({ file, keyHex, origin, policy, days, now = Date.now, trustProxy = false }) {
  if (!/^[a-f0-9]{64}$/i.test(keyHex ?? "") || /^([a-f0-9])\1{63}$/i.test(keyHex))
    throw Error("Provide a random 32-byte INBOX_KEY");
  if (
    new URL(origin).origin !== origin ||
    !Number.isSafeInteger(days) ||
    days < 1 ||
    !Number.isFinite(new Date(now() + days * day).valueOf()) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(policy)
  )
    throw Error("Invalid inbox configuration");
  const key = Buffer.from(keyHex, "hex");
  const stamp = text => createHmac("sha256", key).update(text).digest("hex");
  const db = new DatabaseSync(file);
  const requests = new Map();
  const throttle = new Map();
  const cleanup = () => {
    const instant = now();
    for (const map of [requests, throttle])
      for (const [ip, rate] of map) if (instant >= rate.until) map.delete(ip);
    return db.prepare("DELETE FROM inquiries WHERE expires <= ?").run(instant).changes;
  };
  try {
    db.exec("PRAGMA busy_timeout=3000; PRAGMA secure_delete=ON; PRAGMA synchronous=FULL;");
    db.exec(
      "CREATE TABLE IF NOT EXISTS config (id INTEGER PRIMARY KEY, fingerprint TEXT NOT NULL);" +
        "CREATE TABLE IF NOT EXISTS inquiries (id TEXT PRIMARY KEY, dedupe TEXT UNIQUE NOT NULL, signature TEXT NOT NULL," +
        " created INTEGER NOT NULL, expires INTEGER NOT NULL, data BLOB NOT NULL);" +
        "CREATE INDEX IF NOT EXISTS expiry ON inquiries(expires);"
    );
    const fingerprint = stamp("inbox:v1|" + site + "|" + origin);
    db.prepare("INSERT OR IGNORE INTO config VALUES (1, ?)").run(fingerprint);
    if (db.prepare("SELECT fingerprint FROM config WHERE id=1").get().fingerprint !== fingerprint)
      throw Error("Database key, site or origin mismatch");
    cleanup();
  } catch (e) {
    db.close();
    throw e;
  }
  function charge(map, who, cap, at) {
    const rate = map.get(who);
    if (!rate || rate.until <= at) {
      if (map.size >= 10000) {
        cleanup();
        if (map.size >= 10000) fail(429);
      }
      map.set(who, { count: 1, until: at + interval });
    } else if (++rate.count > cap) fail(429);
  }
  function put(req, fields, source) {
    const created = now();
    const idempotencyKey = req.headers["idempotency-key"];
    const dedupe = stamp("id:" + idempotencyKey);
    const signature = stamp("payload:" + policy + JSON.stringify(fields));
    // A retry arriving just before the scheduled expiry sweep may reuse the key.
    db.prepare("DELETE FROM inquiries WHERE dedupe=? AND expires<=?").run(dedupe, created);
    const prior = db
      .prepare("SELECT id,signature FROM inquiries WHERE dedupe=? AND expires>?")
      .get(dedupe, created);
    if (prior) {
      if (prior.signature !== signature) fail(409);
      return [200, prior.id];
    }
    charge(throttle, source, 5, created);
    const id = randomBytes(8).toString("hex").toUpperCase();
    const iv = randomBytes(12);
    const expires = created + days * day;
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(Buffer.from([site, origin, id, created, expires].join("|")));
    const data = JSON.stringify({
      fields,
      consent: { policy, agreed: true, recordedAt: new Date(created).toISOString() },
    });
    const sealed = Buffer.concat([cipher.update(data, "utf8"), cipher.final()]);
    db.prepare("INSERT INTO inquiries VALUES(?,?,?,?,?,?)").run(
      id,
      dedupe,
      signature,
      created,
      expires,
      Buffer.concat([iv, cipher.getAuthTag(), sealed])
    );
    return [201, id];
  }
  function read(id) {
    const row = db.prepare("SELECT * FROM inquiries WHERE id=? AND expires>?").get(id, now());
    if (!row) return null;
    const bytes = Buffer.from(row.data);
    const decipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12));
    decipher.setAuthTag(bytes.subarray(12, 28));
    decipher.setAAD(Buffer.from([site, origin, id, row.created, row.expires].join("|")));
    return JSON.parse(
      Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString("utf8")
    );
  }
  const reply = (res, status, data) => {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (status === 429) res.setHeader("Retry-After", "600");
    if (status === 405) res.setHeader("Allow", "POST");
    res.writeHead(status);
    res.end(JSON.stringify(data));
  };
  async function handle(req, res) {
    try {
      if (req.url !== "/api/inquiries") fail(404);
      if (req.method !== "POST") fail(405);
      if (
        req.headers.origin !== origin ||
        (req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"] !== "same-origin")
      )
        fail(403);
      if (
        !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers["content-type"] || "") ||
        req.headers["content-encoding"]
      )
        fail(415);
      if (!uuid.test(req.headers["idempotency-key"] || "")) fail(400);
      const ip = trustProxy ? req.headers["x-real-ip"] : req.socket.remoteAddress;
      if (!ip || !isIP(ip)) fail(403);
      const source = stamp("rate:" + ip);
      charge(requests, source, 40, now());
      if (Number(req.headers["content-length"]) > maximum) fail(413);
      const chunks = [];
      let total = 0;
      for await (const chunk of req) {
        total += chunk.length;
        if (total > maximum) fail(413);
        chunks.push(chunk);
      }
      let json;
      try {
        json = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
      } catch {
        fail(400);
      }
      const [status, receipt] = put(req, validate(json, policy), source);
      reply(res, status, { accepted: true, receipt });
    } catch (e) {
      const code = [400, 403, 404, 405, 409, 413, 415, 422, 429].includes(e.status) ? e.status : 503;
      if (code === 503) console.error("Inquiry storage unavailable");
      if (!res.destroyed && !res.headersSent) reply(res, code, { accepted: false });
    }
  }
  return {
    handle,
    cleanup,
    read,
    erase(id) {
      if (!/^[A-F0-9]{16}$/.test(id ?? "")) throw Error("Receipt required");
      return db.prepare("DELETE FROM inquiries WHERE id=?").run(id).changes === 1;
    },
    close: () => db.close(),
    list: () =>
      db.prepare("SELECT id,created,expires FROM inquiries WHERE expires>? ORDER BY created DESC").all(now()),
  };
}
