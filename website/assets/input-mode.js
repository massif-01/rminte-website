/* Which kind of input came last: a pointer or keyboard navigation. Written to <html data-input="pointer"> and cleared only by
   unmodified navigation/activation keys (Tab, arrows, Home/End/PageUp/PageDown, Enter, Space, Escape) so shortcuts like Cmd+Tab or
   switching browser tabs never trigger spurious focus rings on pointer interaction.
   Keys pressed inside an embedded iframe (the TianshanOS demo) never reach this document, so blur clears the attribute only when
   focus actually moves into an iframe. */
(() => {
  const root = document.documentElement;
  const NAV_KEYS = new Set(['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown', 'Enter', ' ', 'Escape']);
  addEventListener('pointerdown', () => { root.dataset.input = 'pointer'; }, true);
  addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (NAV_KEYS.has(event.key)) delete root.dataset.input;
  }, true);
  addEventListener('blur', () => {
    if (document.activeElement?.tagName === 'IFRAME') delete root.dataset.input;
  });
})();
