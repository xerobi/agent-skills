export type NewOrder = {
  userId: string
  productId: string
  quantity: number
  idempotencyKey: string
}

export type Order = NewOrder & { id: string; createdAt: Date }

export interface OrderStore {
  place(input: NewOrder): Promise<{ order: Order; replayed: boolean }>
  restock(productId: string, quantity: number): Promise<number>
}
