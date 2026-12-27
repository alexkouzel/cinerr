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
    $("#status").textContent = !state.files.length ? "" // the page shows it
      : !scan.running ? `Scanned ${ago(Date.now() / 1000 - scan.scanned)}`
      : scan.left === undefined ? "Scanning" : progress(scan) // most are over in a second
    $("#toast").textContent = scan.error && state.files.length ? `Scan failed: ${scan.error}` : ""
  } catch {
    $("#toast").textContent = "No connection"
  }
  $("#start").disabled = state.scan.running
  timer = setTimeout(() => update(draw), state.scan.running ? 1000 : 60000)
}

export async function start(draw) {
  clearTimeout(timer)
  $("#start").disabled = true
  if (state.files.length) $("#status").textContent = "Scanning"
  $("#toast").textContent = "" // to show the same error again
  await fetch("api/scan", { method: "POST" }).catch(() => {}) // update() shows it
  timer = setTimeout(() => update(draw), 1000) // or a quick scan would only flash
}
