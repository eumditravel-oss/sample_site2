import { Link } from "wouter";
import { company } from "@/config/company";
import { SiteFrame, LegalSubNav } from "./SiteShell";

const notices = [
  {
    title: "개인정보처리방침",
    label: "PRIVACY",
    summary: "문의 초안과 개인정보 처리 안내",
    sections: [
      [
        "화면에 입력하는 정보",
        "이름 또는 업체명, 회신 연락처, 현장 위치와 공사 내용을 정리할 수 있습니다. 입력값은 현재 열린 사이트의 메모리에만 유지됩니다. 새로고침하거나 탭을 닫으면 작성 중인 내용이 사라집니다.",
      ],
      [
        "이메일, 복사 및 파일 저장",
        "이메일 초안 열기를 선택하면 기기의 메일 앱으로 작성 내용을 넘깁니다. 수신자와 본문, 첨부 자료를 확인하고 직접 보내야 합니다. 복사를 선택한 경우에는 작성한 내용이 기기 클립보드에 남을 수 있습니다. 초안 파일 저장을 선택하면 입력한 내용이 이 기기에 텍스트 파일로 남습니다. 양식에서 지워도 저장한 파일과 클립보드의 내용은 지워지지 않습니다.",
      ],
      [
        "보관과 문의",
        "이 웹사이트의 양식은 내용을 사이트 서버 또는 브라우저 저장소에 저장하지 않습니다. 메일 앱과 실제 수신처의 보관 방식, 사이트 접속 기록의 처리 범위, 담당자와 문의처는 업체 확인 중입니다. 지금은 주민등록번호나 계약서 원본 등 민감한 자료를 입력하지 마세요.",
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
        "가이드와 체크리스트는 문의를 준비하는 데 사용할 수 있습니다. 작성한 초안을 복사하거나 이메일 앱을 여는 것만으로 접수, 방문 일정 또는 계약이 확정되지 않습니다.",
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
        "문의 작성 화면에서 내용을 정리한 후 이메일 수신처를 확인해 주세요. 이메일 앱을 열어도 메시지가 자동으로 발송되지는 않습니다.",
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
            <p>{company.email ? "문의 이메일 · " + company.email : "현재 대표 수신 이메일은 확인 중입니다."}</p>
          )}
        </div>
        <Link className="s2-legal-page__contact" href="/contact">
          프로젝트 문의로 이동
        </Link>
      </section>
    </SiteFrame>
  );
}
