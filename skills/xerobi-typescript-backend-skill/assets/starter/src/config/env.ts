import type { Role } from '../constants'
import type { PhotoJob } from '../types'

export type Bindings = {
  API_TOKEN: string
  API_USER_ID: string
  API_ROLE?: string
  SESSION_SECRET: string
  ALLOWED_ORIGINS: string
  DOCS_ENABLED?: string
  WEBHOOK_URL?: string
  CACHE: KVNamespace
  RATE_LIMITER: RateLimit
  BUCKET: R2Bucket
  IMAGES: ImagesBinding
  JOBS: Queue<PhotoJob>
}

export type AppEnv = {
  Bindings: Bindings
  Variables: { userId: string; role: Role; requestId: string }
}

export const allowedOrigins = (value: string | undefined) => (value ?? '').split(',').filter(Boolean)
