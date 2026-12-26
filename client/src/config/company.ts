// This constant also keeps unapproved long-form policy drafts out of the browser bundle.
export const policiesApproved = false as boolean;

export const company = {
  // Set these only after checking the company identity, content and policy texts.
  identityVerified: false as boolean,
  policiesApproved,
  contentApproved: false as boolean,
  mediaApproved: false as boolean,
  name: "(주)동성건설",
  legalName: "주식회사 동성건설",
  nameEn: "DONGSEONG CONSTRUCTION CO., LTD.",
  ceo: null as string | null,
  businessNumber: null as string | null,
  licenseInfo: null as string | null,
  phone: null as string | null,
  fax: null as string | null,
  email: null as string | null,
  address: null as string | null,
  hours: "운영시간 확인 중",
  serviceRegion: "시공 가능 지역 확인 중",
  retentionNotice: null as string | null,
  privacyOfficer: null as string | null,
  privacyDepartment: "담당 부서 확인 중",
  policyEffectiveDate: null as string | null,
  copyright: `© 2026 DONGSEONG CONSTRUCTION CO., LTD. ALL RIGHTS RESERVED.`,
} as const;

export const businessDisplayName = company.identityVerified
  ? company.legalName + " (" + company.name + ")"
  : company.name + " · 업체 확인 중";
export const hasPublishedContact = Boolean(company.phone || company.email || company.address);
