import { by, common, sum } from "../files.js"
import { capital, count, size } from "../format.js"
import { bar, escape, icon } from "../html.js"
import { state, TIPS } from "../state.js"

const ROWS = 5

// A list with bars. The button at the end shows the rest, here or in the library
function card(name, rows, more = `data-more="${name}"`) {
  const last = (row) => ["Unknown", "None"].includes(row.name)
  rows.sort((a, b) => last(a) - last(b) || b.share - a.share)
  const open = state.open.includes(name)
  const hidden = rows.length > ROWS + 1 ? rows.length - ROWS : 0 // never "1 more"
  return `<div class="panel"><h3>${name}</h3>
    ${rows.slice(0, open || !hidden ? rows.length : ROWS).map(({ name, text, share, data }) =>
      `<button class="part" ${data}><b>${escape(name)}</b><span>${text}</span>${bar(share)}${icon("right")}</button>`).join("")}
    ${hidden ? `<button class="more" ${more}>${open ? "Show less" : `Show ${hidden} more`}</button>` : ""}</div>`
}

function number(text, name) {
  const [value, unit = ""] = text.split(" ")
  return `<div><b>${value}<small> ${unit}</small></b><span class="muted">${name}</span></div>`
}

export function overview() {
  const { files } = state
  const all = sum(files, "size")
  const only = (key, value) => `data-only="${key}" data-value="${escape(value)}"`

  const sizes = (key) => by(files, key).map(([value, list]) =>
    ({ name: capital(value), text: size(sum(list, "size")), share: sum(list, "size") / all, data: only(key, value) }))

  const titles = by(files, "id").map(([id, list]) =>
    ({ name: list[0].title, text: size(sum(list, "size")), share: sum(list, "size") / all, data: `data-title="${escape(id)}"` }))

  // Only the tracks, not the whole files
  const tracks = files.flatMap((f) => f.tracks)
  const audio = (key, filter) => by(tracks, key).map(([value, list]) => {
    const bytes = sum(list, "size")
    return { name: value, text: bytes ? size(bytes) : "unknown size", share: bytes / sum(tracks, "size") || 0, data: only(filter, value) }
  })

  // They take almost no space, so this counts the files
  const subtitles = common(files.flatMap((f) => f.subtitles)).map((value) => {
    const n = files.filter((f) => f.subtitles.includes(value)).length
    return { name: value, text: count(n, "file"), share: n / files.length, data: only("subtitles", value) }
  })

  const tips = Object.entries(TIPS).map(([key, tip]) => {
    const found = files.filter((f) => f[key] > 0)
    return found.length ? `<button data-tip="${key}">${icon(tip.icon)}<span>${tip.text(found.length)}</span>
      <b>≈ ${size(sum(found, key))}</b>${icon("right")}</button>` : ""
  }).join("")

  return `
    <div class="numbers">
      ${number(size(all), "on disk")}
      ${number(files.length.toLocaleString("en"), "files")}
      ${number(`${Math.round(sum(files, "length") / 3600).toLocaleString("en")} h`, "to watch")}
    </div>
    ${tips && `<h2>Save space</h2><div class="panel tips">${tips}</div>`}
    <h2>What takes space</h2>
    <div class="cards">${card("Folder", sizes("folder"))}${card("Largest", titles, "data-all")}</div>
    <h2>Video</h2>
    <div class="cards">
      ${card("Resolution", sizes("resolution"))}${card("Format", sizes("format"))}
      ${files.some((f) => f.hdr !== "SDR") ? card("HDR", sizes("hdr")) : ""}
    </div>
    <h2>Audio and subtitles</h2>
    <div class="cards">
      ${card("Audio language", audio("language", "audio"))}${card("Audio format", audio("format", "sound"))}
      ${card("Subtitles", subtitles)}
    </div>`
}
