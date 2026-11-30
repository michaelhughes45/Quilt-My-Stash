---
name: prototype
description: Run, check or republish the clickable prototype that Mom reviews (prototype/sewing-stash.html)
argument-hint: run|check|publish
---

# Prototype

The clickable, front-end-only prototype lives in `prototype/` (see `prototype/README.md`). It is the reference for look and behaviour, and Mom has a shared link to it: https://claude.ai/artifact/Jmx6rfNaHqQBHFihu1kucq

Never add a backend, a build step or npm dependencies to the prototype.

## Task

Execute the requested action: $ARGUMENTS

| Action | Description |
|--------|-------------|
| `run` | Start it: `preview_start` with name `prototype` (or `node prototype/serve.mjs`) → http://localhost:8765 |
| `check` | Parse check + browser check at 375px in light and dark mode |
| `publish` | `check`, then republish to Mom's existing link |

If no action provided, explain the available options.

### check

1. Parse the script:
   ```
   node -e "const s=require('fs').readFileSync('prototype/sewing-stash.html','utf8');new Function(s.split('<script>')[1].split('</script>')[0]);console.log('OK')"
   ```
2. Start the preview (`preview_start` name `prototype`), resize to 375px, and check the changed screens in **light and dark** mode (Menu → Appearance). Read the console for errors.
3. If the data shape changed, confirm `v` was bumped in both `seed()` and `load()`.

### publish

1. Run `check`. Stop if it fails.
2. Read the live artifact first (Artifact tool, `action: "read"`, `url` above).
3. Publish `prototype/sewing-stash.html` with `url` set to the link above. **Never publish without `url`**: that creates a new link and Mom's stays on the old version.
4. Pass `files` only when adding or changing a photo, e.g. `{"images/quilt-triangles.jpg": "prototype/images/quilt-triangles.jpg"}`.
5. If the change settles a design decision, record it in `PLAN.md` ("Clickable prototype", "Look and feel" and the affected screen), in the change list in `prototype/README.md`, and in `context/project-overview.md` if it changes a screen or rule there.
