(function () {
  const KEY = "graphai-cookie-consent"
  const HS = "https://js-eu1.hs-scripts.com/148977279.js"
  const SENTRY = "https://js-de.sentry-cdn.com/96d8c2f3ad1005a7cb8445c6a52e514c.min.js"

  function loadHubSpot() {
    if (document.getElementById("hs-script-loader")) return
    window._hsq = window._hsq || []
    window._hsp = window._hsp || []
    const s = document.createElement("script")
    s.type = "text/javascript"
    s.id = "hs-script-loader"
    s.async = true
    s.defer = true
    s.src = HS
    if (document.body) document.body.appendChild(s)
  }

  function loadSentry() {
    if (document.querySelector("script[data-graphai-sentry]")) return
    const s = document.createElement("script")
    s.src = SENTRY
    s.crossOrigin = "anonymous"
    s.dataset.graphaiSentry = "1"
    s.async = true
    document.head.appendChild(s)
  }

  function loadLogs() {
    if (document.querySelector("script[data-graphai-logs]")) return
    const s = document.createElement("script")
    s.src = "/graphai-logs.js"
    s.dataset.app = "credit-ratings.graphai.eu"
    s.dataset.graphaiLogs = "1"
    s.async = true
    document.head.appendChild(s)
  }

  function apply(choice) {
    try {
      localStorage.setItem(KEY, choice)
    } catch {
      /* ignore */
    }
    const banner = document.getElementById("graphaiCookieBanner")
    try {
      if (banner) banner.remove()
    } catch {
      /* already gone */
    }
    if (choice === "accept") {
      loadHubSpot()
      loadSentry()
      loadLogs()
    }
  }

  function show() {
    if (document.getElementById("graphaiCookieBanner") || !document.body) return
    const wrap = document.createElement("div")
    wrap.id = "graphaiCookieBanner"
    wrap.className = "cookie-banner"
    wrap.setAttribute("role", "dialog")
    wrap.setAttribute("aria-label", "Cookie consent")
    wrap.innerHTML =
      "<p><strong>Cookies</strong> — Graphai uses HubSpot and Sentry only if you accept. Necessary cookies stay on.</p>" +
      '<div class="cookie-actions">' +
      '<button type="button" class="cookie-accept" id="graphaiCookieAccept">Accept</button>' +
      '<button type="button" class="cookie-reject" id="graphaiCookieReject">Reject</button>' +
      "</div>"
    document.body.appendChild(wrap)
    document.getElementById("graphaiCookieAccept").onclick = () => apply("accept")
    document.getElementById("graphaiCookieReject").onclick = () => apply("reject")
  }

  function start() {
    let choice = ""
    try {
      choice = localStorage.getItem(KEY) || ""
    } catch {
      choice = ""
    }
    if (choice === "accept") apply("accept")
    else if (choice !== "reject") show()
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start)
  else start()
})()
