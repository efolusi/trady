/**
 * The phone menu: aria-expanded says its state, and the button's name and tooltip say what a press does next
 * (data-open while closed, data-close while open). Escape, or a pointer down anywhere outside the panel and the
 * button, closes it and gives focus back to the button. A tap on plain text makes the browser move focus to the
 * page before the click, so the click that follows that tap gives it back again; a tap on a control outside keeps
 * the focus the browser gave that control. Returns the function that takes the listeners off again.
 */
export function wireMenu(menu: HTMLElement, panel: HTMLElement, doc: Document): () => void {
  const set = (open: boolean) => {
    menu.setAttribute('aria-expanded', String(open))
    const name = menu.getAttribute(open ? 'data-close' : 'data-open')
    if (name) for (const attr of ['aria-label', 'title', 'data-tip']) menu.setAttribute(attr, name)
    panel.hidden = !open
  }
  const close = () => {
    set(false)
    menu.focus()
  }
  const toggle = () => set(menu.getAttribute('aria-expanded') !== 'true')
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && !panel.hidden) close()
  }
  // Armed by the pointer down that closed the menu, for the click of that same tap only: the next pointer down
  // disarms it, so a tap that turned into a scroll leaves nothing behind.
  let refocus: (() => void) | null = null
  const disarm = () => {
    if (refocus) doc.removeEventListener('click', refocus, true)
    refocus = null
  }
  const down = (e: PointerEvent) => {
    disarm()
    const target = e.target as Node | null
    if (panel.hidden || panel.contains(target) || menu.contains(target)) return
    close()
    refocus = () => {
      disarm()
      if (!doc.activeElement || doc.activeElement === doc.body) menu.focus()
    }
    doc.addEventListener('click', refocus, true)
  }
  menu.addEventListener('click', toggle)
  doc.addEventListener('keydown', key)
  doc.addEventListener('pointerdown', down, true)
  return () => {
    disarm()
    menu.removeEventListener('click', toggle)
    doc.removeEventListener('keydown', key)
    doc.removeEventListener('pointerdown', down, true)
  }
}
