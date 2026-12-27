import assert from "node:assert/strict"
import { test } from "node:test"
import { language, place, read, resolution } from "../frontend/scripts/files.js"
import { ago, progress, size, time } from "../frontend/scripts/format.js"

const track = (language, format, size) => ({ language, format, channels: 6, size })
const file = (more) => ({ path: "movies/A/a.mkv", format: "HEVC", width: 1920, height: 800, video: 1000, audio: [], subtitles: [], ...more })

test("finds the title, season and episode", () => {
  const find = (path) => { const p = place(path); return [p.folder, p.title, p.season, p.episode, p.name] }
  assert.deepEqual(find("movies/Dune (2021)/dune.x265.mkv"), ["movies", "Dune (2021)", null, null, "dune.x265"])
  assert.deepEqual(find("movies/dune.mkv"), ["movies", "dune", null, null, "dune"])
  assert.deepEqual(find("shows/Dark (2017) [tvdbid-1]/Dark {tmdb-2} S01E02.mkv").slice(0, 2), ["shows", "Dark (2017)"])
  assert.deepEqual(find("dune.mkv"), ["Other", "dune", null, null, "dune"])
  assert.deepEqual(find("shows/Dark/Season 1/Dark S01E02.mkv"), ["shows", "Dark", 1, 2, "Episode 2"])
  assert.deepEqual(find("shows/Dark/Dark - s01e02-e03.mkv"), ["shows", "Dark", 1, 2, "Episode 2-3"])
  assert.deepEqual(find("shows/Dark/Dark 1x02.mkv"), ["shows", "Dark", 1, 2, "Episode 2"])
  assert.deepEqual(find("shows/Dark/Specials/Dark S00E01.mkv"), ["shows", "Dark", 0, 1, "Episode 1"])
})

test("wide movies keep their resolution", () => {
  assert.equal(resolution(1920, 800), "1080p")
  assert.equal(resolution(1440, 1080), "1080p")
  assert.equal(resolution(3840, 1600), "4K")
  assert.equal(resolution(720, 576), "480p")
})

test("only AVC videos could become smaller", () => {
  assert.equal(read(file({ format: "AVC" })).hevc, 450)
  assert.equal(read(file({})).hevc, 0)
})

test("extra tracks are all but the largest of each language", () => {
  const found = read(file({ audio: [track("ru", "AC-3", 10), track("ru", "DTS", 100), track("en", "FLAC", 200)] }))
  assert.equal(found.extra, 10)
  assert.equal(found.opus, 50 + 150)
  assert.deepEqual(found.audio, ["English", "Russian"])
  assert.deepEqual(found.sound, ["AC-3", "DTS", "FLAC"])
  assert.deepEqual(found.subtitles, ["None"])
})

test("shows languages, sizes and times", () => {
  assert.deepEqual(["ja", "", "und", "?"].map(language), ["Japanese", "Unknown", "Unknown", "Unknown"])
  assert.deepEqual([5e6, 5e9, 5e10, 5e12].map(size), ["5 MB", "4.7 GB", "47 GB", "4.5 TB"])
  assert.deepEqual([90, 3700].map(time), ["1m", "1h 1m"])
  assert.deepEqual([5, 7300, 200000].map(ago), ["just now", "2 hours ago", "2 days ago"])
})

test("shows how long a scan takes", () => {
  const show = (left) => progress({ done: 439, total: 1156, left }).replaceAll("\u00a0", " ")
  assert.equal(progress({ done: 0, total: 0 }), "Looking for files")
  assert.equal(show(), "439 of 1,156 files")
  assert.equal(show(20), "439 of 1,156 files, under a minute left")
  assert.equal(show(300), "439 of 1,156 files, about 5 minutes left")
  assert.equal(show(7000), "439 of 1,156 files, about 2 hours left")
})
