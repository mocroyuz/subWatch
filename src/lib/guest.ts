/** True when the page was opened without a saved session. Decided in index.html, before anything is drawn. */
export const OPENED_AS_GUEST = 'guest' in document.documentElement.dataset
