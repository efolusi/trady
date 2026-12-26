import { describe, expect, it } from 'vitest'
import { wireTips } from '../tip'

/**
 * Escape hides a shown tooltip, driven through the listeners the page attaches. The unit suite has no DOM, so
 * EventTargets stand in for the page and its controls: real events, real listeners; `hovered` stands for :hover.
 */
class FakeElement extends EventTarget {
  hovered = false
  classes: Set<string>
  children: FakeElement[] = []
  constructor(...classes: string[]) {
    super()
    this.classes = new Set(classes)
  }
  classList = {
    add: (c: string) => this.classes.add(c),
    remove: (c: string) => this.classes.delete(c),
    contains: (c: string) => this.classes.has(c),
  }
  matches(selector: string) {
    if (selector !== ':hover') throw new Error(`unexpected selector ${selector}`)
    return this.hovered
  }
  contains(node: unknown) {
    return node === this || this.children.includes(node as FakeElement)
  }
}

class FakeDocument extends EventTarget {
  activeElement: FakeElement | null = null
  constructor(private all: FakeElement[]) {
    super()
  }
  querySelectorAll(selector: string) {
    if (selector !== '.tip:hover') throw new Error(`unexpected selector ${selector}`)
    return this.all.filter((el) => el.classes.has('tip') && el.hovered)
  }
}

function page() {
  const gh = new FakeElement('icon-btn', 'tip')
  const lang = new FakeElement('lang', 'tip')
  const plain = new FakeElement('btn')
  const glyph = new FakeElement()
  lang.children.push(glyph)
  const doc = new FakeDocument([gh, lang, plain])
  const off = wireTips(doc as unknown as Document)
  const send = (type: string, target: EventTarget, init: Record<string, unknown> = {}) => {
    const e = Object.assign(new Event(type), init)
    Object.defineProperty(e, 'target', { value: target })
    doc.dispatchEvent(e)
  }
  return { doc, gh, lang, plain, glyph, off, send }
}

describe('Escape on a tooltip', () => {
  it('hides the focused control\'s tooltip and leaves focus where it is', () => {
    const { doc, gh, send } = page()
    doc.activeElement = gh
    send('keydown', gh, { key: 'Escape' })
    expect(gh.classes.has('tip-off')).toBe(true)
    expect(doc.activeElement).toBe(gh)
  })

  it('does nothing on another key, or on a control without a tooltip', () => {
    const { doc, gh, plain, send } = page()
    doc.activeElement = gh
    send('keydown', gh, { key: 'Enter' })
    expect(gh.classes.has('tip-off')).toBe(false)
    doc.activeElement = plain
    send('keydown', plain, { key: 'Escape' })
    expect(plain.classes.has('tip-off')).toBe(false)
  })

  it('shows it again once focus leaves the control', () => {
    const { doc, gh, send } = page()
    doc.activeElement = gh
    send('keydown', gh, { key: 'Escape' })
    send('focusout', gh)
    expect(gh.classes.has('tip-off')).toBe(false)
  })

  it('hides a tooltip under the pointer, and shows it again when the pointer leaves, not when it moves onto the glyph', () => {
    const { lang, glyph, send } = page()
    lang.hovered = true
    send('keydown', lang, { key: 'Escape' })
    expect(lang.classes.has('tip-off')).toBe(true)
    send('pointerout', lang, { relatedTarget: glyph })
    expect(lang.classes.has('tip-off')).toBe(true)
    lang.hovered = false
    send('pointerout', lang, { relatedTarget: null })
    expect(lang.classes.has('tip-off')).toBe(false)
  })

  it('keeps a focused tooltip hidden when the pointer leaves it, and a hovered one when focus leaves it', () => {
    const { doc, gh, send } = page()
    doc.activeElement = gh
    gh.hovered = true
    send('keydown', gh, { key: 'Escape' })
    send('pointerout', gh, { relatedTarget: null })
    expect(gh.classes.has('tip-off')).toBe(true)
    send('focusout', gh)
    expect(gh.classes.has('tip-off')).toBe(true)
  })

  it('stops listening once taken off', () => {
    const { doc, gh, off, send } = page()
    off()
    doc.activeElement = gh
    send('keydown', gh, { key: 'Escape' })
    expect(gh.classes.has('tip-off')).toBe(false)
  })
})
