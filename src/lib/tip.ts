/**
 * Escape hides a shown tooltip (WCAG 1.4.13, dismissible), as Meridian's Tooltip does: the focused .tip, and any .tip
 * under the pointer, get .tip-off, which the stylesheet reads as "not drawn". It comes back once focus leaves the
 * control, or the pointer leaves it. Nothing else happens on that key here, so the phone menu still closes on Escape.
 * Returns the function that takes the listeners off again.
 */
export function wireTips(doc: Document): () => void {
  const key = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    const shown = [...doc.querySelectorAll('.tip:hover')]
    const active = doc.activeElement
    if (active?.classList.contains('tip')) shown.push(active)
    for (const el of shown) el.classList.add('tip-off')
  }
  const blur = (e: Event) => {
    const el = e.target as Element | null
    if (el?.classList?.contains('tip-off') && !el.matches(':hover')) el.classList.remove('tip-off')
  }
  const leave = (e: Event) => {
    const el = e.target as Element | null
    const to = (e as MouseEvent).relatedTarget as Node | null
    if (el?.classList?.contains('tip-off') && el !== doc.activeElement && !el.contains(to)) el.classList.remove('tip-off')
  }
  doc.addEventListener('keydown', key)
  doc.addEventListener('focusout', blur)
  doc.addEventListener('pointerout', leave)
  return () => {
    doc.removeEventListener('keydown', key)
    doc.removeEventListener('focusout', blur)
    doc.removeEventListener('pointerout', leave)
  }
}
