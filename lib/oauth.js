const COOKIE = "cr_gcp_session"
const STATE_COOKIE = "cr_gcp_oauth"
const DEFAULT_ALLOWED = [
  "hello@graphai.eu",
  "martibayoalemany@graphai.eu",
]

export { COOKIE, STATE_COOKIE }

function secret() {
  return String(process.env.SESSION_SECRET || process.env.CREDIT_SESSION_SECRET || "").trim()
}

export function googleClient() {
  return {
    id: String(process.env.GOOGLE_CLIENT_ID || "").trim(),
    secret: String(process.env.GOOGLE_CLIENT_SECRET || "").trim(),
  }
}

export function allowedEmails() {
  const raw = String(process.env.CREDIT_ALLOWED_EMAILS || "")
    .split(/[,;\s]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
  if (raw.includes("*") || raw.includes("any")) return null
  return new Set(raw.length ? raw : DEFAULT_ALLOWED)
}

export function isAllowedEmail(email) {
  if (!email) return false
  const set = allowedEmails()
  if (set == null) return true
  return set.has(String(email).trim().toLowerCase())
}

function b64urlEncode(bytes) {
  let bin = ""
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "")
}

function b64urlDecode(s) {
  const pad = "=".repeat((4 - (s.length % 4)) % 4)
  const b64 = (s.replace(/-/g, "+").replace(/_/g, "/") + pad)
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

export function utf8ToB64url(str) {
  return b64urlEncode(new TextEncoder().encode(str))
}

export function b64urlToUtf8(s) {
  return new TextDecoder().decode(b64urlDecode(s))
}

async function hmacHex(keyStr, data) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(keyStr),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  )
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data))
  return b64urlEncode(new Uint8Array(sig))
}

export async function signPayload(obj) {
  const key = secret()
  if (!key) throw new Error("SESSION_SECRET is not set")
  const body = utf8ToB64url(JSON.stringify(obj))
  const sig = await hmacHex(key, body)
  return body + "." + sig
}

export async function verifyPayload(token) {
  const key = secret()
  if (!key || !token) return null
  const parts = String(token).split(".")
  if (parts.length !== 2) return null
  const [body, sig] = parts
  const expect = await hmacHex(key, body)
  if (sig.length !== expect.length) return null
  let ok = 0
  for (let i = 0; i < sig.length; i++) ok |= sig.charCodeAt(i) ^ expect.charCodeAt(i)
  if (ok !== 0) return null
  try {
    const data = JSON.parse(b64urlToUtf8(body))
    if (!data || typeof data !== "object") return null
    if (data.exp && Number(data.exp) * 1000 < Date.now()) return null
    return data
  } catch {
    return null
  }
}

export function cookieHeader(name, value, { maxAge = 60 * 60 * 24 * 7, httpOnly = true } = {}) {
  const parts = [
    `${name}=${value}`,
    "Path=/",
    "SameSite=Lax",
    "Secure",
    `Max-Age=${maxAge}`,
  ]
  if (httpOnly) parts.push("HttpOnly")
  return parts.join("; ")
}

export function clearCookie(name) {
  return `${name}=; Path=/; Max-Age=0; SameSite=Lax; Secure; HttpOnly`
}

export function readCookie(header, name) {
  const raw = String(header || "")
  const m = raw.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`))
  return m ? decodeURIComponent(m[1]) : ""
}

export function redirectUri(origin) {
  const forced = String(process.env.GOOGLE_REDIRECT_URI || "").trim()
  if (forced) return forced
  return String(origin || "https://credit-ratings.graphai.eu").replace(/\/$/, "") + "/api/auth/callback"
}

export function googleAuthUrl({ clientId, redirect, state }) {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirect,
    response_type: "code",
    scope: "openid email profile",
    state,
    access_type: "online",
    include_granted_scopes: "false",
    prompt: "select_account",
  })
  return "https://accounts.google.com/o/oauth2/v2/auth?" + params.toString()
}

export async function exchangeCode({ code, redirect, id, secret }) {
  const body = new URLSearchParams({
    code,
    client_id: id,
    client_secret: secret,
    redirect_uri: redirect,
    grant_type: "authorization_code",
  })
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error("token exchange failed")
    err.status = res.status
    err.detail = data
    throw err
  }
  return data
}

export async function googleUser(accessToken, idToken) {
  if (idToken) {
    const parts = String(idToken).split(".")
    if (parts.length === 3) {
      try {
        const payload = JSON.parse(b64urlToUtf8(parts[1]))
        if (payload.email) {
          return {
            email: String(payload.email).toLowerCase(),
            name: payload.name || "",
            sub: payload.sub || "",
            verified: payload.email_verified !== false,
          }
        }
      } catch {
        /* fall through to userinfo */
      }
    }
  }
  const res = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: "Bearer " + accessToken },
  })
  if (!res.ok) throw new Error("userinfo " + res.status)
  const u = await res.json()
  return {
    email: String(u.email || "").toLowerCase(),
    name: u.name || "",
    sub: u.sub || "",
    verified: u.email_verified !== false,
  }
}

export function json(status, body, extraHeaders) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...(extraHeaders || {}),
    },
  })
}

export function redirect(url, headers) {
  const h = new Headers(headers || {})
  h.set("Location", url)
  return new Response(null, { status: 302, headers: h })
}
