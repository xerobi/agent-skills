import { idgen } from '@xerobi/idgen'
import { z } from 'zod'

import { MAX_RESTOCK_QUANTITY } from '../../constants'

export const ProductId = z
  .string()
  // `: boolean` keeps the inferred type `string`, which is what database rows hold.
  .refine((v): boolean => idgen.is('record', v), { error: 'Invalid product id' })

export const ProductParams = z.object({ id: ProductId })

export const Restock = z.strictObject({ quantity: z.int().min(1).max(MAX_RESTOCK_QUANTITY) })
