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
  <div class="intro"><h1>Get to know your media library</h1><p>This is the app with demo data. Click around.</p></div>`)

// The names are grey, and what to change stands out
const colored = compose.replace(/^( *-?)([ \w]+:)(?= |$)/gm, "$1<i>$2</i>").replace("/path/to/your/media", "<b>$&</b>")

const code = (name, text, html = text) => `<div class="code"><div><span>${name}</span>
  <button data-copy="${text.replaceAll('"', "&quot;")}"><svg><use href="#copy"/></svg> <span>Copy</span></button></div><pre>${html}</pre></div>`

document.querySelector("#install").onclick = () => {
  dialog.innerHTML = `
    <div class="top"><h2>Install with Docker</h2>
      <button class="close" data-close aria-label="Close"><svg><use href="#x"/></svg></button></div>
    <p>Save this file, with the path to your movies and shows:</p>
    ${code("compose.yaml", compose, colored)}
    <p>Start it in the same folder, then open port 8080:</p>
    ${code("Terminal", "docker compose up -d")}`
  dialog.showModal()
  dialog.focus()
  for (const button of dialog.querySelectorAll("[data-copy]")) button.onclick = async () => {
    await navigator.clipboard.writeText(button.dataset.copy)
    button.querySelector("span").textContent = "Copied"
  }
}
