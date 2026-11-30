import { useState, type FormEvent } from 'react'
import { z } from 'zod'

type Errors<K extends string> = Partial<Record<K, string>>

/**
 * Shared submit logic for the sign-in and sign-up forms: validates with `schema`, shows the first
 * message for each field under it, moves focus to the first bad field, and shows a form-level
 * error from `submit` (a returned string) above the button.
 */
export function useAuthForm<S extends z.ZodObject>(
  schema: S,
  submit: (values: z.output<S>) => Promise<string | null>,
) {
  type Field = Extract<keyof z.output<S>, string>
  const [errors, setErrors] = useState<Errors<Field>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const result = schema.safeParse(Object.fromEntries(new FormData(form)))
    setFormError(null)
    if (!result.success) {
      const next: Errors<Field> = {}
      for (const issue of result.error.issues) {
        const key = issue.path[0] as Field
        next[key] ??= issue.message
      }
      setErrors(next)
      const first = result.error.issues[0]?.path[0]
      if (typeof first === 'string') form.querySelector<HTMLInputElement>(`#${first}`)?.focus()
      return
    }
    setErrors({})
    setBusy(true)
    try {
      setFormError(await submit(result.data))
    } catch {
      setFormError('Something went wrong. Please check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return { errors, formError, busy, onSubmit }
}
