import type { ErrorHandler } from 'hono'
import { HTTPException } from 'hono/http-exception'

import type { AppEnv } from '../config/env'
import { ERROR_CODES } from '../constants'
import { AppError, fail } from '../libs/errors'

export const errorHandler: ErrorHandler<AppEnv> = (error, c) => {
  if (error instanceof AppError) return fail(c, error.status as 404, error.code, error.message)
  if (error instanceof HTTPException) return error.getResponse()
  console.error(JSON.stringify({ requestId: c.get('requestId'), error: String(error.stack) }))
  return fail(c, 500, ERROR_CODES.internal, 'Internal error')
}
