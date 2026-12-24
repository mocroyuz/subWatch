/** True when the page was opened without a saved session. Decided in index.html, before anything is drawn. The build draws pages as a visitor sees them. */
export const OPENED_AS_GUEST = typeof document === 'undefined' || 'guest' in document.documentElement.dataset
