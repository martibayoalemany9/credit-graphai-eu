export const config = { runtime: "edge" }

import {
  STATE_COOKIE,
  cookieHeader,
  googleAuthUrl,
  googleClient,
  json,
  redirect,
  redirectUri,
  signPayload,
} from "../../lib/oauth.js"

export default async function handler(request) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204 })
  if (request.method !== "GET") return json(405, { error: "GET only" })

  const { id } = googleClient()
  if (!id) return redirect("/sign-in.html?error=config")

  const url = new URL(request.url)
  const origin = url.origin
  const next = url.searchParams.get("next") || "/"
  const state = await signPayload({
    n: crypto.randomUUID(),
    next: next.startsWith("/") ? next : "/",
    exp: Math.floor(Date.now() / 1000) + 600,
  })
  const dest = googleAuthUrl({
    clientId: id,
    redirect: redirectUri(origin),
    state,
  })
  return redirect(dest, {
    "Set-Cookie": cookieHeader(STATE_COOKIE, state, { maxAge: 600 }),
  })
}
