import { isBrokenCircuitError, isTaskCancelledError } from 'cockatiel'
import { describe, expect, it } from 'vitest'

import { dependency } from '../src/libs/resilience'

describe('dependency policy', () => {
  it('opens after repeated failures without calling again, leaving other dependencies alone', async () => {
    const broken = dependency({ failures: 3, resetMs: 60_000 })
    const healthy = dependency()
    let calls = 0
    const boom = () => broken(async () => { calls++; throw new Error('down') })
    for (let i = 0; i < 3; i++) await expect(boom()).rejects.toThrow('down')
    await expect(boom()).rejects.toSatisfy(isBrokenCircuitError)
    expect(calls).toBe(3)
    expect(await healthy(async () => 'ok')).toBe('ok')
  })

  it('cuts off a hung call', async () => {
    const slow = dependency({ timeoutMs: 20 })
    await expect(slow(() => new Promise(() => {}))).rejects.toSatisfy(isTaskCancelledError)
  })
})
