import { createMiddleware } from 'hono/factory'

import type { AppEnv } from '../config/env'
import { ERROR_CODES, type Permission, ROLE_PERMISSIONS } from '../constants'
import { fail } from '../libs/errors'

/** Check permissions, not role names, so adding a role changes one table. Put after `auth`. */
export const requirePermission = (permission: Permission) =>
  createMiddleware<AppEnv>(async (c, next) => {
    const granted: readonly Permission[] = ROLE_PERMISSIONS[c.get('role')]
    if (!granted.includes(permission)) {
      return fail(c, 403, ERROR_CODES.forbidden, 'Not allowed')
    }
    await next()
  })
