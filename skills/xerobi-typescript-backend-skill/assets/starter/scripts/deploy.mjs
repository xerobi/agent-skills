#!/usr/bin/env node
// Deploy, check, roll back if unhealthy.
//   HEALTH_URL=https://api.example.com/health/ready npm run deploy
// Run it through the package manager so the project's own cf is on PATH.
// A rollback restores Worker code and config only. It does not undo migrations or
// data, so every migration must keep the previous version working.
import { execFileSync } from 'node:child_process'

const { HEALTH_URL, CF = 'cf', WORKER_NAME = 'orders-api' } = process.env
const budgetMs = Number(process.env.P95_BUDGET_MS ?? 800)
const samples = Number(process.env.SMOKE_REQUESTS ?? 20)
const settleMs = Number(process.env.SETTLE_MS ?? 5000)
if (!HEALTH_URL) {
  console.error('HEALTH_URL is required')
  process.exit(2)
}

const cf = (args, options) => execFileSync(CF, args, { encoding: 'utf8', ...options })
const passthrough = { stdio: 'inherit' }

function liveVersion() {
  let list
  try {
    list = JSON.parse(cf(['workers', 'deployments', 'list', '--worker', WORKER_NAME], { stdio: ['ignore', 'pipe', 'pipe'] }))
  } catch (error) {
    if (process.env.FIRST_DEPLOY === 'true') return null
    console.error(`Cannot read the live version, not deploying: ${error.message}`)
    console.error('For the first deployment set FIRST_DEPLOY=true.')
    process.exit(1)
  }
  // The first deployment in the list is the one serving traffic.
  const latest = (Array.isArray(list) ? list : (list.deployments ?? list.result?.deployments))?.[0]
  const full = latest?.versions?.find((v) => v.percentage === 100)
  if (!full) {
    if (process.env.FIRST_DEPLOY === 'true' && !latest) return null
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
cf(['build'], passthrough)
// SECRETS_FILE (JSON or .env format) supplies secrets the Worker does not have yet,
// which a first deployment needs.
const secrets = process.env.SECRETS_FILE ? ['--secrets-file', process.env.SECRETS_FILE] : []
cf(['deploy', '--prebuilt', ...secrets], passthrough)
await new Promise((resolve) => setTimeout(resolve, settleMs))
const { failures, p95 } = await smoke()
console.log(`smoke: ${failures}/${samples} failed, p95 ${p95} ms (budget ${budgetMs} ms)`)

if (failures > 0 || p95 > budgetMs) {
  if (previous) {
    const versions = JSON.stringify([{ version_id: previous, percentage: 100 }])
    cf(['workers', 'deployments', 'create', '--worker', WORKER_NAME, '--strategy', 'percentage', '--versions', versions], passthrough)
    console.error(`Rolled back to ${previous}`)
  } else {
    console.error('Unhealthy first deployment: nothing to roll back to.')
  }
  process.exit(1)
}
