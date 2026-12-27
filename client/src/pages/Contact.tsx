import { DraftTools, useReturnToDraft } from "@/components/DraftTools";
import { projectType } from "@/data/projects";
import { useDelivery } from "@/hooks/useDelivery";
import { DeliveryHeader, DeliveryFeedback } from "@/components/Delivery";
import { prepareText } from "@/lib/draft";
import { PageHero, SiteFrame } from "@/components/SiteShell";
import {
  businessDisplayName,
  company,
  collectionFields,
  communication,
  delivery,
  isLive,
  online,
  retention,
} from "@/config/company";
import { initialDraft, useInquiryDraft, type InquiryDraft } from "@/context/InquiryDraft";
import { usePageMeta } from "@/hooks/usePageMeta";
import { ArrowUpRight, CheckCircle2, Copy, Eye } from "lucide-react";
import { useEffect, useState, type ChangeEvent } from "react";
import { Link } from "wouter";

export default function Contact() {
  usePageMeta("프로젝트 문의", "토목·건축·외부시설 프로젝트 검토를 위한 사전 조건 정리 및 문의 안내 페이지");
  const [formReady, setFormReady] = useState(false);
  const { draft, setDraft, scrollPosition } = useInquiryDraft();

  useEffect(() => setFormReady(true), []);

  useReturnToDraft(scrollPosition);

  const updateText =
    (key: Exclude<keyof InquiryDraft, "agreement">) =>
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      result.reset();
      const value = event.currentTarget.value;
      setDraft(previous => ({ ...previous, [key]: value }));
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

  const clear = () => {
    setDraft(initialDraft);
    scrollPosition.current = null;
  };
  const result = useDelivery(text, "[프로젝트 문의] " + draft.projectType, clear);
  const disabled = !formReady || result.pending;
  const hasData = formReady && Object.values(draft).some(Boolean);
  const label = online ? "문의 접수" : isLive ? "메일 앱에서 초안 열기" : "작성 내용 미리보기";
  const agreement = online
    ? "[필수] 개인정보 수집 및 이용에 동의합니다."
    : isLive
      ? "[필수] 안내를 확인했습니다. 초안은 메일 앱에서 직접 발송합니다."
      : "[필수] 실제 개인정보를 입력하지 않았으며, 미리보기임을 확인했습니다.";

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
          <span>{communication} 새로고침하면 작성 중인 내용은 사라집니다.</span>

          <div className="s2-contact-prep">
            <strong>함께 알려주시면 좋은 내용</strong>
            <ul>
              <li>
                <CheckCircle2 size={15} aria-hidden="true" /> 사업지 개략 위치(시·군·구 또는 지번) 및 대지
                여건
              </li>
              <li>
                <CheckCircle2 size={15} aria-hidden="true" /> 예정 공종 (토목 부지조성 / 건축 신축·보수 / 외부
                포장·인프라)
              </li>
              <li>
                <CheckCircle2 size={15} aria-hidden="true" /> 설계도서·물량내역서 보유 여부 및 희망 착공 시기
              </li>
            </ul>
          </div>
        </div>

        <noscript>
          <p className="s2-inquiry-disabled">
            문의 내용 작성 기능은 자바스크립트가 필요합니다. 브라우저에서 자바스크립트를 켠 후 다시 이용해
            주세요.
          </p>
        </noscript>

        <form
          autoComplete={isLive ? "on" : "off"}
          className="s2-inquiry-form"
          data-delivery={delivery}
          data-policy={online ? company.policyEffectiveDate : undefined}
          data-days={online ? company.inboxDays : undefined}
          aria-busy={result.pending}
          onSubmit={result.submit}
        >
          <DeliveryHeader
            ready={!disabled}
            hasData={hasData}
            fill={() => {
              result.forget();
              document
                .getElementById("draft-privacy")
                ?.closest("form")
                ?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input,textarea")
                .forEach(el => el.setCustomValidity(""));
              setDraft({
                ...initialDraft,
                organization: "예시 발주처",
                manager: "예시 담당자",
                phone: "000-0000-0000",
                projectType: projectType.civil,
                region: "예시 산업단지 북측",
                timing: "기본 설계 검토 단계",
                details:
                  "진입도로와 배수로 공사를 함께 검토하고 있습니다. 협의를 시작할 때 필요한 도면 목록을 알려주세요.",
              });
              requestAnimationFrame(() => document.getElementById("organization")?.focus());
            }}
          />
          <div>
            <label htmlFor="organization">회사 / 기관명 *</label>
            <input
              id="organization"
              name="organization"
              maxLength={100}
              autoComplete={isLive ? "organization" : "off"}
              placeholder={isLive ? "발주처 또는 소속 회사명" : "예시 발주처"}
              disabled={disabled}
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
              maxLength={80}
              autoComplete={isLive ? "name" : "off"}
              placeholder={isLive ? "예: 홍길동 과장" : "예시 담당자"}
              disabled={disabled}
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
              autoComplete={isLive ? "tel" : "off"}
              placeholder={isLive ? "지역번호 포함 7~15자리" : "000-0000-0000"}
              disabled={disabled}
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
              disabled={disabled}
              required
              value={draft.projectType}
              onChange={updateText("projectType")}
            >
              <option value="" disabled>
                부문 선택
              </option>
              {Object.values(projectType).map(value => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
              <option value="토목·건축 통합 도급 협의">토목·건축 통합 도급 협의</option>
            </select>
          </div>
          <div>
            <label htmlFor="region">현장 지역 (사업지 위치) *</label>
            <input
              id="region"
              name="region"
              maxLength={255}
              placeholder="시·군·구 등 대략적인 위치"
              disabled={disabled}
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
              maxLength={100}
              placeholder="예: 내년 상반기, 일정 협의"
              disabled={disabled}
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
              disabled={disabled}
              required
              value={draft.details}
              onChange={updateText("details")}
            />
            <span
              id="draft-count"
              className={draft.details.length >= 3800 ? "draft-count is-long" : "draft-count"}
            >
              {draft.details.length.toLocaleString("ko-KR")} / 4,000자
            </span>
          </div>

          <div className="s2-consent-box is-wide" aria-label="개인정보 수집 및 이용 동의 안내">
            <strong>문의 작성과 개인정보 처리 안내</strong>
            <dl>
              <div>
                <dt>1. {isLive ? "수집·이용 목적" : "작성 목적"}</dt>
                <dd>
                  {isLive ? "프로젝트 문의 검토와 검토 결과 회신" : "프로젝트 문의 작성 연습과 미리보기"}
                </dd>
              </div>
              <div>
                <dt>2. {isLive ? "수집 항목" : "작성 항목"}</dt>
                <dd>{collectionFields}</dd>
              </div>
              <div>
                <dt>3. {isLive ? "보유·이용 기간" : "저장 여부"}</dt>
                <dd>{retention}</dd>
              </div>
              <div>
                <dt>4. 선택 안내</dt>
                <dd>
                  {online
                    ? "동의를 거부할 수 있으며 이 경우 온라인 접수가 제한됩니다."
                    : "안내 확인 전에도 내용을 복사하거나 기기에 저장할 수 있습니다."}
                </dd>
              </div>
            </dl>
          </div>

          <div className="s2-inquiry-form__agreement">
            <input
              id="inquiry-agreement"
              type="checkbox"
              disabled={disabled}
              required
              checked={draft.agreement}
              onChange={event => {
                result.reset();
                const agreement = event.currentTarget.checked;
                setDraft(previous => ({ ...previous, agreement }));
              }}
            />
            <div>
              <label htmlFor="inquiry-agreement">{agreement}</label>
              <Link
                id="draft-privacy"
                href="/privacy"
                onClick={event => {
                  if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey)
                    scrollPosition.current = window.scrollY;
                }}
              >
                개인정보 처리 안내 보기 <ArrowUpRight aria-hidden="true" />
              </Link>
            </div>
          </div>

          <button type="submit" disabled={disabled}>
            {result.pending ? "전송 중" : label}
            {isLive ? <ArrowUpRight aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </button>
          <button
            className="s2-inquiry-form__copy copy-draft"
            type="button"
            onClick={result.copy}
            disabled={disabled}
          >
            문의 내용 복사 <Copy aria-hidden="true" />
          </button>
          <DeliveryFeedback text={text} result={result} />
          <DraftTools
            text={disabled ? "" : text}
            hasData={!disabled && hasData}
            announce={(note, scroll) => result.inform(note, false, scroll)}
            onClear={() => {
              result.forget();
              clear();
            }}
          />
        </form>
      </section>

      {isLive && (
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
              <dd>
                {company.phone ? (
                  <a href={"tel:" + company.phone.replace(/[^+\d]/g, "")}>{company.phone}</a>
                ) : (
                  "전화번호 확인 중"
                )}
              </dd>
            </div>
            <div>
              <dt>E-MAIL</dt>
              <dd>
                {company.email ? <a href={"mailto:" + company.email}>{company.email}</a> : "이메일 확인 중"}
              </dd>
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
      )}
    </SiteFrame>
  );
}
