// Thin Route Handler wrapper — logic lives in src/server/handlers/orders.ts
import { cancelOrder } from '@/server/handlers/orders'

export const runtime = 'nodejs'

export const POST = cancelOrder
