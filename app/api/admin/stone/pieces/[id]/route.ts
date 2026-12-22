// Thin Route Handler wrapper — logic lives in src/server/handlers/stone.ts
import { putPiece } from '@/server/handlers/stone'

export const runtime = 'nodejs'

export const PUT = putPiece
