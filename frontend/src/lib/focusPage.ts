/** For a control that disappears when used, so the keyboard keeps its place. */
export function focusPage() {
  document.getElementById("workspace-content")?.focus({ preventScroll: true });
}
