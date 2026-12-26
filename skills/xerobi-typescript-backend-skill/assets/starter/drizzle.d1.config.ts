import { defineConfig } from 'drizzle-kit'

export default defineConfig({ dialect: 'sqlite', schema: './src/database/schema.d1.ts', out: './migrations/d1' })
