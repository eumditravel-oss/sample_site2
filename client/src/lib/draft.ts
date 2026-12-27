import { company, delivery } from "@/config/company";

export function prepareText(title: string, fields: [string, string][]) {
  const lines = fields
    .filter(([, value]) => value.trim())
    .map(([label, value]) => label + ": " + value.trim());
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
    if (field.maxLength > 0 && field.value.length > field.maxLength)
      error = "입력 길이를 " + field.maxLength + "자 이내로 줄여 주세요.";
    if (field.type === "tel" && delivery !== "preview" && /^0+$/.test(field.value.replace(/\D/g, "")))
      error = "회신받을 수 있는 연락처를 입력해 주세요.";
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
  if (delivery !== "mail" || !to)
    return { fallback: true, note: "메일 수신처가 없어 문의를 보낼 수 없습니다." };
  // A pasted string cut between a UTF-16 surrogate pair cannot be URI encoded.
  let url: string;
  try {
    url =
      "mailto:" +
      to +
      "?subject=" +
      encodeURIComponent(subject.replace(/[\r\n]+/g, " ")) +
      "&body=" +
      encodeURIComponent(body.replace(/\r?\n/g, "\r\n"));
  } catch {
    return {
      fallback: true,
      note: "메일 주소에 넣을 수 없는 문자가 있습니다. 초안을 복사해 웹메일에 붙여넣어 주세요.",
    };
  }
  // Long mailto URLs can be cut off by native clients. Keep the full text selectable.
  if (url.length > 1900) {
    return {
      fallback: true,
      note: "내용이 길어 메일 앱에서 일부가 잘릴 수 있습니다. 아래 초안 전체를 복사해 메일 본문에 붙여넣어 주세요.",
    };
  }
  try {
    window.location.href = url;
  } catch {
    return { fallback: true, note: "메일 앱이 열리지 않습니다. 초안을 복사해 웹메일을 이용해 주세요." };
  }
  return {
    fallback: false,
    note: "메일 앱에서 확인한 뒤 직접 보내야 합니다. 앱이 열리지 않으면 내용 복사를 이용하세요.",
  };
}
