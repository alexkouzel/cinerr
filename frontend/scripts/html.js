// Small pieces that all pages use

export const $ = (selector) => document.querySelector(selector)
export const escape = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`)
export const icon = (name) => `<svg><use href="#${name}"/></svg>`
export const bar = (part) => `<i style="--share: ${part * 100}%"></i>`
