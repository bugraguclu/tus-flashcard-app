/** Reviewer shortcuts must never consume editing, modal or browser commands. */
export function isDemoShortcut(event: KeyboardEvent) {
  if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey ||
      event.ctrlKey || event.metaKey || event.shiftKey) return false;
  const target = event.target;
  return target instanceof HTMLElement && !target.closest(
    'dialog[open], input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]',
  );
}
