export const config = { runtime: "edge" }

const TEAM_ID =
  process.env.LINEAR_TEAM_ID || "83a0af13-1c6b-418c-8105-ae123a084bc8"
const LABEL_ID =
  process.env.LINEAR_FEATURE_LABEL_ID ||
  "8df80dd9-2859-40eb-becc-08330b0d5ee3"

function token() {
  return process.env.LINEAR_KEY || process.env.LINEAR_API_KEY || ""
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  })
}

export async function POST(request) {
  const auth = token()
  if (!auth) return json(500, { error: "Feature inbox is not configured." })

  let body = {}
  try {
    body = await request.json()
  } catch {
    return json(400, { error: "JSON body required." })
  }

  const title = String(body.title || "").trim()
  const description = String(body.description || "").trim()
  const email = String(body.email || "").trim()
  const page = String(body.page || "").trim()

  if (title.length < 3 || title.length > 200) {
    return json(400, { error: "Title required." })
  }
  if (description.length < 3 || description.length > 8000) {
    return json(400, { error: "Description required." })
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json(400, { error: "Email looks invalid." })
  }

  let pageLine = ""
  try {
    const url = new URL(page)
    if (url.protocol === "http:" || url.protocol === "https:") {
      pageLine = url.toString().slice(0, 500)
    }
  } catch {
    pageLine = ""
  }

  const markdown = [
    description,
    "",
    pageLine ? `**Page:** ${pageLine}` : "",
    email ? `**From:** ${email}` : "",
  ]
    .filter(Boolean)
    .join("\n")

  const linear = await fetch("https://api.linear.app/graphql", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: auth,
    },
    body: JSON.stringify({
      query: `mutation IssueCreate($input: IssueCreateInput!) {
        issueCreate(input: $input) {
          success
          issue { identifier url }
        }
      }`,
      variables: {
        input: {
          teamId: TEAM_ID,
          title,
          description: markdown,
          ...(LABEL_ID ? { labelIds: [LABEL_ID] } : {}),
        },
      },
    }),
  })
  const data = await linear.json().catch(() => ({}))
  if (!linear.ok || data.errors || !data?.data?.issueCreate?.success) {
    return json(502, { error: "Could not send." })
  }
  return json(200, { ok: true, id: data.data.issueCreate.issue.identifier })
}

export default async function handler(request) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204 })
  if (request.method !== "POST") return json(405, { error: "POST only" })
  return POST(request)
}
