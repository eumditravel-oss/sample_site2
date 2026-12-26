import { lazy, Suspense, useEffect, useState } from "react";
import { useLocation } from "wouter";

const key = "agy-seo-inspector-s2";
const Panel = lazy(() => import("./SeoInspector").then(module => ({ default: module.SeoInspector })));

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
