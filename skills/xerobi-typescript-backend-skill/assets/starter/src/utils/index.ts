/** Drizzle wraps driver errors, so walk the cause chain. */
export function errorChain(error: unknown): string {
  const parts: string[] = []
  for (let e = error; e instanceof Error; e = e.cause) {
    parts.push(e.message, String((e as { code?: unknown }).code ?? ''))
  }
  return parts.join(' ')
}
