import { idgen } from '@xerobi/idgen'
import { bodyLimit } from 'hono/body-limit'
import { every } from 'hono/combine'
import { cors } from 'hono/cors'
import { createMiddleware } from 'hono/factory'
import { HTTPException } from 'hono/http-exception'
import { requestId } from 'hono/request-id'
import { secureHeaders } from 'hono/secure-headers'
import { timeout } from 'hono/timeout'

import { allowedOrigins, type AppEnv } from '../config/env'
import { ERROR_CODES, MAX_BODY_BYTES, MAX_PHOTO_BYTES, REQUEST_TIMEOUT_MS } from '../constants'
import { fail } from '../libs/errors'
import { rateLimit } from './rate-limit'

const headers = secureHeaders()
// Images are embedded by the frontend, which may be on another origin.
const imageHeaders = secureHeaders({ crossOriginResourcePolicy: 'cross-origin' })

const limitBody = (maxSize: number) =>
  bodyLimit({ maxSize, onError: (c) => fail(c, 413, ERROR_CODES.tooLarge, 'Body too large') })
const jsonBody = limitBody(MAX_BODY_BYTES)
const photoBody = limitBody(MAX_PHOTO_BYTES)

export const security = every(
  requestId({ generator: () => idgen.generate('request') }),
  createMiddleware<AppEnv>((c, next) =>
    (c.req.path.startsWith('/images/') ? imageHeaders : headers)(c, next),
  ),
  cors({
    origin: (origin, c) =>
      allowedOrigins(c.env.ALLOWED_ORIGINS as string).includes(origin) ? origin : null,
    allowHeaders: ['authorization', 'content-type', 'idempotency-key'],
    credentials: true,
  }),
  // Images are limited inside their route, on cache misses only.
  createMiddleware<AppEnv>((c, next) =>
    c.req.path.startsWith('/images/') ? next() : rateLimit('ip')(c, next),
  ),
  // Stops waiting and answers 504. It does not cancel the work, so writes need idempotency.
  timeout(REQUEST_TIMEOUT_MS, () => new HTTPException(504, { message: 'Request timed out' })),
  createMiddleware((c, next) => (c.req.path.endsWith('/photo') ? photoBody : jsonBody)(c, next)),
)
