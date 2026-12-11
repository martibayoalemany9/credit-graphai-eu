import {
  COOKIE,
  isAllowedEmail,
  readCookie,
  verifyPayload,
} from "./lib/oauth.js"

function secretConfigured() {
  return Boolean(String(process.env.SESSION_SECRET || process.env.CREDIT_SESSION_SECRET || "").trim())
}

function isStaticPublic(pathname) {
  return (
    pathname === "/styles.css" ||
    pathname === "/cookies.css" ||
    pathname === "/cookies.js" ||
    pathname === "/graphai-consent.js" ||
    pathname === "/graphai-logs.js" ||
    pathname === "/footer-dialogs.js" ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt"
  )
}

function isAuthPath(pathname) {
  return (
    pathname === "/sign-in" ||
    pathname === "/sign-in.html" ||
    pathname.startsWith("/api/auth/")
  )
}

function pass() {
  return new Response(null, { headers: { "x-middleware-next": "1" } })
}

export default async function middleware(request) {
  const url = new URL(request.url)
  const { pathname } = url

  if (isStaticPublic(pathname)) return pass()
  if (isAuthPath(pathname)) return pass()

  if (!secretConfigured()) {
    if (pathname.startsWith("/api/")) return Response.json({ error: "Auth is not configured" }, { status: 503 })
    return Response.redirect(new URL("/sign-in.html", request.url), 307)
  }

  const token = readCookie(request.headers.get("cookie") || "", COOKIE)
  const session = await verifyPayload(token)
  if (!session || !session.email) {
    if (pathname.startsWith("/api/")) return Response.json({ error: "Sign in required" }, { status: 401 })
    const next = pathname + url.search
    const dest = new URL("/sign-in.html", request.url)
    if (next && next !== "/" && next !== "/index.html") dest.searchParams.set("next", next)
    return Response.redirect(dest, 307)
  }

  const allowed = isAllowedEmail(session.email)
  if (!allowed) {
    if (pathname === "/coming-next" || pathname === "/coming-next.html") return pass()
    if (pathname.startsWith("/api/")) return Response.json({ error: "Not on the allowlist" }, { status: 403 })
    return Response.redirect(new URL("/coming-next.html", request.url), 307)
  }

  if (pathname === "/coming-next" || pathname === "/coming-next.html") {
    return Response.redirect(new URL("/", request.url), 307)
  }

  return pass()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
}
