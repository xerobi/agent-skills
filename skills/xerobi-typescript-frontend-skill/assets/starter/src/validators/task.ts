import { z } from 'zod'

export const taskTitle = z.string().trim().min(1, 'Enter a title.').max(120, 'Use 120 characters or fewer.')
export const createTaskInput = z.strictObject({ title: taskTitle, idempotencyKey: z.uuid() })
export const updateTaskInput = z.strictObject({ id: z.uuid(), done: z.boolean() })
export const deleteTaskInput = z.strictObject({ id: z.uuid() })
export const listTasksInput = z.strictObject({ cursor: z.string().nullable() })
