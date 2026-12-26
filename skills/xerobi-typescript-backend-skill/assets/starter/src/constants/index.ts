export const MAX_BODY_BYTES = 64 * 1024
export const MAX_ORDER_QUANTITY = 100
export const MAX_RESTOCK_QUANTITY = 10_000

export const ERROR_CODES = {
  validation: 'validation_failed',
  tooLarge: 'too_large',
  productNotFound: 'product_not_found',
  outOfStock: 'out_of_stock',
  keyReused: 'idempotency_key_reused',
  internal: 'internal_error',
} as const

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES]
