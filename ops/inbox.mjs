import { createInterface } from "node:readline/promises";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { readFileSync, existsSync } from "node:fs";
import { openInbox, dbPath } from "./store.mjs";

process.umask(0o077);
const project = dirname(dirname(fileURLToPath(import.meta.url)));
const settings = JSON.parse(readFileSync(join(project, "dist/inquiry.json"), "utf8"));
const root = join(project, "dist/public");
const html = readFileSync(join(root, "contact/index.html"), "utf8");
const command = process.argv[2];
if (
  settings.site !== "sample_site2" ||
  settings.mode !== "inbox" ||
  settings.build !== "live" ||
  !html.includes('data-delivery="inbox"') ||
  !html.includes('data-policy="' + settings.policy + '"') ||
  !html.includes('data-days="' + settings.days + '"') ||
  !html.includes('href="' + settings.origin + '/contact/"') ||
  !html.includes('name="robots" content="index,follow,')
)
  throw Error("Approved online build required");
const file = dbPath(process.env.INBOX_DB || "", root);
if (!["init", "serve", "list", "read", "erase", "purge"].includes(command))
  throw Error("Use init, serve, list, read <id>, erase <id> or purge");
if (command !== "init" && !existsSync(file)) throw Error("Run init once before use");
const store = openInbox({
  file,
  keyHex: process.env.INBOX_KEY,
  origin: settings.origin,
  policy: settings.policy,
  days: settings.days,
  trustProxy: true,
});
if (command === "serve") {
  const port = Number(process.env.PORT || "8787");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error("Invalid PORT");
  const http = createServer(
    { requestTimeout: 15000, headersTimeout: 10000, maxHeaderSize: 8192 },
    store.handle
  );
  http.setTimeout(20000, socket => socket.destroy());
  // The only public route is POST through a TLS proxy that overwrites X-Real-IP.
  http.listen(port, "127.0.0.1", () => console.info("Inbox listening on loopback " + port));
  const timer = setInterval(() => {
    try {
      store.cleanup();
    } catch {
      console.error("Expiry cleanup failed");
    }
  }, 60000);
  timer.unref();
  function stop() {
    clearInterval(timer);
    http.close(() => store.close());
  }
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
} else {
  try {
    if (command === "init") console.info("Inbox ready");
    if (command === "list") {
      console.table(
        store.list().map(r => ({
          receipt: r.id,
          received: new Date(r.created).toISOString(),
          expires: new Date(r.expires).toISOString(),
        }))
      );
    }
    if (command === "read") {
      if (!process.stdout.isTTY) throw Error("Use a private interactive terminal");
      const id = process.argv[3];
      if (!/^[A-F0-9]{16}$/.test(id ?? "")) throw Error("Receipt required");
      const data = store.read(id);
      if (!data) throw Error("Receipt missing or expired");
      console.log(JSON.stringify(data, null, 2));
    }
    if (command === "erase") {
      if (!process.stdin.isTTY || !process.stdout.isTTY) throw Error("Use a private interactive terminal");
      const id = process.argv[3];
      if (!/^[A-F0-9]{16}$/.test(id ?? "")) throw Error("Receipt required");
      const input = createInterface({ input: process.stdin, output: process.stdout });
      try {
        const confirmation = await input.question(
          "영구 삭제할 접수번호를 다시 입력하세요. 취소하려면 Enter를 누르세요. "
        );
        if (confirmation !== id) throw Error("Cancelled");
        if (!store.erase(id)) throw Error("Receipt missing or expired");
        console.info("Inquiry erased");
      } finally {
        input.close();
      }
    }
    if (command === "purge") {
      store.cleanup();
      console.info("Expiry check finished");
    }
  } finally {
    store.close();
  }
}
