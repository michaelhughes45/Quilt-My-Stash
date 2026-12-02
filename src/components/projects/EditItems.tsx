import { useState, type KeyboardEvent } from 'react'
import { useEditItems, type ItemChange } from '../../hooks/useProjectMutations'
import { useToast } from '../../hooks/useToast'
import { qtyToText } from '../../lib/fabricDraft'
import { LIMITS } from '../../lib/limits'
import { itemQty } from '../../lib/projectPage'
import { COMPONENT_KEYS, COMPONENTS, componentLabel, componentRule, isRepeatable, type ComponentKey } from '../../lib/projectTypes'
import { assignedQty } from '../../lib/stash'
import { componentUpdateSchema } from '../../lib/validations/projects'
import type { QtyUnit } from '../../types/fabrics'
import type { ProjectComponent, ProjectDetail } from '../../types/projects'
import { ConfirmSheet } from '../ConfirmSheet'
import { TrashIcon } from '../icons'
import itemStyles from './ProjectItems.module.css'
import rowStyles from './ComponentRow.module.css'
import { UnitSelect } from './UnitSelect'
import styles from './EditItems.module.css'

interface EditItemsProps {
  project: ProjectDetail
  onDone: () => void
}

/** The items she can still add: the type's items not on the project yet, and "Other" as often as she likes. */
function addableItems(p: ProjectDetail): ComponentKey[] {
  return COMPONENT_KEYS.filter(
    (k) => componentRule(p.type, k) !== null && (isRepeatable(k) || !p.components.some((c) => c.component === k)),
  )
}

const amountId = (id: string) => `ei-${id}-qty`

/**
 * "Edit items" (prototype `ui.editItems`): change each item's amount, unit and (for "Other") name,
 * remove the optional ones, and add the type's other items. Each change saves on its own.
 */
export function EditItems({ project: p, onDone }: EditItemsProps) {
  const edit = useEditItems(p.id)
  const toast = useToast()
  const [removing, setRemoving] = useState<ProjectComponent | null>(null)
  const addable = addableItems(p)
  const full = p.components.length >= LIMITS.componentsPerProject

  function run(change: ItemChange, done?: (detail: ProjectDetail) => void) {
    edit.mutate(change, { onSuccess: done, onError: (err) => toast(err.message) })
  }

  function add(component: ComponentKey) {
    run({ type: 'add', input: { component, label: null, unit: COMPONENTS[component].unit, qtyNeeded: null } }, (detail) => {
      toast(`${COMPONENTS[component].label} added`)
      const added = detail.components.filter((c) => c.component === component).at(-1)
      if (added) requestAnimationFrame(() => document.getElementById(amountId(added.id))?.focus())
    })
  }

  function remove(item: ProjectComponent) {
    setRemoving(null)
    run({ type: 'remove', componentId: item.id }, () => toast(`${componentLabel(item)} removed`))
  }

  return (
    <section className={itemStyles.section} aria-labelledby="edit-items">
      <div className={itemStyles.head}>
        <h2 id="edit-items">Edit items</h2>
        <button type="button" className="btn primary small" onClick={onDone}>
          Done
        </button>
      </div>
      <p className={itemStyles.note}>Set how much of each item this project needs. Remove what you don't need.</p>
      <ul className={itemStyles.list}>
        {p.components.map((c) => (
          <EditRow
            key={c.id}
            item={c}
            busy={edit.isPending}
            onSave={(input) => run({ type: 'update', componentId: c.id, input })}
            onRemove={() => (c.allocations.length ? setRemoving(c) : remove(c))}
          />
        ))}
      </ul>
      {addable.length > 0 && !full && (
        <div className={`field ${styles.add}`}>
          <label htmlFor="ei-add">Add an item</label>
          <select
            id="ei-add"
            value=""
            disabled={edit.isPending}
            onChange={(e) => e.target.value && add(e.target.value as ComponentKey)}
          >
            <option value="">+ Add item…</option>
            {addable.map((k) => (
              <option key={k} value={k}>
                {COMPONENTS[k].label}
              </option>
            ))}
          </select>
        </div>
      )}
      {full && <p className={itemStyles.note}>A project can have up to {LIMITS.componentsPerProject} items.</p>}
      <ConfirmSheet
        open={removing !== null}
        title={removing ? `Remove ${componentLabel(removing).toLowerCase()}?` : ''}
        message="The fabric you picked for it goes back to being free in your stash."
        confirmLabel="Remove"
        tone="danger"
        onConfirm={() => removing && remove(removing)}
        onCancel={() => setRemoving(null)}
      />
    </section>
  )
}

