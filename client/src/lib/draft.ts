import { company } from "@/config/company";

export function prepareText(title: string, fields: [string, string][]) {
  const lines = fields.filter(([, value]) => value.trim()).map(([label, value]) => label + ": " + value.trim());
  return lines.length ? "[" + company.name + " " + title + "]\n" + lines.join("\n") : "";
}

export function validateDraft(form: HTMLFormElement) {
  for (const field of form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    "input[required], textarea[required]"
  )) {
    if (field.type === "checkbox") continue;
    let error = "";
    if (!field.value.trim()) error = "공백을 제외한 내용을 입력해 주세요.";
    if (
      field.type === "tel" &&
      (!/^\+?[\d() .-]+$/.test(field.value.trim()) || !/^\d{7,15}$/.test(field.value.replace(/\D/g, "")))
    ) {
      error = "회신받을 전화번호를 확인해 주세요. 지역번호를 포함해 숫자 7~15자리를 입력할 수 있습니다.";
    }
    if (error) {
      field.setCustomValidity(error);
      field.reportValidity();
      field.addEventListener("input", () => field.setCustomValidity(""), { once: true });
      return false;
    }
  }
  return true;
}

export function openDraft(subject: string, body: string) {
  const to = company.email?.trim() ?? "";
  const url =
    "mailto:" +
    to +
    "?subject=" +
    encodeURIComponent(subject.replace(/[\r\n]+/g, " ")) +
    "&body=" +
    encodeURIComponent(body.replace(/\r?\n/g, "\r\n"));
  // Long mailto URLs can be cut off by native clients. Keep the full text selectable.
  if (url.length > 1900) {
    return {
      fallback: true,
      note: "내용이 길어 메일 앱에서 일부가 잘릴 수 있습니다. 아래 초안 전체를 복사해 메일 본문에 붙여넣어 주세요.",
    };
  }
  window.location.href = url;
  return {
    fallback: false,
    note:
      (to ? "" : "확인된 수신자 주소를 메일 앱에서 입력해 주세요. ") +
      "메일 앱에서 확인한 뒤 직접 보내야 합니다. 앱이 열리지 않으면 내용 복사를 이용하세요.",
  };
}
