// Thin Route Handler wrapper — logic lives in src/server/handlers/orders.ts
import { listOrders, makeOrder } from '@/server/handlers/orders'

export const runtime = 'nodejs'

export const GET = listOrders
export const POST = makeOrder
