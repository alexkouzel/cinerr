import { by, common, sum } from "../files.js"
import { capital, size } from "../format.js"
import { bar, escape, icon } from "../html.js"
import { state, TIPS } from "../state.js"

export function overview() {
  const { files } = state
  const all = sum(files, "size")
  const part = (name, bytes, data) => `<button class="part" ${data}><b>${escape(name)}</b><span>${size(bytes)}</span>${bar(bytes / all)}</button>`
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
