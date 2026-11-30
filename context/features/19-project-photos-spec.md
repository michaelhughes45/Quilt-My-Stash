# Project Photos

## Overview

Photos on each project, stored in Vercel Blob: resized in the browser, uploaded straight to Blob with a session-checked token, a main photo, and the finished-project photo prompt.

## Requirements

- The user creates a Blob store in Vercel and pulls `BLOB_READ_WRITE_TOKEN` into `.env` (`vercel env pull`).
- Migration `006-images.sql`: `project_images` from `context/project-overview.md` (with `project_images_project`) and the `projects.main_image_id` FK (`on delete set null`).
- **Privacy:** check whether the installed `@vercel/blob` supports private stores (served only through a signed or authenticated URL). If it does and it works for `<img>` on both phones, use it. If not, keep public Blobs with random names (`addRandomSuffix`) and record in the History entry that photos are private by link only.
- `src/lib/imageResize.ts`: canvas downscale to max ~1600px on the long side, JPEG ~0.8, respects EXIF orientation (`createImageBitmap` with `imageOrientation: 'from-image'`), result usually ~300 KB. Re-drawing strips EXIF, including GPS location. **No fallback to uploading the original**: if resizing fails, show "We couldn't read that photo. Try a different one."
- `api/upload.ts`: `handleUpload` from `@vercel/blob/client`; `onBeforeGenerateToken` calls `requireUser`, checks the project in `clientPayload` belongs to the user and is under the photo limits (30 per project, 500 per account), allows `image/jpeg` only (the resize always outputs JPEG), max 2 MB, pathname `projects/<projectId>/<random>.jpg`, short token lifetime.
- `api/images.ts`: `POST` save `{ projectId, url, pathname, isCompletedPhoto }` (URL must be on this Blob store and under that project's path; limits checked again), `PUT ?id=` caption, `PUT ?id=&action=main` set main photo, `DELETE ?id=` deletes the Blob then the row (main photo cleared).
- **Deleting a project** (`api/projects.ts` `DELETE`) now deletes all its Blobs first (`del()` on its image pathnames), then the rows. If the Blob delete fails, the project isn't deleted and she gets a plain error.
- **Orphaned uploads** (uploaded but never saved with `POST /api/images`, for example the phone lost signal): accept them for now and note the trade-off in the History entry; they're small and rare. If they ever add up, a cleanup script can compare `list()` with `project_images`.
- `PhotoGrid`: "Add photo" (`<input type="file" accept="image/*">`: camera or gallery), progress while uploading, grid of thumbnails. Tapping one opens a full-screen view with caption, "Set as main photo" and Delete (confirm).
- Project cards and the info section show the main photo.
- Finish result's "Add a photo of the finished project?" uploads with `isCompletedPhoto` and makes it the main photo (old one stays in the gallery). Finished cards show it.

## Files to Create / Modify

1. `db/migrations/006-images.sql`
2. `api/upload.ts`, `api/images.ts` (+ tests with `@vercel/blob` mocked)
3. `src/lib/imageResize.ts`, `src/components/PhotoGrid.tsx`, `PhotoViewer.tsx` (+ CSS Modules), `src/components/projects/FinishReport.tsx`

## Key Gotchas

- Check the current `@vercel/blob` client-upload API with Context7.
- Photos have alt text (caption, or "Photo of {project}").
- Run `auth-auditor` on the upload route before completing.

## Testing

1. Upload a large phone photo: stored file under ~500 KB, right way up.
2. Set as main → shows on the card; finish a project, add the finished photo → becomes main.
3. Delete → Blob gone (check with `list()`), row gone.
4. Upload token for another user's project → refused; a PNG or a 3 MB file → refused; the 31st photo on a project → plain message.
5. A photo taken with location on: the stored file has no GPS EXIF.
6. Delete a project with photos → its Blobs are gone.
7. `npm test`, `npm run build` pass.
