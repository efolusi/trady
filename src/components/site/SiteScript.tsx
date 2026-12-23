'use client'

import { useEffect } from 'react'
import { nextTheme, THEME_STORAGE_KEY } from '@/lib/theme'

/**
 * The behaviour of the page's controls, attached once after hydration: the phone menu, the theme switch,
 * copy buttons, the demo player, and the parts that move: each comes to rest within 5 seconds and plays
 * again when the visitor points at it or scrolls back to it; none has a button to start or pause it.
 * The pages are server components, so each control is plain markup this wires up; every part still reads and works as a document with JavaScript off (the menu,
 * theme and copy buttons are hidden then, and the clip keeps the browser's own controls).
 */
export function SiteScript({ copy, copied, failed }: { copy: string; copied: string; failed: string }) {
  useEffect(() => {
    const root = document.documentElement
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const off: Array<() => void> = []
    const on = <K extends keyof HTMLElementEventMap>(el: EventTarget, type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      el.addEventListener(type, fn as EventListener)
      off.push(() => el.removeEventListener(type, fn as EventListener))
    }

    // The phone menu: aria-expanded says its state; Escape closes it and gives focus back to the button.
    const menu = document.getElementById('menu')
    const panel = document.getElementById('mnav')
    if (menu && panel) {
      const set = (open: boolean) => {
        menu.setAttribute('aria-expanded', String(open))
        panel.hidden = !open
      }
      on(menu, 'click', () => set(menu.getAttribute('aria-expanded') !== 'true'))
      on(document, 'keydown', (e) => {
        if (e.key === 'Escape' && !panel.hidden) {
          set(false)
          menu.focus()
        }
      })
    }

    // The theme switch: transitions are held for one frame, so the colours change at once.
    const theme = document.querySelector<HTMLButtonElement>('.theme-btn')
    if (theme) {
      const label = () =>
        theme.setAttribute('aria-label', root.dataset.theme === 'dark' ? (theme.dataset.toLight ?? '') : (theme.dataset.toDark ?? ''))
      label()
      on(theme, 'click', () => {
        root.classList.add('no-t')
        const value = nextTheme(root.dataset.theme)
        root.dataset.theme = value
        try {
          localStorage.setItem(THEME_STORAGE_KEY, value)
        } catch {}
        label()
        getComputedStyle(root).color
        requestAnimationFrame(() => root.classList.remove('no-t'))
      })
    }

    // Copy a command (the text without the prompt). The label says Copied only once the clipboard took it, and says so
    // when it did not; the status region tells a screen reader either way (WCAG 4.1.3).
    const status = document.getElementById('copy-status')
    for (const button of document.querySelectorAll<HTMLButtonElement>('.copy[data-copy]')) {
      on(button, 'click', () => {
        const text = document.getElementById(button.dataset.copy ?? '')?.textContent ?? ''
        const lbl = button.querySelector('.lbl')
        const show = (ok: boolean) => {
          const word = ok ? copied : failed
          button.classList.toggle('done', ok)
          button.classList.toggle('failed', !ok)
          if (lbl) lbl.textContent = word
          if (status) status.textContent = word
          setTimeout(() => {
            button.classList.remove('done', 'failed')
            if (lbl) lbl.textContent = copy
            if (status) status.textContent = ''
          }, 1600)
        }
        if (!navigator.clipboard) return show(false)
        navigator.clipboard.writeText(text).then(
          () => show(true),
          () => show(false),
        )
      })
    }

    // The demo player: our own play control; the browser's controls stay for a page without JavaScript.
    const video = document.getElementById('demo-video') as HTMLVideoElement | null
    const playButton = document.querySelector<HTMLButtonElement>('.player-play')
    if (video && playButton) {
      video.removeAttribute('controls')
      const sync = () => {
        const playing = !video.paused && !video.ended
        playButton.classList.toggle('playing', playing)
        const lbl = playButton.querySelector('.lbl')
        if (lbl) lbl.textContent = (playing ? playButton.dataset.pause : playButton.dataset.play) ?? ''
      }
      on(playButton, 'click', () => {
        if (video.paused || video.ended) video.play().catch(() => {})
        else video.pause()
      })
      for (const type of ['play', 'pause', 'ended'] as const) on(video, type, sync)
    }

    // Motion comes to rest within 5 s on its finished frame and plays again when the visitor points at it or
    // scrolls back to it. Under reduced motion nothing plays: the
    // finished frame stands. `play` sets the class .run again, which restarts the CSS animation.
    const observers: IntersectionObserver[] = []
    const whenSeen = (el: Element, fn: () => void, again = false) => {
      if (!('IntersectionObserver' in window)) return fn()
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue
            fn()
            if (!again) io.disconnect()
          }
        },
        { threshold: 0.4 },
      )
      io.observe(el)
      observers.push(io)
    }
    const play = (el: Element) => {
      el.classList.remove('run')
      void (el as HTMLElement).offsetWidth
      el.classList.add('run')
    }
    if (!still) {
      for (const el of document.querySelectorAll('.karaoke, .ef-stage')) {
        whenSeen(el, () => play(el), true)
        on(el, 'pointerenter', () => play(el))
      }
    }
    for (const counter of document.querySelectorAll<HTMLElement>('.ef-counter')) {
      const live = counter.querySelector('.ef-counter__live')
      const value = Number(counter.dataset.value)
      counter.setAttribute('data-done', '')
      if (still || !value || !live) continue
      whenSeen(
        counter,
        () => {
          counter.removeAttribute('data-done')
          const start = performance.now()
          const step = (now: number) => {
            const k = Math.min(1, (now - start) / 900)
            live.textContent = String(Math.round(value * (1 - (1 - k) ** 3)))
            if (k < 1) requestAnimationFrame(step)
            else counter.setAttribute('data-done', '')
          }
          requestAnimationFrame(step)
        },
        true,
      )
    }
    // Meridian's Reveal states (its stylesheet): a part below the fold waits as "pending" and shows once it is seen.
    // Set here, not by the Reveal component, whose fallback timer shows the part while it is still off screen and fades
    // it in where nobody looks. Without a script, or with reduced motion, the part simply stands.
    if (!still) {
      for (const el of document.querySelectorAll<HTMLElement>('[data-reveal]')) {
        if (el.getBoundingClientRect().top < innerHeight) continue
        el.setAttribute('data-reveal', 'pending')
        whenSeen(el, () => el.setAttribute('data-reveal', 'shown'))
      }
    }
    for (const el of document.querySelectorAll('.big-quote mark, .hand-line')) {
      if (still) el.classList.add('on')
      else
        whenSeen(
          el,
          () => {
            el.classList.remove('on')
            void (el as HTMLElement).offsetWidth
            el.classList.add('on')
          },
          true,
        )
    }

    return () => {
      for (const fn of off) fn()
      for (const io of observers) io.disconnect()
    }
  }, [copy, copied, failed])
  return null
}
