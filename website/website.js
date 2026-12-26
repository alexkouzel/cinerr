// Turns the app into its own website: an introduction and how to install it

const compose = `services:
  cinerr:
    image: alexkouzel/cinerr
    ports:
      - "8080:8080"
    volumes:
      - /path/to/your/media:/media:ro
      - cinerr:/data
    restart: unless-stopped

volumes:
  cinerr:`

const dialog = document.querySelector("dialog")

document.querySelector("#start").insertAdjacentHTML("afterend", `
  <a href="https://github.com/alexkouzel/cinerr" target="_blank">GitHub</a>
  <button class="primary" id="install">Install</button>`)

document.querySelector("main").insertAdjacentHTML("beforebegin", `
  <div class="intro"><h1>See what fills up your media library</h1><p>This is the app with demo data. Click around.</p></div>`)

document.querySelector("#install").onclick = () => {
  dialog.innerHTML = `
    <div class="top"><h2>Install</h2>
      <button class="close" data-close aria-label="Close"><svg><use href="#x"/></svg></button>
      <p class="muted">Set the path to your media, then open port 8080.</p></div>
    <pre>${compose.replace("/path/to/your/media", "<b>$&</b>")}</pre>
    <button class="primary" id="copy">Copy</button>`
  dialog.showModal()
  dialog.focus()
  document.querySelector("#copy").onclick = async ({ target }) => {
    await navigator.clipboard.writeText(compose)
    target.textContent = "Copied"
  }
}
