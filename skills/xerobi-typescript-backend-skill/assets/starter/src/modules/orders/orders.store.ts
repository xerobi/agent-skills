import type { NewOrder, Order, OrderSummary, Page } from '../../types'

export interface OrderStore {
  place(input: NewOrder): Promise<{ order: Order; replayed: boolean }>
  /** Newest first. One query with a join, whatever the page size. */
  list(userId: string, query: { cursor?: string; limit: number }): Promise<Page<OrderSummary>>
}
