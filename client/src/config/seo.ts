import { corporateNews } from "@/data/news";
import { guides } from "@/data/guides";
import { company, isLive, online } from "./company";

/**
 * ============================================================================
 * [중앙 집중형 SEO 관리 설정 파일 — (주)동성건설]
 * 정식 도메인 연결, 검색엔진(네이버·구글·Bing) 소유권 인증 코드 등록,
 * 페이지별 검색 제목·설명·키워드·색인 여부 수정은 모두 이 파일 한 곳에서 관리합니다.
 * 웹사이트 접속 주소 뒤에 `?seo=1`을 붙이면 화면 내 [SEO 진단 패널]이 열립니다.
 * ============================================================================
 */
export const seoConfig = {
  // Use VITE_SITE_URL to move both the paths and the metadata.
  siteUrl:
    (import.meta.env.VITE_SITE_URL || "https://eumditravel-oss.github.io/sample_site2/").replace(/\/+$/, "") + "/",
  isLive,
  siteName: company.name,
  locale: "ko_KR",
  language: "ko",
  ogImage: "og.png",
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: "(주)동성건설 토목·건축·외부시설 안내",
  defaultKeywords: [company.name],
  // 검색엔진 웹마스터 도구 소유권 확인 메타태그 코드 (발급받은 content 값만 입력하면 전 페이지 <head>에 자동 삽입)
  verification: {
    naver: null as string | null, // 예: "a1b2c3d4e5f6..." (네이버 서치어드바이저)
    google: null as string | null, // 예: "xyz123..." (Google Search Console)
    bing: null as string | null, // 예: "123ABC..." (Bing Webmaster Tools)
  },
} as const;

export const siteUrl = seoConfig.siteUrl;

export type SeoPageEntry = {
  title: string;
  description: string;
  keywords: string[];
  heading: string;
  breadcrumb: string;
  indexable: boolean;
};

