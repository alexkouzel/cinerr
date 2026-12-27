// Which blocks the overview shows, and in which order. Saved in this browser

export const layout = { order: [], hidden: [] }
try {
  Object.assign(layout, JSON.parse(localStorage.getItem("layout")))
} catch {} // some browsers block it

function save() {
  try {
    localStorage.setItem("layout", JSON.stringify(layout))
  } catch {}
}

// New blocks come last
export const arrange = (names, order) => [...order.filter((n) => names.includes(n)), ...names.filter((n) => !order.includes(n))]

export function move(order, name, target) {
  const place = order.indexOf(target)
  const others = order.filter((n) => n !== name)
  return [...others.slice(0, place), name, ...others.slice(place)]
}

export function hide(name) {
  layout.hidden.push(name)
  save()
}

export function show(name) {
  layout.hidden = layout.hidden.filter((n) => n !== name)
  save()
}

export function reset() {
  Object.assign(layout, { order: [], hidden: [] })
  save()
}

export function drag(block) {
  const blocks = [...block.parentNode.children]
  const under = (event) => document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-block]")
  let order = blocks.map((b) => b.dataset.block)
  let last = block
  block.classList.add("dragged")

  window.onpointermove = (event) => {
    const target = under(event)
    if (target && target !== last && target !== block) {
      order = move(order, block.dataset.block, target.dataset.block)
      for (const b of blocks) b.style.order = order.indexOf(b.dataset.block)
    }
    last = target
    if (event.clientY < 64) scrollBy(0, -16)
    if (event.clientY > innerHeight - 64) scrollBy(0, 16)
  }
  window.onpointerup = window.onpointercancel = () => {
    window.onpointermove = window.onpointerup = window.onpointercancel = null
    block.classList.remove("dragged")
    layout.order = [...order, ...layout.order.filter((n) => !order.includes(n))]
    save()
  }
}
