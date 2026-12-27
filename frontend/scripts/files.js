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
// S01E01, S01E01-E03, S01E01-03, S01E01E02E03 or S01E01.S01E02
const EPISODES = /\bS(\d+) ?E(\d+)(?:(?:[-. ]?(?:S\d+)?E|-(?=\d\d\b))(\d+))*/i

// movies/Title/file.mkv, shows/Title/Season 1/Title S01E02.mkv or movies/file.mkv
export function place(path) {
  const parts = path.split("/")
  const name = parts.at(-1).replace(/\.\w+$/, "")
  const folder = parts.length > 1 ? parts[0] : "Other"
  const title = (parts.length > 2 ? parts[1] : name).replace(IDS, "")
  const [, season, episode, last] = name.match(EPISODES) ?? name.match(/\b(\d{1,2})x(\d{2,3})\b/) ?? []
  return {
    folder, title, id: parts.length > 2 ? `${folder}/${parts[1]}` : path,
    season: season ? Number(season) : null,
    episode: episode ? Number(episode) : null,
    last: episode ? Number(last ?? episode) : null,
    name: episode ? `Episode ${Number(episode)}${last ? `-${Number(last)}` : ""}` : name,
  }
}

// About what could be saved. HEVC is 25-50% smaller than AVC: https://trac.ffmpeg.org/wiki/Encode/H.265
// Videos below 1.5 bits per pixel and second (3 Mb/s in 1080p) are small already, and would look worse
const hevc = ({ format, video, length, width, height }) =>
  format === "AVC" && video * 8 > length * width * height * 1.5 ? video * .35 : 0
// Opus sounds the same with 64 kb/s for each channel: https://wiki.xiph.org/Opus_Recommended_Settings
const opus = ({ format, size, channels }, length) =>
  [...LOSSLESS, "DTS"].includes(format) ? Math.max(size - (channels || 6) * 8000 * length, 0) : 0
const worth = (bytes, file) => bytes > file.size * .05 ? bytes : 0

export function read(file) {
  const audio = file.audio.map((t) => ({
    ...t,
    language: language(t.language),
    text: `${t.format} ${CHANNELS[t.channels] ?? `${t.channels} channels`}`,
  }))
  const known = audio.filter((t) => !["Unknown", "No language"].includes(t.language))
  const best = by(audio, "language").map(([, tracks]) => tracks.reduce((a, b) => b.size > a.size ? b : a))
  const where = place(file.path)
  const year = where.title.match(/\(((?:19|20)\d\d)\)/)?.[1]
  const unique = (list) => list.length ? [...new Set(list)].sort() : ["None"]
  return {
    ...file, ...where,
    decade: year ? `${year.slice(0, 3)}0s` : "Unknown",
    resolution: resolution(file.width, file.height),
    tracks: audio,
    audio: unique(audio.map((t) => t.language)),
    sound: unique(audio.map((t) => t.format)),
    subtitles: unique(file.subtitles.map(language)),
    hdr: file.hdr || "SDR",
    hevc: worth(hevc(file), file),
    extra: worth(sum(known, "size") - sum(best.filter((t) => known.includes(t)), "size"), file),
    opus: worth(audio.filter((t) => !known.includes(t) || best.includes(t)).reduce((n, t) => n + opus(t, file.length), 0), file),
    copy: 0,
  }
}

// The same episode, or the same movie in another resolution, more than once. The largest one stays
export function findCopies(files) {
  const same = files.map((f) => ({ file: f, key: `${f.title}/${f.season}/${f.episode}` }))
  for (const [, group] of by(same, "key")) {
    const [largest, ...others] = group.map((g) => g.file).sort((a, b) => b.size - a.size)
    for (const f of others) {
      const equal = Math.abs(f.length - largest.length) <= largest.length * .02
      if (equal && (f.episode !== null || f.resolution !== largest.resolution)) f.copy = f.size
    }
  }
  return files
}

// Episodes missing between the ones that are there. Never specials, and never most of a season: its numbers may be dates
export function missing(files) {
  const seasons = by(files.filter((f) => f.season).map((f) => ({ ...f, key: `${f.id}/${f.season}` })), "key")
  return seasons.map(([, list]) => {
    const gaps = []
    let count = 0, next = Infinity
    for (const { episode, last } of list.sort((a, b) => a.episode - b.episode)) {
      if (episode > next) {
        gaps.push(episode - next > 1 ? `E${next}-${episode - 1}` : `E${next}`)
        count += episode - next
      }
      next = Math.max(next === Infinity ? 0 : next, last + 1)
    }
    return { id: list[0].id, title: list[0].title, season: list[0].season, gaps, count, there: list.length }
  }).filter((s) => s.count && s.count <= s.there)
}

// From most to least common
export function common(values) {
  const n = {}
  for (const v of values) n[v] = (n[v] ?? 0) + 1
  return Object.keys(n).sort((a, b) => n[b] - n[a])
}