export const seoPages: Record<string, SeoPageEntry> = {
  "/": {
    title: "토목·건축·외부시설 공사와 프로젝트 검토",
    description:
      "도로와 부지조성, 업무시설과 물류센터 건축, 단지 외부시설 정비의 사업 범위와 프로젝트별 검토 자료를 안내합니다.",
    keywords: ["동성건설", "(주)동성건설", "토목건축", "종합건설사", "인프라시공", "건축시공"],
    heading: "도시를 움직이는 기반을 구축합니다.",
    breadcrumb: "홈",
    indexable: true,
  },
  "/company": {
    title: "기업정보와 프로젝트 수행 절차",
    description:
      "동성건설의 토목·건축·외부시설 분야와 경영철학을 소개하고 설계도서 검토부터 공정 관리, 준공 인계까지의 절차를 안내합니다.",
    keywords: ["동성건설 기업정보", "동성건설 회사소개", "건설사 경영철학", "프로젝트 수행체계"],
    heading: "기업정보",
    breadcrumb: "기업정보",
    indexable: true,
  },
  "/business": {
    title: "사업영역 | 토목·건축·외부시설",
    description:
      "부지조성부터 물류센터 건축, 단지 내 도로와 광장 정비까지 세 사업 분야의 차이와 관련 공종을 살펴보고 분야별 문의 자료를 확인하세요.",
    keywords: ["토목사업", "건축사업", "부지조성", "물류센터건축", "공장신축", "부대토목"],
    heading: "사업영역",
    breadcrumb: "사업영역",
    indexable: true,
  },
  "/projects": {
    title: "도로·업무시설·물류센터 등 공종별 검토 사례",
    description:
      "도로와 교량, 산업 부지, 업무시설과 물류센터 등 여섯 가지 예시를 통해 주요 공사 범위와 품질 검토 항목을 시설 유형별로 비교하세요.",
    keywords: ["동성건설 프로젝트", "토목시공역량", "건축포트폴리오", "산업시설시공", "구조물검측"],
    heading: "프로젝트",
    breadcrumb: "프로젝트",
    indexable: true,
  },
  "/quality": {
    title: "품질 관리 절차와 현장 안전 원칙",
    description:
      "설계도서와 자재 검토, 다음 공정 전 확인할 항목을 설명합니다. 작업 전 점검과 현장 운영에 관한 안전 원칙도 확인할 수 있습니다.",
    keywords: ["건설품질관리", "안전보건경영", "위험성평가", "현장안전원칙", "동성건설 품질안전"],
    heading: "품질·안전",
    breadcrumb: "품질·안전",
    indexable: true,
  },
  "/news": {
    title: "프로젝트 검토와 문의 이용 안내",
    description:
      "사업별 기초 자료, 품질 검토 기록, 이메일 초안과 문의 내용 복사 기능 등 프로젝트를 준비할 때 자주 필요한 정보를 정리했습니다.",
    keywords: ["동성건설 소식", "동성건설 공지사항", "프로젝트 검토 안내"],
    heading: "뉴스룸",
    breadcrumb: "뉴스룸",
    indexable: true,
  },
  "/contact": {
    title: online ? "프로젝트 문의와 검토 자료 준비" : "프로젝트 문의와 검토 자료 준비 초안",
    description: online
      ? "시공 위치와 공종, 희망 일정과 문의 내용을 정리해 담당자에게 보내세요. 접수가 완료되면 접수번호를 확인할 수 있습니다."
      : isLive ? "검토에 필요한 위치, 공종과 희망 일정 등을 정리하세요. 내용을 복사하거나 메일 앱으로 옮겨 확인 후 직접 발송할 수 있습니다."
        : "공종과 희망 일정 등을 정리하고 예시로 문의 초안을 미리 볼 수 있는 검토용 화면입니다. 이 화면에서는 실제 문의를 접수하지 않습니다.",
    keywords: ["동성건설 문의", "공사견적문의", "토목건축상담", "프로젝트 기술검토"],
    heading: "프로젝트 문의",
    breadcrumb: "프로젝트 문의",
    indexable: true,
  },
  "/privacy": {
    title: "개인정보처리방침",
    description:
      "문의 작성, 복사, 저장과 전달 과정에서 처리하는 정보와 이용 목적, 보관 기준 및 개인정보 관련 문의 방법을 안내합니다.",
    keywords: ["동성건설 개인정보처리방침"],
    heading: "개인정보처리방침",
    breadcrumb: "개인정보처리방침",
    indexable: false,
  },
  "/terms": {
    title: "이용약관",
    description: "공사 안내와 사진, 문의 작성 도구의 이용 범위 및 이용자와 회사가 지켜야 하는 사항을 확인하세요.",
    keywords: ["동성건설 이용약관"],
    heading: "이용약관",
    breadcrumb: "이용약관",
    indexable: false,
  },
  "/email-policy": {
    title: "이메일무단수집거부",
    description:
      "이메일 주소의 무단 수집 거부 안내와 공사 문의에 사용할 이메일 주소의 공개 여부를 확인할 수 있습니다.",
    keywords: ["이메일무단수집거부"],
    heading: "이메일무단수집거부",
    breadcrumb: "이메일무단수집거부",
    indexable: false,
  },
};

for (const guide of guides) {
  seoPages["/business/" + guide.slug] = {
    title: guide.heading,
    heading: guide.heading,
    breadcrumb: guide.heading,
    description: guide.lead,
    keywords: [guide.heading],
    indexable: true,
  };
}

for (const post of corporateNews) {
  seoPages["/news/" + post.slug] = {
    title: post.title,
    heading: post.title,
    breadcrumb: post.title,
    description: post.summary,
    keywords: [post.category, post.checkTitle],
    indexable: true,
  };
}

export const seoAliases: Record<string, string> = {
  "/company/philosophy": "/company",
  "/quality/safety": "/quality",
  "/services": "/business",
  "/services/scope": "/business",
  "/services/promise": "/quality",
  "/gallery": "/projects",
  "/consultation": "/contact",
  "/consultation/list": "/contact",
  "/notices": "/news",
  "/notices/pre-check": "/quality",
  "/location": "/contact",
};

