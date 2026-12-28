import { Button } from '@xerobi/ui/button'
import { FieldText, Form, revalidateLogic, useForm } from '@xerobi/ui/form'
import { z } from 'zod'
import { taskTitle } from '#/validators/task'
import { useCreateTask } from './mutations'

export function AddTask() {
  const create = useCreateTask()
  const form = useForm({
    defaultValues: { title: '' },
    validationLogic: revalidateLogic({ mode: 'submit', modeAfterSubmission: 'change' }),
    validators: { onDynamic: z.object({ title: taskTitle }) },
    onSubmit: ({ value, formApi }) => {
      // Not awaited: the row appears now and the input is ready for the next one.
      create.mutate({ title: value.title.trim(), idempotencyKey: crypto.randomUUID() })
      formApi.reset()
    },
  })
  return (
    <Form form={form} className="flex flex-col items-stretch gap-stack-field sm:flex-row sm:items-end">
      <div className="min-w-0 flex-1">
        <FieldText name="title" label="New task" autoComplete="off" />
      </div>
      <Button type="submit">Add task</Button>
    </Form>
  )
}
