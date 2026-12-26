import { defineConfig } from 'vitest/config'

export default defineConfig({ test: { include: ['test/**/*.pg.test.ts', 'test/resilience.test.ts'], environment: 'node' } })
