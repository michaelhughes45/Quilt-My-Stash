import { useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Link, useNavigate } from 'react-router'
import { ConfirmSheet } from '../components/ConfirmSheet'
import { FieldError } from '../components/FieldError'
import { BackIcon } from '../components/icons'
import { PageHeading } from '../components/layout/PageHeading'
import { NeedsConnection } from '../components/OfflineBanner'
import { ComponentChecklist } from '../components/projects/ComponentChecklist'
import { useForm } from '../hooks/useForm'
import { useLeaveGuard } from '../hooks/useLeaveGuard'
import { useOnline } from '../hooks/useOnline'
import { useCreateProject } from '../hooks/useProjectMutations'
import { useToast } from '../hooks/useToast'
import { ApiError } from '../lib/api'
import { errorsFromApi } from '../lib/formErrors'
import {
  addOther,
  blankAmounts,
  changeType,
  draftToInput,
  hasBlockSize,
  isDraftChanged,
  itemField,
  newProjectDraft,
  otherField,
  projectFormErrors,
  removeOther,
  updateItem,
  updateOther,
  type ProjectDraft,
} from '../lib/projectDraft'
import { PROJECT_TYPE_KEYS, PROJECT_TYPES, isProjectType } from '../lib/projectTypes'
import { projectCreateSchema } from '../lib/validations/projects'
import styles from './FabricForm.module.css'

type TextKey = 'name' | 'finishedSize' | 'blockSize'

/** "Project created. 2 items still need an amount." (prototype `createProject`). */
function createdMessage(blanks: number): string {
  if (blanks === 0) return 'Project created. Now pick fabric from your stash.'
  return `Project created. ${blanks} ${blanks === 1 ? 'item still needs' : 'items still need'} an amount.`
}

/** `/projects/new`: name, type, sizes and the type's checklist of items (prototype `pageNewProject`). */
export default function NewProject() {
  const [draft, setDraft] = useState(newProjectDraft)
  const form = useForm(projectCreateSchema)
  const create = useCreateProject()
  const online = useOnline()
  const navigate = useNavigate()
  const toast = useToast()
  const guard = useLeaveGuard(isDraftChanged(draft))

  const change = (next: (d: ProjectDraft) => ProjectDraft, ...fields: string[]) => {
    setDraft(next)
    for (const field of fields) form.clearError(field)
  }
  const setText = (key: TextKey, value: string) => change((d) => ({ ...d, [key]: value }), key)

  function addOtherRow() {
    let key = 0
    // Drawn at once, so the cursor can go into the new row's name.
    flushSync(() =>
      setDraft((d) => {
        const added = addOther(d)
        key = added.key
        return added.draft
      }),
    )
    document.getElementById(`np-other-${key}-label`)?.focus()
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (create.isPending) return
    const { input: values, rows } = draftToInput(draft)
    const result = projectCreateSchema.safeParse(values)
    if (!result.success) {
      form.showErrors(projectFormErrors(result.error.issues, rows))
      return
    }
    create.mutate(result.data, {
      onSuccess: (project) => {
        toast(createdMessage(blankAmounts(draft)))
        guard.allowLeave()
        navigate(`/projects/${project.id}`, { replace: true })
      },
      onError: (err) => {
        if (err instanceof ApiError && err.fieldErrors) form.showErrors(errorsFromApi(err.fieldErrors))
        toast(err.message)
      },
    })
  }

  return (
    <>
      <Link to="/projects" className={styles.back}>
        <BackIcon /> Projects
      </Link>
      <PageHeading title="New project" />
      <form ref={form.formRef} className={styles.form} onSubmit={onSubmit} autoComplete="off" noValidate>
        <TextField name="name" label="Name" placeholder="e.g. Spring Baskets Quilt" draft={draft} setText={setText} form={form} />
        <div className="field">
          <label htmlFor="np-type">What are you making?</label>
          <select
            id="np-type"
            value={draft.type}
            onChange={(e) => {
              const type = e.target.value
              if (isProjectType(type)) change((d) => changeType(d, type), 'type', 'blockSize', 'components')
            }}
            {...form.field('type')}
          >
            {PROJECT_TYPE_KEYS.map((type) => (
              <option key={type} value={type}>
                {PROJECT_TYPES[type].label}
              </option>
            ))}
          </select>
          <FieldError id={form.errorId('type')} message={form.errors.type} />
        </div>
        <div className={styles.grid2}>
          <TextField
            name="finishedSize"
            label="Finished size"
            placeholder='e.g. 60" x 72"'
            draft={draft}
            setText={setText}
            form={form}
          />
          {hasBlockSize(draft.type) && (
            <TextField
              name="blockSize"
              label="Block size"
              optional
              placeholder='e.g. 12"'
              draft={draft}
              setText={setText}
              form={form}
            />
          )}
        </div>
        <ComponentChecklist
          draft={draft}
          form={form}
          onItem={(component, patch) => {
            change((d) => updateItem(d, component, patch), itemField(component), 'components')
            // Ticking an item: the cursor goes to its amount.
            if (patch.on) requestAnimationFrame(() => document.getElementById(`np-${component}-qty`)?.focus())
          }}
          onOther={(key, patch) => change((d) => updateOther(d, key, patch), otherField(key, 'label'), otherField(key, 'qty'))}
          onAddOther={addOtherRow}
          onRemoveOther={(key) => change((d) => removeOther(d, key), 'components')}
        />
        <div className={styles.buttons}>
          <button type="submit" className={`btn primary ${styles.save}`} disabled={create.isPending || !online}>
            {create.isPending ? 'Creating…' : 'Create project'}
          </button>
          <Link to="/projects" className="btn">
            Cancel
          </Link>
        </div>
        <NeedsConnection />
      </form>
      <ConfirmSheet
        open={guard.asking}
        title="Leave without saving?"
        message="This project hasn't been created yet. If you leave now, what you typed will be lost."
        confirmLabel="Leave without saving"
        cancelLabel="Keep editing"
        tone="danger"
        onConfirm={guard.leave}
        onCancel={guard.stay}
      />
    </>
  )
}

interface TextFieldProps {
  name: TextKey
  label: string
  placeholder: string
  optional?: boolean
  draft: ProjectDraft
  setText: (key: TextKey, value: string) => void
  form: ReturnType<typeof useForm<typeof projectCreateSchema>>
}

function TextField({ name, label, placeholder, optional, draft, setText, form }: TextFieldProps) {
  const id = `np-${name}`
  return (
    <div className="field">
      <label htmlFor={id}>
        {label} {optional && <span className="muted">(optional)</span>}
      </label>
      <input
        id={id}
        placeholder={placeholder}
        value={draft[name]}
        onChange={(e) => setText(name, e.target.value)}
        {...form.field(name)}
      />
      <FieldError id={form.errorId(name)} message={form.errors[name]} />
    </div>
  )
}
