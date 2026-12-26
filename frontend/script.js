import { ago, by, common, read, size, sum, time } from "./library.js"

const $ = (selector) => document.querySelector(selector)
const escape = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`)
const icon = (name) => `<svg><use href="#${name}"/></svg>`
const count = (n, word) => `${n.toLocaleString("en")} ${word}${n === 1 ? "" : "s"}`
const capital = (text) => text[0].toUpperCase() + text.slice(1)

const FILTERS = { resolution: "Resolution", format: "Format", audio: "Audio", subtitles: "Subtitles" }
const TIPS = {
  hevc: { icon: "film", name: "AVC to HEVC", text: (n) => `Convert ${count(n, "AVC video")} to HEVC` },
  extra: { icon: "layers", name: "Extra audio tracks", text: (n) => `Remove extra audio tracks from ${count(n, "file")}` },
  opus: { icon: "audio", name: "Large audio", text: (n) => `Convert DTS and lossless audio in ${count(n, "file")} to Opus` },
}

const noFilters = () => ({ folder: "", search: "", tip: "", filters: {} })
const state = { ...noFilters(), season: null, sort: "size", episodes: "name", menu: false }
let files = []
let scan = {}

/* Overview */

const bar = (part) => `<i style="--share: ${part * 100}%"></i>`

function overview() {
  const all = sum(files, "size")
  const part = (name, bytes, data) => `<button class="part" ${data}>${escape(name)}<span>${size(bytes)}</span>${bar(bytes / all)}</button>`
  const card = (name, parts) => `<div class="panel"><h3>${name}</h3>
    ${parts.sort((a, b) => b[1] - a[1]).slice(0, 4).map((p) => part(...p)).join("")}</div>`
  const values = (key) => common(files.flatMap((f) => f[key])).map((value) =>
    [capital(value), sum(files.filter((f) => [f[key]].flat().includes(value)), "size"), `data-only="${key}" data-value="${escape(value)}"`])
  const titles = by(files, "id").map(([id, list]) => [list[0].title, sum(list, "size"), `data-title="${escape(id)}"`])

  const tips = Object.entries(TIPS).map(([key, tip]) => {
    const found = files.filter((f) => f[key] > 0)
    return found.length ? `<button data-tip="${key}">${icon(tip.icon)}<span>${tip.text(found.length)}</span>
      <b>≈ ${size(sum(found, key))}</b>${icon("right")}</button>` : ""
  }).join("")

  return `
    <div class="numbers">
      <div><b>${size(all)}</b><span class="muted">on disk</span></div>
      <div><b>${files.length.toLocaleString("en")}</b><span class="muted">files</span></div>
      <div><b>${Math.round(sum(files, "length") / 3600).toLocaleString("en")} h</b><span class="muted">to watch</span></div>
    </div>
    ${tips && `<h2>Save space</h2><div class="panel tips">${tips}</div>`}
    <h2>What takes space</h2>
    <div class="cards">
      ${card("Folder", values("folder"))}${card("Resolution", values("resolution"))}${card("Video format", values("format"))}
      ${card("Largest", titles)}${card("Audio", values("audio"))}${card("Subtitles", values("subtitles"))}
    </div>`
}

/* Library */

const matches = (file) => (!state.tip || file[state.tip] > 0)
  && Object.entries(state.filters).every(([key, value]) => !value || [file[key]].flat().includes(value))

// A row is a file, or several files of one title
const row = (symbol, name, list, data, note = "") => ({ symbol, name, list, data, note, size: sum(list, state.tip || "size") })

function table(rows, sort) {
  if (!rows.length) return `<div class="panel empty">Nothing found</div>`
  const head = (key, text) => `<button data-sort="${key}" class="${state[sort] === key ? "current" : ""}">${text}</button>`
  const more = (values, n) => `${values.slice(0, n).join(", ")}${values.length > n ? ` +${values.length - n}` : ""}`
  const most = (list, key, n) => escape(more(common(list.flatMap((f) => f[key])), n))
  const largest = Math.max(...rows.map((r) => r.size))
  rows.sort((a, b) => state[sort] === "size" ? b.size - a.size : a.name.localeCompare(b.name, "en", { numeric: true }))
  return `<div class="panel table">
    <div class="row head">${head("name", "Name")}<span>Video</span><span>Audio</span><span>Subtitles</span>
      ${head("size", state.tip ? "Could save" : "Size")}</div>
    ${rows.map(({ symbol, name, note, list, data, size: bytes }) => `<button class="row" ${data}>
      <span class="name">${icon(symbol)}<b>${escape(name)}</b><span class="muted">${note}</span></span>
      <span class="tags">
        <span class="tag">${most(list, "resolution", 1)}</span><span class="tag">${most(list, "format", 1)}</span></span>
      <span class="muted">${most(list, "audio", 2)}</span>
      <span class="muted">${most(list, "subtitles", 2)}</span>
      <span class="size">${bar(bytes / largest)}<b>${size(bytes)}</b></span></button>`).join("")}</div>`
}

function tabs(key, list) {
  const tab = ([value, name]) => `<button data-tab="${key}" data-value="${escape(value ?? "")}"
    class="${state[key] === value ? "current" : ""}">${escape(name)}</button>`
  return `<div class="tabs">${list.map(tab).join("")}</div>`
}

function chosen() {
  const chips = Object.entries(state.filters).filter(([, value]) => value)
    .map(([key, value]) => [key, ["audio", "subtitles"].includes(key) ? `${FILTERS[key]}: ${value}` : value])
  if (state.tip) chips.unshift(["tip", TIPS[state.tip].name])
  return chips.length ? `<div class="chosen">${chips.map(([key, text]) =>
    `<button data-remove="${key}">${escape(text)} ${icon("x")}</button>`).join("")}</div>` : ""
}

function menu() {
  const options = (key) => common(files.flatMap((f) => f[key])).map((value) =>
    `<option${state.filters[key] === value ? " selected" : ""}>${escape(value)}</option>`).join("")
  return `<div class="menu">${Object.entries(FILTERS).map(([key, name]) =>
    `<label>${name}<select name="${key}"><option value="">Any</option>${options(key)}</select></label>`).join("")}</div>`
}

function library() {
  const folders = [...new Set(files.map((f) => f.folder))].sort()
  const found = files.filter((f) => (!state.folder || f.folder === state.folder)
    && f.title.toLowerCase().includes(state.search.toLowerCase()) && matches(f))
  const rows = by(found, "id").map(([id, list]) => {
    const [first] = list
    const show = first.episode !== null
    return show || list.length > 1
      ? row(show ? "tv" : "film", first.title, list, `data-title="${escape(id)}"`, count(list.length, show ? "episode" : "file"))
      : row("film", first.title, list, `data-file="${escape(first.path)}"`)
  })
  const total = state.tip ? `≈ ${size(sum(found, state.tip))} could be saved` : size(sum(found, "size"))

  return `
    <div class="title"><h1>Library</h1><p class="muted">${count(rows.length, "title")}, ${total}</p></div>
    <div class="tools">
      ${tabs("folder", [["", "All"], ...folders.map((f) => [f, capital(f)])])}
      <div class="search">${icon("search")}
        <input type="search" name="search" placeholder="Search" aria-label="Search" value="${escape(state.search)}"></div>
      <button data-menu>${icon("filter")} Filter</button>
      ${state.menu ? menu() : ""}
    </div>
    ${chosen()}${table(rows, "sort")}`
}

/* One show, or a movie with several files */

function title(id) {
  const all = files.filter((f) => f.id === id)
  if (!all.length) return library()
  const found = all.filter(matches)
  const seasons = [...new Set(found.map((f) => f.season))].sort((a, b) => (a || 999) - (b || 999)) // specials last
  if (!seasons.includes(state.season)) state.season = seasons[0] ?? null
  const rows = found.filter((f) => f.season === state.season).map((f) => row("play", f.name, [f], `data-file="${escape(f.path)}"`))
  const names = seasons.map((s) => [s, s ? `Season ${s}` : s === 0 ? "Specials" : "Other"])
  return `
    <a class="back" href="#library">${icon("left")} Library</a>
    <div class="title"><h1>${escape(all[0].title)}</h1>
      <p class="muted">${count(found.length, all[0].episode === null ? "file" : "episode")}, ${size(sum(found, "size"))}</p></div>
    ${seasons.length > 1 ? `<div class="tools">${tabs("season", names)}</div>` : ""}
    ${chosen()}${table(rows, "episodes")}`
}

/* One file */

function open(file) {
  const part = (name, bytes, details) => `<div class="part"><b>${name}</b><span>${bytes ? size(bytes) : ""}</span>
    ${bar(bytes / file.size)}<small>${escape(details)}</small></div>`
  const audio = by(file.tracks, "language").map(([language, tracks]) => part(`${language} audio`, sum(tracks, "size"),
    by(tracks, "text").map(([text, same]) => same.length > 1 ? `${same.length} × ${text}` : text).join(", ")))
  const rate = file.length ? `${(file.video * 8 / file.length / 1e6).toFixed(1)} Mb/s` : ""
  const place = file.episode === null ? "" : file.season ? `, season ${file.season}, ${file.name.toLowerCase()}` : `, special ${file.episode}`

  $("dialog").innerHTML = `
    <div class="top"><h2>${escape(file.title + place)}</h2><button class="close" data-close aria-label="Close">${icon("x")}</button>
      <p class="muted">${time(file.length)}, ${size(file.size)}</p></div>
    ${part("Video", file.video, [file.resolution, file.format, file.hdr, rate].filter(Boolean).join(", "))}
    ${audio.join("")}
    <dl class="facts"><dt>Subtitles</dt><dd>${file.subtitles.join(", ")}</dd><dt>File</dt><dd>${escape(file.path)}</dd></dl>`
  $("dialog").showModal()
  $("dialog").focus()
}

/* The first scan */

function welcome() {
  const text = scan.running ? `${scan.done.toLocaleString("en")} of ${count(scan.total, "file")}` : scan.error
  return `<div class="welcome"><h1>${scan.running || !scan.error ? "Reading your library" : "Scan failed"}</h1>
    ${scan.running ? bar(scan.done / (scan.total || 1)) : ""}<p class="muted">${escape(text || "")}</p></div>`
}

/* All pages */

function draw() {
  const [page, id] = location.hash.slice(1).split(/\/(.*)/)
  const focused = document.activeElement.name
  $("main").innerHTML = !files.length ? welcome()
    : page === "title" ? title(decodeURIComponent(id)) : page === "library" ? library() : overview()
  document.body.dataset.page = page || "overview"
  for (const link of document.querySelectorAll("nav a")) {
    link.classList.toggle("current", link.hash === (["library", "title"].includes(page) ? "#library" : "#overview"))
  }
  if (focused) $(`[name="${focused}"]`)?.focus()
}

function go(page) {
  state.menu = false
  location.hash = page
}

window.onhashchange = () => {
  $("dialog").close()
  state.season = null
  draw()
  scrollTo(0, 0)
}

// The menu is a fresh start, going back is not
for (const link of document.querySelectorAll("nav a")) link.onclick = () => {
  Object.assign(state, noFilters(), { menu: false })
  draw()
}

$("main").onclick = (event) => {
  const { only, value, tip, title, file, tab, sort, remove, menu } = event.target.closest("button")?.dataset ?? {}
  if (file) return open(files.find((f) => f.path === file))
  if (title) return go(`title/${encodeURIComponent(title)}`)
  if (tip || only) {
    Object.assign(state, noFilters(), only === "folder" ? { folder: value } : { tip: tip ?? "", filters: only ? { [only]: value } : {} })
    return go("library")
  }
  if (tab === "folder") state.folder = value
  if (tab === "season") state.season = value === "" ? null : Number(value)
  if (sort) state[location.hash.startsWith("#title") ? "episodes" : "sort"] = sort
  if (remove === "tip") state.tip = ""
  else if (remove) state.filters[remove] = ""
  if (menu !== undefined) state.menu = !state.menu
  else if (state.menu && !event.target.closest(".menu")) state.menu = false
  else if (!tab && !sort && !remove) return
  draw()
}

$("main").oninput = ({ target }) => {
  if (target.name === "search") {
    const cursor = target.selectionStart
    state.search = target.value
    draw()
    $("[name=search]").setSelectionRange(cursor, cursor)
  } else {
    state.filters[target.name] = target.value
    draw()
  }
}

$("dialog").onclick = (event) => {
  if (event.target === $("dialog") || event.target.closest("[data-close]")) $("dialog").close()
}

/* Scan */

let timer

async function update() {
  clearTimeout(timer)
  try {
    const before = scan
    scan = await (await fetch("api/scan")).json()
    if (scan.scanned !== before.scanned) {
      files = (await (await fetch("api/library")).json()).files.map(read)
      draw()
    } else if (!files.length) draw()
    $("#status").textContent = scan.running ? `${scan.done.toLocaleString("en")} of ${count(scan.total, "file")}`
      : scan.error ? "Scan failed" : `Scanned ${ago(Date.now() / 1000 - scan.scanned)}`
    $("#status").title = scan.error
  } catch {
    $("#status").textContent = "No connection"
  }
  $("#start").disabled = scan.running
  timer = setTimeout(update, scan.running ? 1000 : 60000)
}

$("#start").onclick = async () => {
  await fetch("api/scan", { method: "POST" })
  update()
}

update()
