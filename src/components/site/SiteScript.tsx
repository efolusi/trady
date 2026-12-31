'use client'

import { useEffect } from 'react'
import { rememberLanguage } from '@/lib/language'

/**
 * The behaviour of the page's own controls, attached once after hydration (the header brings its own): copy
 * buttons, the focus of a command that scrolls, the demo player, and the parts that move: each comes to rest within 5 seconds and plays
 * again when the visitor points at it or scrolls back to it; none has a button to start or pause it.
 * The pages are server components, so each control is plain markup this wires up; every part still reads and works as a document with JavaScript off (the menu,
 * theme and copy buttons are hidden then, and the clip keeps the browser's own controls). It also remembers the
 * language of the page (lib/language.ts).
 */
export function SiteScript({ command, copy, copied, failed }: { command: string; copy: string; copied: string; failed: string }) {
  useEffect(() => rememberLanguage(document, location.pathname), [])
  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const off: Array<() => void> = []
    const on = <K extends keyof HTMLElementEventMap>(el: EventTarget, type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      el.addEventListener(type, fn as EventListener)
      off.push(() => el.removeEventListener(type, fn as EventListener))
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

    // A command wider than its box scrolls sideways: only while it does, the box takes the focus, with the command
    // in its name, so the arrow keys can scroll it. Read again when a box changes its width and once the fonts are in.
    const boxes = [...document.querySelectorAll<HTMLElement>('.cmd code')]
    const fit = () => {
      for (const box of boxes) {
        const scrolls = box.scrollWidth > box.clientWidth
        for (const [name, value] of [['tabindex', '0'], ['role', 'group'], ['aria-label', `${command}: ${box.textContent}`]] as const)
          if (scrolls) box.setAttribute(name, value)
          else box.removeAttribute(name)
      }
    }
    fit()
    document.fonts?.ready.then(fit)
    if ('ResizeObserver' in window) {
      const sizes = new ResizeObserver(fit)
      for (const box of boxes) sizes.observe(box)
      off.push(() => sizes.disconnect())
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
  }, [command, copy, copied, failed])
  return null
}
