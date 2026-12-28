import { defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'xerobi-web',
    entrypoint: '@tanstack/react-start/server-entry',
    compatibilityDate: '2026-12-19',
    compatibilityFlags: ['nodejs_compat'],
    observability: { enabled: true, redactQueryString: true },
  },
})
