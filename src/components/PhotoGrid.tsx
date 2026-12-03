import { useState } from 'react'
import { useOnline } from '../hooks/useOnline'
import { usePhotoChange, type UploadStage } from '../hooks/usePhotos'
import { useToast } from '../hooks/useToast'
import { LIMITS } from '../lib/limits'
import { photoAlt, photoSrc } from '../lib/photos'
import type { ProjectDetail } from '../types/projects'
import { ConfirmSheet } from './ConfirmSheet'
import { CameraIcon } from './icons'
import { NeedsConnection } from './OfflineBanner'
import { PhotoInput } from './PhotoInput'
import { PhotoViewer } from './PhotoViewer'
import itemStyles from './projects/ProjectItems.module.css'
import styles from './PhotoGrid.module.css'

interface PhotoGridProps {
  project: ProjectDetail
  /** Where an upload started anywhere on the page is. */
  stage: UploadStage
  onAdd: (file: File) => void
}

type Open = { sheet: 'none' } | { sheet: 'view'; imageId: string; session: number } | { sheet: 'delete'; imageId: string }

let sessions = 0

/** Focus the section heading once a sheet has handed focus back (the photo she opened may be gone). */
function focusHeading() {
  requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById('photos')?.focus()))
}

/**
 * "Photos (N)" on the project page (prototype `.photos`): square thumbnails, "Main" or "Finished"
 * on a tag, and a dashed "Add photo" square (camera or gallery). Tapping a photo opens it big.
 */
export function PhotoGrid({ project: p, stage, onAdd }: PhotoGridProps) {
  const [open, setOpen] = useState<Open>({ sheet: 'none' })
  // The last photo opened, kept so the sheet keeps its picture while it closes.
  const [last, setLast] = useState<{ imageId: string; session: number } | null>(null)
  const change = usePhotoChange()
  const toast = useToast()
  const full = p.images.length >= LIMITS.photosPerProject
  const busy = stage.step !== 'idle'
  const online = useOnline()
  const photo = last && p.images.find((i) => i.id === last.imageId)

  const close = () => setOpen({ sheet: 'none' })

  function view(imageId: string) {
    const next = { imageId, session: ++sessions }
    setLast(next)
    setOpen({ sheet: 'view', ...next })
  }

  function saveCaption(imageId: string, caption: string, then?: () => void) {
    const saved = (p.images.find((i) => i.id === imageId)?.caption ?? '') === caption.trim()
    const done = () => {
      if (then) return then()
      close()
      if (!saved) toast('Saved')
    }
    if (saved) return done()
    change.mutate({ type: 'caption', imageId, caption }, { onSuccess: done, onError: (err) => toast(err.message) })
  }

  function makeMain(imageId: string, caption: string) {
    saveCaption(imageId, caption, () =>
      change.mutate(
        { type: 'main', imageId },
        {
          onSuccess: () => {
            close()
            toast('Main photo set')
          },
          onError: (err) => toast(err.message),
        },
      ),
    )
  }

  function remove(imageId: string) {
    change.mutate(
      { type: 'delete', imageId },
      {
        onSuccess: () => {
          close()
          focusHeading()
          toast('Photo deleted')
        },
        onError: (err) => {
          close()
          toast(err.message)
        },
      },
    )
  }

  return (
    <section className={itemStyles.section} aria-labelledby="photos">
      <div className={itemStyles.head}>
        <h2 id="photos" tabIndex={-1}>
          Photos <span className={itemStyles.count}>({p.images.length})</span>
        </h2>
      </div>
      <ul className={styles.grid}>
        {p.images.map((img) => {
          const isMain = img.id === p.mainImageId
          return (
            <li key={img.id}>
              <button type="button" className={styles.thumb} onClick={() => view(img.id)}>
                <img src={photoSrc(img.id)} alt={photoAlt(img.caption, p.name)} loading="lazy" decoding="async" />
                {(isMain || img.isCompletedPhoto) && <span className={styles.tag}>{isMain ? 'Main' : 'Finished'}</span>}
              </button>
            </li>
          )
        })}
        {!full && (
          <li>
            {busy ? (
              <div className={styles.add} aria-hidden="true">
                <span>{stage.step === 'sending' ? `Sending… ${stage.percent}%` : 'Getting it ready…'}</span>
                {stage.step === 'sending' && <progress className={styles.progress} max={100} value={stage.percent} />}
              </div>
            ) : (
              <PhotoInput className={styles.add} onFile={onAdd} disabled={!online}>
                <CameraIcon />
                <span>Add photo</span>
                <NeedsConnection />
              </PhotoInput>
            )}
          </li>
        )}
      </ul>
      {/* One announcement as an upload starts; the toast says when it's done. */}
      <p className="visually-hidden" role="status">
        {busy ? 'Adding your photo.' : ''}
      </p>
      {full && (
        <p className={itemStyles.note}>
          This project has {LIMITS.photosPerProject} photos, the most it can have. Delete one to add another.
        </p>
      )}

      {photo && last && (
        <PhotoViewer
          key={last.session}
          open={open.sheet === 'view'}
          photo={photo}
          projectName={p.name}
          isMain={photo.id === p.mainImageId}
          busy={change.isPending}
          onClose={close}
          onSave={(caption) => saveCaption(photo.id, caption)}
          onMakeMain={(caption) => makeMain(photo.id, caption)}
          onDelete={() => setOpen({ sheet: 'delete', imageId: photo.id })}
        />
      )}
      <ConfirmSheet
        open={open.sheet === 'delete'}
        title="Delete this photo?"
        message="This can't be undone."
        confirmLabel={change.isPending ? 'Deleting…' : 'Delete photo'}
        tone="danger"
        busy={change.isPending}
        onConfirm={() => open.sheet === 'delete' && remove(open.imageId)}
        onCancel={() => {
          close()
          // The photo sheet that held the Delete button is closed, so focus can't go back there.
          focusHeading()
        }}
      />
    </section>
  )
}
