/** A media query, read once. False during the build, where there is no screen. */
export const matches = (query: string) => typeof window !== 'undefined' && window.matchMedia(query).matches
