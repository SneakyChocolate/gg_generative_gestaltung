const SWAP_MS = 400

export function createOverlay() {
  const [subtitle, veil] = ['subtitle', 'veil'].map((id) => {
    const element = document.body.appendChild(document.createElement('div'))
    element.id = id
    return element
  })
  let wanted = ''
  let swap = null

  return {
    update(text, blackness) {
      veil.style.opacity = blackness
      if (text === wanted) return
      wanted = text
      subtitle.classList.remove('shown')
      clearTimeout(swap)
      swap = setTimeout(() => {
        subtitle.textContent = wanted
        subtitle.classList.toggle('shown', wanted !== '')
      }, SWAP_MS)
    },
  }
}
