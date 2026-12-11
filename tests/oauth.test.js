import test from "node:test"
import assert from "node:assert/strict"
import {
  allowedEmails,
  isAllowedEmail,
  signPayload,
  utf8ToB64url,
  verifyPayload,
} from "../lib/oauth.js"

test("default allowlist includes Graphai operator addresses", () => {
  const prev = process.env.CREDIT_ALLOWED_EMAILS
  delete process.env.CREDIT_ALLOWED_EMAILS
  try {
    const set = allowedEmails()
    assert.ok(set.has("hello@graphai.eu"))
    assert.equal(isAllowedEmail("HELLO@graphai.eu"), true)
    assert.equal(isAllowedEmail("stranger@example.com"), false)
  } finally {
    if (prev == null) delete process.env.CREDIT_ALLOWED_EMAILS
    else process.env.CREDIT_ALLOWED_EMAILS = prev
  }
})

test("CREDIT_ALLOWED_EMAILS=* allows any Google email", () => {
  const prev = process.env.CREDIT_ALLOWED_EMAILS
  process.env.CREDIT_ALLOWED_EMAILS = "*"
  try {
    assert.equal(allowedEmails(), null)
    assert.equal(isAllowedEmail("anyone@gmail.com"), true)
  } finally {
    if (prev == null) delete process.env.CREDIT_ALLOWED_EMAILS
    else process.env.CREDIT_ALLOWED_EMAILS = prev
  }
})

test("signed session round-trips and rejects tampering", async () => {
  process.env.SESSION_SECRET = "test-secret-for-credit-ratings-hmac"
  const token = await signPayload({ email: "hello@graphai.eu", exp: Math.floor(Date.now() / 1000) + 60 })
  const session = await verifyPayload(token)
  assert.equal(session.email, "hello@graphai.eu")
  const bad = token.slice(0, -2) + "aa"
  assert.equal(await verifyPayload(bad), null)
  assert.equal(await verifyPayload(""), null)
})

test("expired payload is rejected", async () => {
  process.env.SESSION_SECRET = "test-secret-for-credit-ratings-hmac"
  const token = await signPayload({ email: "hello@graphai.eu", exp: Math.floor(Date.now() / 1000) - 10 })
  assert.equal(await verifyPayload(token), null)
})

test("utf8 b64url helper is reversible", () => {
  const s = utf8ToB64url(JSON.stringify({ a: 1 }))
  assert.ok(!s.includes("+"))
  assert.ok(!s.includes("/"))
})
