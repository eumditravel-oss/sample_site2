// Some browser/OS combinations skip links on Tab. Keep menu and modal navigation deterministic.
export function moveDialogFocus(root: HTMLElement, backwards: boolean) {
  const items = Array.from(
    root.querySelectorAll<HTMLElement>(
      'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
    )
  ).filter(element => element.getClientRects().length && !element.closest("[inert],[hidden]"));
  if (!items.length) {
    root.focus();
    return;
  }
  const index = items.findIndex(element => element === document.activeElement);
  const next =
    index < 0 ? (backwards ? items.length - 1 : 0) : (index + (backwards ? -1 : 1) + items.length) % items.length;
  items[next].focus();
}

/** Isolate a menu or dialog mounted next to #root, including on older mobile Safari. */
export function isolateOverlay(panel: HTMLElement, initialFocus: HTMLElement | null) {
  const root = document.getElementById("root");
  const body = document.body;
  const html = document.documentElement;
  const bodyOverflow = body.style.overflow;
  const htmlOverflow = html.style.overflow;
  const wasInert = root?.hasAttribute("inert") ?? false;
  const wasHidden = root?.getAttribute("aria-hidden");
  const needsFallback = !("inert" in HTMLElement.prototype);
  const focusInside = () => (initialFocus ?? panel).focus({ preventScroll: true });
  const guard = (event: FocusEvent) => {
    if (panel.isConnected && !panel.contains(event.target as Node)) focusInside();
  };

  html.style.overflow = "hidden";
  body.style.overflow = "hidden";
  focusInside();
  root?.setAttribute("inert", "");
  if (needsFallback) root?.setAttribute("aria-hidden", "true");
  document.addEventListener("focusin", guard);
  return () => {
    document.removeEventListener("focusin", guard);
    if (!wasInert) root?.removeAttribute("inert");
    if (needsFallback) {
      if (wasHidden == null) root?.removeAttribute("aria-hidden");
      else root?.setAttribute("aria-hidden", wasHidden);
    }
    body.style.overflow = bodyOverflow;
    html.style.overflow = htmlOverflow;
  };
}
