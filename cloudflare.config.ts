import { defineConfig, triggers } from 'cf/config'

export default defineConfig({
  accountId: 'b340b06defda2c2e81cbf2e041fb6425',
  worker: {
    name: 'xerobi-agent-skills',
    compatibilityDate: '2026-12-01',
    triggers: [
      triggers.fetch({
        pattern: 'www.xerobi.com/agent-skills/*',
        zone: 'xerobi.com',
      }),
      triggers.fetch({
        pattern: 'xerobi.com/.well-known/agent-skills/*',
        zone: 'xerobi.com',
      }),
      triggers.fetch({
        pattern: 'www.xerobi.com/.well-known/agent-skills/*',
        zone: 'xerobi.com',
      }),
    ],
  },
})
