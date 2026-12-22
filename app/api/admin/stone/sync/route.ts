// Thin Route Handler wrapper — logic lives in src/server/handlers/stone.ts
import { syncBuild } from '@/server/handlers/stone'

export const runtime = 'nodejs'

export const POST = syncBuild