export function seoForPath(path: string) {
  const normalized = path.split(/[?#]/, 1)[0].replace(/\/+$/, "") || "/";
  const canonicalPath = Object.prototype.hasOwnProperty.call(seoAliases, normalized) ? seoAliases[normalized] : normalized;
  const page = Object.prototype.hasOwnProperty.call(seoPages, canonicalPath) ? seoPages[canonicalPath] : null;
  if (!page) return null;
  const isAlias = normalized !== canonicalPath;
  const url = canonicalPath === "/" ? siteUrl : `${siteUrl}${canonicalPath.slice(1)}/`;
  const ogImageUrl = `${siteUrl}${seoConfig.ogImage}`;
  const robots =
    isLive && page.indexable && !isAlias
      ? "index,follow,max-image-preview:large,max-snippet:-1"
      : isLive && page.indexable
        ? "index,follow"
        : "noindex,follow";
  return {
    ...page,
    indexable: isLive && page.indexable && !isAlias,
    routePath: normalized,
    canonicalPath,
    url,
    ogImageUrl,
    robots,
    keywordString: [...new Set([company.name, ...page.keywords])].join(", "),
    socialType: corporateNews.some(item => "/news/" + item.slug === canonicalPath) ? "article" : "website",
    pageTitle: `${page.title} | ${company.name}${isLive ? "" : " · 시안"}`,
  };
}

export function indexableRoutes() {
  if (!isLive) return [];
  return Object.entries(seoPages)
    .filter(([, entry]) => entry.indexable)
    .map(([route]) => route);
}

export function structuredData(page: NonNullable<ReturnType<typeof seoForPath>>) {
  const siteId = siteUrl + "#website";
  const orgId = siteUrl + "#organization";
  const crumbId = page.url + "#breadcrumb";
  const graph: Record<string, unknown>[] = [];
  // A trading name in a mock-up does not establish a local business or a publisher.
  const approved = company.identityVerified && Boolean(company.legalName);
  if (approved) {
    graph.push({
      "@type": company.address ? "GeneralContractor" : "Organization",
      "@id": orgId,
      name: company.name,
      legalName: company.legalName,
      alternateName: company.nameEn,
      areaServed: company.serviceRegion,
      url: siteUrl,
      logo: siteUrl + "dongseong-logo.svg",
      image: page.ogImageUrl,
      ...(company.phone && { telephone: company.phone }),
      ...(company.email && { email: company.email }),
      ...(company.fax && { faxNumber: company.fax }),
      ...(company.address && {
        address: { "@type": "PostalAddress", streetAddress: company.address, addressCountry: "KR" },
      }),
    });
  }
  graph.push({
    "@type": "WebSite",
    "@id": siteId,
    name: seoConfig.siteName,
    url: siteUrl,
    inLanguage: "ko-KR",
    ...(approved && { publisher: { "@id": orgId } }),
  });
  const post = corporateNews.find(item => "/news/" + item.slug === page.canonicalPath);
  const isHome = page.canonicalPath === "/";
  const guide = guides.find(item => "/business/" + item.slug === page.canonicalPath);
  graph.push({
    "@type": "WebPage",
    "@id": page.url + "#webpage",
    url: page.url,
    name: page.pageTitle,
    description: page.description,
    inLanguage: "ko-KR",
    isPartOf: { "@id": siteId },
    ...(approved && { about: { "@id": orgId } }),
    ...(approved && guide && {
      mainEntity: {
        "@type": "Service",
        "@id": page.url + "#service",
        url: page.url,
        name: guide.heading,
        serviceType: guide.heading,
        description: guide.lead,
        areaServed: company.serviceRegion,
        provider: { "@id": orgId },
      },
    }),
    ...(post && {
      mainEntity: {
        "@type": "Article",
        "@id": page.url + "#article",
        mainEntityOfPage: { "@id": page.url + "#webpage" },
        headline: post.title,
        inLanguage: "ko-KR",
        articleSection: post.category,
        description: post.summary,
        articleBody: [...post.paragraphs, post.checkTitle, ...post.checks].join("\n"),
        ...(post.date && { datePublished: post.date }),
        ...(approved && { author: { "@id": orgId }, publisher: { "@id": orgId } }),
      },
    }),
    ...(!isHome && { breadcrumb: { "@id": crumbId } }),
  });
  if (!isHome) {
    const trail = [{ name: "홈", item: siteUrl }];
    if (post) trail.push({ name: "뉴스룸", item: siteUrl + "news/" });
    if (guide) trail.push({ name: "사업영역", item: siteUrl + "business/" });
    trail.push({ name: page.breadcrumb, item: page.url });
    graph.push({
      "@type": "BreadcrumbList",
      "@id": crumbId,
      itemListElement: trail.map((entry, i) => ({ "@type": "ListItem", position: i + 1, ...entry })),
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}
