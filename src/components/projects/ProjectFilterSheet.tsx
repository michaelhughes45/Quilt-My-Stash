import { useId, useState } from 'react'
import {
  firstProjectDir,
  hasProjectDateFilters,
  PROJECT_SORTS,
  type ProjectFilters,
  type ProjectSort,
} from '../../lib/filters'
import { PROJECT_TYPE_KEYS, PROJECT_TYPES, type ProjectType } from '../../lib/projectTypes'
import { ChoiceGroup, DateRange, MoreFilters, SheetActions, ToggleChip } from '../FilterSheetParts'
import { Sheet } from '../Sheet'
import { SortSelect } from '../SortSelect'

interface ProjectFilterSheetProps {
  open: boolean
  onClose: () => void
  filters: ProjectFilters
  onChange: (filters: ProjectFilters) => void
  sort: ProjectSort
  onSortChange: (sort: ProjectSort) => void
  onClear: () => void
  /** How many projects the current filters show, for "Show N projects". */
  resultCount: number
}

/** "Sort and filter" for projects (prototype `projFilterSheet`). Every change applies at once. */
export function ProjectFilterSheet(props: ProjectFilterSheetProps) {
  return (
    <Sheet open={props.open} onClose={props.onClose} title="Sort and filter">
      {/* Mounted per opening, so "More filters" starts open whenever a date is set. */}
      {props.open && <SheetBody {...props} />}
    </Sheet>
  )
}

const TYPE_OPTIONS: [ProjectType | null, string][] = [[null, 'All'], ...PROJECT_TYPE_KEYS.map((k): [ProjectType, string] => [k, PROJECT_TYPES[k].label])]

function SheetBody({ filters, onChange, sort, onSortChange, onClear, onClose, resultCount }: ProjectFilterSheetProps) {
  const [moreOpen, setMoreOpen] = useState(() => hasProjectDateFilters(filters))
  const set = (patch: Partial<ProjectFilters>) => onChange({ ...filters, ...patch })
  const ongoing = filters.view === 'ongoing'
  const fabricLabelId = useId()

  return (
    <>
      <SortSelect sort={sort} options={PROJECT_SORTS} firstDir={firstProjectDir} onChange={onSortChange} inSheet />

      {ongoing && (
        <>
          <ChoiceGroup
            label="Status"
            value={filters.status}
            options={[
              [null, 'All'],
              ['planned', 'Planned'],
              ['in_progress', 'In progress'],
            ]}
            onPick={(status) => set({ status })}
          />
          <div className="field">
            <span className="lbl" id={fabricLabelId}>
              Fabric
            </span>
            <div className="chips" role="group" aria-labelledby={fabricLabelId}>
              <ToggleChip on={filters.needsFabric} onClick={() => set({ needsFabric: !filters.needsFabric })}>
                Still needs fabric
              </ToggleChip>
            </div>
          </div>
        </>
      )}

      <ChoiceGroup label="What kind" value={filters.type} options={TYPE_OPTIONS} onPick={(type) => set({ type })} />

      <MoreFilters open={moreOpen} onToggle={setMoreOpen}>
        <DateRange
          legend="Date started"
          from={filters.startedFrom}
          to={filters.startedTo}
          onChange={(startedFrom, startedTo) => set({ startedFrom, startedTo })}
        />
        {!ongoing && (
          <DateRange
            legend="Date finished"
            from={filters.finishedFrom}
            to={filters.finishedTo}
            onChange={(finishedFrom, finishedTo) => set({ finishedFrom, finishedTo })}
          />
        )}
      </MoreFilters>

      <SheetActions
        showLabel={`Show ${resultCount.toLocaleString('en-US')} ${resultCount === 1 ? 'project' : 'projects'}`}
        onShow={onClose}
        onClear={onClear}
      />
    </>
  )
}
