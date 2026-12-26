import type { Context } from 'hono'
import { HTTPException } from 'hono/http-exception'
import type { ContentfulStatusCode } from 'hono/utils/http-status'

import { type ErrorCode, ERROR_CODES } from '../constants'

export class AppError extends HTTPException {
  readonly code: ErrorCode

  constructor(status: ContentfulStatusCode, code: ErrorCode, message: string) {
    super(status, { message })
    this.code = code
  }
}

export const productNotFound = () =>
  new AppError(404, ERROR_CODES.productNotFound, 'Product not found')

export const outOfStock = () => new AppError(409, ERROR_CODES.outOfStock, 'Not enough stock')

export const keyReused = () =>
  new AppError(422, ERROR_CODES.keyReused, 'Key was used with a different body')

/** The one error shape of the API. */
export function fail(c: Context, status: ContentfulStatusCode, code: ErrorCode, message: string) {
  return c.json({ error: { code, message, requestId: c.get('requestId') as string } }, status)
}
