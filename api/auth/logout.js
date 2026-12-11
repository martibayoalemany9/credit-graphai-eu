export const config = { runtime: "edge" }

import { COOKIE, STATE_COOKIE, clearCookie } from "../../lib/oauth.js"

export default async function handler() {
  const headers = new Headers()
  headers.append("Set-Cookie", clearCookie(COOKIE))
  headers.append("Set-Cookie", clearCookie(STATE_COOKIE))
  headers.set("Location", "/sign-in.html")
  return new Response(null, { status: 302, headers })
}
