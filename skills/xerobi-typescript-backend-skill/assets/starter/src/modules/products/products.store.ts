export interface ProductStore {
  restock(productId: string, quantity: number): Promise<number>
}
