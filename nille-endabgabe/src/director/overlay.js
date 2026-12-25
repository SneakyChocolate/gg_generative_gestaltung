const SWAP_MS = 400

function createLabel(text) {
  const label = document.createElement('span')
  label.textContent = text
  return label
}

export function createOverlay() {
  const [subtitle, veil] = ['subtitle', 'veil'].map((id) => {
    const element = document.body.appendChild(document.createElement('div'))
    element.id = id
    return element
  })
  let wanted = ''
  let shownKey = ''
  let swap = null

  return {
    update(text, blackness) {
      veil.style.opacity = blackness
      if (String(text) === shownKey) return
      shownKey = String(text)
      wanted = text
      subtitle.classList.remove('shown')
      clearTimeout(swap)
      swap = setTimeout(() => {
        subtitle.replaceChildren(...(Array.isArray(wanted) ? wanted.map(createLabel) : [wanted]))
        subtitle.classList.toggle('shown', String(wanted) !== '')
      }, SWAP_MS)
    },
  }
}
