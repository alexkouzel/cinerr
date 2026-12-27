import assert from "node:assert/strict"
import { test } from "node:test"
import { findCopies, language, place, read, resolution, simple } from "../frontend/scripts/files.js"
import { treemap } from "../frontend/scripts/treemap.js"
import { ago, percent, progress, size, time } from "../frontend/scripts/format.js"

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

test("finds several episodes in a file", () => {
  const find = (name) => place(`shows/Dark/Dark ${name}.mkv`).name
  assert.deepEqual(["S01E01-E03", "S01E01-03", "S01E01E02E03", "S01E01.S01E03"].map(find), Array(4).fill("Episode 1-3"))
  assert.deepEqual(["S01E01-1080p", "_s01e01_", "S01.E01"].map(find), Array(3).fill("Episode 1"))
})

test("wide movies keep their resolution", () => {
  assert.equal(resolution(1920, 800), "1080p")
  assert.equal(resolution(1440, 1080), "1080p")
  assert.equal(resolution(3840, 1600), "4K")
  assert.equal(resolution(720, 576), "480p")
})

test("only large AVC videos could become smaller", () => {
  const video = (format, video) => read(file({ format, video, size: video, length: 8 })).hevc
  assert.equal(video("AVC", 10e6), 3.5e6)
  assert.equal(video("AVC", 2e6), 0)
  assert.equal(video("HEVC", 10e6), 0)
})

test("finds audio that takes too much", () => {
  const audio = (...audio) => read(file({ size: 1e6, length: 1, audio }))
  const found = audio(track("ru", "AC-3", 1e5), track("ru", "DTS", 2e5), track("en", "FLAC", 3e5))
  assert.equal(found.extra, 1e5)
  assert.equal(found.opus, 2e5 + 3e5 - 2 * 48000)
  assert.deepEqual(found.audio, ["English", "Russian"])
  assert.deepEqual(found.sound, ["AC-3", "DTS", "FLAC"])
  assert.deepEqual(found.subtitles, ["None"])
  assert.equal(audio(track("", "AC-3", 1e5), track("", "AC-3", 1e5)).extra, 0) // maybe two languages
  assert.equal(audio(track("en", "AC-3", 1e5), track("en", "AC-3", 1e4)).extra, 0) // too little
})

test("finds duplicates", () => {
  const copies = (...files) => findCopies(files.map((f) => read(file(f)))).map((f) => f.copy)
  const one = "shows/Dark/Dark S01E01.mkv", other = "shows/Dark/Dark S01E01 x264.mkv"
  assert.deepEqual(copies({ path: one, size: 5, length: 3000 }, { path: other, size: 9, length: 3010 }), [5, 0])
  assert.deepEqual(copies({ path: one, size: 5, length: 3000 }, { path: other, size: 9, length: 1500 }), [0, 0])
  assert.deepEqual(copies({ path: "movies/A/1.mkv", size: 5, length: 3000 }, { path: "movies/A/2.mkv", size: 9, length: 3000 }), [0, 0])
  assert.deepEqual(copies({ path: "movies/A/1.mkv", size: 5, length: 3000, width: 1280, height: 720 },
    { path: "movies/A/2.mkv", size: 9, length: 3000 }), [5, 0])
  assert.deepEqual(copies({ path: one, size: 5, length: 0 }, { path: other, size: 9, length: 0 }), [0, 0]) // not known
})

test("different episodes without a number aren't duplicates", () => {
  const episode = (name, height, size) => read(file({ path: `anime/Naruto/Naruto - ${name}.mkv`, width: height * 16 / 9, height, size, length: 1440 }))
  const files = findCopies([episode("001 [1080p]", 1080, 9), episode("002 [720p]", 720, 5), episode("003 [720p]", 720, 4)])
  assert.deepEqual(files.map((f) => f.copy), [0, 0, 0])
})

test("searches without case and accents", () => {
  assert.equal(simple("Amélie "), "amelie")
})

test("shows languages, sizes and times", () => {
  assert.deepEqual(["ja", "", "und", "?"].map(language), ["Japanese", "Unknown", "Unknown", "Unknown"])
  assert.deepEqual([0, 1 / 900, .5, 899 / 900, 1].map(percent), ["0%", "<1%", "50%", ">99%", "100%"])
  assert.deepEqual([5e6, 5e9, 5e10, 5e12].map(size), ["5 MB", "4.7 GB", "47 GB", "4.5 TB"])
  assert.deepEqual([90, 3700].map(time), ["1m", "1h 1m"])
  assert.deepEqual([5, 7300, 200000].map(ago), ["just now", "2 hours ago", "2 days ago"])
})

test("shows how long a scan takes", () => {
  const show = (left) => progress({ done: 439, total: 1156, left }).replaceAll("\u00a0", " ")
  assert.equal(progress({ done: 0, total: 0 }), "Looking for files")
  assert.equal(progress({ done: 0, total: 1156 }), "Looking for files")
  assert.equal(show(), "439 of 1,156 files")
  assert.equal(show(20), "439 of 1,156 files, under a minute left")
  assert.equal(show(300), "439 of 1,156 files, about 5 minutes left")
  assert.equal(show(7000), "439 of 1,156 files, about 2 hours left")
})

test("finds the decade", () => {
  assert.equal(read(file({ path: "movies/Dune (1984)/a.mkv" })).decade, "1980s")
  assert.equal(read(file({ path: "movies/Dune/a.mkv" })).decade, "Unknown")
})

test("a tile is as large as its size", () => {
  const tiles = treemap([1, 6, 3, 0, 2].map((size) => ({ size })), 0, 0, 120, 100)
  assert.equal(tiles.length, 4)
  for (const t of tiles) {
    assert.ok(Math.abs(t.width * t.height - t.size * 1000) < .01)
    assert.ok(t.x >= 0 && t.y >= 0 && t.x + t.width < 120.01 && t.y + t.height < 100.01)
  }
})
