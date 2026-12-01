import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { CategoryInput } from '../components/CategoryInput'
import { ConfirmSheet } from '../components/ConfirmSheet'
import { CountInput } from '../components/CountInput'
import { FieldError } from '../components/FieldError'
import { BackIcon, TrashIcon } from '../components/icons'
import { PageHeading } from '../components/layout/PageHeading'
import { QtyInput } from '../components/QtyInput'
import { FabricUsedIn } from '../components/stash/FabricUsedIn'
import { KindToggle } from '../components/stash/KindToggle'
import { useCategories } from '../hooks/useCategories'
import { useDeleteFabric, useSaveFabric } from '../hooks/useFabricMutations'
import { useFabrics } from '../hooks/useFabrics'
import { useForm } from '../hooks/useForm'
import { useToast } from '../hooks/useToast'
import { ApiError } from '../lib/api'
import { localToday } from '../lib/dates'
import { draftFromFabric, draftToInput, newFabricDraft, switchKind, type FabricDraft } from '../lib/fabricDraft'
import { CUSTOM_PRECUT, FABRIC_TYPES, PRECUT_TYPES } from '../lib/fabricOptions'
import { fabricTitle } from '../lib/fabricText'
import { errorsFromApi } from '../lib/formErrors'
import { stashPath } from '../lib/stashReturn'
import { fabricSchema } from '../lib/validations/fabrics'
import type { Fabric } from '../types/fabrics'
import styles from './FabricForm.module.css'

type Form = ReturnType<typeof useForm<typeof fabricSchema>>
type Update = (patch: Partial<FabricDraft>) => void

/** Which schema field a draft key belongs to, so changing it clears the right error. */
const FIELD_FOR: Partial<Record<keyof FabricDraft, string>> = {
  precutChoice: 'precutType',
  customType: 'precutType',
  qtyText: 'qty',
}

function BackLink({ to }: { to: string }) {
  return (
    <Link to={to} className={styles.back}>
      <BackIcon /> Stash
    </Link>
  )
}

/** `/stash/new` and `/stash/:id`: add, edit and delete a fabric (prototype `pageFabric`). */
export default function FabricForm() {
  const { id } = useParams()
  const back = stashPath(useLocation().state)
  return id ? <EditFabric id={id} back={back} /> : <FabricEditor back={back} />
}

function EditFabric({ id, back }: { id: string; back: string }) {
  const { data: fabrics, isPending, isError, error, refetch, isFetching } = useFabrics()
  const found = fabrics?.find((f) => f.id === id)
  // Once open, the form keeps the last copy it had: deleting it here drops it from the list just
  // before the page moves back to the stash, and that must not flash "isn't in your stash".
  const [shown, setShown] = useState(found)
  if (found && found !== shown) setShown(found)
  const fabric = found ?? (shown?.id === id ? shown : undefined)
  // Keyed by id: a refresh of the list in the background never wipes what she is typing.
  if (fabric) return <FabricEditor key={fabric.id} fabric={fabric} back={back} />

  let body
  if (isPending) body = <p className="muted card" role="status">Getting your fabric…</p>
  else if (isError && !fabrics)
    body = (
      <div className={`card ${styles.problem}`} role="alert">
        <h2>We couldn't load this fabric</h2>
        <p>{error.message}</p>
        <button type="button" className="btn" onClick={() => refetch()} disabled={isFetching}>
          {isFetching ? 'Trying…' : 'Try again'}
        </button>
      </div>
    )
  else
    body = (
      <div className="empty">
        <h2>That fabric isn't in your stash anymore</h2>
        <Link to={back} className="btn">
          Back to stash
        </Link>
      </div>
    )

  return (
    <>
      <BackLink to={back} />
      {body}
    </>
  )
}

