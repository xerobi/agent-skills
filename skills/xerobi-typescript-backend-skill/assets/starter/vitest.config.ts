import path from 'node:path'

import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    cloudflareTest(async () => ({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        bindings: {
          TEST_MIGRATIONS: await readD1Migrations(path.join(import.meta.dirname, 'migrations/d1')),
          API_TOKEN: 'test-token',
          API_USER_ID: 'usr_test',
          SESSION_SECRET: 'test-session-secret-at-least-32-chars',
          DOCS_ENABLED: 'true',
        },
      },
    })),
  ],
  test: { include: ['test/**/*.d1.test.ts', 'test/resilience.test.ts'] },
})
