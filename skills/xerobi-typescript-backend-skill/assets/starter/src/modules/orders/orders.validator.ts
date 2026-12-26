import { z } from 'zod'

import { MAX_ORDER_QUANTITY } from '../../constants'
import { ProductId } from '../products/products.validator'

// Plain Zod, so clients can share these. `meta.id` names the OpenAPI component.
export const CreateOrder = z
  .strictObject({ productId: ProductId, quantity: z.int().min(1).max(MAX_ORDER_QUANTITY) })
  .meta({ id: 'CreateOrder' })

export type CreateOrderInput = z.infer<typeof CreateOrder>

export const OrderResponse = z
  .object({ id: z.string(), productId: z.string(), quantity: z.int(), createdAt: z.iso.datetime() })
  .meta({ id: 'Order' })
