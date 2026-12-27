import { PolicyPreview } from "@/components/PolicyPreview";
import { LegalSubNav, SiteFrame } from "@/components/SiteShell";
import { company, policiesApproved, online } from "@/config/company";
import { usePageMeta } from "@/hooks/usePageMeta";
import { ArrowUpRight } from "lucide-react";
import { Link } from "wouter";

export default function Terms() {
  usePageMeta("이용약관", "자료 이용과 상담 준비 안내");
  return policiesApproved && company.policyEffectiveDate ? <ApprovedText /> : <PolicyPreview index={1} />;
}

function ApprovedText() {
  return (
    <SiteFrame>
      <section className="s2-legal-page">
        <p>TERMS OF USE · 법정 고시</p>
        <h1>이용약관</h1>
        <p className="s2-legal-page__lead">
          본 약관은 {company.legalName}(이하 &ldquo;회사&rdquo;)이 운영하는 공식 기업 웹사이트에서 제공하는 모든 정보 및 온라인 문의 연결 서비스의 이용 조건과 절차를 규정합니다.
        </p>

        <LegalSubNav />

        <div className="s2-legal-articles">
          <article>
            <h2>제1조 (목적)</h2>
            <p>
              이 약관은 회사가 인터넷 웹사이트를 통해 제공하는 기업정보, 사업영역 안내, 수행역량 아카이브 및 프로젝트 문의 서비스(이하 &ldquo;서비스&rdquo;)를 이용함에 있어 회사와 이용자 간의 권리·의무 및 책임사항을 규정함을 목적으로 합니다.
            </p>
          </article>

          <article>
            <h2>제2조 (약관의 효력 및 변경)</h2>
            <p>
              ① 본 약관은 웹사이트 화면에 게시하거나 기타의 방법으로 이용자에게 공지함으로써 효력이 발생합니다.<br />
              ② 회사는 관련 법령을 위배하지 않는 범위에서 본 약관을 개정할 수 있으며, 변경된 약관은 적용일자와 개정 사유를 명시하여 현행 약관과 함께 고지합니다.
            </p>
          </article>

          <article>
            <h2>제3조 (제공 서비스의 내용 및 성격)</h2>
            <ul>
              <li>회사 개요, 경영철학, 토목·건축·외부시설 사업영역 및 품질·안전 기준에 관한 정보 제공</li>
              <li>공종별 시공 관리 체계 및 기업 공식 안내 사항(뉴스룸) 열람</li>
              <li>프로젝트 문의 작성, 복사, 저장 및 {online ? "온라인 접수" : "메일 초안 작성"}</li>
            </ul>
            <p>
              ※ 본 웹사이트는 별도의 회원가입이나 유료 결제 없이 누구나 열람 가능한 기업 홍보·안내 사이트입니다.
            </p>
          </article>

          <article>
            <h2>제4조 (공사 견적·기술 안내의 법적 효력 한계)</h2>
            <p>
              ① 웹사이트에 게시된 사업영역 설명, 시공 프로세스 및 품질 관리 기준은 발주처와 이용자의 이해를 돕기 위한 일반적 기준입니다.<br />
              ② 실제 프로젝트의 공사 범위, 공사 금액, 공기(일정), 설계 변경 및 하자담보책임 등 일체의 법적 권리·의무는 현장 실측 및 도서 검토를 거쳐 <strong>양 당사자가 서면 날인한 정식 공사도급계약서 및 내역서</strong>에 의해서만 확정됩니다.
            </p>
          </article>

          <article>
            <h2>제5조 (지식재산권 및 저작권의 보호)</h2>
            <p>
              ① 웹사이트에 게시된 회사의 상호, 상표(CI/로고), 텍스트, 그래픽, 도면, 현장 사진 및 편집 저작물에 대한 저작권과 기타 지식재산권은 회사 또는 정당한 권리자에게 귀속됩니다.<br />
              ② 이용자는 회사의 사전 서면 승낙 없이 웹사이트의 자료를 복제, 배포, 출판, 방송하거나 영리 목적으로 도용하여서는 안 됩니다.
            </p>
          </article>

          <article>
            <h2>제6조 (이용자의 의무 및 금지행위)</h2>
            <p>이용자는 본 웹사이트를 이용함에 있어 다음 각 호의 행위를 하여서는 안 됩니다.</p>
            <ul>
              <li>타인의 명의를 도용하거나 허위의 기업·담당자 정보를 기재하여 문의를 발송하는 행위</li>
              <li>웹사이트의 정상적인 운영을 방해하거나 비정상적인 자동화 접근·해킹을 시도하는 행위</li>
              <li>웹사이트에 게시된 이메일 주소 등 연락처 정보를 무단으로 수집하거나 광고성 스팸 전송에 이용하는 행위</li>
              <li>회사와 제3자의 명예, 신용 또는 지식재산권을 침해하는 행위</li>
            </ul>
          </article>

          <article>
            <h2>제7조 (면책조항)</h2>
            <p>
              ① 회사는 천재지변, 기간통신사업자 또는 클라우드·호스팅 인프라의 장애 등 불가항력적 사유로 인하여 일시적으로 서비스를 제공할 수 없는 경우 그에 대한 책임을 면합니다.<br />
              ② {online ? "접수번호가 표시되면 문의가 접수됩니다. 접수로 계약이나 현장 방문 일정이 확정되지는 않습니다." : "프로젝트 문의는 작성자가 이메일 프로그램에서 직접 발송하고 보낸편지함에서 전송 상태를 확인해야 합니다."}
            </p>
          </article>

          <article>
            <h2>제8조 (준거법 및 관할법원)</h2>
            <p>
              본 약관의 해석 및 웹사이트 이용과 관련하여 회사와 이용자 간에 발생한 분쟁에 대하여는 대한민국 법률을 준거법으로 하며, 소송이 제기될 경우 민사소송법에 따른 관할법원을 제1심 전속관할로 합니다.
            </p>
          </article>

          <article>
            <h2>부칙</h2>
            <p>본 이용약관은 <strong>{company.policyEffectiveDate}</strong>부터 시행합니다.</p>
          </article>
        </div>

        <Link className="s2-legal-page__contact" href="/contact">
          프로젝트 문의로 이동 <ArrowUpRight aria-hidden="true" />
        </Link>
      </section>
    </SiteFrame>
  );
}
