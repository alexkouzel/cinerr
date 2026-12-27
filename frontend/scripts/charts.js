// The ways to show data in the overview. A row has a name, a text, a share of 0 to 1, and data for a click

import { size } from "./format.js"
import { bar, escape, icon } from "./html.js"
import { state } from "./state.js"
import { treemap } from "./treemap.js"

const ROWS = 5
const COLORS = 5
const color = (n) => `color${Math.min(n, COLORS)}`

const sorted = (rows) => {
  const last = (row) => ["Unknown", "None"].includes(row.name)
  return rows.sort((a, b) => last(a) - last(b) || b.share - a.share)
}

// The largest rows, and a button that shows the rest
function list(name, rows, html) {
  const open = state.open.includes(name)
  const hidden = rows.length > ROWS + 1 ? rows.length - ROWS : 0 // never "1 more"
  return rows.slice(0, open || !hidden ? rows.length : ROWS).map(html).join("")
    + (hidden ? `<button class="more" data-more="${name}">${open ? "Show less" : `Show ${hidden} more`}</button>` : "")
}

const line = (row, mark = "") => `<button class="line" title="${escape(row.name)}" ${row.data}>${mark}<b>${escape(row.name)}</b>
  <span>${row.text}</span>${icon("right")}</button>`

export const split = (shares) => `<div class="split">${shares.map((share, n) =>
  share > .001 ? `<i class="${color(n)}" style="flex: ${share}"></i>` : "").join("")}</div>`

// Parts of a whole
export function parts(name, rows) {
  sorted(rows)
  const shares = rows.slice(0, COLORS).map((r) => r.share)
  const rest = rows.slice(COLORS).reduce((n, r) => n + r.share, 0)
  return split([...shares, rest]) + list(name, rows, (row, n) => line(row, `<i class="${color(n)}"></i>`))
}

export const ranking = (rows) => sorted(rows).slice(0, ROWS).map((row, n) => line(row, `<em>${n + 1}</em>`)).join("")

export const plain = (name, rows) => list(name, sorted(rows), (row) => line(row))

// Shares that don't add up to a whole
export const shares = (name, rows) => list(name, sorted(rows), (row) => `<button class="part" ${row.data}>
  <b>${escape(row.name)}</b><span>${row.text}</span>${bar(row.share)}${icon("right")}</button>`)

export function columns(rows) {
  const most = Math.max(...rows.map((r) => r.count))
  return `<div class="columns">${rows.map((r) => `<button ${r.data}><b>${r.count || ""}</b>
    <i style="height: ${r.count / most * 144}px"></i><span>${r.name}</span></button>`).join("")}</div>`
}

// Folders with their titles
export function map(folders) {
  const wide = innerWidth > 640
  const [width, height] = wide ? [1120, 320] : [340, 360]
  const tiles = treemap(folders, 0, 0, width, height).flatMap((f) => treemap(f.titles, f.x, f.y, f.width, f.height)
    .map((t) => ({ ...t, color: f.color })))
  const percent = (n, all) => `${(n / all * 100).toFixed(3)}%`
  return `<div class="map" style="height: ${height}px">${tiles.map((t) => `<button class="${color(t.color)}" tabindex="-1" ${t.data}
      title="${escape(t.name)}, ${size(t.size)}" style="left: ${percent(t.x, width)}; top: ${percent(t.y, height)};
      width: ${percent(t.width, width)}; height: ${percent(t.height, height)}">
      <b>${escape(t.name)}</b><span>${size(t.size)}</span></button>`).join("")}</div>
    <div class="names">${folders.map((f) => `<button ${f.data}><i class="${color(f.color)}"></i>
      <span>${escape(f.name)}</span><b>${size(f.size)}</b> ${f.text}</button>`).join("")}</div>`
}

// Only names that fit are readable
export function hideNames() {
  const tiles = [...document.querySelectorAll(".map button")]
  const small = tiles.filter((t) => t.scrollWidth > t.clientWidth || t.scrollHeight > t.clientHeight)
  for (const t of small) t.classList.add("small")
}
