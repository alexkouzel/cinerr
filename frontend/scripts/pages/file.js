// One movie or episode, in a dialog

import { by, sum } from "../files.js"
import { size, time } from "../format.js"
import { $, bar, escape, icon } from "../html.js"

const ROWS = 5

export function open(file) {
  const part = (name, bytes, details) => `<div class="part"><b>${name}</b><span>${bytes ? size(bytes) : ""}</span>
    ${bar(bytes / file.size)}<small>${escape(details)}</small></div>`
  const audio = by(file.tracks, "language").map(([language, tracks]) => part(`${language} audio`, sum(tracks, "size"),
    by(tracks, "text").map(([text, same]) => same.length > 1 ? `${same.length} × ${text}` : text).join(", ")))
  const more = audio.length > ROWS + 1 ? audio.splice(ROWS) : []
  const rate = file.length ? `${(file.video * 8 / file.length / 1e6).toFixed(1)} Mb/s` : ""
  const place = file.episode === null ? "" : file.season ? `Season ${file.season}, ${file.name.toLowerCase()}` : `Special ${file.episode}`

  $("dialog").innerHTML = `
    <div class="top"><h2>${escape(file.title)}</h2><button class="close" data-close aria-label="Close">${icon("x")}</button>
      ${place && `<p>${place}</p>`}<p class="muted">${time(file.length)}, ${size(file.size)}</p></div>
    ${part("Video", file.video, [file.resolution, file.format, file.hdr === "SDR" ? "" : file.hdr, rate].filter(Boolean).join(", "))}
    ${audio.join("")}
    ${more.length ? `<details><summary class="more">Show ${more.length} more</summary>${more.join("")}</details>` : ""}
    <dl class="facts"><dt>Subtitles</dt><dd>${file.subtitles.join(", ")}</dd><dt>File</dt><dd>${escape(file.path)}</dd></dl>`
  $("dialog").showModal()
  $("dialog").focus()
}
