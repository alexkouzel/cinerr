import { common, sum } from "./files.js"
import { size } from "./format.js"
import { bar, escape, icon } from "./html.js"
import { FILTERS, state, TIPS } from "./state.js"

// A row is a file, or several files of one title
export const row = (symbol, name, list, data, note = "") => ({ symbol, name, list, data, note, size: sum(list, state.tip || "size") })

export function table(rows, sort) {
  if (!rows.length) return `<div class="panel empty">Nothing found</div>`
  const head = (key, text) => `<button data-sort="${key}">${text}
    ${state[sort] === key ? icon(key === "size" ? "down" : "up") : ""}</button>`
  const most = (list, key, n) => {
    const values = common(list.flatMap((f) => f[key]))
    return `<span>${escape(values.slice(0, n).join(", "))}</span>${values.length > n ? `+${values.length - n}` : ""}`
  }
  const largest = Math.max(...rows.map((r) => r.size))
  rows.sort((a, b) => state[sort] === "size" ? b.size - a.size : a.name.localeCompare(b.name, "en", { numeric: true }))
  return `<div class="panel table">
    <div class="row head">${head("name", "Name")}<span>Video</span><span>Audio</span><span>Subtitles</span>
      ${head("size", state.tip ? "Could save" : "Size")}</div>
    ${rows.map(({ symbol, name, note, list, data, size: bytes }) => `<button class="row" ${data}>
      <span class="name">${icon(symbol)}<b>${escape(name)}</b><span class="muted">${note}</span></span>
      <span class="tags">
        <span class="tag">${most(list, "resolution", 1)}</span><span class="most tag">${most(list, "format", 1)}</span></span>
      <span class="most muted">${most(list, "audio", 2)}</span>
      <span class="most muted">${most(list, "subtitles", 2)}</span>
      <span class="size">${bar(bytes / largest)}<b>${size(bytes)}</b></span></button>`).join("")}</div>`
}

export function tabs(key, list) {
  const tab = ([value, name]) => `<button data-tab="${key}" data-value="${escape(value ?? "")}"
    class="${state[key] === value ? "current" : ""}">${escape(name)}</button>`
  return `<div class="tabs">${list.map(tab).join("")}</div>`
}

export function chosen() {
  const chips = Object.entries(state.filters).filter(([, value]) => value)
    .map(([key, value]) => [key, ["audio", "subtitles"].includes(key) ? `${FILTERS[key]}: ${value}` : value])
  if (state.tip) chips.unshift(["tip", TIPS[state.tip].name])
  return chips.length ? `<div class="chosen">${chips.map(([key, text]) =>
    `<button data-remove="${key}">${escape(text)} ${icon("x")}</button>`).join("")}</div>` : ""
}
