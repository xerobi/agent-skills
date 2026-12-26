import type { CreateOrderInput } from '../modules/orders/orders.validator'

export type NewOrder = CreateOrderInput & { userId: string; idempotencyKey: string }

export type Order = NewOrder & { id: string; createdAt: Date }
