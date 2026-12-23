// Thin Route Handler wrapper — logic lives in src/server/handlers/orders.ts
import { getOrder } from '@/server/handlers/orders'

export const runtime = 'nodejs'

export const GET = getOrder
