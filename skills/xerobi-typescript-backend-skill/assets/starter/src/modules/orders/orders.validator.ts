import { z } from 'zod'

import { MAX_ORDER_QUANTITY, MAX_PAGE_SIZE, PAGE_SIZE } from '../../constants'
import { ProductId } from '../products/products.validator'

// Plain Zod, so clients can share these. `meta.id` names the OpenAPI component.
export const CreateOrder = z
  .strictObject({ productId: ProductId, quantity: z.int().min(1).max(MAX_ORDER_QUANTITY) })
  .meta({ id: 'CreateOrder' })

export type CreateOrderInput = z.infer<typeof CreateOrder>

export const OrderResponse = z
  .object({ id: z.string(), productId: z.string(), quantity: z.int(), createdAt: z.iso.datetime() })
  .meta({ id: 'Order' })

export const OrderQuery = z.object({
  cursor: z
    .string()
    .max(80)
    .regex(/^\d{1,15}~.+$/)
    .optional(),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(PAGE_SIZE),
})

export const OrderList = z
  .object({
    items: z.array(OrderResponse.extend({ productName: z.string() }).meta({ id: 'OrderSummary' })),
    nextCursor: z.string().nullable(),
  })
  .meta({ id: 'OrderList' })
