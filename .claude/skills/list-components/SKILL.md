---
name: list-components
description: List project components
argument-hint: "[subdirectory]"
---

## Task

List all React component files (.tsx, .ts, .jsx, .js) in `src/components/` and `src/pages/`.

If a [subdirectory] is provided via $ARGUMENTS, only list files in that subdirectory of `src/components/`.

## Output Format

- Numbered list of files with relative paths
- Brief one-line description of each (infer from filename)
- Summary count at the end

If no files found, say "No components found."
