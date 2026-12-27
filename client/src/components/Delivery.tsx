import { company, delivery } from "@/config/company";
import { ClipboardList, CircleCheck } from "lucide-react";

export function DeliveryHeader({
  ready,
  hasData,
  fill,
}: {
  ready: boolean;
  hasData: boolean;
  fill: () => void;
}) {
  if (delivery !== "preview")
    return (
      <div className="draft-status is-wide">
        <strong>{delivery === "inbox" ? "온라인 접수" : "메일로 문의"}</strong>
        <span>
          {delivery === "inbox" ? "전송하기 전에 연락처를 다시 확인해 주세요." : "받는 곳 · " + company.email}
        </span>
      </div>
    );
  return (
    <div className="draft-status is-wide">
      <div>
        <strong>문의 양식 미리보기</strong>
        <span>실제 문의는 접수되지 않습니다. 개인정보 대신 예시를 사용하세요.</span>
      </div>
      <button
        type="button"
        className="use-example"
        disabled={!ready}
        onClick={() => {
          if (!hasData || window.confirm("입력한 내용을 지우고 예시로 바꿀까요?")) fill();
        }}
      >
        <ClipboardList size={17} aria-hidden="true" /> 예시 채우기
      </button>
    </div>
  );
}

export function DeliveryFeedback({
  result,
  text,
}: {
  result: ReturnType<typeof import("@/hooks/useDelivery").useDelivery>;
  text: string;
}) {
  return (
    <>
      <output ref={result.output} className="delivery-result" aria-live="polite" aria-atomic="true">
        {result.feedback && <span>{result.feedback}</span>}
        {result.receipt && (
          <strong>
            <CircleCheck aria-hidden="true" size={18} />
            접수번호 {result.receipt}
          </strong>
        )}
      </output>
      {result.fallback && (
        <div className="draft-fallback is-wide">
          <label htmlFor="draft-text">
            {delivery === "preview" ? "작성한 문의 초안" : "복사용 문의 초안"}
          </label>
          <textarea
            readOnly
            id="draft-text"
            value={text}
            rows={12}
            onFocus={event => event.currentTarget.select()}
          />
        </div>
      )}
    </>
  );
}
