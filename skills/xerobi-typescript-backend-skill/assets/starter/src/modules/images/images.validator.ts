import { z } from 'zod'

import { IMAGE_WIDTHS } from '../../constants'

export const ImageQuery = z.object({
  w: z.coerce
    .number()
    .refine((n) => (IMAGE_WIDTHS as readonly number[]).includes(n), { error: 'Unsupported width' })
    .default(640),
  v: z.coerce.number().int().min(0).default(0),
})
