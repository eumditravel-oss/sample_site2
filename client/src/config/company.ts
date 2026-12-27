// Publication is opt-in. Pages uses the review build regardless of the Git branch.
declare const __DELIVERY_MODE__: "preview" | "live";
export const isLive = __DELIVERY_MODE__ === "live";

// Public design defaults. Never put private approvals or secrets in this repository.
const defaults = {
  identityVerified: false as boolean,
  policiesApproved: false as boolean,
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
  delivery: "mail" as "mail" | "inbox",
  receiverVerified: false as boolean,
  processingNotice: null as string | null,
  inboxDays: null as number | null,
  retentionNotice: null as string | null,
  privacyOfficer: null as string | null,
  privacyDepartment: "담당 부서 확인 중",
  policyEffectiveDate: null as string | null,
  copyright: `© 2026 DONGSEONG CONSTRUCTION CO., LTD. ALL RIGHTS RESERVED.`,
} as const;

declare const __PUBLIC_PROFILE__: Partial<typeof defaults>;
export const company = isLive ? { ...defaults, ...__PUBLIC_PROFILE__ } : defaults;
export const policiesApproved = isLive && company.policiesApproved;
export const businessDisplayName = company.identityVerified
  ? company.legalName + " (" + company.name + ")"
  : company.name;
export const hasPublishedContact = Boolean(company.phone || company.email || company.address);
export const delivery = isLive ? company.delivery : "preview";
export const online = delivery === "inbox";
export const communication = online
  ? "문의 접수 버튼을 누르면 작성 내용과 동의 기록이 담당자용 접수함으로 전송됩니다. 접수번호가 표시되면 접수가 완료됩니다."
  : isLive
    ? "작성 내용은 이 사이트로 전송되지 않습니다. 메일 앱에서 받는 사람과 내용을 확인한 뒤 직접 보내세요."
    : "이 시안에서는 실제 문의가 접수되지 않습니다. 예시로 작성한 내용은 이 탭에서만 확인할 수 있습니다.";
export const retention = company.retentionNotice || "이 시안은 입력한 내용을 서버에 저장하지 않습니다.";
export const collectionFields = "회사 또는 기관명, 담당자, 회신 연락처, 프로젝트 부문, 현장 지역, 예정 시기와 문의 내용" +
  (online ? ", 동의 시각 및 고지 버전" : isLive ? ", 발송 시 발신 이메일 주소" : "");