function FabricEditor({ fabric, back }: { fabric?: Fabric; back: string }) {
  const [draft, setDraft] = useState(() => (fabric ? draftFromFabric(fabric) : newFabricDraft(localToday())))
  const form = useForm(fabricSchema)
  const save = useSaveFabric(fabric?.id)
  const navigate = useNavigate()
  const toast = useToast()
  const categories = useCategories()
  const isNew = !fabric

  const update: Update = (patch) => {
    setDraft((d) => ({ ...d, ...patch }))
    for (const key of Object.keys(patch) as (keyof FabricDraft)[]) form.clearError(FIELD_FOR[key] ?? key)
  }

  /** The amount is cleared and the fields that differ by kind are swapped, so their old errors go too. */
  function changeKind(kind: FabricDraft['kind']) {
    setDraft((d) => switchKind(d, kind))
    for (const field of ['qty', 'precutType', 'name', 'fabricType']) form.clearError(field)
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (save.isPending) return
    const input = form.validate({ ...draftToInput(draft), today: localToday() })
    if (!input) return
    save.mutate(input, {
      onSuccess: () => {
        toast(isNew ? 'Added to your stash' : 'Saved')
        navigate(back, { replace: true })
      },
      onError: (err) => {
        if (err instanceof ApiError && err.fieldErrors) form.showErrors(errorsFromApi(err.fieldErrors))
        toast(err.message)
      },
    })
  }

  return (
    <>
      <BackLink to={back} />
      <PageHeading title={fabric ? fabricTitle(fabric) : 'Add fabric'} />
      <form ref={form.formRef} className={styles.form} onSubmit={onSubmit} autoComplete="off" noValidate>
        <KindToggle value={draft.kind} onChange={changeKind} />
        {draft.kind === 'precut' ? (
          <PrecutFields draft={draft} update={update} form={form} />
        ) : (
          <YardageFields draft={draft} update={update} form={form} />
        )}
        <div className={styles.grid2}>
          <TextField name="collection" label="Collection" placeholder="e.g. Laguna Sunrise" draft={draft} update={update} form={form} />
          <TextField name="maker" label="Maker" placeholder="e.g. Moda" draft={draft} update={update} form={form} />
        </div>
        <CategoryInput
          id="ff-categoryNames"
          value={draft.categoryNames}
          onChange={(categoryNames) => update({ categoryNames })}
          existing={categories.data?.map((c) => c.name) ?? []}
          fieldProps={form.field('categoryNames')}
          error={form.errors.categoryNames}
          errorId={form.errorId('categoryNames')}
        />
        <div className={styles.grid2}>
          <div className="field">
            <label htmlFor="ff-dateAdded">Date added</label>
            <input
              id="ff-dateAdded"
              type="date"
              value={draft.dateAdded}
              onChange={(e) => update({ dateAdded: e.target.value })}
              {...form.field('dateAdded')}
            />
            <FieldError id={form.errorId('dateAdded')} message={form.errors.dateAdded} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="ff-notes">
            Notes <span className="muted">(optional)</span>
          </label>
          <textarea id="ff-notes" value={draft.notes} onChange={(e) => update({ notes: e.target.value })} {...form.field('notes')} />
          <FieldError id={form.errorId('notes')} message={form.errors.notes} />
        </div>
        {fabric && <FabricUsedIn fabric={fabric} />}
        <div className={styles.buttons}>
          <button type="submit" className={`btn primary ${styles.save}`} disabled={save.isPending}>
            {save.isPending ? 'Saving…' : isNew ? 'Add to stash' : 'Save changes'}
          </button>
          <Link to={back} className="btn">
            Cancel
          </Link>
          {fabric && <DeleteFabric fabric={fabric} back={back} />}
        </div>
      </form>
    </>
  )
}

interface FieldsProps {
  draft: FabricDraft
  update: Update
  form: Form
}

