#!/usr/bin/env node
// Deploy, check, roll back if unhealthy.
//   HEALTH_URL=https://api.example.com/health/ready node scripts/deploy.mjs
// A rollback restores Worker code and config only. It does not undo migrations or
// data, so every migration must keep the previous version working.
import { execFileSync } from 'node:child_process'

const { HEALTH_URL, WRANGLER = 'wrangler' } = process.env
const budgetMs = Number(process.env.P95_BUDGET_MS ?? 800)
const samples = Number(process.env.SMOKE_REQUESTS ?? 20)
const settleMs = Number(process.env.SETTLE_MS ?? 5000)
if (!HEALTH_URL) {
  console.error('HEALTH_URL is required')
  process.exit(2)
}

const wrangler = (args, options) => execFileSync(WRANGLER, args, { encoding: 'utf8', ...options })

function liveVersion() {
  let status
  try {
    status = JSON.parse(wrangler(['deployments', 'status', '--json'], { stdio: ['ignore', 'pipe', 'pipe'] }))
  } catch (error) {
    if (process.env.FIRST_DEPLOY === 'true') return null
    console.error(`Cannot read the live version, not deploying: ${error.message}`)
    console.error('For the first deployment set FIRST_DEPLOY=true.')
    process.exit(1)
  }
  const full = status.versions?.find((v) => v.percentage === 100)
  if (!full) {
    console.error('No single version serves 100% of traffic. Finish the gradual rollout first.')
    process.exit(1)
  }
  return full.version_id
}

async function smoke() {
  const times = []
  let failures = 0
  for (let i = 0; i < samples; i++) {
    const start = performance.now()
    try {
      const res = await fetch(HEALTH_URL, { signal: AbortSignal.timeout(5000) })
      await res.arrayBuffer()
      if (!res.ok) failures++
    } catch {
      failures++
    }
    times.push(performance.now() - start)
  }
  times.sort((a, b) => a - b)
  return { failures, p95: Math.round(times[Math.ceil(times.length * 0.95) - 1]) }
}

const previous = liveVersion()
wrangler(['deploy'], { stdio: 'inherit' })
await new Promise((resolve) => setTimeout(resolve, settleMs))
const { failures, p95 } = await smoke()
console.log(`smoke: ${failures}/${samples} failed, p95 ${p95} ms (budget ${budgetMs} ms)`)

if (failures > 0 || p95 > budgetMs) {
  if (previous) {
    wrangler(['rollback', previous, '--yes', '--message', 'automatic: smoke check failed'], { stdio: 'inherit' })
    console.error(`Rolled back to ${previous}`)
  } else {
    console.error('Unhealthy first deployment: nothing to roll back to.')
  }
  process.exit(1)
}
