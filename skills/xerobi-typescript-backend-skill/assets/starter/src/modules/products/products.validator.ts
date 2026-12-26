import { z } from 'zod'

import { MAX_PAGE_SIZE, MAX_RESTOCK_QUANTITY, MAX_SEARCH_LENGTH, PAGE_SIZE } from '../../constants'

/** A public id. Internal keys are UUID v7, so they fail this check. */
export const ProductId = z
  .uuidv4({ error: 'Invalid product id' })
  .meta({ description: 'Product id', examples: ['3f2b8c1e-9a4d-4c7b-8e2f-5d6a7b8c9d0e'] })

export const ProductParams = z.object({ id: ProductId })

export const Restock = z
  .strictObject({
    quantity: z.int().min(1).max(MAX_RESTOCK_QUANTITY).meta({ description: 'Units to add', examples: [10] }),
  })
  .meta({ id: 'Restock' })

export const StockResponse = z
  .object({ stock: z.int().meta({ description: 'Units now in stock', examples: [42] }) })
  .meta({ id: 'Stock' })

export const ProductQuery = z.object({
  q: z.string().trim().min(2).max(MAX_SEARCH_LENGTH).optional().meta({
    description: 'Part of the product name, case insensitive',
    examples: ['lamp'],
  }),
  cursor: z.uuidv4().optional().meta({ description: '`nextCursor` of the previous page' }),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(PAGE_SIZE).meta({ description: 'Page size' }),
})

export const ProductResponse = z
  .object({
    id: ProductId,
    name: z.string().meta({ description: 'Display name', examples: ['Desk lamp'] }),
    stock: z.int().meta({ description: 'Units in stock. May be up to 60 seconds old.', examples: [5] }),
    image: z
      .object({
        url: z.string().meta({ description: 'Add `&w=320|640|960|1280`', examples: ['/images/3f2b8c1e-9a4d-4c7b-8e2f-5d6a7b8c9d0e?v=1'] }),
        width: z.int().meta({ description: 'Pixel width of the stored photo', examples: [1280] }),
        height: z.int().meta({ description: 'Pixel height of the stored photo', examples: [960] }),
        placeholder: z.string().meta({ description: 'Tiny WebP data URL to show while loading' }),
      })
      .nullable()
      .meta({ description: '`null` until a photo has been processed' }),
  })
  .meta({ id: 'Product' })

export const ProductList = z
  .object({
    items: z.array(ProductResponse).meta({ description: 'This page' }),
    nextCursor: z.string().nullable().meta({ description: '`null` on the last page' }),
  })
  .meta({ id: 'ProductList' })

export const Accepted = z
  .object({ status: z.literal('processing').meta({ description: 'The photo is queued' }) })
  .meta({ id: 'Accepted' })
