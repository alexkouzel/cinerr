import assert from "node:assert/strict"
import { test } from "node:test"

globalThis.localStorage = { getItem: () => null }
const { arrange, move } = await import("../frontend/scripts/layout.js")

test("moves a block", () => {
  assert.deepEqual(move(["a", "b", "c"], "a", "c"), ["b", "c", "a"])
  assert.deepEqual(move(["a", "b", "c"], "c", "a"), ["c", "a", "b"])
  assert.deepEqual(move(["a", "b", "c"], "b", "a"), ["b", "a", "c"])
})

test("new blocks come last, removed ones go away", () => {
  assert.deepEqual(arrange(["a", "b", "new"], ["b", "old", "a"]), ["b", "a", "new"])
})
