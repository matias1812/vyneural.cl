// Base-select pickers use the browser's top layer rather than an OS menu.
// Their Escape key can reach application-level modal handlers. Keep Escape
// scoped to the open picker first, and let the browser perform its normal
// close action (never cancel default, trap focus, or change the value).
if (typeof document !== 'undefined' && typeof CSS !== 'undefined' &&
    CSS.supports('selector(select:open)')) {
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.querySelector('select:open')) {
      event.stopImmediatePropagation();
    }
  }, true);
}
