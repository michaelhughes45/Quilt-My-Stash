import { useState, type FormEvent } from 'react'
import { CAPTION_MAX, photoAlt, photoSrc } from '../lib/photos'
import type { ProjectImage } from '../types/projects'
import { TrashIcon } from './icons'
import { Sheet } from './Sheet'
import styles from './PhotoViewer.module.css'

interface PhotoViewerProps {
  open: boolean
  photo: ProjectImage
  projectName: string
  isMain: boolean
  busy: boolean
  onClose: () => void
  onSave: (caption: string) => void
  onMakeMain: (caption: string) => void
  onDelete: () => void
}

/**
 * One photo, big (prototype `viewPhoto`): its caption, "Set as main photo" and Delete. Mounted
 * per opening, so the caption field starts from the saved caption.
 */
export function PhotoViewer({ open, photo, projectName, isMain, busy, onClose, onSave, onMakeMain, onDelete }: PhotoViewerProps) {
  const [caption, setCaption] = useState(photo.caption ?? '')

  function submit(e: FormEvent) {
    e.preventDefault()
    onSave(caption)
  }

  return (
    <Sheet open={open} onClose={onClose} title="Photo">
      <div className={styles.big}>
        <img src={photoSrc(photo.id)} alt={photoAlt(photo.caption, projectName)} decoding="async" />
      </div>
      <form className={styles.form} onSubmit={submit}>
        <div className="field">
          <label htmlFor="photo-caption">
            Caption <span className="muted">(optional)</span>
          </label>
          <input
            id="photo-caption"
            value={caption}
            maxLength={CAPTION_MAX}
            placeholder="e.g. Blocks laid out on the bed"
            onChange={(e) => setCaption(e.target.value)}
          />
        </div>
        <div className={styles.buttons}>
          <button type="submit" className={`btn primary ${styles.save}`} disabled={busy}>
            Save
          </button>
          {!isMain && (
            <button type="button" className="btn" disabled={busy} onClick={() => onMakeMain(caption)}>
              Set as main photo
            </button>
          )}
          <button type="button" className="btn danger" disabled={busy} onClick={onDelete}>
            <TrashIcon /> Delete
          </button>
        </div>
      </form>
    </Sheet>
  )
}
