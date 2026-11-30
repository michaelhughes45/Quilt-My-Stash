/** GET /api/health: proves Vercel Functions run (locally under `vercel dev` and when deployed). */
export default {
  fetch(): Response {
    return Response.json({ ok: true })
  },
}
