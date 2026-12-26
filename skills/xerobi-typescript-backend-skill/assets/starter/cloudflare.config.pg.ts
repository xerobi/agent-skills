import { bindings, defineConfig, triggers } from 'cf/config'
import * as entrypoint from './src/index.pg.ts' with { type: 'cf-worker' }

export default defineConfig({
  worker: {
    name: 'orders-api',
    entrypoint,
    compatibilityDate: '2026-12-19',
    compatibilityFlags: ['nodejs_compat'],
    observability: {
      enabled: true,
      // Query strings can carry search terms and tokens.
      redactQueryString: true,
      logs: { enabled: true },
      traces: { enabled: true, headSamplingRate: 0.1 },
    },
    env: {
      ALLOWED_ORIGINS: bindings.text('https://app.example.com'),
      DOCS_ENABLED: bindings.text('false'),
      API_USER_ID: bindings.text('usr_service'),
      API_ROLE: bindings.text('admin'),
      // Values come from .dev.vars locally and `cf workers secrets update` when deployed.
      API_TOKEN: bindings.secret(),
      SESSION_SECRET: bindings.secret(),
      HYPERDRIVE: bindings.hyperdrive({
        id: '00000000000000000000000000000000',
        dev: { connectionString: 'postgres://postgres:postgres@localhost:5499/postgres' },
      }),
      CACHE: bindings.kv({ id: '00000000000000000000000000000000' }),
      BUCKET: bindings.r2({ name: 'orders-photos' }),
      IMAGES: bindings.images(),
      JOBS: bindings.queue({ name: 'orders-jobs' }),
      RATE_LIMITER: bindings.rateLimit({ namespace: '1001', simple: { limit: 100, period: 60 } }),
    },
    triggers: [
      triggers.queue({ name: 'orders-jobs', maxBatchSize: 5, maxRetries: 3, deadLetterQueue: 'orders-jobs-dlq' }),
    ],
  },
})
