export const MAX_BODY_BYTES = 64 * 1024
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024
export const MAX_ORDER_QUANTITY = 100
export const MAX_RESTOCK_QUANTITY = 10_000
export const PAGE_SIZE = 20
export const MAX_PAGE_SIZE = 50
export const MAX_SEARCH_LENGTH = 64
export const CACHE_TTL_SECONDS = 60
export const REQUEST_TIMEOUT_MS = 10_000
export const SESSION_TTL_SECONDS = 60 * 60

/** Only these widths can be requested, so nobody can mint billable transformations at will. */
export const IMAGE_WIDTHS = [320, 640, 960, 1280] as const
export const PHOTO_FORMATS: readonly string[] = ['image/jpeg', 'image/png', 'image/webp']

export const ROLE_PERMISSIONS = {
  admin: ['orders:create', 'orders:read', 'products:write'],
  customer: ['orders:create', 'orders:read'],
} as const

export type Role = keyof typeof ROLE_PERMISSIONS
export type Permission = (typeof ROLE_PERMISSIONS)[Role][number]

export const ERROR_CODES = {
  validation: 'validation_failed',
  unauthorized: 'unauthorized',
  forbidden: 'forbidden',
  tooLarge: 'too_large',
  unsupportedImage: 'unsupported_image',
  notFound: 'not_found',
  productNotFound: 'product_not_found',
  outOfStock: 'out_of_stock',
  keyReused: 'idempotency_key_reused',
  rateLimited: 'rate_limited',
  timeout: 'timeout',
  unavailable: 'dependency_unavailable',
  internal: 'internal_error',
} as const

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES]
