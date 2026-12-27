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
  open: [], // blocks that show everything
  editing: false,
}

export const FILTERS = {
  resolution: "Resolution",
  format: "Video format",
  hdr: "HDR",
  audio: "Audio",
  sound: "Audio format",
  subtitles: "Subtitles",
  decade: "Released",
}
export const TIPS = {
  copy: {
    icon: "copy", name: "Duplicates", exact: true,
    text: (n) => `Delete ${count(n, "duplicate")}`,
    details: "Keeps the largest file of every movie and episode",
  },
  extra: {
    icon: "layers", name: "Extra audio tracks", exact: true,
    text: (n) => `Remove extra audio tracks from ${count(n, "file")}`,
    details: "Keeps the largest track of every language",
  },
  opus: {
    icon: "audio", name: "Large audio",
    text: (n) => `Convert DTS and lossless audio in ${count(n, "file")} to Opus`,
    details: "Sounds the same, but loses Atmos, and some TVs can't play it",
  },
  hevc: {
    icon: "film", name: "AVC to HEVC",
    text: (n) => `Convert ${count(n, "AVC video")} to HEVC`,
    details: "Takes long, and loses a little quality",
  },
}

export const matches = (file) => (!state.tip || file[state.tip] > 0)
  && Object.entries(state.filters).every(([key, value]) => !value || [file[key]].flat().includes(value))
