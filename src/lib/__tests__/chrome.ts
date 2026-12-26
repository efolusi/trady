import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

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
    const at = `matchMedia('(min-width:${width}px) and (max-width:${width}px)').matches`
    for (let i = 0; i < 100 && !(await this.ev<boolean>(at)); i++) await new Promise((r) => setTimeout(r, 20))
    if (!(await this.ev<boolean>(at))) throw new Error(`the page never saw the width ${width}px`)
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
    const args = ['--headless=new', '--use-mock-keychain', '--password-store=basic', `--user-data-dir=${profile}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio']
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

  /** Opens `url` and waits for its load (stylesheets included) and its fonts. */
  async open(url: string): Promise<Tab> {
    const { targetId } = await this.send<{ targetId: string }>('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await this.send<{ sessionId: string }>('Target.attachToTarget', { targetId, flatten: true })
    const tab = new Tab(this, sessionId, targetId)
    await tab.send('Page.enable')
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
