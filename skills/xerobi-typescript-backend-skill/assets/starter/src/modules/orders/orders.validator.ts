import { z } from 'zod'

import { MAX_ORDER_QUANTITY, MAX_PAGE_SIZE, PAGE_SIZE } from '../../constants'
import { ProductId } from '../products/products.validator'

const quantity = z.int().min(1).max(MAX_ORDER_QUANTITY).meta({ description: 'Units ordered', examples: [2] })

// Plain Zod, so clients can share these. `meta.id` names the OpenAPI component.
export const CreateOrder = z.strictObject({ productId: ProductId, quantity }).meta({ id: 'CreateOrder' })

export type CreateOrderInput = z.infer<typeof CreateOrder>

export const OrderResponse = z
  .object({
    id: z.uuidv4().meta({ description: 'Order id', examples: ['8a1d4e2b-3c5f-4a6e-9b7d-0c1e2f3a4b5c'] }),
    productId: ProductId,
    quantity,
    createdAt: z.iso.datetime().meta({ description: 'UTC time', examples: ['2026-12-26T13:00:00.000Z'] }),
  })
  .meta({ id: 'Order' })

export const OrderQuery = z.object({
  cursor: z.uuidv4().optional().meta({ description: '`nextCursor` of the previous page' }),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(PAGE_SIZE).meta({ description: 'Page size' }),
})

export const OrderList = z
  .object({
    items: z
      .array(
        OrderResponse.extend({
          productName: z.string().meta({ description: 'Name of the product', examples: ['Desk lamp'] }),
        }).meta({ id: 'OrderSummary' }),
      )
      .meta({ description: 'This page, newest first' }),
    nextCursor: z.string().nullable().meta({ description: '`null` on the last page' }),
  })
  .meta({ id: 'OrderList' })
