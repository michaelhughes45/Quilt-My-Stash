import { useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ConfirmSheet } from '../components/ConfirmSheet'
import { FabricPicker } from '../components/FabricPicker'
import { BackIcon } from '../components/icons'
import { OfflineBanner } from '../components/OfflineBanner'
import { PhotoGrid } from '../components/PhotoGrid'
import { AlreadyHaveList, FabricUsedList } from '../components/projects/AlreadyHaveList'
import { ChangeAmountSheet } from '../components/projects/ChangeAmountSheet'
import { EditItems } from '../components/projects/EditItems'
import { FinishedSheet } from '../components/projects/FinishedSheet'
import { FinishSheet } from '../components/projects/FinishSheet'
import { InfoSheet } from '../components/projects/InfoSheet'
import { NotesList } from '../components/projects/NotesList'
import { ProjectInfo } from '../components/projects/ProjectInfo'
import { StillNeededList } from '../components/projects/StillNeededList'
import { failedMessage, newTempId, useAssignFabric } from '../hooks/useAssignFabric'
import { useFabrics } from '../hooks/useFabrics'
import { useOnline } from '../hooks/useOnline'
import { usePhotoUpload, type NewPhoto } from '../hooks/usePhotos'
import { useProject } from '../hooks/useProject'
import { useDeleteProject, useFinishProject, useUpdateProject } from '../hooks/useProjectMutations'
import { useToast } from '../hooks/useToast'
import { ApiError, isNoSignal } from '../lib/api'
import { formatDay, localToday } from '../lib/dates'
import { queryKeys } from '../lib/queryKeys'
import { fabricTitle } from '../lib/fabricText'
import { setAsideToast } from '../lib/projectPage'
import type { Fabric } from '../types/fabrics'
import type { Allocation, FinishResult, ProjectComponent, ProjectDetail as Detail } from '../types/projects'
import styles from './ProjectDetail.module.css'

/** The back link, and the offline note under it. */
function BackLink({ savedAt, weakSignal = false }: { savedAt: number; weakSignal?: boolean }) {
  return (
    <>
      <Link to="/projects" className={styles.back}>
        <BackIcon /> Projects
      </Link>
      <OfflineBanner savedAt={savedAt} weakSignal={weakSignal} />
    </>
  )
}

/** `/projects/:id`: the project's info, what it still needs and the fabric set aside for it (prototype `pageProject`). */
export default function ProjectDetail() {
  const { id = '' } = useParams()
  const { data: project, isPending, isError, error, refetch, isFetching, dataUpdatedAt, isRefetchError, isPlaceholderData } = useProject(id)
  const online = useOnline()
  // A project never opened before shows from the saved Projects list.
  const listSavedAt = useQueryClient().getQueryState(queryKeys.projects())?.dataUpdatedAt ?? 0
  const savedAt = dataUpdatedAt || (project ? listSavedAt : 0)
  // Shown from the saved copy (or the Projects list) because the refresh couldn't get through.
  const weakSignal = isNoSignal(error) && (isRefetchError || isPlaceholderData)

  if (project) return <ProjectPage key={project.id} project={project} savedAt={savedAt} weakSignal={weakSignal} />

  let body
  // Offline with nothing saved: the banner says to connect once.
  if (isPending && !online) body = null
  else if (isPending) body = <p className="muted card" role="status">Getting your project…</p>
  else if (isError && error instanceof ApiError && error.status === 404)
    body = (
      <div className="empty">
        <h2>We couldn't find that project</h2>
        <p className="muted">It may have been deleted.</p>
        <Link to="/projects" className="btn">
          Back to projects
        </Link>
      </div>
    )
  else
    body = (
      <div className={`card ${styles.problem}`} role="alert">
        <h2>We couldn't load this project</h2>
        <p>{error?.message}</p>
        <button type="button" className="btn" onClick={() => refetch()} disabled={isFetching}>
          {isFetching ? 'Trying…' : 'Try again'}
        </button>
      </div>
    )

  return (
    <>
      <BackLink savedAt={savedAt} />
      {body}
    </>
  )
}

/** Which sheet is open. Each opening gets a new `session`, so the sheet starts fresh. */
type Open =
  | { sheet: 'none' }
  | { sheet: 'pick'; itemId: string; session: number }
  | { sheet: 'change'; itemId: string; allocationId: string; session: number }
  | { sheet: 'info' }
  | { sheet: 'delete' }
  | { sheet: 'finish' }
  | { sheet: 'finished' }
  | { sheet: 'reopen' }

let sessions = 0

