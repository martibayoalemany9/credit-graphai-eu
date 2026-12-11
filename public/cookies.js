(function () {
  if (document.querySelector('script[src="/graphai-consent.js"]')) return
  const s = document.createElement("script")
  s.src = "/graphai-consent.js"
  document.head.appendChild(s)
})()
