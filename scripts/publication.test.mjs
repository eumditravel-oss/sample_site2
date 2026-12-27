import test from "node:test";
import assert from "node:assert/strict";
import { launchIssues, verifyPublication } from "./publication.mjs";

// Local unit test only. Addresses never become public build inputs or receive mail.
const c = {
  identityVerified: true,
  mediaApproved: true,
  contentApproved: true,
  policiesApproved: true,
  receiverVerified: true,
  name: "QA",
  legalName: "QA Co.",
  nameEn: "QA Co.",
  ceo: null,
  businessNumber: null,
  licenseInfo: null,
  email: "contact@firm.example.net.invalidhost",
  phone: "02-000-1234",
  address: "QA 오피스",
  delivery: "mail",
  privacyDepartment: "QA 사무실",
  privacyOfficer: "QA Manager",
  serviceRegion: "QA 지역",
  hours: "평일 9~18시",
  policyEffectiveDate: "2025-01-01",
  retentionNotice: "접수일부터 30일 보관 후 삭제",
  processingNotice: "위탁 및 접속 기록 안내 문구",
};
const url = "https://firm.example.net.invalidhost/";
test("no production mode without explicit approvals and a deployment origin", () => {
  assert.deepEqual(launchIssues(c, url), []);
  for (const k of [
    "identityVerified",
    "contentApproved",
    "mediaApproved",
    "policiesApproved",
    "receiverVerified",
  ])
    assert.ok(launchIssues({ ...c, [k]: false }, url).length, k);
  for (const k of [
    "email",
    "phone",
    "address",
    "privacyOfficer",
    "privacyDepartment",
    "serviceRegion",
    "hours",
    "policyEffectiveDate",
    "processingNotice",
    "retentionNotice",
    "legalName",
    "name",
    "nameEn",
  ])
    assert.ok(launchIssues({ ...c, [k]: null }, url).length, k);
  for (const endpoint of [
    "http://test.example/",
    "https://host.github.io/site/",
    "https://host.github.io/",
    url + "site/",
    url + "?draft=1",
    "https://localhost.local",
    "https://broken-.co.kr",
    "https://abc.github.io.",
    "https://user@test.invalid/",
    "https://localhost",
    "https://127.0.0.1/",
  ])
    assert.ok(launchIssues(c, endpoint).length, endpoint);
});
test("reject placeholders, invalid dates, unsuitable contact values and conflicting retention", () => {
  for (const patch of [
    { ceo: "확인 중" },
    { businessNumber: "확인 후 고시" },
    { licenseInfo: "등록 정보 확인 중" },
    { phone: 1234567 },
    { fax: "wrong" },
    { email: "test@-bad.com" },
    { email: "bad.@firm.co.kr" },
    { phone: "000-0000-0000" },
    { phone: "02-123-1234 extra" },
    { email: "info@example.com" },
    { email: "qa@example.invalid" },
    { email: "invalid@" },
    { policyEffectiveDate: "2025-02-29" },
    { policyEffectiveDate: "01/01/25" },
    { policyEffectiveDate: "2099-01-01" },
    { delivery: "inbox", inboxDays: 3 },
    { delivery: "inbox", inboxDays: 5, retentionNotice: "15일 보관" },
    { delivery: "none" },
    { delivery: "inbox" },
  ])
    assert.ok(launchIssues({ ...c, ...patch }, url).length, JSON.stringify(patch));
  assert.deepEqual(launchIssues({ ...c, delivery: "inbox", inboxDays: 30 }, url), []);
});
test("preview and live config do not substitute for each other", () => {
  assert.throws(
    () =>
      verifyPublication("dist/public", {
        company: { ...c, receiverVerified: false },
        siteUrl: url,
        isLive: true,
      }),
    /Approval required/
  );
});

import { publishedProfile } from "./profile.mjs";
import { readFileSync, writeFileSync, mkdtempSync, rmdirSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("review ignores all approvals and Pages cannot request a live build", () => {
  assert.deepEqual(publishedProfile({ mode: "preview", file: "missing-file" }), {});
  assert.throws(() => publishedProfile({ mode: "live", pages: true }), /review builds/);
  assert.throws(() => publishedProfile({ mode: "live" }), /SITE_PROFILE_FILE/);
  assert.throws(
    () =>
      publishedProfile({
        mode: "live",
        project: process.cwd(),
        file: join(process.cwd(), "ops/profile.sample.json"),
      }),
    /outside the project/
  );
});
test("approved fields are public, site-specific and bound to the approved origin", () => {
  const sample = JSON.parse(readFileSync("ops/profile.sample.json", "utf8"));
  const directory = mkdtempSync(join(tmpdir(), "public-profile-"));
  const file = join(directory, "sample.json");
  const config = { mode: "live", project: process.cwd(), file, sample, site: sample.site, url };
  const defaults = {
    ...sample,
    ...c,
    name: sample.name,
    nameEn: sample.nameEn,
    legalName: sample.legalName,
    origin: new URL(url).origin,
  };
  const load = extra => {
    writeFileSync(file, JSON.stringify({ ...defaults, ...extra }));
    return publishedProfile(config);
  };
  try {
    const actual = load({});
    assert.equal(actual.email, defaults.email);
    assert.ok(!Object.hasOwn(actual, "origin") && !Object.hasOwn(actual, "site"));
    assert.throws(() => load({ site: "other" }), /does not match/);
    assert.throws(() => load({ origin: "https://other.invalid" }), /does not match/);
    assert.throws(() => load({ unusedPrivateValue: true }), /Unrecognized approval field/);
    assert.throws(() => load({ name: "other" }), /brand text/);
    assert.throws(() => load({ inboxDays: 30 }), /inboxDays/);
    assert.throws(() => load({ receiverVerified: false }), /수신 경로 검증/);
  } finally {
    unlinkSync(file);
    rmdirSync(directory);
  }
});
test("private files cannot enter the static artifact", () => {
  const directory = mkdtempSync(join(tmpdir(), "artifact-"));
  try {
    for (const name of [
      ".env",
      "customer.sqlite",
      "admin.key",
      "private.approved.json",
      "bundle.js.map",
      "draft.txt",
    ]) {
      const file = join(directory, name);
      writeFileSync(file, "");
      try {
        assert.throws(
          () => verifyPublication(directory, { company: c, isLive: false, siteUrl: url }),
          /Unexpected/
        );
      } finally {
        unlinkSync(file);
      }
    }
  } finally {
    rmdirSync(directory);
  }
});
