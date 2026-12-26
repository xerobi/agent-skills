import { idgen } from '@xerobi/idgen'
import { z } from 'zod'

import { MAX_PAGE_SIZE, MAX_RESTOCK_QUANTITY, MAX_SEARCH_LENGTH, PAGE_SIZE } from '../../constants'

export const ProductId = z
  .string()
  // `: boolean` keeps the inferred type `string`, which is what database rows hold.
  .refine((v): boolean => idgen.is('record', v), { error: 'Invalid product id' })

export const ProductParams = z.object({ id: ProductId })

export const Restock = z.strictObject({ quantity: z.int().min(1).max(MAX_RESTOCK_QUANTITY) })

export const ProductQuery = z.object({
  q: z.string().trim().min(2).max(MAX_SEARCH_LENGTH).optional(),
  cursor: ProductId.optional(),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(PAGE_SIZE),
})

export const ProductResponse = z
  .object({
    id: z.string(),
    name: z.string(),
    stock: z.int(),
    image: z
      .object({ url: z.string(), width: z.int(), height: z.int(), placeholder: z.string() })
      .nullable(),
  })
  .meta({ id: 'Product' })

export const ProductList = z
  .object({ items: z.array(ProductResponse), nextCursor: z.string().nullable() })
  .meta({ id: 'ProductList' })
