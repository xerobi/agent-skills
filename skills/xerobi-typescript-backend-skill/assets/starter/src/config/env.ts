export type AppEnv = {
  Bindings: {
    API_TOKEN: string
    API_USER_ID: string
    ALLOWED_ORIGINS: string
    DOCS_ENABLED?: string
  }
  Variables: { userId: string; requestId: string }
}

export const allowedOrigins = (value: string | undefined) => (value ?? '').split(',').filter(Boolean)
