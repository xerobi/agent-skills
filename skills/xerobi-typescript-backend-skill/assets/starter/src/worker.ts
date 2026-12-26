import { createApp } from './app'
import { d1Store } from './db/store.d1'

export default createApp((c) => d1Store((c.env as unknown as { DB: D1Database }).DB))
