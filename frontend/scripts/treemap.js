// Fills a rectangle with tiles as large as their size, and as square as possible

export function treemap(items, x, y, width, height) {
  const left = items.filter((item) => item.size > 0).sort((a, b) => b.size - a.size)
  const scale = width * height / left.reduce((n, item) => n + item.size, 0)
  const tiles = []
  while (left.length) {
    const side = Math.min(width, height)
    let area = 0, count = 0, worst = Infinity
    // Adds tiles to a row along the short side, until they would become less square
    while (count < left.length) {
      const next = area + left[count].size * scale
      const thick = next / side
      const ratio = Math.max(left[0].size * scale / thick ** 2, thick ** 2 / (left[count].size * scale))
      if (ratio > worst) break
      area = next
      worst = ratio
      count++
    }
    const thick = area / side
    let at = 0
    for (const item of left.splice(0, count)) {
      const long = item.size * scale / thick
      tiles.push(width >= height
        ? { ...item, x, y: y + at, width: thick, height: long }
        : { ...item, x: x + at, y, width: long, height: thick })
      at += long
    }
    if (width >= height) { x += thick; width -= thick } else { y += thick; height -= thick }
  }
  return tiles
}
