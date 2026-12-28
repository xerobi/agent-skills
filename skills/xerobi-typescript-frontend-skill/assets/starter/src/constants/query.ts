/** One place for cache lifetimes. Change them per data type, not per component. */
export const STALE_TIME = { live: 0, default: 30_000, reference: 5 * 60_000 } as const
export const GC_TIME = 10 * 60_000
export const PAGE_SIZE = 20
