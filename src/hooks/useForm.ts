import { useId, useRef, useState } from 'react'
import type { z } from 'zod'
import { errorsFromIssues, firstBadField, type FormErrors } from '../lib/formErrors'

/**
 * Schema-driven field errors for a form. Each control that can be wrong spreads `field(name)`,
 * which marks it with `data-field`, `aria-invalid` and (only while the error shows) an
 * `aria-describedby` pointing at the message from `errorId(name)`.
 */
export function useForm<S extends z.ZodType>(schema: S) {
  const [errors, setErrors] = useState<FormErrors>({})
  const formRef = useRef<HTMLFormElement>(null)
  const prefix = useId()

  const errorId = (name: string) => `${prefix}-${name}-error`

  /** Moves the cursor to the first bad field in page order. */
  function focusFirst(next: FormErrors) {
    const controls = Array.from(formRef.current?.querySelectorAll<HTMLElement>('[data-field]') ?? [])
    const first = firstBadField(
      controls.map((el) => el.dataset.field ?? ''),
      next,
    )
    controls.find((el) => el.dataset.field === first)?.focus()
  }

  /** Shows these errors (from the schema or the server) and moves to the first one. */
  function showErrors(next: FormErrors) {
    setErrors(next)
    focusFirst(next)
  }

  /** The parsed values, or null after showing every problem at once. */
  function validate(values: unknown): z.output<S> | null {
    const result = schema.safeParse(values)
    if (result.success) {
      setErrors({})
      return result.data
    }
    showErrors(errorsFromIssues(result.error.issues))
    return null
  }

  /** She changed the field: its old message no longer applies. */
  function clearError(name: string) {
    setErrors((prev) => {
      if (!(name in prev)) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
  }

  /** Attributes for the control of `name`. `describedBy` adds ids of hints that always show. */
  function field(name: string, describedBy?: string) {
    const ids = [describedBy, errors[name] ? errorId(name) : undefined].filter(Boolean).join(' ')
    return {
      'data-field': name,
      'aria-invalid': errors[name] ? ('true' as const) : ('false' as const),
      'aria-describedby': ids || undefined,
    }
  }

  return { errors, formRef, errorId, field, validate, showErrors, clearError }
}