/** Once a sheet has handed focus back, move it to a heading (the button that opened the sheet may be gone). */
function focusAfterClose(headingId: string) {
  requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(headingId)?.focus()))
}

function ProjectPage({ project: p, savedAt, weakSignal }: { project: Detail; savedAt: number; weakSignal: boolean }) {
  const [open, setOpen] = useState<Open>({ sheet: 'none' })
  // Remember the last item / allocation shown, so a sheet keeps its words while it closes.
  const [lastPick, setLastPick] = useState<Extract<Open, { sheet: 'pick' }> | null>(null)
  const [lastChange, setLastChange] = useState<Extract<Open, { sheet: 'change' }> | null>(null)
  const [editing, setEditing] = useState(false)
  const stash = useFabrics()
  const assign = useAssignFabric(p.id)
  const start = useUpdateProject(p.id)
  const finish = useFinishProject(p.id)
  const reopen = useUpdateProject(p.id)
  const photoUpload = usePhotoUpload(p.id)
  // What Finish answered, kept for the Finished sheet (and while it closes).
  const [finishResult, setFinishResult] = useState<FinishResult | null>(null)
  const toast = useToast()
  const finished = p.status === 'finished'

  // The project's own copy of each fabric first (it's what the server said with the project), then the stash's.
  const fabrics = useMemo(() => {
    const map = new Map<string, Fabric>()
    for (const f of stash.data ?? []) map.set(f.id, f)
    for (const f of p.fabrics) map.set(f.id, f)
    return map
  }, [p.fabrics, stash.data])

  const close = () => setOpen({ sheet: 'none' })

  function pick(item: ProjectComponent) {
    const next = { sheet: 'pick', itemId: item.id, session: ++sessions } as const
    setLastPick(next)
    setOpen(next)
  }

  function change(item: ProjectComponent, allocation: Allocation) {
    const next = { sheet: 'change', itemId: item.id, allocationId: allocation.id, session: ++sessions } as const
    setLastChange(next)
    setOpen(next)
  }

  function onAssign(item: ProjectComponent, fabric: Fabric, qty: number) {
    close()
    // The item may be covered now, so its "Pick from stash" button is gone: go to where the fabric shows.
    focusAfterClose('already-have')
    toast(setAsideToast(fabric, fabricTitle(fabric), qty))
    assign.mutate(
      { type: 'add', componentId: item.id, fabricId: fabric.id, qty, tempId: newTempId() },
      { onError: (err) => toast(failedMessage(err)) },
    )
  }

  function onSaveAmount(allocationId: string, qty: number) {
    close()
    toast('Saved')
    assign.mutate({ type: 'set', allocationId, qty }, { onError: (err) => toast(failedMessage(err)) })
  }

  function onPutBack(allocationId: string) {
    close()
    focusAfterClose('still-needed')
    toast('Moved back to Still needed')
    assign.mutate({ type: 'remove', allocationId }, { onError: (err) => toast(failedMessage(err)) })
  }

  function onStart() {
    const today = localToday()
    start.mutate(
      {
        name: p.name,
        type: p.type,
        finishedSize: p.finishedSize,
        blockSize: p.blockSize,
        status: 'in_progress',
        dateStarted: null,
        dateFinished: null,
        today,
      },
      { onSuccess: () => toast(`Started today, ${formatDay(today)}`), onError: (err) => toast(err.message) },
    )
  }

  function onFinish() {
    finish.mutate(localToday(), {
      onSuccess: (result) => {
        setFinishResult(result)
        setOpen({ sheet: 'finished' })
      },
      onError: (err) => {
        close()
        toast(err.message)
      },
    })
  }

  function onReopen() {
    reopen.mutate(
      {
        name: p.name,
        type: p.type,
        finishedSize: p.finishedSize,
        blockSize: p.blockSize,
        status: 'in_progress',
        dateStarted: null,
        dateFinished: null,
        today: localToday(),
      },
      {
        onSuccess: () => {
          close()
          toast('Moved back to in progress')
        },
        onError: (err) => {
          close()
          toast(err.message)
        },
      },
    )
  }

  function addPhoto(photo: NewPhoto, done: string) {
    photoUpload.mutate(photo, { onSuccess: () => toast(done), onError: (err) => toast(err.message) })
  }

  function addFinishedPhoto(file: File) {
    close()
    addPhoto({ file, isCompletedPhoto: true, makeMain: true }, 'Finished photo added')
  }

  const pickItem = lastPick && p.components.find((c) => c.id === lastPick.itemId)
  const changeItem = lastChange && p.components.find((c) => c.id === lastChange.itemId)
  const changeAllocation = changeItem?.allocations.find((a) => a.id === lastChange?.allocationId)
  const changeFabric = changeAllocation?.fabricId ? fabrics.get(changeAllocation.fabricId) : undefined

  let lists
  if (finished) lists = <FabricUsedList components={p.components} fabrics={fabrics} />
  else if (editing) lists = <EditItems project={p} onDone={() => setEditing(false)} />
  else
    lists = (
      <>
        <StillNeededList components={p.components} onEdit={() => setEditing(true)} onPick={pick} />
        <AlreadyHaveList components={p.components} fabrics={fabrics} onChange={change} />
      </>
    )

  return (
    <>
      <BackLink savedAt={savedAt} weakSignal={weakSignal} />
      <div className={styles.detail}>
        <div className={styles.side}>
          <ProjectInfo
            project={p}
            onStart={onStart}
            starting={start.isPending}
            onEdit={() => setOpen({ sheet: 'info' })}
            onFinish={() => setOpen({ sheet: 'finish' })}
            onReopen={() => setOpen({ sheet: 'reopen' })}
            busy={finish.isPending || reopen.isPending}
            onAddPhoto={(file) => addPhoto({ file, makeMain: true }, 'Photo added')}
            photoStage={photoUpload.stage}
          />
        </div>
        <div className={styles.main}>
          {lists}
          <PhotoGrid project={p} stage={photoUpload.stage} onAdd={(file) => addPhoto({ file }, 'Photo added')} />
          <NotesList projectId={p.id} />
        </div>
      </div>

      {pickItem && lastPick && (
        <FabricPicker
          key={lastPick.session}
          open={open.sheet === 'pick'}
          item={pickItem}
          fabrics={stash.data}
          loadError={stash.isError && !stash.data ? stash.error.message : null}
          onClose={close}
          onAssign={(fabric, qty) => onAssign(pickItem, fabric, qty)}
        />
      )}
      {changeItem && changeAllocation && changeFabric && lastChange && (
        <ChangeAmountSheet
          key={lastChange.session}
          open={open.sheet === 'change'}
          item={changeItem}
          allocation={changeAllocation}
          fabric={changeFabric}
          onClose={close}
          onSave={(qty) => onSaveAmount(changeAllocation.id, qty)}
          onPutBack={() => onPutBack(changeAllocation.id)}
        />
      )}
      <InfoSheet open={open.sheet === 'info'} project={p} onClose={close} onDelete={() => setOpen({ sheet: 'delete' })} />
      <DeleteProject project={p} open={open.sheet === 'delete'} onCancel={close} />
      <FinishSheet open={open.sheet === 'finish'} project={p} busy={finish.isPending} onConfirm={onFinish} onCancel={close} />
      {finishResult && (
        <FinishedSheet
          open={open.sheet === 'finished'}
          project={finishResult.project}
          report={finishResult.report}
          onClose={close}
          onAddPhoto={addFinishedPhoto}
        />
      )}
      <ConfirmSheet
        open={open.sheet === 'reopen'}
        title="Move back to in progress?"
        message={
          <p>
            The finish date will be cleared. <b>Fabric that was taken out of your stash will not be put back.</b> You can add it
            again by hand if you need to.
          </p>
        }
        confirmLabel={reopen.isPending ? 'Moving…' : 'Move back'}
        busy={reopen.isPending}
        onConfirm={onReopen}
        onCancel={close}
      />
    </>
  )
}

/** Delete, behind an in-page "Are you sure?" (prototype `askDeleteProject`). */
function DeleteProject({ project: p, open, onCancel }: { project: Detail; open: boolean; onCancel: () => void }) {
  const remove = useDeleteProject(p.id)
  const navigate = useNavigate()
  const toast = useToast()
  const active = p.status !== 'finished'

  function confirm() {
    remove.mutate(undefined, {
      onSuccess: () => {
        toast('Project deleted')
        navigate('/projects', { replace: true, flushSync: true })
        remove.forget()
      },
      onError: (err) => {
        onCancel()
        toast(err.message)
      },
    })
  }

  return (
    <ConfirmSheet
      open={open}
      title={`Delete ${p.name}?`}
      message={
        <p>
          This removes the project, its notes and photos.{' '}
          {active ? 'Fabric set aside for it goes back to being free in your stash.' : 'Your stash is not changed.'} This can't be undone.
        </p>
      }
      confirmLabel="Delete project"
      tone="danger"
      busy={remove.isPending}
      onConfirm={confirm}
      onCancel={onCancel}
    />
  )
}
