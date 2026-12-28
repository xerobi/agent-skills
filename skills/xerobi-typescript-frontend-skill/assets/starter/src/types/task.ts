export type Task = {
  /** The public id. Internal ids never reach the client. */
  id: string
  title: string
  done: boolean
  createdAt: string
}
export type Page<T> = { items: T[]; nextCursor: string | null }
