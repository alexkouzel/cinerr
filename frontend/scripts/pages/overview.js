import { by, common, sum } from "../files.js"
import { capital, count, size } from "../format.js"
import { bar, escape, icon } from "../html.js"
import { state, TIPS } from "../state.js"

const ROWS = 5

// A list with bars. The button at the end shows the rest, here or in the library
function card(name, rows, more = `data-more="${name}"`) {
  if (!rows.length) return ""
  const last = (row) => ["Unknown", "None"].includes(row.name)
  rows.sort((a, b) => last(a) - last(b) || b.share - a.share)
  const open = state.open.includes(name)
  const hidden = rows.length > ROWS + 1 ? rows.length - ROWS : 0 // never "1 more"
  return `<div class="panel"><h3>${name}</h3>
    ${rows.slice(0, open || !hidden ? rows.length : ROWS).map(({ name, text, share, data }) =>
      `<button class="part" ${data}><b>${escape(name)}</b><span>${text}</span>${bar(share)}${icon("right")}</button>`).join("")}
    ${hidden && more ? `<button class="more" ${more}>${open ? "Show less" : `Show ${hidden} more`}</button>` : ""}</div>`
}

function number(text, name) {
  const [value, unit = ""] = text.split(" ")
  return `<div><b>${value}<small> ${unit}</small></b><span class="muted">${name}</span></div>`
}

// How much of the files is video, and how much is audio
function split(all, video, audio) {
  const parts = [["Video", video], ["Audio", audio], ["Other", all - video - audio]].filter(([, bytes]) => bytes > all / 200)
  return `<div class="split">${parts.map(([name, bytes]) => `<i class="${name}" style="flex: ${bytes / all}"></i>`).join("")}</div>
    <div class="names">${parts.map(([name, bytes]) => `<span><i class="${name}"></i>${name} <b>${size(bytes)}</b></span>`).join("")}</div>`
}

export function overview() {
  const { files } = state
  const all = sum(files, "size")
  const only = (key, value) => `data-only="${key}" data-value="${escape(value)}"`

  const filesAnd = (n, text) => `${count(n, "file")}, ${text}`

  const sizes = (key) => by(files, key).map(([value, list]) => {
    const bytes = sum(list, "size")
    return { name: capital(value), text: filesAnd(list.length, size(bytes)), share: bytes / all, data: only(key, value) }
  })

  const groups = by(files, "id").map(([id, list]) =>
    ({ name: list[0].title, list, size: sum(list, "size"), length: sum(list, "length"), data: `data-title="${escape(id)}"` }))
  const titles = groups.map((g) => ({ ...g, text: size(g.size), share: g.size / all }))
  const hourly = groups.filter((g) => g.length > 900).map((g) => ({ ...g, rate: g.size / g.length * 3600 })) // no short clips
  const most = Math.max(...hourly.map((g) => g.rate))
  const dense = hourly.map((g) => ({ ...g, text: `${size(g.rate)} per hour`, share: g.rate / most }))
  const mixed = groups.filter((g) => new Set(g.list.map((f) => f.resolution)).size > 1).map((g) => {
    const [usual] = common(g.list.map((f) => f.resolution))
    const n = g.list.filter((f) => f.resolution === usual).length
    return { ...g, text: `${n} of ${g.list.length} in ${usual}`, share: n / g.list.length }
  })

  // Only the tracks, not the whole files
  const tracks = files.flatMap((f) => f.tracks)
  const audio = (key, filter) => by(tracks, key).map(([value, list]) => {
    const bytes = sum(list, "size")
    const n = files.filter((f) => f[filter].includes(value)).length
    return {
      name: value, text: filesAnd(n, bytes ? size(bytes) : "unknown size"),
      share: bytes / sum(tracks, "size") || 0, data: only(filter, value),
    }
  })

  // They take almost no space, so this counts the files
  const subtitles = common(files.flatMap((f) => f.subtitles)).map((value) => {
    const n = files.filter((f) => f.subtitles.includes(value)).length
    return { name: value, text: count(n, "file"), share: n / files.length, data: only("subtitles", value) }
  })

  const tips = Object.entries(TIPS).map(([key, tip]) => ({ key, tip, bytes: sum(files, key) }))
    .filter((t) => t.bytes).sort((a, b) => b.bytes - a.bytes).map(({ key, tip, bytes }) => `<button data-tip="${key}">
      ${icon(tip.icon)}<span>${tip.text(files.filter((f) => f[key]).length)}<small>${tip.details}</small></span>
      <b>${tip.exact ? "" : "≈ "}${size(bytes)}</b>${icon("right")}</button>`).join("")

  return `
    <div class="numbers">
      ${number(size(all), "on disk")}
      ${number(files.length.toLocaleString("en"), "files")}
      ${number(`${Math.round(sum(files, "length") / 3600).toLocaleString("en")} h`, "to watch")}
    </div>
    ${split(all, sum(files, "video"), sum(tracks, "size"))}
    ${tips && `<h2>Save space</h2><div class="panel tips">${tips}</div>`}
    <h2>What takes space</h2>
    <div class="cards">
      ${card("Folder", sizes("folder"))}${card("Largest", titles, "data-all")}${card("Largest for their length", dense, "")}
    </div>
    <h2>Video</h2>
    <div class="cards">
      ${card("Resolution", sizes("resolution"))}${card("Format", sizes("format"))}
      ${files.some((f) => f.hdr !== "SDR") ? card("HDR", sizes("hdr")) : ""}${card("Mixed resolutions", mixed)}
    </div>
    <h2>Audio and subtitles</h2>
    <div class="cards">
      ${card("Audio language", audio("language", "audio"))}${card("Audio format", audio("format", "sound"))}
      ${card("Subtitles", subtitles)}
    </div>`
}
