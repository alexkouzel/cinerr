import { columns, map, parts, plain, ranking, shares, split } from "../charts.js"
import { by, common, missing, sum } from "../files.js"
import { capital, count, size, time } from "../format.js"
import { escape, icon } from "../html.js"
import { arrange, layout } from "../layout.js"
import { state, TIPS } from "../state.js"

const TILES = 300 // in each folder
const WIDE = ["Save space", "Titles by size"]

export function overview() {
  const all = blocks()
  const names = arrange(Object.keys(all).filter((name) => all[name]), layout.order)
  const shown = names.filter((name) => !layout.hidden.includes(name))
  const block = (name) => `<div class="panel ${WIDE.includes(name) ? "wide" : ""}" data-block="${name}">
    <h3>${state.editing ? `<button data-drag aria-label="Move">${icon("grip")}</button>${name}
      <button data-hide="${name}" aria-label="Hide">${icon("x")}</button>` : name}</h3>${state.editing ? "" : all[name]}</div>`
  const hidden = names.filter((name) => layout.hidden.includes(name))
  return `${state.editing ? editing(hidden) : numbers()}
    <div class="blocks ${state.editing ? "editing" : ""}">${shown.map(block).join("")}</div>`
}

const editing = (hidden) => `<div class="heading"><div><h1>Edit overview</h1><p class="muted">Drag to move</p></div>
    <button data-reset>Reset</button><button data-edit class="main">Done</button></div>
  ${hidden.length ? `<h2>Hidden blocks</h2><div class="chosen">${hidden.map((name) =>
    `<button data-show="${name}">${name} ${icon("plus")}</button>`).join("")}</div>` : ""}`

function numbers() {
  const { files } = state
  const all = sum(files, "size"), video = sum(files, "video"), audio = sum(files.flatMap((f) => f.tracks), "size")
  const number = (text, name) => {
    const [value, unit = ""] = text.split(" ")
    return `<div><b>${value}<small> ${unit}</small></b><span class="muted">${name}</span></div>`
  }
  const kinds = [["Video", video], ["Audio", audio], ["Other", all - video - audio]].filter(([, bytes]) => bytes > all / 200)
  return `<div class="heading">
      <div class="numbers">${number(size(all), "on disk")}${number(files.length.toLocaleString("en"), "files")}
        ${number(`${Math.round(sum(files, "length") / 3600).toLocaleString("en")} h`, "to watch")}</div>
      <button data-edit>${icon("edit")} <span>Edit</span></button>
    </div>
    ${split(kinds.map(([, bytes]) => bytes / all))}
    <div class="names">${kinds.map(([name, bytes], n) => `<span><i class="color${n}"></i>${name} <b>${size(bytes)}</b></span>`).join("")}</div>`
}

function blocks() {
  const { files } = state
  const all = sum(files, "size")
  const only = (key, value) => `data-only="${key}" data-value="${escape(value)}"`
  const filesAnd = (n, text) => `${count(n, "file")}, ${text}`

  const sizes = (key) => by(files, key).map(([value, list]) => {
    const bytes = sum(list, "size")
    return { name: value, text: filesAnd(list.length, size(bytes)), share: bytes / all, data: only(key, value) }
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

  const subtitles = common(files.flatMap((f) => f.subtitles)).map((value) => {
    const n = files.filter((f) => f.subtitles.includes(value)).length
    return { name: value, text: filesAnd(n, `${Math.round(n / files.length * 100)}%`), share: n / files.length, data: only("subtitles", value) }
  })

  const titles = by(files, "id").map(([id, list]) => ({
    name: list[0].title, folder: list[0].folder, decade: list[0].decade, list,
    size: sum(list, "size"), length: sum(list, "length"), data: `data-title="${escape(id)}"`,
  }))
  const hourly = titles.filter((t) => t.length > 900).map((t) => { // no short clips
    const rate = t.size / t.length * 3600
    return { ...t, text: `${size(rate)}/h`, share: rate }
  })
  const mixed = titles.filter((t) => new Set(t.list.map((f) => f.resolution)).size > 1).map((t) => {
    const [usual] = common(t.list.map((f) => f.resolution))
    const n = t.list.filter((f) => f.resolution === usual).length
    return { ...t, text: `${n} of ${t.list.length} in ${usual}`, share: n / t.list.length }
  })

  const longest = titles.map((t) => {
    const length = sum(t.list.filter((f) => !f.copy), "length")
    return { ...t, text: time(length), share: length }
  })
  const gaps = missing(files).map((s) => ({
    name: s.title, share: s.count, data: `data-title="${escape(s.id)}"`,
    text: `S${s.season} ${s.gaps.length > 2 ? count(s.count, "episode") : s.gaps.join(", ")}`,
  }))

  return {
    "Save space": tips(files),
    "Titles by size": map(folders(titles, only)),
    "Released in": released(titles, only),
    "Resolution": parts("Resolution", sizes("resolution")),
    "Video format": parts("Video format", sizes("format")),
    "Audio language": tracks.length && parts("Audio language", audio("language", "audio")),
    "Audio format": tracks.length && parts("Audio format", audio("format", "sound")),
    "Subtitles": shares("Subtitles", subtitles),
    "HDR": files.some((f) => f.hdr !== "SDR") && parts("HDR", sizes("hdr")),
    "Size per hour": ranking(hourly),
    "Longest to watch": ranking(longest),
    "Missing episodes": plain("Missing episodes", gaps),
    "Mixed resolutions": plain("Mixed resolutions", mixed),
  }
}

function tips(files) {
  const found = Object.entries(TIPS).map(([key, tip]) => ({ key, tip, bytes: sum(files, key) })).filter((t) => t.bytes)
  return found.sort((a, b) => b.bytes - a.bytes).map(({ key, tip, bytes }) => `<button class="tip" data-tip="${key}">
    ${icon(tip.icon)}<span>${tip.text(files.filter((f) => f[key]).length)}<small>${tip.details}</small></span>
    <b>${tip.exact ? "" : "≈ "}${size(bytes)}</b>${icon("right")}</button>`).join("")
}

function folders(titles, only) {
  return by(titles, "folder").sort(([, a], [, b]) => sum(b, "size") - sum(a, "size")).map(([folder, list], color) => {
    const rest = list.sort((a, b) => b.size - a.size).slice(TILES)
    const others = { name: `${rest.length} more`, size: sum(rest, "size"), data: only("folder", folder) }
    return {
      name: capital(folder), color, size: sum(list, "size"), data: only("folder", folder),
      text: `${count(list.reduce((n, t) => n + t.list.length, 0), "file")}, ${size(sum(list, "size"))}`,
      titles: [...list.slice(0, TILES), others],
    }
  })
}

function released(titles, only) {
  const known = titles.filter((t) => t.decade !== "Unknown")
  const years = known.map((t) => parseInt(t.decade))
  const first = Math.min(...years), last = Math.max(...years)
  if (!(last > first)) return ""
  const rows = Array.from({ length: (last - first) / 10 + 1 }, (_, n) => {
    const decade = `${first + n * 10}s`
    return { name: decade.slice(2), count: known.filter((t) => t.decade === decade).length, data: only("decade", decade) }
  })
  const unknown = titles.length - known.length
  return columns(rows) + (unknown ? `<p class="note">${count(unknown, "title")} without a year</p>` : "")
}
