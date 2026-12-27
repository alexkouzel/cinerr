// Numbers and times as text

export function size(bytes) {
  const mb = bytes / 1024 ** 2, gb = mb / 1024
  if (gb >= 1000) return `${(gb / 1024).toFixed(1)} TB`
  if (gb >= 10) return `${Math.round(gb)} GB`
  return gb >= 1 ? `${gb.toFixed(1)} GB` : `${Math.round(mb)} MB`
}

export function time(seconds) {
  const h = Math.floor(seconds / 3600), m = Math.floor(seconds % 3600 / 60)
  return h ? `${h}h ${m}m` : `${m}m`
}

export function ago(seconds) {
  const steps = [["day", 86400], ["hour", 3600], ["minute", 60]]
  const [unit, length] = steps.find(([, length]) => seconds >= length) ?? []
  return unit ? new Intl.RelativeTimeFormat("en").format(-Math.floor(seconds / length), unit) : "just now"
}

// Never 0% or 100% when it isn't exactly that
export function percent(share) {
  if (share > 0 && share < .01) return "<1%"
  return share > .99 && share < 1 ? ">99%" : `${Math.round(share * 100)}%`
}

export const count = (n, word) => `${n.toLocaleString("en")} ${word}${n === 1 ? "" : "s"}`
export const capital = (text) => text[0].toUpperCase() + text.slice(1)

export function progress({ done, total, left }) {
  if (!total) return "Looking for files"
  const time = left === undefined ? "" : left < 60 ? "under a minute left"
    : left < 5400 ? `about ${count(Math.round(left / 60), "minute")} left` : `about ${count(Math.round(left / 3600), "hour")} left`
  // On phones it may only break between the two
  return [`${done.toLocaleString("en")} of ${count(total, "file")}`, time].filter(Boolean).map((t) => t.replaceAll(" ", "\u00a0")).join(", ")
}
