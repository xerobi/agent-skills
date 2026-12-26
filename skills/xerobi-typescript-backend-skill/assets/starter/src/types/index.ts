import type { CreateOrderInput } from '../modules/orders/orders.validator'

// Every `id` in these types is the public UUID v4. Internal keys stay inside the stores.

export type NewOrder = CreateOrderInput & { userId: string; idempotencyKey: string }

export type Order = NewOrder & { id: string; createdAt: Date }

export type OrderSummary = {
  id: string
  productId: string
  productName: string
  quantity: number
  createdAt: Date
}

export type Product = {
  id: string
  name: string
  stock: number
  imageKey: string | null
  imageWidth: number | null
  imageHeight: number | null
  placeholder: string | null
  imageVersion: number
}

export type Photo = {
  key: string
  width: number
  height: number
  placeholder: string
  version: number
}

export type Restock = { productId: string; quantity: number; userId: string; idempotencyKey: string }

export type PhotoJob = { productId: string; originalKey: string; uploadedAt: number }

export type Page<T> = { items: T[]; nextCursor: string | null }
