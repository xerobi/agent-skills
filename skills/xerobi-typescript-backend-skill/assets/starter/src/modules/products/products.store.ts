import type { Page, Photo, Product, Restock } from '../../types'

export interface ProductStore {
  find(id: string): Promise<Product | undefined>
  search(query: { q?: string; cursor?: string; limit: number }): Promise<Page<Product>>
  /** Applies once per user and idempotency key. */
  restock(input: Restock): Promise<{ stock: number; replayed: boolean }>
  /** Ignores a photo older than the one already saved. */
  setPhoto(productId: string, photo: Photo): Promise<void>
}
