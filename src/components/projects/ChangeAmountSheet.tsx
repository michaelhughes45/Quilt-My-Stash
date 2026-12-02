import { useState, type FormEvent } from 'react'
import { qtyToText } from '../../lib/fabricDraft'
import { fabricQty, fabricTitle } from '../../lib/fabricText'
import { parseQty } from '../../lib/fractions'
import { overFreeWarning, pickQtyProblem } from '../../lib/projectPage'
import { componentLabel } from '../../lib/projectTypes'
import type { Fabric } from '../../types/fabrics'
import type { Allocation, ProjectComponent } from '../../types/projects'
import { Sheet } from '../Sheet'
import { Swatch } from '../stash/Swatch'
import { SetAsideAmount } from './SetAsideAmount'
import styles from '../FabricPicker.module.css'

interface ChangeAmountSheetProps {
  open: boolean
  item: ProjectComponent
  allocation: Allocation
  fabric: Fabric
  onClose: () => void
  onSave: (qty: number) => void
  onPutBack: () => void
}

/**
 * "Change" on Already have (prototype `editAlloc`): a new amount, or put it back in the stash
 * (the item moves back to Still needed). The parent gives it a new `key` each time it opens.
 */
export function ChangeAmountSheet({ open, item, allocation, fabric: f, onClose, onSave, onPutBack }: ChangeAmountSheetProps) {
  const [text, setText] = useState(() => qtyToText(allocation.qty))
  const [error, setError] = useState<string | null>(null)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = pickQtyProblem(text, f)
    const qty = parseQty(text)
    if (problem || qty === null) {
      setError(problem)
      document.getElementById('change-qty')?.focus()
      return
    }
    onSave(qty)
  }

  return (
    <Sheet open={open} onClose={onClose} title={componentLabel(item)}>
      <form className={styles.form} onSubmit={submit} autoComplete="off" noValidate>
        <div className={styles.chosen}>
          <Swatch fabricId={f.id} size="row" />
          <span className={styles.words}>
            <b>{fabricTitle(f)}</b>
            <small>
              You have {fabricQty(f, f.qty)} · {fabricQty(f, f.spokenFor)} set aside across your projects
            </small>
          </span>
        </div>
        <SetAsideAmount
          id="change-qty"
          label="Amount set aside"
          fabric={f}
          value={text}
          onChange={(t) => {
            setText(t)
            setError(null)
          }}
          error={error}
          warning={overFreeWarning(text, f, allocation.qty)}
          autoFocus
        />
        <div className={styles.buttons}>
          <button type="submit" className={`btn primary ${styles.main}`}>
            Save
          </button>
          <button type="button" className="btn danger" onClick={onPutBack}>
            Put back in stash
          </button>
        </div>
      </form>
    </Sheet>
  )
}
