import { useState, type FormEvent } from 'react'
import { useForm } from '../../hooks/useForm'
import { useOnline } from '../../hooks/useOnline'
import { useUpdateProject } from '../../hooks/useProjectMutations'
import { useToast } from '../../hooks/useToast'
import { ApiError } from '../../lib/api'
import { localToday } from '../../lib/dates'
import { STATUS_WORDS } from '../../lib/filters'
import { errorsFromApi } from '../../lib/formErrors'
import { PROJECT_TYPES } from '../../lib/projectTypes'
import { projectUpdateSchema } from '../../lib/validations/projects'
import type { ProjectDetail, ProjectStatus } from '../../types/projects'
import { FieldError } from '../FieldError'
import { TrashIcon } from '../icons'
import { NeedsConnection } from '../OfflineBanner'
import { Sheet } from '../Sheet'
import styles from './InfoSheet.module.css'

interface InfoSheetProps {
  open: boolean
  project: ProjectDetail
  onClose: () => void
  /** "Delete project": the page asks first. */
  onDelete: () => void
}

/** "Project info" (prototype `editInfo`): name, sizes, status and dates, and Delete project. */
export function InfoSheet({ open, project, onClose, onDelete }: InfoSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title="Project info">
      {/* Mounted per opening, so it starts from the saved project each time. */}
      {open && <InfoForm project={project} onDone={onClose} onDelete={onDelete} />}
    </Sheet>
  )
}

interface Draft {
  name: string
  finishedSize: string
  blockSize: string
  status: ProjectStatus
  dateStarted: string
  dateFinished: string
}

function InfoForm({ project: p, onDone, onDelete }: { project: ProjectDetail; onDone: () => void; onDelete: () => void }) {
  const [draft, setDraft] = useState<Draft>({
    name: p.name,
    finishedSize: p.finishedSize,
    blockSize: p.blockSize ?? '',
    status: p.status,
    dateStarted: p.dateStarted ?? '',
    dateFinished: p.dateFinished ?? '',
  })
  const form = useForm(projectUpdateSchema)
  const save = useUpdateProject(p.id)
  const online = useOnline()
  const toast = useToast()
  const finished = p.status === 'finished'
  const hasBlock = PROJECT_TYPES[p.type].blockSize

  const set = (key: keyof Draft, value: string) => {
    setDraft((d) => ({ ...d, [key]: value }))
    form.clearError(key)
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (save.isPending) return
    const input = form.validate({ ...draft, type: p.type, today: localToday() })
    if (!input) return
    save.mutate(input, {
      onSuccess: () => {
        toast('Saved')
        onDone()
      },
      onError: (err) => {
        if (err instanceof ApiError && err.fieldErrors) form.showErrors(errorsFromApi(err.fieldErrors))
        toast(err.message)
      },
    })
  }

  const text = (key: 'name' | 'finishedSize' | 'blockSize', label: string, autofocus = false) => (
    <div className="field">
      <label htmlFor={`pi-${key}`}>{label}</label>
      <input
        id={`pi-${key}`}
        value={draft[key]}
        onChange={(e) => set(key, e.target.value)}
        data-autofocus={autofocus || undefined}
        {...form.field(key)}
      />
      <FieldError id={form.errorId(key)} message={form.errors[key]} />
    </div>
  )

  return (
    <form ref={form.formRef} className={styles.form} onSubmit={onSubmit} autoComplete="off" noValidate>
      {text('name', 'Name', true)}
      <div className={styles.grid2}>
        {text('finishedSize', 'Finished size')}
        {hasBlock && text('blockSize', 'Block size')}
        <div className="field">
          <label htmlFor="pi-status">Status</label>
          {finished ? (
            // Moving a finished project back is its own step (it doesn't put fabric back), in Finish project.
            <select id="pi-status" disabled value="finished">
              <option value="finished">{STATUS_WORDS.finished}</option>
            </select>
          ) : (
            <select id="pi-status" value={draft.status} onChange={(e) => set('status', e.target.value)} {...form.field('status')}>
              <option value="planned">{STATUS_WORDS.planned}</option>
              <option value="in_progress">{STATUS_WORDS.in_progress}</option>
            </select>
          )}
          <FieldError id={form.errorId('status')} message={form.errors.status} />
        </div>
        {draft.status !== 'planned' && (
          <div className="field">
            <label htmlFor="pi-dateStarted">Date started</label>
            <input
              id="pi-dateStarted"
              type="date"
              value={draft.dateStarted}
              onChange={(e) => set('dateStarted', e.target.value)}
              {...form.field('dateStarted')}
            />
            <FieldError id={form.errorId('dateStarted')} message={form.errors.dateStarted} />
          </div>
        )}
        {finished && (
          <div className="field">
            <label htmlFor="pi-dateFinished">Date finished</label>
            <input
              id="pi-dateFinished"
              type="date"
              value={draft.dateFinished}
              onChange={(e) => set('dateFinished', e.target.value)}
              {...form.field('dateFinished')}
            />
            <FieldError id={form.errorId('dateFinished')} message={form.errors.dateFinished} />
          </div>
        )}
      </div>
      {draft.status === 'planned' && p.status !== 'planned' && (
        <p className="hint">Moving it back to planned clears the date started.</p>
      )}
      {draft.status === 'in_progress' && p.status === 'planned' && !draft.dateStarted && (
        <p className="hint">Leave the date blank to start it today.</p>
      )}
      <div className={styles.buttons}>
        <button type="submit" className={`btn primary ${styles.save}`} disabled={save.isPending || !online}>
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
        <button type="button" className="btn danger" onClick={onDelete} disabled={!online}>
          <TrashIcon /> Delete project
        </button>
      </div>
      <NeedsConnection />
    </form>
  )
}
