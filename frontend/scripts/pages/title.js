// One show, or a movie with several files

import { sum } from "../files.js"
import { count, size } from "../format.js"
import { escape, icon } from "../html.js"
import { matches, state } from "../state.js"
import { chosen, row, table, tabs } from "../table.js"
import { library } from "./library.js"

export function title(id) {
  const all = state.files.filter((f) => f.id === id)
  if (!all.length) return library()
  const found = all.filter(matches)
  const seasons = [...new Set(found.map((f) => f.season))].sort((a, b) => (a || 999) - (b || 999)) // specials last
  if (!seasons.includes(state.season)) state.season = seasons[0] ?? null
  const rows = found.filter((f) => f.season === state.season).map((f) => row("play", f.name, [f], `data-file="${escape(f.path)}"`))
  const names = seasons.map((s) => [s, s ? `Season ${s}` : s === 0 ? "Specials" : "Other"])
  return `
    <a class="back" href="#library">${icon("left")} Library</a>
    <div class="title"><h1>${escape(all[0].title)}</h1>
      <p class="muted">${count(found.length, all.some((f) => f.episode !== null) ? "episode" : "file")}, ${size(sum(found, "size"))}</p></div>
    ${seasons.length > 1 ? `<div class="tools">${tabs("season", names)}</div>` : ""}
    ${chosen()}${table(rows, "episodes")}`
}
