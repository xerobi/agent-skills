import { useSuspenseInfiniteQuery } from '@tanstack/react-query'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@xerobi/ui/alert-dialog'
import { Button } from '@xerobi/ui/button'
import { EmptyContent } from '@xerobi/ui/empty-content'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useState } from 'react'
import { transition } from '#/libs/motion'
import type { Task } from '#/types/task'
import { allItems } from '#/utils/pages'
import { rowKey, useDeleteTask } from './mutations'
import { tasksQuery } from './queries'
import { TaskRow } from './task-row'

export function TaskList({ limit }: { limit?: number }) {
  const query = useSuspenseInfiniteQuery(tasksQuery())
  const remove = useDeleteTask()
  const [doomed, setDoomed] = useState<Task>()
  const [open, setOpen] = useState(false)
  const tasks = allItems(query.data).slice(0, limit)

  if (tasks.length === 0) {
    return <EmptyContent title="No tasks yet" description="Add your first task above." />
  }
  return (
    <>
      <ul aria-label="Tasks" className="flex flex-col">
        <AnimatePresence initial={false}>
          {tasks.map((task) => (
            <m.li
              key={rowKey(task)}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0, transition: transition.enter }}
              exit={{ opacity: 0, transition: transition.exit }}
              className="border-b border-border-subtle"
            >
              <TaskRow
                task={task}
                onDelete={
                  limit
                    ? undefined
                    : (target) => {
                        setDoomed(target)
                        setOpen(true)
                      }
                }
              />
            </m.li>
          ))}
        </AnimatePresence>
      </ul>
      {!limit && query.hasNextPage && (
        <Button variant="outline" loading={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
          Show more
        </Button>
      )}
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{doomed?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              color="error"
              onClick={() => {
                if (doomed) remove.mutate(doomed)
                setOpen(false)
              }}
            >
              Delete task
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
