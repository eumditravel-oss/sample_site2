import { useEffect, type RefObject } from "react";

// Store only a scroll offset in the provider, never the contents of a field.
export function useReturnToDraft(scrollPosition: RefObject<number | null>) {
  useEffect(() => {
    const saved = scrollPosition.current;
    if (saved === null) return;
    const frame = requestAnimationFrame(() => {
      scrollPosition.current = null;
      window.scrollTo({ top: saved, behavior: "instant" });
      const link = document.getElementById("draft-privacy");
      link?.focus({ preventScroll: true });
      const rect = link?.getBoundingClientRect();
      if (rect && (rect.top < 120 || rect.bottom > innerHeight - 70)) {
        link?.scrollIntoView({ block: "center", behavior: "instant" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [scrollPosition]);
}

type DraftToolsProps = {
  text: string;
  hasData: boolean;
  onClear: () => void;
  announce: (message: string, scroll?: boolean) => void;
};

export function DraftTools({ text, hasData, onClear, announce }: DraftToolsProps) {
  function saveFile() {
    if (!text || !window.confirm("연락처 등 입력한 정보가 이 기기에 파일로 남습니다. 초안을 저장하시겠습니까?")) return;
    try {
      const file = new Blob(["\uFEFF", text.replace(/\r?\n/g, "\r\n")], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = "문의-초안.txt";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      announce("파일 저장을 요청했습니다. 기기에서 파일을 확인하세요. 문의는 발송되지 않았습니다.");
    } catch {
      announce("파일을 저장할 수 없습니다. 내용 복사를 이용해 주세요.");
    }
  }
  return (
    <div className="draft-tools is-wide">
      <div>
        <button type="button" disabled={!text} onClick={saveFile}>초안 파일 저장 (.txt)</button>
        <button
          type="button"
          disabled={!hasData}
          onClick={event => {
            if (!window.confirm("이 탭의 입력 내용과 선택 항목을 모두 지울까요? 지운 내용은 복구할 수 없습니다.")) return;
            const form = event.currentTarget.form;
            form?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input,textarea").forEach(field => field.setCustomValidity(""));
            onClear();
            announce("이 탭의 입력 내용을 모두 지웠습니다. 기기에 저장한 파일과 클립보드는 유지됩니다.", false);
            form?.querySelector<HTMLInputElement>("input:not([type=hidden])")?.focus();
          }}
        >입력 내용 지우기</button>
      </div>
      <p>파일에는 연락처 등 입력한 내용이 포함됩니다. 공용 기기에서는 저장을 피해주세요.</p>
    </div>
  );
}
