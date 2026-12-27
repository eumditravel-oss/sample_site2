import { Link } from "wouter";
import { SiteFrame, LegalSubNav } from "./SiteShell";

const notices = [
  {
    title: "개인정보처리방침",
    label: "PRIVACY",
    summary: "문의 초안과 개인정보 처리 안내",
    sections: [
      [
        "화면에 입력하는 정보",
        "가상의 회사·기관명, 담당자, 연락처, 프로젝트 부문, 현장 지역, 예정 시기와 문의 내용을 입력해 볼 수 있습니다. 입력값은 현재 열린 사이트의 메모리에만 유지됩니다. 새로고침하거나 탭을 닫으면 작성 중인 내용이 사라집니다.",
      ],
      [
        "미리보기, 복사 및 파일 저장",
        "미리보기는 이 탭에만 표시되며 실제 문의를 접수하거나 메일 앱을 열지 않습니다. 복사한 내용은 기기 클립보드에, 저장한 파일은 기기에 남습니다. 양식에서 지워도 별도로 복사하거나 저장한 내용은 그대로 남습니다.",
      ],
      [
        "보관과 문의",
        "시안에서 작성한 내용은 사이트 서버로 전송되지 않습니다. 사이트의 브라우저 저장소에도 기록하지 않습니다. 접속 기록의 처리 범위와 개인정보 문의처는 업체 확인 중입니다. 실제 이름, 연락처, 주소나 계약서 내용은 입력하지 마세요.",
      ],
    ],
  },
  {
    title: "이용약관",
    label: "TERMS OF USE",
    summary: "자료 이용과 상담 준비 안내",
    sections: [
      [
        "시공 분야와 사진",
        "사진과 공종별 예시는 작업 내용을 이해하기 위한 자료입니다. 실제 수행 실적·시공 가능 지역·일정은 업체 확인이 필요합니다.",
      ],
      [
        "견적 및 상담",
        "가이드와 체크리스트는 문의를 준비하는 데 사용할 수 있습니다. 이 시안에서는 문의를 접수하거나 방문 일정을 확정할 수 없습니다.",
      ],
      [
        "자료 이용",
        "현장 사진, 도면과 로고를 외부에 공유하거나 재사용하기 전에는 해당 자료의 공개 가능 범위와 권리자의 허락을 확인해 주세요.",
      ],
    ],
  },
  {
    title: "이메일무단수집거부",
    label: "EMAIL POLICY",
    summary: "이메일 주소 사용 안내",
    sections: [
      [
        "주소 수집과 사용",
        "이 사이트에 공개되는 이메일 주소를 자동 수집하거나 광고 발송과 명단 배포에 이용하지 말아 주세요.",
      ],
      [
        "프로젝트 문의",
        "시안에서는 실제 문의를 받지 않습니다. 문의 양식에서 예시로 작성한 내용을 확인하고 복사하거나 저장할 수 있습니다.",
      ],
    ],
  },
];

export function PolicyPreview({ index }: { index: number }) {
  const notice = notices[index];
  const status = "정식 문안과 시행일은 업체 확인 중입니다. 현재 사이트에서 이용할 수 있는 기능을 안내합니다.";
  return (
    <SiteFrame>
      <section className="s2-legal-page">
        <p>{notice.label} · 문안 확인 중</p>
        <h1>{notice.title}</h1>
        <p className="s2-legal-page__lead">{status}</p>
        <LegalSubNav />
        <div className="s2-legal-articles">
          {notice.sections.map(([heading, content]) => (
            <article key={heading}>
              <h2>{heading}</h2>
              <p>{content}</p>
            </article>
          ))}
          {index === 2 && (
            <p>정식 수신 주소는 공개 승인 후 안내합니다.</p>
          )}
        </div>
        <Link className="s2-legal-page__contact" href="/contact">
          프로젝트 문의로 이동
        </Link>
      </section>
    </SiteFrame>
  );
}
