// Thin Route Handler wrapper — logic lives in src/server/handlers/stone.ts
import { publicStone } from '@/server/handlers/stone'

export const runtime = 'nodejs'

export const GET = publicStone
