import { OpenAPIHono, z } from '@hono/zod-openapi'
import type { Context } from 'hono'

import type { AppEnv } from '../config/env'
import { ERROR_CODES } from '../constants'
import { fail } from './errors'

/** Shared hook for both `createRoute` and `zValidator`. */
export function onInvalid(result: { success: boolean; error?: unknown }, c: Context) {
  if (!result.success) {
    return fail(c, 400, ERROR_CODES.validation, z.prettifyError(result.error as z.ZodError))
  }
}

export const createRouter = () => new OpenAPIHono<AppEnv>({ defaultHook: onInvalid })
