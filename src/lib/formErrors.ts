import type { FieldErrors } from '../types/api'

/** One message per field, shown under it. */
export type FormErrors = Record<string, string>

interface Issue {
  path: readonly PropertyKey[]
  message: string
}

/** Zod issues → the first message for each top-level field (`categoryNames.2` counts as `categoryNames`). */
export function errorsFromIssues(issues: readonly Issue[]): FormErrors {
  const errors: FormErrors = {}
  for (const issue of issues) {
    const field = issue.path[0]
    if (typeof field === 'string' && !(field in errors)) errors[field] = issue.message
  }
  return errors
}

/** The API's `fieldErrors` (`{ name: ['…'] }`) → the first message for each field. */
export function errorsFromApi(fieldErrors: FieldErrors | undefined): FormErrors {
  const errors: FormErrors = {}
  for (const [field, messages] of Object.entries(fieldErrors ?? {})) {
    if (messages[0]) errors[field] = messages[0]
  }
  return errors
}

/** The first field in page order that has an error, so the cursor can move there. */
export function firstBadField(fieldsInOrder: readonly string[], errors: FormErrors): string | undefined {
  return fieldsInOrder.find((field) => field in errors)
}
