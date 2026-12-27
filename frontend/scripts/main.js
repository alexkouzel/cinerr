// Shows the page in the address, and reacts to clicks

import { hideNames } from "./charts.js"
import { $ } from "./html.js"
import * as layout from "./layout.js"
import { open } from "./pages/file.js"
import { library } from "./pages/library.js"
import { overview } from "./pages/overview.js"
import { title } from "./pages/title.js"
import { welcome } from "./pages/welcome.js"
import { start, update } from "./scan.js"
import { noFilters, state } from "./state.js"

function draw() {
  const [page, id] = location.hash.slice(1).split(/\/(.*)/)
  const focused = document.activeElement.name
  $("main").innerHTML = !state.files.length ? welcome()
    : page === "title" ? title(decodeURIComponent(id)) : page === "library" ? library() : overview()
  document.body.dataset.page = state.files.length ? page || "overview" : "welcome"
  for (const link of document.querySelectorAll("nav a")) {
    link.classList.toggle("current", link.hash === (["library", "title"].includes(page) ? "#library" : "#overview"))
  }
  const tab = $(".tabs .current")
  if (tab) tab.parentNode.scrollLeft = tab.offsetLeft - (tab.parentNode.clientWidth - tab.offsetWidth) / 2 // on phones
  hideNames()
  if (focused) $(`[name="${focused}"]`)?.focus()
}

let tops = {} // how far pages were scrolled, for going back

function go(page) {
  tops[location.hash] = scrollY
  delete tops[`#${page}`]
  state.menu = false
  location.hash = page
}

window.onhashchange = () => {
  $("dialog").close()
  state.season = null
  draw()
  scrollTo(0, tops[location.hash] ?? 0)
}

// The menu is a fresh start, going back is not
for (const link of document.querySelectorAll("nav a")) link.onclick = () => {
  tops = {}
  Object.assign(state, noFilters(), { menu: false, editing: false })
  draw()
}

$("main").onclick = (event) => {
  const { only, value, tip, title, file, tab, sort, remove, menu, more, edit, reset, hide, show } = event.target.closest("button")?.dataset ?? {}
  if (file) return open(state.files.find((f) => f.path === file))
  if (title) return go(`title/${encodeURIComponent(title)}`)
  if (tip || only) {
    Object.assign(state, noFilters(), only === "folder" ? { folder: value } : { tip: tip ?? "", filters: only ? { [only]: value } : {} })
    return go("library")
  }
  if (edit !== undefined) state.editing = !state.editing
  if (reset !== undefined) layout.reset()
  if (hide) layout.hide(hide)
  if (show) layout.show(show)
  if (more) state.open = state.open.includes(more) ? state.open.filter((name) => name !== more) : [...state.open, more]
  if (tab === "folder") state.folder = value
  if (tab === "season") state.season = value === "" ? null : Number(value)
  if (sort) state[location.hash.startsWith("#title") ? "episodes" : "sort"] = sort
  if (remove === "tip") state.tip = ""
  else if (remove) state.filters[remove] = ""
  if (menu !== undefined) state.menu = !state.menu
  else if (state.menu && !event.target.closest(".menu")) state.menu = false
  else if (![tab, sort, remove, more, edit, reset, hide, show].some((x) => x !== undefined)) return
  draw()
}

$("main").onpointerdown = ({ target }) => {
  if (target.closest("[data-drag]")) layout.drag(target.closest("[data-block]"))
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

$("#start").onclick = () => start(draw)

update(draw)
document.fonts.ready.then(hideNames)

let width = innerWidth
window.onresize = () => {
  if (innerWidth !== width) draw()
  width = innerWidth
}
