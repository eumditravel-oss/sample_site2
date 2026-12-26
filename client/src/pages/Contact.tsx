import { DraftTools, useReturnToDraft } from "@/components/DraftTools";
import { projectType } from "@/data/projects";
import { prepareText, validateDraft, openDraft } from "@/lib/draft";
import { PageHero, SiteFrame } from "@/components/SiteShell";
import { company, businessDisplayName } from "@/config/company";
import { initialDraft, useInquiryDraft, type InquiryDraft } from "@/context/InquiryDraft";
import { usePageMeta } from "@/hooks/usePageMeta";
import { ArrowUpRight, CheckCircle2, Copy, Mail } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "wouter";

export default function Contact() {
  usePageMeta("프로젝트 문의", "토목·건축·외부시설 프로젝트 검토를 위한 사전 조건 정리 및 문의 안내 페이지");
  const [message, setMessage] = useState("");
  const copyVersion = useRef(0);
  const [fallback, setFallback] = useState(false);
  const [formReady, setFormReady] = useState(false);
  const { draft, setDraft, scrollPosition } = useInquiryDraft();

  useEffect(() => setFormReady(true), []);

  useReturnToDraft(scrollPosition);

  const updateText =
    (key: Exclude<keyof InquiryDraft, "agreement">) =>
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      ++copyVersion.current;
      setMessage("");
      setFallback(false);
      const value = event.currentTarget.value;
      setDraft((previous) => ({ ...previous, [key]: value }));
    };

  const text = prepareText("프로젝트 문의", [
    ["회사명", draft.organization],
    ["담당자", draft.manager],
    ["연락처", draft.phone],
    ["프로젝트 부문", draft.projectType],
    ["현장 지역", draft.region],
    ["예상 시기", draft.timing],
    ["문의 내용", draft.details],
  ]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    ++copyVersion.current;
    if (!validateDraft(event.currentTarget)) return;
    if (!draft.agreement) { setMessage("이메일 초안 작성 전 안내를 확인해 주세요."); return; }
    const result = openDraft("[프로젝트 문의] " + draft.projectType, text);
    setFallback(result.fallback);
    setMessage(result.note);
  };

  const copyDraft = async () => {
    if (!text) {
      setMessage("복사할 내용이 없습니다. 문의 항목을 하나 이상 입력해 주세요.");
      return;
    }
    const version = ++copyVersion.current;
    try {
      await navigator.clipboard.writeText(text);
      if (version !== copyVersion.current) return;
      setFallback(false);
      setMessage("입력한 내용을 클립보드에 복사했습니다. 받는 사람과 첨부 자료를 확인한 뒤 직접 보내세요.");
    } catch {
      if (version !== copyVersion.current) return;
      setFallback(true);
      setMessage("클립보드 복사에 실패했습니다. 아래 초안을 선택해 직접 복사해 주세요.");
    }
  };

  return (
    <SiteFrame>
      <PageHero
        index="06"
        eyebrow="CONTACT"
        title="프로젝트 문의"
        description="사업지 위치와 예정 공종 등 핵심 여건을 정리해 신속하고 정확한 기술 검토를 준비합니다."
        image="/field-02.jpg"
      />
      <section className="s2-contact-page">
        <div className="s2-contact-page__intro">
          <p>PROJECT INQUIRY GUIDE</p>
          <h2>
            프로젝트 검토에 필요한
            <br />
            기초 정보를 정리하세요.
          </h2>
          <span>
            이 화면은 프로젝트 문의를 위한 이메일 초안을 만듭니다. 자동 접수되지 않으므로 수신처를 확인하고 이메일 앱에서 직접 보내세요. 새로고침하면 입력 내용은 사라집니다.
          </span>

          <div className="s2-contact-prep">
            <strong>함께 알려주시면 좋은 내용</strong>
            <ul>
              <li>
                <CheckCircle2 size={15} aria-hidden="true" /> 사업지 개략 위치(시·군·구 또는 지번) 및 대지 여건
              </li>
              <li>
                <CheckCircle2 size={15} aria-hidden="true" /> 예정 공종 (토목 부지조성 / 건축 신축·보수 / 외부 포장·인프라)
              </li>
              <li>
                <CheckCircle2 size={15} aria-hidden="true" /> 설계도서·물량내역서 보유 여부 및 희망 착공 시기
              </li>
            </ul>
          </div>
        </div>

        <noscript>
          <p className="s2-inquiry-disabled">
            문의 내용 작성 기능은 자바스크립트가 필요합니다. 브라우저에서 자바스크립트를 켠 후 다시 이용해 주세요.
          </p>
        </noscript>

        <form className="s2-inquiry-form" onSubmit={submit}>
            {!company.email && <p className="draft-status">수신 이메일 확인 중 · 실제 개인정보 입력은 수신처가 확인된 뒤에 해 주세요.</p>}
          <div>
            <label htmlFor="organization">회사 / 기관명 *</label>
            <input
              id="organization"
              name="organization"
              autoComplete="organization"
              placeholder="발주처 또는 소속 회사명"
              disabled={!formReady}
              required
              value={draft.organization}
              onChange={updateText("organization")}
            />
          </div>
          <div>
            <label htmlFor="manager">담당자 성명 / 직함 *</label>
            <input
              id="manager"
              name="manager"
              autoComplete="name"
              placeholder="예: 홍길동 과장"
              disabled={!formReady}
              required
              value={draft.manager}
              onChange={updateText("manager")}
            />
          </div>
          <div>
            <label htmlFor="phone">회신 연락처 *</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              maxLength={25}
              autoComplete="tel"
              placeholder="전화번호 또는 휴대전화"
              disabled={!formReady}
              required
              value={draft.phone}
              onChange={updateText("phone")}
            />
          </div>
          <div>
            <label htmlFor="projectType">프로젝트 부문 *</label>
            <select
              id="projectType"
              name="projectType"
              disabled={!formReady}
              required
              value={draft.projectType}
              onChange={updateText("projectType")}
            >
              <option value="" disabled>
                부문 선택
              </option>
              {Object.values(projectType).map(value => <option key={value} value={value}>{value}</option>)}
              <option value="토목·건축 통합 도급 협의">토목·건축 통합 도급 협의</option>
            </select>
          </div>
          <div>
            <label htmlFor="region">현장 지역 (사업지 위치) *</label>
            <input
              id="region"
              name="region"
              placeholder="예: 경기도 화성시 / 충북 청주시"
              disabled={!formReady}
              required
              value={draft.region}
              onChange={updateText("region")}
            />
          </div>
          <div>
            <label htmlFor="timing">희망 착공 / 검토 시기 *</label>
            <input
              id="timing"
              name="timing"
              placeholder="예: 2027년 상반기 / 일정 협의"
              disabled={!formReady}
              required
              value={draft.timing}
              onChange={updateText("timing")}
            />
          </div>
          <div className="is-wide">
            <label htmlFor="details">상세 문의 내용 *</label>
            <textarea
              id="details"
              aria-describedby="draft-count"
              name="details"
              rows={6}
              maxLength={4000}
              placeholder="대지 면적·연면적, 주요 공사 범위, 도면 보유 여부 등 검토에 참고할 내용을 자유롭게 기재해 주세요."
              disabled={!formReady}
              required
              value={draft.details}
              onChange={updateText("details")}
            />
            <span id="draft-count" className={draft.details.length >= 3800 ? "draft-count is-long" : "draft-count"}>
              {draft.details.length.toLocaleString("ko-KR")} / 4,000자
            </span>
          </div>

          <div className="s2-consent-box is-wide" aria-label="개인정보 수집 및 이용 동의 안내">
            <strong>문의 작성과 개인정보 처리 안내</strong>
            <dl>
              <div>
                <dt>1. 수집·이용 목적</dt>
                <dd>프로젝트 문의 검토, 사실관계 확인을 위한 연락 및 검토 결과 회신</dd>
              </div>
              <div>
                <dt>2. 수집 항목</dt>
                <dd>회사/기관명, 담당자 성명, 연락처, 발신 이메일 주소 및 프로젝트 문의 기재 항목</dd>
              </div>
              <div>
                <dt>3. 보유·이용 기간</dt>
                <dd>양식은 사이트 서버에 저장되지 않습니다. {company.retentionNotice ?? "이메일 수신처의 보관·삭제 기준은 확인 중입니다."}</dd>
              </div>
              <div>
                <dt>4. 선택 안내</dt>
                <dd>안내를 확인하지 않으면 이메일 초안이 열리지 않습니다. 작성한 내용은 직접 복사할 수 있습니다.</dd>
              </div>
            </dl>
          </div>

          <div className="s2-inquiry-form__agreement">
            <input
              id="inquiry-agreement"
              type="checkbox"
              disabled={!formReady}
              required
              checked={draft.agreement}
              onChange={(event) => {
                const agreement = event.currentTarget.checked;
                setDraft((previous) => ({ ...previous, agreement }));
              }}
            />
            <div>
              <label htmlFor="inquiry-agreement">
                [필수] 개인정보 처리 안내를 확인했습니다. 이메일 초안은 수신자 확인 후 직접 발송합니다.
              </label>
              <Link
                id="draft-privacy"
                href="/privacy"
                onClick={(event) => {
                  if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) scrollPosition.current = window.scrollY;
                }}
              >
                개인정보 처리 안내 보기 <ArrowUpRight aria-hidden="true" />
              </Link>
            </div>
          </div>

          {!company.email && (
            <p className="s2-inquiry-form__notice">
              <Mail /> 메일 앱이 열리면 확인된 수신 주소를 직접 입력해 주세요.
            </p>
          )}
          <button type="submit" disabled={!formReady}>
            이메일 문의 초안 열기 <ArrowUpRight />
          </button>
          <button className="s2-inquiry-form__copy" type="button" onClick={copyDraft} disabled={!formReady}>
            문의 내용 복사 <Copy />
          </button>
          <p className="s2-inquiry-form__copy-note">
            이메일 프로그램이 연결되지 않은 PC·모바일 환경에서는 [문의 내용 복사]를 눌러 웹메일 등에 바로 붙여넣으실 수 있습니다.
          </p>
          <DraftTools
            text={formReady ? text : ""}
            hasData={formReady && Object.values(draft).some(Boolean)}
            announce={note => { ++copyVersion.current; setMessage(note); }}
            onClear={() => {
              setDraft(initialDraft);
              setFallback(false);
              scrollPosition.current = null;
            }}
          />
          {message && (
            <output aria-live="polite">
              <Copy /> {message}
            </output>
          )}
            {fallback && <div className="draft-fallback is-wide">
              <label htmlFor="draft-text">복사용 문의 초안</label>
              <textarea readOnly id="draft-text" value={text} rows={8} onFocus={event => event.currentTarget.select()} />
            </div>}
        </form>
      </section>

      <section className="s2-contact-info">
        <header>
          <p>CORPORATE CONTACT</p>
          <h2>기업 연락처 및 운영 안내</h2>
        </header>
        <dl>
          <div>
            <dt>COMPANY</dt>
            <dd>{businessDisplayName}</dd>
          </div>
          <div>
            <dt>PHONE</dt>
            <dd>{company.phone ? <a href={"tel:" + company.phone.replace(/[^+\d]/g, "")}>{company.phone}</a> : "전화번호 확인 중"}</dd>
          </div>
          <div>
            <dt>E-MAIL</dt>
            <dd>{company.email ? <a href={"mailto:" + company.email}>{company.email}</a> : "이메일 확인 중"}</dd>
          </div>
          <div>
            <dt>OFFICE</dt>
            <dd>{company.address ?? "본사 사업장 도로명 주소 확인 후 고시 예정"}</dd>
          </div>
          <div>
            <dt>HOURS</dt>
            <dd>{company.hours}</dd>
          </div>
          <div>
            <dt>AREA</dt>
            <dd>{company.serviceRegion}</dd>
          </div>
        </dl>
      </section>
    </SiteFrame>
  );
}
