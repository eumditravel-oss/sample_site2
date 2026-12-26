import { createServer } from "vite";

// A preview build may be reviewed without inventing any business data.
// Use this check separately before switching on customer-facing operations.
const vite = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: "custom",
  mode: "production",
});
const [{ company }, { seoConfig }] = await Promise.all([
  vite.ssrLoadModule("/src/config/company.ts"),
  vite.ssrLoadModule("/src/config/seo.ts"),
]).finally(() => vite.close());
const flags = [
  ["identityVerified", "상호·사업자 정보 승인"],
  ["contentApproved", "시공 범위·콘텐츠 승인"],
  ["mediaApproved", "로고·사진 사용 승인"],
  ["policiesApproved", "고지 문안 검토 및 승인"],
];
const fields = [
  ["name", "상호"],
  ["legalName", "정식 법인명"],
  ["address", "소재지"],
  ["phone", "대표번호"],
  ["email", "문의 수신 이메일"],
  ["hours", "상담 시간"],
  ["serviceRegion", "대응 지역"],
  ["privacyDepartment", "개인정보 문의 부서"],
  ["privacyOfficer", "개인정보 담당자"],
  ["retentionNotice", "메일 보관 및 삭제 안내"],
  ["policyEffectiveDate", "고지 시행일"],
];
const outstanding = flags.filter(([key]) => !company[key]).map(([, label]) => label);
for (const [key, label] of fields) {
  if (!company[key]?.trim() || /확인 중|준비 중|예정|예시/.test(company[key])) outstanding.push(label);
}
if (company.email && !/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(company.email))
  outstanding.push("수신 이메일 형식");
if (company.phone && !/^\d{7,15}$/.test(company.phone.replace(/\D/g, ""))) outstanding.push("대표번호 형식");
if (company.policyEffectiveDate && !Number.isFinite(Date.parse(company.policyEffectiveDate)))
  outstanding.push("시행일 형식 YYYY-MM-DD");
console.log("공개 주소", seoConfig.siteUrl);
if (outstanding.length) {
  console.error("정식 운영 전에 확인할 항목", outstanding.join(", "));
  process.exitCode = 1;
} else console.log("운영 정보 입력 확인 완료. 실제 수신 및 공개 권한 확인은 별도로 진행하세요.");
if (!Object.values(seoConfig.verification).some(Boolean))
  console.info("검색 도구 메타 인증값 미등록. DNS 등 다른 인증 방식은 해당 서비스에서 확인하세요.");
