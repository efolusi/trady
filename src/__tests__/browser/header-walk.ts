import type { ElementHandle, JSHandle, Page } from 'playwright-core'

/**
 * A keyboard walk that knows no class, no order and no wording of the header: the controls to reach are the links and
 * buttons the page shows in its banner, so it holds for any header that is built of real links and buttons. It says that
 * a ring is drawn, not that the ring has enough contrast; the pictures of the stops show that to a reader.
 */
export interface Stop {
  name: string
  problems: string[]
}

type Control = ElementHandle<HTMLElement>

/** The links and buttons the banner shows now. */
export function bannerControls(page: Page): Promise<Control[]> {
  const banner = page.getByRole('banner')
  return banner.getByRole('link').or(banner.getByRole('button')).filter({ visible: true }).elementHandles() as Promise<Control[]>
}

/**
 * The shadow of every link and button without focus. Taken once, before the first press: a skip link has a shadow at
 * all times, and a menu that opens may have moved the focus into itself already.
 */
export type Rest = JSHandle<Map<Element, string>>
export const shadowsAtRest = (page: Page): Promise<Rest> =>
  page.evaluateHandle(() => new Map<Element, string>([...document.querySelectorAll('a[href], button')].map((el) => [el, getComputedStyle(el).boxShadow])))

/** What is wrong with the focused element as a stop. */
function readStop(page: Page, shadowsBefore: Rest): Promise<Stop> {
  return page.evaluate((before) => {
    const el = document.activeElement as HTMLElement | null
    if (!el || el === document.body) return { name: '(nothing)', problems: ['focus is on no control'] }
    const name = el.getAttribute('aria-label') ?? el.innerText.trim()
    const problems: string[] = []
    const box = el.getBoundingClientRect()
    if (box.width < 1 || box.height < 1 || box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight)
      problems.push('it is not whole on the screen')
    const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
    if (!top || !el.contains(top)) problems.push('something covers it')
    // A ring is an outline, or a shadow that is not there without focus.
    const style = getComputedStyle(el)
    const outline = style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) >= 1 && !/(, 0\)|\/ 0\)|^transparent)$/.test(style.outlineColor)
    const shadow = style.boxShadow !== 'none' && style.boxShadow !== (before.get(el) ?? 'none')
    if (!el.matches(':focus-visible') || !(outline || shadow)) problems.push('it shows no focus ring')
    return { name, problems }
  }, shadowsBefore)
}

/**
 * Presses Tab, from where the focus is, until every control of the banner but those in `known` had the focus, and
 * returns each stop on the way. A control that has the focus already is the first stop, because a menu may move the
 * focus into itself when it opens. `onStop` runs while the stop has the focus. A control that was never reached comes
 * back as a stop with that problem. The walk ends at the last control and not after it, because leaving an open menu
 * may close it.
 */
export async function walkBanner(page: Page, rest: Rest, onStop: (index: number) => Promise<void> = async () => {}, known: Control[] = []): Promise<Stop[]> {
  const controls = await bannerControls(page)
  const isKnown = await page.evaluate(({ els, seen }) => els.map((el) => seen.includes(el)), { els: controls, seen: known })
  const left = new Set([...controls.keys()].filter((at) => !isKnown[at]))
  const stops: Stop[] = []
  const focused = () => page.evaluate((els) => els.findIndex((el) => el === document.activeElement), controls)
  const record = async (at: number) => {
    // Read again for half a second: a ring or a skip link may take a moment to arrive.
    let stop = await readStop(page, rest)
    for (let i = 0; i < 10 && stop.problems.length > 0; i++) {
      await page.waitForTimeout(50)
      stop = await readStop(page, rest)
    }
    await onStop(stops.length)
    stops.push(stop)
    left.delete(at)
  }
  const start = await focused()
  if (left.has(start)) await record(start)
  // A few presses more than there are controls: a skip link may stand before the banner.
  for (let i = 0; i < controls.length + 4 && left.size > 0; i++) {
    await page.keyboard.press('Tab')
    await record(await focused())
  }
  for (const at of left) {
    const name = await controls[at]?.evaluate((el) => el.getAttribute('aria-label') ?? el.textContent?.trim() ?? '')
    stops.push({ name: name ?? '', problems: ['Tab never reaches it'] })
  }
  return stops
}

/** The problems of a walk, one line each. */
export const problemsOf = (stops: Stop[]) => stops.flatMap((s) => s.problems.map((p) => `"${s.name}": ${p}`))
