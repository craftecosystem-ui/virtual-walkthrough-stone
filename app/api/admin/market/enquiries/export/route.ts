// Thin Route Handler wrapper — logic lives in src/server/handlers/market.ts
import { exportEnquiries } from '@/server/handlers/market'

export const runtime = 'nodejs'

export const GET = exportEnquiries
