import { useId, useState } from 'react'
import { FABRIC_SORTS, firstDir, hasCategory, hasMoreFilters, toggleCategory, type FabricFilters, type FabricSort } from '../../lib/filters'
import { formatQty, parseQty } from '../../lib/fractions'
import { ChoiceGroup, DateRange, FieldPair, MoreFilters, NarrowPair, RangeGroup, SheetActions, ToggleChip } from '../FilterSheetParts'
import { Sheet } from '../Sheet'
import { SortSelect } from '../SortSelect'

interface StashFilterSheetProps {
  open: boolean
  onClose: () => void
  filters: FabricFilters
  onChange: (filters: FabricFilters) => void
  sort: FabricSort
  onSortChange: (sort: FabricSort) => void
  onClear: () => void
  /** How many fabrics the current filters show, for "Show N fabrics". */
  resultCount: number
  /** Her category names, A to Z. */
  categories: string[]
  precutTypes: string[]
  makers: string[]
}

/** "Sort and filter" (prototype `stashFilterSheet`). Every change applies at once; the button just closes it. */
export function StashFilterSheet(props: StashFilterSheetProps) {
  return (
    <Sheet open={props.open} onClose={props.onClose} title="Sort and filter">
      {/* Mounted per opening, so "More filters" starts open whenever one of them is set. */}
      {props.open && <SheetBody {...props} />}
    </Sheet>
  )
}

function SheetBody({ filters, onChange, sort, onSortChange, onClear, onClose, resultCount, ...lists }: StashFilterSheetProps) {
  const [moreOpen, setMoreOpen] = useState(() => hasMoreFilters(filters))
  const set = (patch: Partial<FabricFilters>) => onChange({ ...filters, ...patch })

  return (
    <>
      <SortSelect sort={sort} options={FABRIC_SORTS} firstDir={firstDir} onChange={onSortChange} inSheet />

      <ChoiceGroup
        label="Kind"
        value={filters.kind}
        options={[
          [null, 'All'],
          ['precut', 'Precuts'],
          ['yardage', 'Yardage'],
        ]}
        onPick={(kind) => set({ kind })}
      />

      <CategoryChoices filters={filters} categories={lists.categories} onChange={onChange} />

      <MoreFilters open={moreOpen} onToggle={setMoreOpen}>
        <FieldPair>
          <WordSelect label="Precut type" value={filters.precutType} options={lists.precutTypes} onPick={(precutType) => set({ precutType })} />
          <WordSelect label="Maker" value={filters.maker} options={lists.makers} onPick={(maker) => set({ maker })} />
        </FieldPair>
        <ChoiceGroup
          label="How much"
          value={filters.amount}
          options={[
            [null, 'Any'],
            ['free', 'Has some free'],
            ['short', 'Short'],
          ]}
          onPick={(amount) => set({ amount })}
          hint="Short means more is set aside for projects than you have."
        />
        <ChoiceGroup
          label="Projects"
          value={filters.used}
          options={[
            [null, 'Any'],
            ['yes', 'Used in a project'],
            ['no', 'Not in any project'],
          ]}
          onPick={(used) => set({ used })}
        />
        <QtyRange filters={filters} onChange={onChange} />
        <DateRange legend="Date added" from={filters.from} to={filters.to} onChange={(from, to) => onChange({ ...filters, from, to })} />
      </MoreFilters>

      <SheetActions
        showLabel={`Show ${resultCount.toLocaleString('en-US')} ${resultCount === 1 ? 'fabric' : 'fabrics'}`}
        onShow={onClose}
        onClear={onClear}
      />
    </>
  )
}

function CategoryChoices({ filters, categories, onChange }: { filters: FabricFilters; categories: string[]; onChange: (f: FabricFilters) => void }) {
  const labelId = useId()
  // A category in the URL she no longer has still shows, so she can turn it off here too.
  const shown = [...categories, ...filters.cats.filter((c) => !categories.some((name) => name.toLowerCase() === c.toLowerCase()))]
  return (
    <div className="field">
      <span className="lbl" id={labelId}>
        Category
      </span>
      {shown.length ? (
        <div className="chips" role="group" aria-labelledby={labelId}>
          {shown.map((name) => (
            <ToggleChip key={name} on={hasCategory(filters, name)} onClick={() => onChange(toggleCategory(filters, name))}>
              {name}
            </ToggleChip>
          ))}
        </div>
      ) : (
        <span className="muted">No categories yet. Add them when you add fabric.</span>
      )}
    </div>
  )
}

interface WordSelectProps {
  label: string
  value: string | null
  options: string[]
  onPick: (value: string | null) => void
}

function WordSelect({ label, value, options, onPick }: WordSelectProps) {
  const id = useId()
  const list = value && !options.some((o) => o.toLowerCase() === value.toLowerCase()) ? [...options, value] : options
  const selected = (value && list.find((o) => o.toLowerCase() === value.toLowerCase())) ?? ''
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={selected} onChange={(e) => onPick(e.target.value || null)}>
        <option value="">Any</option>
        {list.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  )
}

function QtyRange({ filters, onChange }: { filters: FabricFilters; onChange: (f: FabricFilters) => void }) {
  return (
    <RangeGroup legend="How much you have" hint="Packs for precuts, yards for yardage. Fractions are fine: 1 1/2.">
      <NarrowPair>
        <QtyBound label="At least" value={filters.qtyMin} onCommit={(qtyMin) => onChange({ ...filters, qtyMin })} />
        <QtyBound label="At most" value={filters.qtyMax} onCommit={(qtyMax) => onChange({ ...filters, qtyMax })} />
      </NarrowPair>
    </RangeGroup>
  )
}

/** A number box that applies when she leaves it or presses Enter, and says so when it can't read it. */
function QtyBound({ label, value, onCommit }: { label: string; value: number | null; onCommit: (n: number | null) => void }) {
  const id = useId()
  const errId = useId()
  const asText = (n: number | null) => (n === null ? '' : formatQty(n))
  const [text, setText] = useState(asText(value))
  const [bad, setBad] = useState(false)
  // Follow the filter when it changes from outside (Clear) or after she applies it ("3/4" → "¾").
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    setText(asText(value))
    setBad(false)
  }

  function commit() {
    if (!text.trim()) {
      setBad(false)
      if (value !== null) onCommit(null)
      return
    }
    const n = parseQty(text)
    setBad(n === null)
    if (n !== null && n !== value) onCommit(n)
  }

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode="text"
        autoComplete="off"
        maxLength={20}
        placeholder="e.g. 1 1/2"
        value={text}
        aria-invalid={bad || undefined}
        aria-describedby={bad ? errId : undefined}
        onChange={(e) => {
          setText(e.target.value)
          setBad(false)
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault()
            commit()
          }
        }}
      />
      {bad && (
        <span className="err" id={errId}>
          Type a number, like 2 or 1 1/2.
        </span>
      )}
    </div>
  )
}
