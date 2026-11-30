# Complete Action

0. Stop every server started for this feature (`vercel dev`, `vite`, `vite preview`, the prototype server, on any port). Stopping the background task isn't enough on Windows: it can leave the child `node` process running and holding the port. Find what's listening (`netstat -ano | grep LISTENING` for 3000, 5173, 4173, 8765, ...), check its command line is this project's server, kill that PID, then confirm the ports are free
1. Stage all changes and commit with a descriptive conventional commit message (no Claude attribution)
2. Switch to main and merge the feature branch (no push yet)
3. Delete the local feature branch
4. Reset current-feature.md:
   - Change H1 back to `# Current Feature`
   - Clear Goals and Notes sections (keep placeholder comments)
   - Add feature summary to the END of History
5. Tick the spec off in the Roadmap in `context/project-overview.md` and the matching step in `PLAN.md`
6. Commit the reset: `chore: reset current-feature.md after completing [feature]`
7. If an `origin` remote exists (`git remote`), push main to origin ONCE (single push with all changes). Until the GitHub repo is created (spec 22, or earlier if the user adds it), there is no remote: skip pushing and say so
8. If feature branch was previously pushed, delete it from origin
