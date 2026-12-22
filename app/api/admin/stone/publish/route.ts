// Thin Route Handler wrapper — logic lives in src/server/handlers/stone.ts
import { publishStone } from '@/server/handlers/stone'

export const runtime = 'nodejs'

export const POST = publishStone
