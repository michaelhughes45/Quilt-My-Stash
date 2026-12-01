/** A field's problem, in red under it. Rendered only while there is one. */
export function FieldError({ id, message }: { id: string; message: string | undefined }) {
  if (!message) return null
  return (
    <p id={id} className="err">
      {message}
    </p>
  )
}
