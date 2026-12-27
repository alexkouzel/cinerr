import { by, common, simple, sum } from "../files.js"
import { capital, count, size } from "../format.js"
import { escape, icon } from "../html.js"
import { FILTERS, matches, state, TIPS } from "../state.js"
import { chosen, row, table, tabs } from "../table.js"

export function library() {
  const { files } = state
  const folders = [...new Set(files.map((f) => f.folder))].sort()
  const found = files.filter((f) => (!state.folder || f.folder === state.folder)
    && simple(f.title).includes(simple(state.search)) && matches(f))
  const rows = by(found, "id").map(([id, list]) => {
    const [first] = list
    const show = list.some((f) => f.episode !== null)
    return show || list.length > 1
      ? row(show ? "tv" : "film", first.title, list, `data-title="${escape(id)}"`, count(list.length, show ? "episode" : "file"))
      : row("film", first.title, list, `data-file="${escape(first.path)}"`)
  })
  const total = state.tip ? `${TIPS[state.tip].exact ? "" : "≈ "}${size(sum(found, state.tip))} could be saved` : size(sum(found, "size"))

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

function menu() {
  const options = (key) => common(state.files.flatMap((f) => f[key])).map((value) =>
    `<option${state.filters[key] === value ? " selected" : ""}>${escape(value)}</option>`).join("")
  return `<div class="menu">${Object.entries(FILTERS).map(([key, name]) =>
    `<label>${name}<select name="${key}"><option value="">Any</option>${options(key)}</select></label>`).join("")}</div>`
}
