import type { useForm } from '../../hooks/useForm'
import { LIMITS } from '../../lib/limits'
import {
  allowsOthers,
  canAddOther,
  checklistItems,
  itemField,
  otherField,
  type ItemDraft,
  type OtherDraft,
  type ProjectDraft,
} from '../../lib/projectDraft'
import { PROJECT_TYPES, type ComponentKey } from '../../lib/projectTypes'
import { FieldError } from '../FieldError'
import { PlusIcon } from '../icons'
import styles from './ComponentChecklist.module.css'
import { ComponentRow, OtherRow } from './ComponentRow'

interface ComponentChecklistProps {
  draft: ProjectDraft
  form: Pick<ReturnType<typeof useForm>, 'field' | 'errors' | 'errorId'>
  onItem: (component: ComponentKey, patch: Partial<ItemDraft>) => void
  onOther: (key: number, patch: Partial<Omit<OtherDraft, 'key'>>) => void
  onAddOther: () => void
  onRemoveOther: (key: number) => void
}

/**
 * "What fabric and supplies does it need?": every item the type has, required ones ticked and
 * locked, plus "+ Add another item" for types that allow it (prototype `pageNewProject`).
 */
export function ComponentChecklist({ draft, form, onItem, onOther, onAddOther, onRemoveOther }: ComponentChecklistProps) {
  const typeLabel = PROJECT_TYPES[draft.type].label.toLowerCase()
  const hintId = 'np-items-hint'
  const error = (name: string) => <FieldError id={form.errorId(name)} message={form.errors[name]} />

  return (
    <fieldset className={styles.set} aria-describedby={hintId}>
      <legend className={styles.legend}>What fabric and supplies does it need?</legend>
      <p id={hintId} className={styles.hint}>
        Tick everything this {typeLabel} uses and fill in how much. Fractions are fine, like 1 1/2. You can leave an amount
        blank and add it later.
      </p>
      <ul className={styles.items}>
        {checklistItems(draft.type).map(({ component, label, required }) => {
          const item = draft.items[component]
          if (!item) return null
          const field = itemField(component)
          return (
            <ComponentRow
              key={component}
              id={`np-${component}`}
              itemName={label}
              required={required}
              on={item.on}
              onToggle={(on) => onItem(component, { on })}
              qtyText={item.qtyText}
              unit={item.unit}
              onQty={(qtyText) => onItem(component, { qtyText })}
              onUnit={(unit) => onItem(component, { unit })}
              qtyField={form.field(field)}
              error={error(field)}
            />
          )
        })}
        {allowsOthers(draft.type) &&
          draft.others.map((o) => (
            <OtherRow
              key={o.key}
              id={`np-other-${o.key}`}
              label={o.label}
              onLabel={(label) => onOther(o.key, { label })}
              labelField={form.field(otherField(o.key, 'label'))}
              labelError={error(otherField(o.key, 'label'))}
              qtyText={o.qtyText}
              unit={o.unit}
              onQty={(qtyText) => onOther(o.key, { qtyText })}
              onUnit={(unit) => onOther(o.key, { unit })}
              qtyField={form.field(otherField(o.key, 'qty'))}
              error={error(otherField(o.key, 'qty'))}
              onRemove={() => onRemoveOther(o.key)}
            />
          ))}
      </ul>
      {error('components')}
      {allowsOthers(draft.type) &&
        (canAddOther(draft) ? (
          <button type="button" className={`btn ${styles.add}`} onClick={onAddOther}>
            <PlusIcon /> Add another item
          </button>
        ) : (
          <p className={styles.hint}>A project can have up to {LIMITS.componentsPerProject} items.</p>
        ))}
    </fieldset>
  )
}
