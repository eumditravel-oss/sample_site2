import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const pending =
  /확인\s*중|등록\s*준비\s*중|준비\s*중|확인\s*후\s*고시|고시\s*예정|미정|미확정|공개\s*예정|업체\s*확인용\s*시안|검토\s*중입니다|입력\s*예정|예시|테스트|가상\s*업체|TBD|TODO|placeholder/i;
const flags = {
  identityVerified: "상호·사업자 정보 승인",
  contentApproved: "시공 범위·콘텐츠 승인",
  mediaApproved: "로고·사진 사용 승인",
  policiesApproved: "고지 문안 검토 및 승인",
};
const required = {
  name: "상호",
  legalName: "정식 법인명",
  nameEn: "영문명",
  address: "소재지",
  phone: "대표번호",
  email: "문의 수신 이메일",
  hours: "상담 시간",
  serviceRegion: "대응 지역",
  privacyDepartment: "개인정보 문의 부서",
  privacyOfficer: "개인정보 담당자",
  retentionNotice: "보관 및 삭제 기준",
  policyEffectiveDate: "고지 시행일",
  processingNotice: "호스팅·접속 기록 및 위탁 처리 안내",
};
export const fieldLabels = {
  ...required,
  ceo: "대표자",
  businessNumber: "사업자등록번호",
  licenseInfo: "건설업 등록",
  fax: "팩스",
};

function validPhone(value) {
  if (typeof value !== "string" || !/^\+?[\d() .-]+$/.test(value)) return false;
  const digits = value.replace(/\D/g, "");
  return /^\d{7,15}$/.test(digits) && !/^0+$|^010(?:00000000|12345678)$/.test(digits);
}
function validHost(name) {
  return (
    name.length <= 253 &&
    name.includes(".") &&
    !/\.\d+$/.test(name) &&
    name.split(".").every(s => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(s)) &&
    !/(^|\.)example\.(net|com|org)$|\.(localhost|invalid|test|example|local)$/i.test(name)
  );
}
function validEmail(email) {
  if (typeof email !== "string" || email.length > 254) return false;
  const [local, host, ...rest] = email.split("@");
  return Boolean(
    host &&
      !rest.length &&
      local.length <= 64 &&
      /^[A-Za-z0-9_+-]+(?:\.[A-Za-z0-9_+-]+)*$/.test(local) &&
      validHost(host)
  );
}

export function launchIssues(c, url) {
  const issues = Object.keys(flags)
    .filter(k => c[k] !== true)
    .map(k => flags[k]);
  for (const [key, label] of Object.entries(fieldLabels)) {
    const value = c[key];
    if (value == null && !Object.hasOwn(required, key)) continue;
    if (
      typeof value !== "string" ||
      !value.trim() ||
      value !== value.trim() ||
      pending.test(value) ||
      /[\x00-\x1f\x7f<>]|○○|^(?:-+|비공개|해당\s*없음|N\/A)$/i.test(value)
    )
      issues.push(label);
  }
  if (c.email && !validEmail(c.email)) issues.push("수신 이메일 형식");
  if (c.phone && !validPhone(c.phone)) issues.push("대표번호 형식");
  if (c.fax && !validPhone(c.fax)) issues.push("팩스번호 형식");
  if (c.businessNumber && !/^\d{3}-?\d{2}-?\d{5}$/.test(c.businessNumber)) issues.push("사업자등록번호 형식");
  const date = c.policyEffectiveDate;
  if (
    date &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date ||
      date > new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10))
  )
    issues.push("고지 시행일 형식·효력");
  if (!["mail", "inbox"].includes(c.delivery)) issues.push("문의 방식");
  if (
    c.delivery === "inbox" &&
    (!Number.isSafeInteger(c.inboxDays) ||
      c.inboxDays < 1 ||
      !Number.isFinite(new Date(Date.now() + c.inboxDays * 86400000).valueOf()) ||
      !new RegExp("(?:^|[^0-9])" + c.inboxDays + "\\s*일").test(c.retentionNotice || ""))
  )
    issues.push("온라인 접수함 보관 일수와 고지");
  if (c.receiverVerified !== true) issues.push("수신 경로 검증");
  try {
    const u = new URL(url);
    if (
      u.protocol !== "https:" ||
      u.username ||
      u.password ||
      u.search ||
      u.hash ||
      u.port ||
      u.pathname !== "/" ||
      !validHost(u.hostname) ||
      /(^|\.)github\.io$/i.test(u.hostname) ||
      ![u.origin, u.origin + "/"].includes(url)
    )
      throw Error("canonical domain");
  } catch {
    issues.push("정식 호스팅의 루트 HTTPS 주소");
  }
  return issues;
}

function* htmlFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    assert.ok(!entry.isSymbolicLink(), "Symbolic links are not published");
    assert.ok(
      !entry.name.startsWith(".") || (entry.isFile() && [".gitkeep", ".nojekyll"].includes(entry.name)),
      "Unexpected hidden file " + file
    );
    if (entry.isDirectory()) {
      assert.ok(
        !["ops", "inbox-data", "node_modules", "__manus__"].includes(entry.name) || !readdirSync(file).length,
        "Private directory in public build " + file
      );
      yield* htmlFiles(file);
    } else if (entry.isFile() && entry.name.endsWith(".html")) yield file;
    else
      assert.ok(
        entry.isFile() &&
          (/\.(?:js|css|avif|webp|jpe?g|png|svg|woff2|ico)$/i.test(entry.name) ||
            /^(?:\.nojekyll|\.gitkeep|robots\.txt|rss\.xml|sitemap\.xml|[\w-]+-OFL\.txt)$/.test(entry.name)),
        "Unexpected public asset " + file
      );
  }
}

// Read rendered HTML, including alternate paths. Ignore input examples and JavaScript.
export function verifyPublication(folder, { company, isLive, siteUrl }) {
  if (isLive) assert.deepEqual(launchIssues(company, siteUrl), [], "Approval required");
  let count = 0;
  for (const file of htmlFiles(folder)) {
    count++;
    const html = readFileSync(file, "utf8");
    const robots = [...html.matchAll(/<meta name="robots" content="([^"]+)"/gi)];
    assert.equal(robots.length, 1, file + " must have one robots directive");
    if (!isLive) {
      assert.equal(robots[0][1], "noindex,follow", file);
      assert.ok(
        !/href="(?:tel:|mailto:)|type="application\/rss\+xml"|name="(?:google-site-verification|naver-site-verification|msvalidate\.01)"/.test(
          html
        ),
        file
      );
      continue;
    }
    const body = html
      .replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ");
    const residue = body.match(
      /확인\s*중|등록\s*준비\s*중|공식\s*서류\s*확인|확인\s*후\s*고시|고시\s*예정|업체\s*확인용\s*시안|시안에서는|문안\s*확인|검토용\s*시안|시안용\s*예시|미확정|미등록\s*정보|LOCAL-TEST-|QA_DRAFT_MARKER|수신처가\s*확인되기\s*전/
    );
    assert.ok(!residue, file + " unfinished text: " + residue?.[0]);
    if (html.includes("<footer")) {
      assert.ok(html.includes('href="tel:' + company.phone.replace(/[^\d+]/g, "") + '"'), file + " phone");
      assert.ok(html.includes('href="mailto:' + company.email + '"'), file + " email");
    }
    assert.ok(!/https:\/\/eumditravel-oss\.github\.io\/sample_site[12]\//.test(html), file + " preview URL");
  }
  assert.ok(count > 10, "Incomplete build");
  const home = readFileSync(join(folder, "index.html"), "utf8");
  assert.ok(
    home.includes('rel="canonical" href="' + siteUrl + '"'),
    "Canonical domain does not match the build"
  );
  assert.equal(home.includes('name="robots" content="index,follow,'), isLive, "Wrong homepage indexing mode");
  assert.equal(home.includes('type="application/rss+xml"'), isLive, "Wrong feed discovery mode");
  const mode = isLive ? company.delivery : "preview";
  const form = readFileSync(join(folder, "contact", "index.html"), "utf8");
  assert.ok(form.includes('data-delivery="' + mode + '"'), "Wrong inquiry mode");
  const policies = ["privacy", "terms", "email-policy"].map(r =>
    readFileSync(join(folder, r, "index.html"), "utf8")
  );
  for (const html of policies) {
    if (isLive) assert.ok(html.includes(company.policyEffectiveDate), "Missing effective date");
    else assert.ok(html.includes("정식 문안과 시행일은 업체 확인 중"), "Unapproved text");
  }
  if (isLive) {
    const escape = s =>
      s
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#x27;");
    const retention = escape(company.retentionNotice);
    assert.ok(policies[0].split(retention).length >= 3 && form.includes(retention), "Retention mismatch");
    assert.ok(policies[0].includes(escape(company.processingNotice)), "Processing notice missing");
    assert.ok(
      !/상담 종결 후 지체 없이 파기|Zero-Storage|GitHub Pages/.test(
        policies[0].replaceAll(retention, "").replaceAll(escape(company.processingNotice), "")
      ),
      "Old policy text"
    );
  }
  return count;
}
