import viteReact from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Separate from vite.config.ts: component tests run in jsdom, without the Workers runtime.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [viteReact()],
  test: { environment: 'jsdom', setupFiles: ['./test/setup.ts'] },
})
