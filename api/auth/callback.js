export const config = { runtime: "edge" }

import {
  COOKIE,
  STATE_COOKIE,
  clearCookie,
  cookieHeader,
  exchangeCode,
  googleClient,
  googleUser,
  isAllowedEmail,
  json,
  readCookie,
  redirect,
  redirectUri,
  signPayload,
  verifyPayload,
} from "../../lib/oauth.js"

export default async function handler(request) {
  if (request.method !== "GET") return json(405, { error: "GET only" })
  const url = new URL(request.url)
  const err = url.searchParams.get("error")
  if (err) return redirect("/sign-in.html?error=" + encodeURIComponent(err))

  const code = url.searchParams.get("code") || ""
  const state = url.searchParams.get("state") || ""
  const cookieState = readCookie(request.headers.get("cookie") || "", STATE_COOKIE)
  if (!code || !state || state !== cookieState) {
    return redirect("/sign-in.html?error=state")
  }
  const parsed = await verifyPayload(state)
  if (!parsed) return redirect("/sign-in.html?error=state")

  const { id, secret } = googleClient()
  if (!id || !secret) return redirect("/sign-in.html?error=config")

  let tokens
  try {
    tokens = await exchangeCode({
      code,
      redirect: redirectUri(url.origin),
      id,
      secret,
    })
  } catch {
    return redirect("/sign-in.html?error=token")
  }

  let user
  try {
    user = await googleUser(tokens.access_token, tokens.id_token)
  } catch {
    return redirect("/sign-in.html?error=userinfo")
  }
  if (!user.email || user.verified === false) {
    return redirect("/sign-in.html?error=email")
  }

  const session = await signPayload({
    email: user.email,
    name: user.name || "",
    sub: user.sub || "",
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
  })

  const next = isAllowedEmail(user.email)
    ? parsed.next && String(parsed.next).startsWith("/")
      ? parsed.next
      : "/"
    : "/coming-next.html"

  const headers = new Headers()
  headers.append("Set-Cookie", cookieHeader(COOKIE, session, { maxAge: 60 * 60 * 24 * 7 }))
  headers.append("Set-Cookie", clearCookie(STATE_COOKIE))
  headers.set("Location", next)
  return new Response(null, { status: 302, headers })
}
