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
  if (code === "zxx") return "No language" // the standard's code for it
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

const IDS = / *[[{](tvdb|tmdb|imdb)[^\]}]*[\]}]/gi // such as [tvdbid-1234], for other apps

// movies/Title/file.mkv, shows/Title/Season 1/Title S01E02.mkv or movies/file.mkv
export function place(path) {
  const parts = path.split("/")
  const name = parts.at(-1).replace(/\.\w+$/, "")
  const folder = parts.length > 1 ? parts[0] : "Other"
  const title = (parts.length > 2 ? parts[1] : name).replace(IDS, "")
  const [, season, episode, last] = name.match(/\bS(\d+) ?E(\d+)(?:-?E(\d+))?/i) ?? name.match(/\b(\d{1,2})x(\d{2,3})\b/) ?? []
  return {
    folder, title, id: parts.length > 2 ? `${folder}/${parts[1]}` : path,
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
  const unique = (list) => list.length ? [...new Set(list)].sort() : ["None"]
  return {
    ...file, ...place(file.path),
    resolution: resolution(file.width, file.height),
    tracks: audio,
    audio: unique(audio.map((t) => t.language)),
    sound: unique(audio.map((t) => t.format)),
    subtitles: unique(file.subtitles.map(language)),
    hdr: file.hdr || "SDR",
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
