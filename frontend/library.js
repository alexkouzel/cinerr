// Turns the files from the server into what the pages show

const CHANNELS = { 1: "mono", 2: "stereo", 6: "5.1", 8: "7.1" }
const LOSSLESS = ["DTS-HD", "TrueHD", "FLAC", "PCM", "ALAC"]
const names = new Intl.DisplayNames(["en"], { type: "language" })

export const sum = (list, key) => list.reduce((n, x) => n + x[key], 0)
export const by = (list, key) => {
  const groups = new Map()
  for (const x of list) {
    if (!groups.has(x[key])) groups.set(x[key], [])
    groups.get(x[key]).push(x)
  }
  return [...groups]
}

export function language(code) {
  try {
    return code && code !== "und" ? names.of(code) : "Unknown"
  } catch {
    return "Unknown"
  }
}

export function resolution(width, height) {
  if (width >= 3200 || height >= 2000) return "4K"
  if (width >= 1800 || height >= 1000) return "1080p"
  if (width >= 1200 || height >= 700) return "720p"
  return "480p"
}

// movies/Title/file.mkv, shows/Title/Season 1/Title S01E02.mkv or movies/file.mkv
export function place(path) {
  const parts = path.split("/")
  const name = parts.at(-1).replace(/\.\w+$/, "")
  const folder = parts.length > 1 ? parts[0] : "Other"
  const title = parts.length > 2 ? parts[1] : name
  const [, season, episode, last] = name.match(/\bS(\d+) ?E(\d+)(?:-?E(\d+))?/i) ?? name.match(/\b(\d{1,2})x(\d{2,3})\b/) ?? []
  return {
    folder, title, id: `${folder}/${title}`,
    season: season ? Number(season) : null,
    episode: episode ? Number(episode) : null,
    name: episode ? `Episode ${Number(episode)}${last ? `-${Number(last)}` : ""}` : name,
  }
}

// About what converting would save: HEVC and Opus files are this much smaller
const hevc = (file) => file.format === "AVC" ? file.video * .45 : 0
const opus = (track) => LOSSLESS.includes(track.format) ? track.size * .75 : track.format === "DTS" ? track.size * .5 : 0

export function read(file) {
  const audio = file.audio.map((t) => ({
    ...t,
    language: language(t.language),
    text: `${t.format} ${CHANNELS[t.channels] ?? `${t.channels} channels`}`,
  }))
  const best = by(audio, "language").map(([, tracks]) => tracks.reduce((a, b) => b.size > a.size ? b : a))
  const languages = (list) => list.length ? [...new Set(list)].sort() : ["None"]
  return {
    ...file, ...place(file.path),
    resolution: resolution(file.width, file.height),
    tracks: audio,
    audio: languages(audio.map((t) => t.language)),
    subtitles: languages(file.subtitles.map(language)),
    hevc: hevc(file),
    extra: sum(audio, "size") - sum(best, "size"),
    opus: best.reduce((n, t) => n + opus(t), 0),
  }
}

// From most to least common
export function common(values) {
  const n = {}
  for (const v of values) n[v] = (n[v] ?? 0) + 1
  return Object.keys(n).sort((a, b) => n[b] - n[a])
}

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
