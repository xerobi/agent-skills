import { isBrokenCircuitError, isTaskCancelledError } from 'cockatiel'
import type { ErrorHandler } from 'hono'
import { HTTPException } from 'hono/http-exception'

import type { AppEnv } from '../config/env'
import { ERROR_CODES } from '../constants'
import { AppError, fail } from '../libs/errors'
import { logger } from '../libs/logger'

export const errorHandler: ErrorHandler<AppEnv> = (error, c) => {
  if (error instanceof AppError) return fail(c, error.status, error.code, error.message)
  if (error instanceof HTTPException) {
    // Thrown by Hono for a body that is not valid JSON.
    if (error.status === 400) return fail(c, 400, ERROR_CODES.validation, error.message)
    if (error.status === 504) return fail(c, 504, ERROR_CODES.timeout, error.message)
    return error.getResponse()
  }
  logger.error('unhandled_error', { requestId: c.get('requestId'), stack: String(error.stack) })
  if (isBrokenCircuitError(error) || isTaskCancelledError(error)) {
    return fail(c, 503, ERROR_CODES.unavailable, 'A dependency is unavailable')
  }
  return fail(c, 500, ERROR_CODES.internal, 'Internal error')
}
