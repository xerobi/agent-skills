import { createCsrfMiddleware, createStart } from '@tanstack/react-start'

// Rejects cross-site calls to server functions.
const csrf = createCsrfMiddleware({ filter: (context) => context.handlerType === 'serverFn' })

export const startInstance = createStart(() => ({ requestMiddleware: [csrf] }))
