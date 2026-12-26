// What was loaded and what is chosen

import { count } from "./format.js"

export const noFilters = () => ({ folder: "", search: "", tip: "", filters: {} })
export const state = {
  files: [],
  scan: {},
  ...noFilters(),
  season: null,
  sort: "size",
  episodes: "name", // how they are sorted
  menu: false,
}

export const FILTERS = { resolution: "Resolution", format: "Format", audio: "Audio", subtitles: "Subtitles" }
export const TIPS = {
  hevc: { icon: "film", name: "AVC to HEVC", text: (n) => `Convert ${count(n, "AVC video")} to HEVC` },
  extra: { icon: "layers", name: "Extra audio tracks", text: (n) => `Remove extra audio tracks from ${count(n, "file")}` },
  opus: { icon: "audio", name: "Large audio", text: (n) => `Convert DTS and lossless audio in ${count(n, "file")} to Opus` },
}

export const matches = (file) => (!state.tip || file[state.tip] > 0)
  && Object.entries(state.filters).every(([key, value]) => !value || [file[key]].flat().includes(value))
