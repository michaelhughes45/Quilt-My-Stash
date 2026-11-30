import { requireUser } from './_lib/auth.js'
import { json, methods } from './_lib/http.js'

/** GET /api/me: the signed-in user, or 401. */
export default methods({
  async GET(req) {
    const user = await requireUser(req)
    return json(200, { data: user })
  },
})
