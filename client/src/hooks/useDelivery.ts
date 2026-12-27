import { useEffect, useRef, useState, type FormEvent } from "react";
import { company, delivery } from "@/config/company";
import { openDraft, validateDraft } from "@/lib/draft";

// A retry of the same draft keeps its key across page navigation, never across
// different contents. Only the key and a digest survive the page component.
let previous: { digest: string; key: string } | null = null;
const deliveryError =
  "접수 결과를 확인할 수 없습니다. 내용을 바꾸지 않고 다시 시도해 주세요. 계속 실패하면 하단의 대표번호로 접수 여부를 확인해 주세요.";

export function useDelivery(text: string, subject: string, clear: () => void) {
  const [pending, setPending] = useState(false);
  const [receipt, setReceipt] = useState("");
  const [feedback, setFeedback] = useState("");
  const [fallback, setFallback] = useState(false);
  const version = useRef(0);
  const locked = useRef(false);
  const active = useRef<AbortController | null>(null);
  const output = useRef<HTMLOutputElement>(null);

  useEffect(
    () => () => {
      ++version.current;
      active.current?.abort();
    },
    []
  );

  function reset() {
    ++version.current;
    setFeedback("");
    setFallback(false);
    setReceipt("");
  }

  function inform(note: string, showText = false, scroll = true) {
    ++version.current;
    setFeedback(note);
    setFallback(showText);
    if (!scroll) return;
    requestAnimationFrame(() => {
      const el = output.current;
      if (!el || !el.isConnected) return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom > innerHeight - 72 || rect.top < 100) {
        el.scrollIntoView({ block: "center", behavior: "instant" });
      }
    });
  }

  async function copy() {
    if (!text) return inform("복사할 내용이 없습니다. 문의 항목을 하나 이상 입력해 주세요.");
    const ticket = ++version.current;
    try {
      await navigator.clipboard.writeText(text);
      if (version.current === ticket)
        inform("입력한 내용을 클립보드에 복사했습니다. 이 작업으로 문의가 접수되지는 않습니다.");
    } catch {
      if (version.current === ticket)
        inform("클립보드 복사에 실패했습니다. 아래 초안을 선택해 직접 복사해 주세요.", true);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (locked.current || !validateDraft(form) || !form.reportValidity()) return;
    if (!form.querySelector("input[type=checkbox]:checked")) return inform("아래 안내를 먼저 확인해 주세요.");
    if (delivery === "preview") {
      inform("초안을 만들었습니다. 작성한 내용은 업체에 전송되지 않습니다.", true);
      return;
    }
    if (delivery === "mail") {
      const result = openDraft(subject, text);
      inform(result.note, result.fallback);
      return;
    }
    if (!window.confirm("작성한 내용을 담당자에게 전송할까요? 접수 후에는 이 화면에서 수정할 수 없습니다."))
      return;
    if (!window.isSecureContext || !window.crypto?.subtle || !window.crypto.randomUUID) {
      inform(
        "이 브라우저에서는 온라인 접수를 사용할 수 없습니다. 초안을 복사해 안내된 이메일로 직접 보내세요.",
        true
      );
      return;
    }
    const fields = Object.fromEntries(new FormData(form).entries());
    const body = JSON.stringify({ fields, agreed: true, policy: company.policyEffectiveDate });
    const ticket = ++version.current;
    locked.current = true;
    setPending(true);
    setFallback(false);
    setFeedback("접수 결과를 확인하고 있습니다.");
    const controller = new AbortController();
    active.current = controller;
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body));
      const digest = Array.from(new Uint8Array(bytes)).join(".");
      if (previous?.digest !== digest) previous = { digest, key: crypto.randomUUID() };
      if (version.current !== ticket) return;
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": previous.key },
        body,
        signal: controller.signal,
        credentials: "omit",
        referrerPolicy: "same-origin",
        redirect: "error",
        cache: "no-store",
        mode: "same-origin",
      });
      const data = await response.json().catch(() => null);
      if (version.current !== ticket) return;
      if (
        (response.status === 201 || response.status === 200) &&
        data?.accepted === true &&
        typeof data.receipt === "string" &&
        /^[A-F0-9]{16}$/.test(data.receipt) &&
        /^application\/json(?:\s*;|$)/i.test(response.headers.get("content-type") ?? "")
      ) {
        previous = null;
        clear();
        setReceipt(data.receipt);
        inform("문의가 접수되었습니다. 담당자에게 문의할 때 사용할 접수번호를 기록해 두세요.");
      } else if (response.status === 429) {
        inform("10분 뒤 같은 내용으로 다시 시도해 주세요. 요청이 많아 접수 결과를 확인할 수 없습니다.");
      } else if (response.status === 422 || response.status === 413) {
        inform("입력 항목과 글자 수, 전화번호를 확인한 뒤 다시 시도해 주세요.");
      } else if (response.status === 409) {
        inform("접수 정보가 변경되었습니다. 초안을 따로 저장하고 새로고침한 뒤 안내를 확인해 주세요.");
      } else inform(deliveryError);
    } catch {
      if (version.current === ticket) inform(deliveryError);
    } finally {
      clearTimeout(timeout);
      active.current = null;
      locked.current = false;
      setPending(false);
    }
  }

  return {
    pending,
    feedback,
    receipt,
    fallback,
    output,
    copy,
    submit,
    inform,
    reset,
    forget: () => {
      previous = null;
      reset();
    },
  };
}