function PrecutFields({ draft, update, form }: FieldsProps) {
  const custom = draft.precutChoice === CUSTOM_PRECUT

  function choose(precutChoice: string) {
    update({ precutChoice })
    // Her own type goes in the field that appears: put the cursor there.
    if (precutChoice === CUSTOM_PRECUT) requestAnimationFrame(() => document.getElementById('ff-customType')?.focus())
  }

  return (
    <div className={styles.grid2}>
      <div className="field">
        <label htmlFor="ff-precutType">Precut type</label>
        <select
          id="ff-precutType"
          value={draft.precutChoice}
          onChange={(e) => choose(e.target.value)}
          {...(custom ? {} : form.field('precutType'))}
        >
          {PRECUT_TYPES.map((type) => (
            <option key={type}>{type}</option>
          ))}
          <option value={CUSTOM_PRECUT}>Something else…</option>
        </select>
        {custom && (
          <input
            id="ff-customType"
            aria-label="Your kind of precut"
            placeholder="e.g. Mini Charm Pack"
            value={draft.customType}
            onChange={(e) => update({ customType: e.target.value })}
            {...form.field('precutType')}
          />
        )}
        <FieldError id={form.errorId('precutType')} message={form.errors.precutType} />
      </div>
      <CountInput
        id="ff-qty"
        label="How many?"
        value={draft.qtyText}
        onChange={(qtyText) => update({ qtyText })}
        fieldProps={form.field('qty')}
        error={<FieldError id={form.errorId('qty')} message={form.errors.qty} />}
      />
    </div>
  )
}

function YardageFields({ draft, update, form }: FieldsProps) {
  const hintId = 'ff-qty-hint'
  return (
    <>
      <TextField name="name" label="Describe it" placeholder="e.g. Navy flannel" required draft={draft} update={update} form={form} />
      <QtyInput
        id="ff-qty"
        label="How many yards?"
        value={draft.qtyText}
        onChange={(qtyText) => update({ qtyText })}
        fieldProps={form.field('qty', hintId)}
        hintId={hintId}
        error={form.errors.qty && <FieldError id={form.errorId('qty')} message={form.errors.qty} />}
      />
      <TextField name="fabricType" label="Fabric type" placeholder="e.g. Cotton" list="ff-fabric-types" draft={draft} update={update} form={form} />
      <datalist id="ff-fabric-types">
        {FABRIC_TYPES.map((type) => (
          <option key={type} value={type} />
        ))}
      </datalist>
    </>
  )
}

interface TextFieldProps extends FieldsProps {
  name: 'name' | 'fabricType' | 'collection' | 'maker'
  label: string
  placeholder: string
  /** Shown without "(optional)". */
  required?: boolean
  list?: string
}

function TextField({ name, label, placeholder, required, list, draft, update, form }: TextFieldProps) {
  const id = `ff-${name}`
  return (
    <div className="field">
      <label htmlFor={id}>
        {label} {!required && <span className="muted">(optional)</span>}
      </label>
      <input
        id={id}
        placeholder={placeholder}
        list={list}
        value={draft[name]}
        onChange={(e) => update({ [name]: e.target.value })}
        {...form.field(name)}
      />
      <FieldError id={form.errorId(name)} message={form.errors[name]} />
    </div>
  )
}

/** Delete, behind an in-page "Are you sure?". */
function DeleteFabric({ fabric, back }: { fabric: Fabric; back: string }) {
  const [asking, setAsking] = useState(false)
  const remove = useDeleteFabric(fabric.id)
  const navigate = useNavigate()
  const toast = useToast()
  const projects = fabric.projectNames.length

  function confirm() {
    remove.mutate(undefined, {
      onSuccess: () => {
        toast('Fabric deleted')
        navigate(back, { replace: true })
      },
      onError: (err) => {
        setAsking(false)
        toast(err.message)
      },
    })
  }

  return (
    <>
      <button type="button" className="btn danger" onClick={() => setAsking(true)}>
        <TrashIcon /> Delete
      </button>
      <ConfirmSheet
        open={asking}
        title={`Delete ${fabricTitle(fabric)}?`}
        message={
          <>
            <p>This removes it from your stash. This can't be undone.</p>
            {projects > 0 && (
              <p>
                It's set aside for {projects} {projects === 1 ? 'project' : 'projects'}. Those items will move back to Still
                needed.
              </p>
            )}
          </>
        }
        confirmLabel="Delete fabric"
        tone="danger"
        busy={remove.isPending}
        onConfirm={confirm}
        onCancel={() => setAsking(false)}
      />
    </>
  )
}
