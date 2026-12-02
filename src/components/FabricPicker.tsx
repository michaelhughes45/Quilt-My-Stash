import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { fabricKicker, fabricMeta, fabricQty, fabricTitle } from '../lib/fabricText'
import { parseQty } from '../lib/fractions'
import { defaultPickQty, itemQty, kindForUnit, overFreeWarning, pickerFabrics, pickerFree, pickQtyProblem, shortBy } from '../lib/projectPage'
import { componentLabel } from '../lib/projectTypes'
import { stillNeed } from '../lib/stash'
import type { Fabric } from '../types/fabrics'
import type { ProjectComponent } from '../types/projects'
import { SearchIcon } from './icons'
import { SetAsideAmount } from './projects/SetAsideAmount'
import { Sheet } from './Sheet'
import { Swatch } from './stash/Swatch'
import styles from './FabricPicker.module.css'

interface FabricPickerProps {
  open: boolean
  item: ProjectComponent
  /** Her whole stash; undefined while it loads. */
  fabrics: Fabric[] | undefined
  loadError: string | null
  onClose: () => void
  onAssign: (fabric: Fabric, qty: number) => void
}

/**
 * "Pick from stash" (prototype `pickerSheet`): a searchable list of her fabric with what's free,
 * then how much to set aside. The parent gives it a new `key` each time it opens, so it starts fresh.
 */
export function FabricPicker({ open, item, fabrics, loadError, onClose, onAssign }: FabricPickerProps) {
  const [chosenId, setChosenId] = useState<string | null>(null)
  const chosen = chosenId ? fabrics?.find((f) => f.id === chosenId) : undefined
  const name = componentLabel(item).toLowerCase()

  function choose(f: Fabric | null) {
    setChosenId(f?.id ?? null)
    // The sheet stays open, so move the cursor to the new step's first field.
    requestAnimationFrame(() => document.getElementById(f ? 'pick-qty' : 'pick-q')?.focus())
  }

  return (
    <Sheet open={open} onClose={onClose} title={chosen ? `How much for ${name}?` : `Pick fabric for ${name}`}>
      {chosen ? (
        <AmountStep item={item} fabric={chosen} onBack={() => choose(null)} onAssign={(qty) => onAssign(chosen, qty)} />
      ) : (
        <ListStep item={item} fabrics={fabrics} loadError={loadError} onChoose={choose} />
      )}
    </Sheet>
  )
}

function ListStep({
  item,
  fabrics,
  loadError,
  onChoose,
}: {
  item: ProjectComponent
  fabrics: Fabric[] | undefined
  loadError: string | null
  onChoose: (f: Fabric) => void
}) {
  const [q, setQ] = useState('')
  const rows = useMemo(() => (fabrics ? pickerFabrics(fabrics, q, item.unit) : []), [fabrics, q, item.unit])
  const want = kindForUnit(item.unit)

  let list
  if (!fabrics) list = <p className="muted">{loadError ?? 'Getting your fabric…'}</p>
  else if (fabrics.length === 0)
    list = (
      <div className={styles.none}>
        <p>Your stash is empty, so there's nothing to pick yet.</p>
        <Link to="/stash/new" className="btn">
          Add fabric
        </Link>
      </div>
    )
  else if (rows.length === 0) list = <p className="muted">No fabric matches.</p>
  else
    list = (
      <ul className={styles.list}>
        {rows.map((f) => (
          <li key={f.id}>
            <PickRow fabric={f} onClick={() => onChoose(f)} />
          </li>
        ))}
      </ul>
    )

  return (
    <>
      <p className="muted">
        Still need {itemQty(item, stillNeed(item))}.{want && ` ${want === 'precut' ? 'Precuts are' : 'Yardage is'} listed first.`}
      </p>
      <label className={styles.search}>
        <SearchIcon />
        <input
          id="pick-q"
          type="search"
          placeholder="Search your stash"
          aria-label="Search your stash"
          autoComplete="off"
          enterKeyHint="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          data-autofocus
        />
      </label>
      {fabrics && fabrics.length > 0 && (
        <p className="visually-hidden" role="status">
          {rows.length === 1 ? '1 fabric' : `${rows.length} fabrics`}
        </p>
      )}
      {list}
    </>
  )
}

function PickRow({ fabric: f, onClick }: { fabric: Fabric; onClick: () => void }) {
  const free = pickerFree(f)
  const meta = fabricMeta(f)
  return (
    <button type="button" className={styles.row} onClick={onClick}>
      <Swatch fabricId={f.id} size="row" />
      <span className={styles.words}>
        <b>{fabricTitle(f)}</b>
        <small>
          {fabricKicker(f)}
          {meta && ` · ${meta}`}
        </small>
        <small className={styles[free.tone]}>{free.text}</small>
      </span>
    </button>
  )
}

function AmountStep({
  item,
  fabric: f,
  onBack,
  onAssign,
}: {
  item: ProjectComponent
  fabric: Fabric
  onBack: () => void
  onAssign: (qty: number) => void
}) {
  const [text, setText] = useState(() => defaultPickQty(item, f))
  const [error, setError] = useState<string | null>(null)
  const short = shortBy(f)
  const need = stillNeed(item)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = pickQtyProblem(text, f)
    const qty = parseQty(text)
    if (problem || qty === null) {
      setError(problem)
      document.getElementById('pick-qty')?.focus()
      return
    }
    onAssign(qty)
  }

  return (
    <form className={styles.form} onSubmit={submit} autoComplete="off" noValidate>
      <div className={styles.chosen}>
        <Swatch fabricId={f.id} size="row" />
        <span className={styles.words}>
          <b>{fabricTitle(f)}</b>
          <small>
            You have {fabricQty(f, f.qty)} ·{' '}
            {short ? `already short by ${fabricQty(f, short)}` : `${fabricQty(f, Math.max(0, f.available))} free`}
          </small>
        </span>
      </div>
      <SetAsideAmount
        id="pick-qty"
        label={f.kind === 'precut' ? 'How many packs?' : 'How many yards?'}
        fabric={f}
        value={text}
        onChange={(t) => {
          setText(t)
          setError(null)
        }}
        hint={need > 0 ? `This project still needs ${itemQty(item, need)}.` : undefined}
        error={error}
        warning={overFreeWarning(text, f)}
      />
      <div className={styles.buttons}>
        <button type="submit" className={`btn primary ${styles.main}`}>
          Set aside for this project
        </button>
        <button type="button" className="btn" onClick={onBack}>
          Back
        </button>
      </div>
    </form>
  )
}
