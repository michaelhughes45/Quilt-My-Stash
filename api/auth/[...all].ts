import { auth } from '../_lib/auth.js'

/** Every `/api/auth/*` request (sign-up, sign-in, sign-out, session) goes to Better Auth. */
export default {
  fetch(req: Request): Promise<Response> {
    return auth.handler(req)
  },
}
