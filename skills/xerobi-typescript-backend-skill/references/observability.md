# Structured logging and tracing

Docs: <https://developers.cloudflare.com/workers/observability/>

## Logs

Code: `libs/logger.ts`, `middleware/request-log.ts`.

- One JSON object per event, a short stable `msg`, fields for everything else.
- Every request logs `requestId`, `method`, `route` (the pattern, not the URL), `status`,
  `durationMs`, `userId`.
- Never log tokens, cookies, secrets, bodies, or personal data.
  `redact_query_string` is on because search terms can be personal.
- No stray `console.log` in committed code.

## OpenTelemetry tracing

Workers traces D1, KV, R2, Queue and `fetch` calls by itself once enabled:

```jsonc
"observability": {
  "enabled": true,
  "traces": { "enabled": true, "head_sampling_rate": 0.1, "destinations": ["<name>"] }
}
```

- `destinations` exports over OTLP. Create the destination (endpoint and auth header) in
  the dashboard first; keys do not go in the config.
- Add business spans with `span('order.place', () => ...)` from `libs/tracing.ts`, which
  uses the built-in `tracing.enterSpan`. No OpenTelemetry SDK is needed.
- Return `x-request-id` to clients and quote it in bug reports.
- Sampling and export are billed: check current pricing before raising the rate.
- In Workers the clock advances only on I/O, so durations do not include pure CPU time.
