import { lazy, Suspense, useEffect, useState } from "react";
import { useLocation } from "wouter";

const key = "agy-seo-inspector-s2";

export function disableInspector() {
  savePreference(false);
  const url = new URL(window.location.href);
  if (!url.searchParams.has("seo")) return;
  url.searchParams.delete("seo");
  window.history.replaceState(window.history.state, "", url.toString());
}

function InspectorUnavailable() {
  useEffect(disableInspector, []);
  const [dismissed, setDismissed] = useState(false);
  return dismissed ? null : (
    <div className="inspector-error" role="status">
      검색 진단 도구를 불러오지 못했습니다. 사이트는 계속 이용할 수 있습니다.
      <button type="button" onClick={() => setDismissed(true)}>닫기</button>
    </div>
  );
}

const Panel = lazy(() =>
  import("./SeoInspector")
    .then(({ SeoInspector }) => ({ default: SeoInspector }))
    .catch(() => ({ default: InspectorUnavailable }))
);

export function savePreference(on: boolean) {
  try {
    if (on) sessionStorage.setItem(key, "1");
    else sessionStorage.removeItem(key);
  } catch {
    /* Private browsing can block storage. Keep the public site usable. */
  }
}

export function InspectorLoader() {
  const [location] = useLocation();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("seo");
    if (param && ["1", "check", "manage", "0", "off"].includes(param)) {
      const on = !["0", "off"].includes(param);
      savePreference(on);
      setShow(on);
    } else {
      try {
        setShow(sessionStorage.getItem(key) === "1");
      } catch {
        setShow(false);
      }
    }
  }, [location]);
  return show ? (
    <Suspense fallback={null}>
      <Panel />
    </Suspense>
  ) : null;
}
