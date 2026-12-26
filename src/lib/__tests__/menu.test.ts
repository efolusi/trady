import { describe, expect, it } from 'vitest'
import { wireMenu } from '../menu'

/**
 * The phone menu, driven through the same listeners the page attaches. The unit suite has no DOM, so a few
 * EventTargets stand in for the button, the panel and the page: real events, real listeners, and `contains` and
 * `focus` as the browser has them.
 */
class FakeDocument extends EventTarget {
  activeElement: FakeElement | null = null
  body: FakeElement = new FakeElement(this)
}

class FakeElement extends EventTarget {
  hidden = false
  parent: FakeElement | null = null
  private attrs = new Map<string, string>()
  constructor(private doc: FakeDocument) {
    super()
  }
  child(): FakeElement {
    const el = new FakeElement(this.doc)
    el.parent = this
    return el
  }
  contains(node: unknown): boolean {
    for (let n = node as FakeElement | null; n; n = n.parent) if (n === this) return true
    return false
  }
  focus() {
    this.doc.activeElement = this
  }
  getAttribute(name: string) {
    return this.attrs.get(name) ?? null
  }
  setAttribute(name: string, value: string) {
    this.attrs.set(name, value)
  }
}

/** An event the page sees at the document, with the element it happened on as its target (events bubble there). */
function at(doc: FakeDocument, type: string, target: FakeElement | FakeDocument, init: Record<string, unknown> = {}) {
  const e = Object.assign(new Event(type), init)
  Object.defineProperty(e, 'target', { value: target })
  doc.dispatchEvent(e)
}

function page() {
  const doc = new FakeDocument()
  const header = doc.body.child()
  const menu = header.child()
  const icon = menu.child()
  const panel = doc.body.child()
  const link = panel.child()
  const text = doc.body.child()
  const field = doc.body.child()
  menu.setAttribute('aria-expanded', 'false')
  menu.setAttribute('data-open', 'Open menu')
  menu.setAttribute('data-close', 'Close menu')
  panel.hidden = true
  const stop = wireMenu(menu as unknown as HTMLElement, panel as unknown as HTMLElement, doc as unknown as Document)
  const open = () => {
    menu.dispatchEvent(new Event('click'))
    expect(panel.hidden).toBe(false)
    expect(menu.getAttribute('aria-expanded')).toBe('true')
  }
  return { doc, menu, icon, panel, link, text, field, stop, open }
}

describe('the phone menu', () => {
  it('names the button, and its tooltip, by what a press does next', () => {
    const { menu, open } = page()
    open()
    for (const attr of ['aria-label', 'title', 'data-tip']) expect(menu.getAttribute(attr), attr).toBe('Close menu')
    menu.dispatchEvent(new Event('click'))
    for (const attr of ['aria-label', 'title', 'data-tip']) expect(menu.getAttribute(attr), attr).toBe('Open menu')
  })

  it('opens and closes on its button', () => {
    const { menu, panel, open } = page()
    open()
    menu.dispatchEvent(new Event('click'))
    expect(panel.hidden).toBe(true)
    expect(menu.getAttribute('aria-expanded')).toBe('false')
  })

  it('closes on a pointer down outside it, and gives focus back to the button', () => {
    const { doc, menu, panel, link, text, open } = page()
    open()
    link.focus()
    at(doc, 'pointerdown', text)
    expect(panel.hidden).toBe(true)
    expect(menu.getAttribute('aria-expanded')).toBe('false')
    expect(doc.activeElement).toBe(menu)
  })

  it('keeps focus on the button when the click after that tap sends it to the page', () => {
    const { doc, menu, text, open } = page()
    open()
    at(doc, 'pointerdown', text)
    // A tap on plain text: the browser's own focus step moves focus to the body before the click.
    doc.activeElement = doc.body
    at(doc, 'click', text)
    expect(doc.activeElement).toBe(menu)
  })

  it('leaves focus where the tap put it on a control outside', () => {
    const { doc, field, open } = page()
    open()
    at(doc, 'pointerdown', field)
    field.focus()
    at(doc, 'click', field)
    expect(doc.activeElement).toBe(field)
  })

  it('does not take focus on a later click once the tap that closed it is over', () => {
    const { doc, text, open } = page()
    open()
    at(doc, 'pointerdown', text) // closed, then the tap became a scroll: no click
    at(doc, 'pointerdown', text) // the next tap
    doc.activeElement = doc.body
    at(doc, 'click', text)
    expect(doc.activeElement).toBe(doc.body)
  })

  it('stays open on a pointer down inside the panel or on the button', () => {
    const { doc, icon, panel, link, open } = page()
    open()
    at(doc, 'pointerdown', link)
    expect(panel.hidden).toBe(false)
    at(doc, 'pointerdown', icon)
    expect(panel.hidden).toBe(false)
  })

  it('closes on Escape and gives focus back to the button', () => {
    const { doc, menu, panel, link, open } = page()
    open()
    link.focus()
    at(doc, 'keydown', doc, { key: 'Escape' })
    expect(panel.hidden).toBe(true)
    expect(doc.activeElement).toBe(menu)
  })

  it('does nothing on a tap or Escape while it is closed', () => {
    const { doc, panel, field } = page()
    field.focus()
    at(doc, 'pointerdown', doc.body)
    at(doc, 'keydown', doc, { key: 'Escape' })
    expect(panel.hidden).toBe(true)
    expect(doc.activeElement).toBe(field)
  })

  it('stops listening once it is taken down', () => {
    const { doc, menu, panel, stop, open } = page()
    open()
    stop()
    at(doc, 'pointerdown', doc.body)
    expect(panel.hidden).toBe(false)
    menu.dispatchEvent(new Event('click'))
    expect(panel.hidden).toBe(false)
  })
})
