import { idgen } from '@xerobi/idgen'
import { bodyLimit } from 'hono/body-limit'
import { cors } from 'hono/cors'
import { every } from 'hono/combine'
import { requestId } from 'hono/request-id'
import { secureHeaders } from 'hono/secure-headers'

import { allowedOrigins } from '../config/env'
import { ERROR_CODES, MAX_BODY_BYTES } from '../constants'
import { fail } from '../libs/errors'

export const security = every(
  requestId({ generator: () => idgen.generate('request') }),
  secureHeaders(),
  cors({
    origin: (origin, c) =>
      allowedOrigins(c.env.ALLOWED_ORIGINS as string).includes(origin) ? origin : null,
    allowHeaders: ['authorization', 'content-type', 'idempotency-key'],
  }),
  bodyLimit({
    maxSize: MAX_BODY_BYTES,
    onError: (c) => fail(c, 413, ERROR_CODES.tooLarge, 'Body too large'),
  }),
)
