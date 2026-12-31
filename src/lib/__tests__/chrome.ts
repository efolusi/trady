import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'

/**
 * A headless Chrome driven over the DevTools protocol, with no package beyond Node's own WebSocket, for the tests
 * that read what a browser computed. --headless=new never shows a window. A test that needs it skips when
 * `chromePath()` is undefined, so a machine or a CI runner without Chrome stays green.
 */
const CHROME_PATHS: Record<string, string> = {
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  linux: '/usr/bin/google-chrome',
}

/** The Chrome to start: CHROME_PATH, or the usual place on this system; undefined when there is none. */
export function chromePath(): string | undefined {
  const path = process.env.CHROME_PATH ?? CHROME_PATHS[process.platform]
  return path && existsSync(path) ? path : undefined
}

/** The keys the tests press, as a keyboard sends them: without its text a key does not press a focused button. */
const KEYS = {
  Tab: { code: 'Tab', windowsVirtualKeyCode: 9 },
  Escape: { code: 'Escape', windowsVirtualKeyCode: 27 },
  Enter: { code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' },
  ' ': { code: 'Space', windowsVirtualKeyCode: 32, text: ' ' },
} as const

type Message = { id?: number; method?: string; params?: Record<string, unknown>; sessionId?: string; result?: unknown; error?: { message: string } }

export class Tab {
  constructor(
    private chrome: Chrome,
    readonly sessionId: string,
    private targetId: string,
  ) {}
  send<T = Record<string, unknown>>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    return this.chrome.send<T>(method, params, this.sessionId)
  }
  /** The value of an expression on the page; a promise is awaited. */
  async ev<T>(expression: string): Promise<T> {
    const r = await this.send<{ result: { value: T }; exceptionDetails?: { exception?: { description?: string }; text: string } }>('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  /**
   * Sets the window width (and a phone's touch and viewport below 600px) and the colour scheme the page sees, and
   * returns once the page's media queries see that width. The tab comes to the front and keeps focus emulated: a tab
   * in the background may measure with the media queries of its previous width, and its focused element matches no
   * :focus-visible.
   */
  async view(width: number, theme: 'light' | 'dark') {
    await this.send('Page.bringToFront')
    await this.send('Emulation.setFocusEmulationEnabled', { enabled: true })
    await this.send('Emulation.setDeviceMetricsOverride', { width, height: width < 600 ? 844 : 900, deviceScaleFactor: 1, mobile: width < 600 })
    await this.send('Emulation.setEmulatedMedia', {
      features: [
        { name: 'prefers-color-scheme', value: theme },
        { name: 'prefers-reduced-motion', value: 'reduce' },
      ],
    })
    // The viewport first: the media queries and the window both at the new width (innerWidth, not clientWidth, which
    // a classic scrollbar narrows), then two frames, so style and layout are those of that width before any measure.
    const at = `matchMedia('(min-width:${width}px) and (max-width:${width}px)').matches && innerWidth === ${width}`
    for (let i = 0; i < 100 && !(await this.ev<boolean>(at)); i++) await new Promise((r) => setTimeout(r, 20))
    if (!(await this.ev<boolean>(at))) throw new Error(`the page never saw the width ${width}px`)
    await this.frames()
  }
  /** Presses and releases a key, on the focused element. */
  async press(key: keyof typeof KEYS, { shift = false } = {}) {
    const { code, windowsVirtualKeyCode, ...text } = KEYS[key]
    const event = { key, code, windowsVirtualKeyCode, modifiers: shift ? 8 : 0 }
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', ...event, ...text })
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', ...event })
    await this.frames()
  }
  /** Moves the pointer to a viewport point, or to the middle of the first element `target` selects. */
  async hover(target: string | readonly [number, number]): Promise<readonly [number, number]> {
    const at =
      typeof target === 'string'
        ? await this.ev<[number, number]>(`(() => { const r = document.querySelector(${JSON.stringify(target)}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })()`)
        : target
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at[0], y: at[1] })
    await this.frames()
    return at
  }
  /** Presses and releases the left button there. */
  async click(target: string | readonly [number, number]) {
    const [x, y] = await this.hover(target)
    for (const type of ['mousePressed', 'mouseReleased']) await this.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
    await this.frames()
  }
  /** Resolves after the page has drawn two more frames. */
  frames() {
    return this.ev('new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(1))))')
  }
  /**
   * The colour [r, g, b] of each viewport pixel [x, y], read from one screenshot of the viewport as it stands. No clip:
   * Chrome reads a clip in document coordinates, and with a scrolled page and a sticky header the two ways of
   * placing it once read the page under the header and once the top of the document.
   */
  async pixels(points: ReadonlyArray<readonly [number, number]>): Promise<Array<[number, number, number]>> {
    const { data } = await this.send<{ data: string }>('Page.captureScreenshot', { format: 'png' })
    const png = readPng(Buffer.from(data, 'base64'))
    const scale = png.width / (await this.ev<number>('innerWidth'))
    return points.map(([x, y]) => {
      const i = (Math.floor(y * scale) * png.width + Math.floor(x * scale)) * png.channels
      return [png.data[i] ?? 0, png.data[i + 1] ?? 0, png.data[i + 2] ?? 0]
    })
  }
  close() {
    return this.chrome.send('Target.closeTarget', { targetId: this.targetId })
  }
}

export class Chrome {
  private id = 0
  private pending = new Map<number, (m: Message) => void>()
  private listeners = new Set<(m: Message) => void>()
  private constructor(
    private ws: WebSocket,
    private child: ChildProcess,
    private profile: string,
  ) {
    ws.addEventListener('message', (e) => {
      const m = JSON.parse(String(e.data)) as Message
      const done = m.id ? this.pending.get(m.id) : undefined
      if (m.id && done) {
        done(m)
        this.pending.delete(m.id)
      } else this.listeners.forEach((f) => f(m))
    })
  }

  static async start(path: string): Promise<Chrome> {
    const profile = mkdtempSync(join(tmpdir(), 'trady-site-browser-'))
    const args = ['--headless=new', '--use-mock-keychain', '--password-store=basic', '--hide-scrollbars', `--user-data-dir=${profile}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio',
      // A mouse that hovers, also on a machine with none (a CI runner), so (hover:hover) rules hold.
      '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4']
    // A Linux CI runner may not allow Chrome's sandbox; the page it opens is one this test wrote.
    if (process.platform === 'linux') args.push('--no-sandbox')
    const child = spawn(path, [...args, 'about:blank'], { stdio: 'ignore' })
    let port = 0
    for (let i = 0; i < 300 && !port; i++) {
      await new Promise((r) => setTimeout(r, 100))
      try {
        port = Number.parseInt(readFileSync(join(profile, 'DevToolsActivePort'), 'utf8'), 10) || 0
      } catch {
        // Chrome has not written the file yet
      }
    }
    if (!port) {
      child.kill()
      rmSync(profile, { recursive: true, force: true, maxRetries: 5 })
      throw new Error('Chrome did not open its debugging port')
    }
    const version = (await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()) as { webSocketDebuggerUrl: string }
    const ws = new WebSocket(version.webSocketDebuggerUrl)
    await new Promise((r) => ws.addEventListener('open', r, { once: true }))
    return new Chrome(ws, child, profile)
  }

  send<T>(method: string, params: Record<string, unknown> = {}, sessionId?: string): Promise<T> {
    return new Promise((resolve, reject) => {
      const id = ++this.id
      this.pending.set(id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result as T)))
      this.ws.send(JSON.stringify({ id, method, params, sessionId }))
    })
  }

  /**
   * Opens `url` and waits for its load (stylesheets included) and its fonts. With `answer`, every request of the tab
   * gets the file it returns, or fails: a page can stand at an https address with no server.
   */
  async open(url: string, answer?: (url: string) => { type: string; body: string } | undefined): Promise<Tab> {
    const { targetId } = await this.send<{ targetId: string }>('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await this.send<{ sessionId: string }>('Target.attachToTarget', { targetId, flatten: true })
    const tab = new Tab(this, sessionId, targetId)
    await tab.send('Page.enable')
    if (answer) {
      this.listeners.add((m) => {
        if (m.sessionId !== sessionId || m.method !== 'Fetch.requestPaused') return
        const { requestId, request } = m.params as { requestId: string; request: { url: string } }
        const file = answer(request.url)
        const sent = file
          ? tab.send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: file.type }], body: Buffer.from(file.body).toString('base64') })
          : tab.send('Fetch.failRequest', { requestId, errorReason: 'Failed' })
        // A request the page dropped meanwhile has nothing left to answer.
        sent.catch(() => {})
      })
      await tab.send('Fetch.enable')
    }
    const loaded = new Promise<void>((resolve) => {
      const f = (m: Message) => {
        if (m.sessionId === sessionId && m.method === 'Page.loadEventFired') {
          this.listeners.delete(f)
          resolve()
        }
      }
      this.listeners.add(f)
    })
    await tab.send('Page.navigate', { url })
    await loaded
    await tab.ev('document.fonts.ready.then(() => 1)')
    return tab
  }

  async stop() {
    this.ws.close()
    this.child.kill()
    await new Promise((r) => setTimeout(r, 200))
    rmSync(this.profile, { recursive: true, force: true, maxRetries: 5 })
  }
}

/** The pixels of an 8-bit RGB or RGBA PNG without interlacing, as Chrome's screenshots are, with no package. */
export function readPng(file: Buffer): { width: number; height: number; channels: number; data: Uint8Array } {
  let at = 8
  let width = 0
  let height = 0
  let channels = 0
  const idat: Buffer[] = []
  while (at < file.length) {
    const length = file.readUInt32BE(at)
    const type = file.toString('latin1', at + 4, at + 8)
    const body = file.subarray(at + 8, at + 8 + length)
    if (type === 'IHDR') {
      width = body.readUInt32BE(0)
      height = body.readUInt32BE(4)
      if (body[8] !== 8 || body[12] !== 0 || (body[9] !== 2 && body[9] !== 6)) throw new Error('not an 8-bit RGB or RGBA PNG without interlacing')
      channels = body[9] === 6 ? 4 : 3
    } else if (type === 'IDAT') idat.push(body)
    at += 12 + length
  }
  const raw = inflateSync(Buffer.concat(idat))
  const row = width * channels
  const data = new Uint8Array(row * height)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (row + 1)]
    for (let x = 0; x < row; x++) {
      const v = raw[y * (row + 1) + 1 + x] ?? 0
      const a = x >= channels ? (data[y * row + x - channels] ?? 0) : 0
      const b = y > 0 ? (data[(y - 1) * row + x] ?? 0) : 0
      const c = x >= channels && y > 0 ? (data[(y - 1) * row + x - channels] ?? 0) : 0
      const p = a + b - c
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)]
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      const add = [0, a, b, (a + b) >> 1, paeth][filter ?? 0] ?? 0
      data[y * row + x] = (v + add) & 255
    }
  }
  return { width, height, channels, data }
}
