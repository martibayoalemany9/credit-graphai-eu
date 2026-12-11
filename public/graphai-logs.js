/* Graphai OÜ — send console + window errors to Sentry and ClickHouse. */
(function () {
  if (window.__graphaiLogs) return
  window.__graphaiLogs = true
  var script = document.currentScript
  var app = (script && script.getAttribute("data-app")) || location.hostname
  var endpoint = (script && script.getAttribute("data-endpoint")) || "https://check-wireguard.graphai.eu/api/logs"
  var queue = []
  var timer = null
  var orig = {
    error: console.error.bind(console),
    warn: console.warn.bind(console),
    info: console.info.bind(console),
    log: console.log.bind(console),
    debug: console.debug ? console.debug.bind(console) : console.log.bind(console),
  }

  function serialize(args) {
    return Array.prototype.map.call(args, function (a) {
      if (a == null) return String(a)
      if (a instanceof Error) return a.name + ": " + a.message
      if (typeof a === "string") return a
      try { return JSON.stringify(a) } catch (e) { return String(a) }
    }).join(" ")
  }

  function toSentry(level, args, message) {
    var S = window.Sentry
    if (!S) return
    try {
      var err = null
      for (var i = 0; i < args.length; i++) if (args[i] instanceof Error) { err = args[i]; break }
      if ((level === "error" || level === "fatal") && err && S.captureException) {
        S.captureException(err)
        return
      }
      if (S.logger && typeof S.logger[level] === "function") {
        S.logger[level](String(message).slice(0, 2000))
        return
      }
      if (S.captureMessage) S.captureMessage(String(message).slice(0, 2000), level === "warn" ? "warning" : "error")
    } catch (e) { /* never break the app */ }
  }

  function flush() {
    if (!queue.length) return
    var batch = queue.splice(0, 40)
    var payload = JSON.stringify({ app: app, logs: batch })
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(endpoint, new Blob([payload], { type: "application/json" }))
        return
      }
    } catch (e) { /* fall through */ }
    try {
      fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: payload,
        keepalive: true,
        mode: "cors",
      }).catch(function () {})
    } catch (e) { /* ignore */ }
  }

  function push(level, args, extra) {
    var message = serialize(args).slice(0, 4000)
    if (message.indexOf("/api/logs") !== -1) return
    var row = {
      ts: new Date().toISOString(),
      level: level,
      message: message,
      href: location.href,
      user_agent: navigator.userAgent,
      filename: extra && extra.filename || "",
      lineno: extra && extra.lineno || 0,
      extra: extra || {},
    }
    queue.push(row)
    toSentry(level, args, message)
    if (queue.length >= 15) flush()
    else {
      clearTimeout(timer)
      timer = setTimeout(flush, 1200)
    }
  }

  function wrap(level, fn) {
    return function () {
      try { push(level, arguments) } catch (e) {}
      return fn.apply(console, arguments)
    }
  }

  console.error = wrap("error", orig.error)
  console.warn = wrap("warn", orig.warn)
  console.info = wrap("info", orig.info)
  console.log = wrap("info", orig.log)

  window.addEventListener("error", function (e) {
    push("error", [e.message || "window.error"], { filename: e.filename || "", lineno: e.lineno || 0 })
  })
  window.addEventListener("unhandledrejection", function (e) {
    var reason = e.reason
    push("error", [reason instanceof Error ? reason : String(reason || "unhandledrejection")])
  })
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") flush()
  })
  window.addEventListener("pagehide", flush)
})()
