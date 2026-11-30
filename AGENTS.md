# Agent Rules

- Vite, React Router, vite-plugin-pwa, Better Auth, Vercel Functions, Vercel Blob and `@neondatabase/serverless` change often. Before writing code against them, check the installed version's docs or source in `node_modules/`, or use Context7. Don't rely on memory for APIs or config.
- This is **not** a Next.js app: there are no Server Components, Server Actions, `app/` router or Prisma. The front end is a Vite SPA in `src/`; the backend is plain Vercel Functions in `api/` running SQL from `db/migrations/`.
- `prototype/` is a design reference only. Never import from it, and never add a backend or build step to it.
