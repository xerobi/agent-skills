import type { InfiniteData } from '@tanstack/react-query'
import type { Page } from '#/types/task'

/** Pure edits to a cursor-paginated cache. They return new objects and never mutate. */
export type Pages<T> = InfiniteData<Page<T>, string | null>
type Identified = { id: string }

const mapItems = <T>(data: Pages<T>, edit: (items: T[], pageIndex: number) => T[]): Pages<T> => ({
  ...data,
  pages: data.pages.map((page, index) => ({ ...page, items: edit(page.items, index) })),
})

export const allItems = <T>(data: Pages<T>) => data.pages.flatMap((page) => page.items)

export const findItem = <T extends Identified>(data: Pages<T>, id: string) =>
  allItems(data).find((item) => item.id === id)

export const prependItem = <T>(data: Pages<T>, item: T) =>
  mapItems(data, (items, index) => (index === 0 ? [item, ...items] : items))

export const patchItem = <T extends Identified>(data: Pages<T>, id: string, patch: Partial<T>) =>
  mapItems(data, (items) => items.map((item) => (item.id === id ? { ...item, ...patch } : item)))

export const replaceItem = <T extends Identified>(data: Pages<T>, id: string, next: T) =>
  mapItems(data, (items) => items.map((item) => (item.id === id ? next : item)))

export const removeItem = <T extends Identified>(data: Pages<T>, id: string) =>
  mapItems(data, (items) => items.filter((item) => item.id !== id))

/** Neighbours, not an index: other rows may be removed or added before this one returns. */
export type Position = { page: number; before: string[]; after: string[] }

export function positionOf<T extends Identified>(data: Pages<T>, id: string): Position | undefined {
  for (const [page, { items }] of data.pages.entries()) {
    const ids = items.map((item) => item.id)
    const index = ids.indexOf(id)
    if (index !== -1) return { page, before: ids.slice(0, index).reverse(), after: ids.slice(index + 1) }
  }
}

function insertionIndex<T extends Identified>(items: T[], at: Position) {
  const find = (ids: string[]) => {
    for (const id of ids) {
      const index = items.findIndex((item) => item.id === id)
      if (index !== -1) return index
    }
    return -1
  }
  const previous = find(at.before)
  if (previous !== -1) return previous + 1
  if (at.before.length === 0) return 0
  const next = find(at.after)
  return next === -1 ? items.length : next
}

/** Puts a removed item back where it was, unless a refetch already returned it. */
export function restoreItem<T extends Identified>(data: Pages<T>, item: T, at: Position) {
  if (findItem(data, item.id)) return data
  return mapItems(data, (items, page) =>
    page === at.page ? items.toSpliced(insertionIndex(items, at), 0, item) : items,
  )
}
