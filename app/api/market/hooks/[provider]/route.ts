// Thin Route Handler wrapper — logic lives in src/server/handlers/orders.ts
import { hook } from '@/server/handlers/orders'

export const runtime = 'nodejs'

export const POST = hook
