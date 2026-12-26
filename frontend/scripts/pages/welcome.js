// Until the first scan is done

import { count } from "../format.js"
import { bar, escape } from "../html.js"
import { state } from "../state.js"

export function welcome() {
  const { scan } = state
  const text = scan.running ? `${scan.done.toLocaleString("en")} of ${count(scan.total, "file")}` : scan.error
  return `<div class="welcome"><h1>${scan.running || !scan.error ? "Reading your library" : "Scan failed"}</h1>
    ${scan.running ? bar(scan.done / (scan.total || 1)) : ""}<p class="muted">${escape(text || "")}</p></div>`
}
