// Loads the files, and again after every scan

import { findCopies, read } from "./files.js"
import { ago, progress } from "./format.js"
import { $ } from "./html.js"
import { state } from "./state.js"

let timer

export async function update(draw) {
  clearTimeout(timer)
  try {
    const scan = await (await fetch("api/scan")).json()
    const changed = scan.scanned !== state.scan.scanned
    if (changed) state.files = findCopies((await (await fetch("api/library")).json()).files.map(read))
    state.scan = scan // only now, to try again if loading the files failed
    if (changed || !state.files.length) draw()
    $("#status").innerHTML = !state.files.length ? "" // the page shows it
      : scan.running ? progress(scan)
      : scan.error ? "Scan failed" : `<span class="ago">Scanned ${ago(Date.now() / 1000 - scan.scanned)}</span>`
    $("#status").title = scan.error
  } catch {
    $("#status").textContent = "No connection"
  }
  $("#start").disabled = state.scan.running
  timer = setTimeout(() => update(draw), state.scan.running ? 1000 : 60000)
}

export async function start(draw) {
  $("#start").disabled = true
  await fetch("api/scan", { method: "POST" }).catch(() => {}) // update() shows it
  update(draw)
}