type Update = { label: string | null; unit: QtyUnit; qtyNeeded: number | null }

interface EditRowProps {
  item: ProjectComponent
  busy: boolean
  onSave: (input: Update) => void
  onRemove: () => void
}

function EditRow({ item, busy, onSave, onRemove }: EditRowProps) {
  const [qtyText, setQtyText] = useState(item.qtyNeeded ? qtyToText(item.qtyNeeded) : '')
  const [labelText, setLabelText] = useState(item.label ?? '')
  const [error, setError] = useState<string | null>(null)
  const label = componentLabel(item)
  const name = label.toLowerCase()
  const picked = assignedQty(item)
  const errorId = `ei-${item.id}-error`

  /** Saves when something differs from what's saved; a problem shows under the row instead. */
  function save(patch: Partial<{ qtyText: string; labelText: string; unit: QtyUnit }> = {}) {
    const result = componentUpdateSchema.safeParse({
      label: patch.labelText ?? labelText,
      unit: patch.unit ?? item.unit,
      qtyNeeded: patch.qtyText ?? qtyText,
    })
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Please check this item.')
      return
    }
    setError(null)
    const next = result.data
    const same =
      next.unit === item.unit && next.qtyNeeded === item.qtyNeeded && (item.component !== 'other' || next.label === item.label)
    if (!same) onSave(next)
  }

  const onEnter = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault()
      save()
    }
  }

  return (
    <li className={`${itemStyles.item} ${styles.row}`}>
      <div className={styles.top}>
        <div className={styles.what}>
          <b className={styles.name}>{label}</b>
          <small>
            {item.required ? 'Needed' : 'Optional'}
            {picked > 0 && ` · ${itemQty(item, picked)} picked from stash`}
          </small>
        </div>
        {!item.required && (
          <button type="button" className="iconbtn" onClick={onRemove} disabled={busy} aria-label={`Remove ${name}`}>
            <TrashIcon />
          </button>
        )}
      </div>
      <div className={`${rowStyles.controls} ${styles.controls}`}>
        <label htmlFor={amountId(item.id)} className={rowStyles.need}>
          Need
        </label>
        <input
          id={amountId(item.id)}
          className={rowStyles.qty}
          inputMode="text"
          autoComplete="off"
          enterKeyHint="done"
          placeholder="How much?"
          value={qtyText}
          onChange={(e) => {
            setQtyText(e.target.value)
            setError(null)
          }}
          onBlur={() => save()}
          onKeyDown={onEnter}
          aria-label={`How much ${name} you need`}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? errorId : undefined}
        />
        <UnitSelect
          id={`ei-${item.id}-unit`}
          label={`Unit for ${name}`}
          value={item.unit}
          onChange={(unit) => save({ unit })}
        />
        {item.component === 'other' && (
          <input
            className={rowStyles.label}
            placeholder="What is it?"
            aria-label="What is it?"
            autoComplete="off"
            value={labelText}
            onChange={(e) => setLabelText(e.target.value)}
            onBlur={() => save()}
            onKeyDown={onEnter}
          />
        )}
      </div>
      {error && (
        <p id={errorId} className="err">
          {error}
        </p>
      )}
    </li>
  )
}
