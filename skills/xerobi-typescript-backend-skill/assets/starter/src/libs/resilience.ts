import {
  circuitBreaker,
  ConsecutiveBreaker,
  ExponentialBackoff,
  handleAll,
  handleWhen,
  isBrokenCircuitError,
  retry,
  timeout,
  TimeoutStrategy,
  wrap,
} from 'cockatiel'

/**
 * One policy per downstream dependency: timeout, circuit breaker, optional retry.
 * The breaker state is per isolate. It is a disposable optimisation, not shared truth.
 * Set `retries` only for calls that are safe to repeat.
 */
export function dependency({ timeoutMs = 3000, retries = 0, failures = 5, resetMs = 10_000 } = {}) {
  const breaker = circuitBreaker(handleAll, {
    halfOpenAfter: resetMs,
    breaker: new ConsecutiveBreaker(failures),
  })
  const deadline = timeout(timeoutMs, TimeoutStrategy.Aggressive)
  const policy = retries
    ? wrap(
        retry(handleWhen((e) => !isBrokenCircuitError(e)), {
          maxAttempts: retries,
          backoff: new ExponentialBackoff(),
        }),
        breaker,
        deadline,
      )
    : wrap(breaker, deadline)

  return <T>(call: (signal: AbortSignal) => Promise<T>): Promise<T> =>
    policy.execute(({ signal }) => call(signal))
}
