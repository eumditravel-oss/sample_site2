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
