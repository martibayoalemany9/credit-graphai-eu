(function () {
  document.getElementById("feature-request")?.addEventListener("submit", async (e) => {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.target))
    data.page = location.href
    const res = await fetch("/api/feature-request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    alert(res.ok ? "Thanks — we got it." : "Could not send. Try again.")
    if (res.ok) document.getElementById("feature-request-dialog")?.close()
  })
  document.querySelectorAll("[data-open-dialog]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-open-dialog")
      document.getElementById(id)?.showModal()
      if (
        id === "problem-report-dialog" &&
        !document.querySelector('script[src="https://app.formcrafts.com/embed.js"]')
      ) {
        const s = document.createElement("script")
        s.src = "https://app.formcrafts.com/embed.js"
        if (document.body) document.body.appendChild(s)
      }
    })
  })
  document.addEventListener("click", (e) => {
    document.querySelectorAll("dialog[open]").forEach((d) => {
      if (e.target === d) d.close()
    })
  })
})()
