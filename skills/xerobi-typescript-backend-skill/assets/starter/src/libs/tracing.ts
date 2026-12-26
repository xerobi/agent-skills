import { tracing } from 'cloudflare:workers'

/** Named span in Workers Traces. D1, KV, R2, Queue and fetch calls are traced already. */
export const span = <T>(name: string, work: () => T): T => tracing.enterSpan(name, work)
