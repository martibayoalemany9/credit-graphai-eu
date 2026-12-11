export const config = { runtime: "edge" }

import { COOKIE, isAllowedEmail, json, readCookie, verifyPayload } from "../../lib/oauth.js"

export default async function handler(request) {
  const token = readCookie(request.headers.get("cookie") || "", COOKIE)
  const session = await verifyPayload(token)
  if (!session || !session.email) return json(401, { signedIn: false })
  return json(200, {
    signedIn: true,
    email: session.email,
    name: session.name || "",
    allowed: isAllowedEmail(session.email),
  })
}
