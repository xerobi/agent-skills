import type { NewOrder, Order } from '../../types'

export interface OrderStore {
  place(input: NewOrder): Promise<{ order: Order; replayed: boolean }>
}
