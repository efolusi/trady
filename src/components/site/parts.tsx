/**
 * The small parts every page draws with: interface glyphs, the isometric pictures, brand marks, text with
 * code spans, the copyable command, the terminal and the badges. Server components: none of them ships
 * JavaScript; the copy button and the other controls get their behaviour from SiteScript.
 */
import { Badge } from '@efolusi/meridian/display/Badge.js'
import { createElement, Fragment, type ReactNode } from 'react'
import { ART } from '@/lib/art'
import { LATEST_RELEASE } from '@/lib/cli-facts'
import { GLYPHS, type GlyphName } from '@/lib/glyphs'
import type { Dictionary, Locale, Status } from '@/lib/i18n'

/** An interface glyph, 24 by 24, stroke 2, decorative. `className` adds a size class such as `i-16`. */
export function Glyph({ name, className }: { name: GlyphName; className?: string }) {
  return (
    <svg
      className={className ? `i ${className}` : 'i'}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {GLYPHS[name].map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs }))}
    </svg>
  )
}

/**
 * One isometric picture in both forms: `d` for desktop and tablet, `p` the phone's zigzag. The markup is
 * the generated SVG of lib/art.ts, a constant with no input in it; the title names what it shows.
 */
export function Pic({ name, locale, alt }: { name: string; locale: Locale; alt: string }) {
  const svg = (v: 'd' | 'p') => {
    const id = `${name}-${v}-t`
    const markup = ART[`${name}-${v}-${locale}`]
    if (!markup) throw new Error(`No picture ${name}-${v}-${locale}`)
    return markup
      .replace('<svg ', `<svg role="img" aria-labelledby="${id}" `)
      .replace('>', `><title id="${id}">${escapeHtml(alt)}</title>`)
  }
  return (
    <>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: generated constant SVG from lib/art.ts */}
      <div className="pic-d d-only" dangerouslySetInnerHTML={{ __html: svg('d') }} />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: generated constant SVG from lib/art.ts */}
      <div className="pic-p p-only" dangerouslySetInnerHTML={{ __html: svg('p') }} />
    </>
  )
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/**
 * Brand marks of the tools trady works with, each its owner's trademark, used only to name the tool:
 * gilbarbara/logos (CC0-1.0). Black marks (GitHub, Apple, Codex, Cursor) turn light on the dark page.
 */
const BRANDS = {
  'claude-code': 'Claude Code',
  codex: 'Codex',
  cursor: 'Cursor',
  gemini: 'Gemini CLI',
  github: 'GitHub',
  homebrew: 'Homebrew',
  'linux-tux': 'Linux',
  apple: 'Apple',
  'ffmpeg-icon': 'FFmpeg',
  'microsoft-windows-icon': 'Windows',
  telegram: 'Telegram',
  'mastodon-icon': 'Mastodon',
  bluesky: 'Bluesky',
} as const
export type BrandName = keyof typeof BRANDS
const INK = new Set<BrandName>(['github', 'apple', 'codex', 'cursor'])
export const brandName = (name: BrandName) => BRANDS[name]

export function Brand({ name }: { name: BrandName }) {
  return (
    <img
      src={`/brands/${name}.svg`}
      alt={BRANDS[name]}
      width={26}
      height={26}
      className={INK.has(name) ? 'ink' : undefined}
      loading="lazy"
    />
  )
}

/**
 * Text with `code` and **strong** spans, and [links](https://…) to an https or mailto address. A word that holds a
 * hyphen (`AGPL-3.0`, `whisper-cli`, `Undang-Undang`) is one unbreakable piece, so a line never breaks inside a word.
 * With `keep`, a code span of at most that many characters carries the class `keep` (a stylesheet keeps it on one
 * line), and a longer one may also break after each `/` of an address.
 */
export function Text({ text, keep }: { text: string; keep?: number }) {
  return (
    <>
      {text.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\((?:https:\/\/|mailto:)[^)\s]+\))/).map((part, i) => {
        const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part)
        if (link)
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one string never reorder
            <a key={i} href={link[2]}>
              <Words text={link[1] ?? ''} />
            </a>
          )
        if (part.startsWith('`') && part.endsWith('`') && part.length > 1)
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one string never reorder
            <code key={i} className={keep !== undefined && part.length - 2 <= keep ? 'keep' : undefined}>
              <Words text={part.slice(1, -1)} slashes={keep !== undefined} />
            </code>
          )
        if (part.startsWith('**') && part.endsWith('**') && part.length > 3)
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one string never reorder
            <strong key={i}>
              <Words text={part.slice(2, -2)} />
            </strong>
          )
        // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one string never reorder
        return <Words key={i} text={part} />
      })}
    </>
  )
}

/**
 * A command as words: the line breaks only at spaces, never at the hyphen of a flag or a name (`--to`, `whisper-cli`):
 * each word that holds a hyphen is one unbreakable piece (`.nw`). The characters stay the ones a shell reads, so a
 * command selected and copied by hand runs. With `slashes`, a long address may also break after each `/`, and then
 * each piece between two slashes that holds a hyphen is the unbreakable one (`ggml-base.bin`). With `dots` too, the host
 * of an address may break after each dot (`raw.githubusercontent.com`), for a box narrower than the host.
 */
export function Words({ text, slashes = false, dots = false }: { text: string; slashes?: boolean; dots?: boolean }) {
  const piece = (part: string) => (part.includes('-') ? <span className="nw">{part}</span> : part)
  const host = (part: string) =>
    part.split('.').map((label, i, all) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: the labels of one host never reorder
      <Fragment key={i}>
        {piece(label)}
        {i < all.length - 1 ? (
          <>
            .<wbr />
          </>
        ) : null}
      </Fragment>
    ))
  return (
    <>
      {text.split(' ').map((word, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the words of one command never reorder
        <Fragment key={i}>
          {i > 0 ? ' ' : null}
          {slashes && word.includes('/')
            ? word.split('/').map((part, j, all) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: the pieces of one address never reorder
                <Fragment key={j}>
                  {dots && j === 2 && word.includes('://') ? host(part) : piece(part)}
                  {j < all.length - 1 ? (
                    <>
                      /<wbr />
                    </>
                  ) : null}
                </Fragment>
              ))
            : piece(word)}
        </Fragment>
      ))}
    </>
  )
}

/** A command to copy: the prompt is out of the copied text and out of a screen reader's reach. */
export function Cmd({ command, t, id }: { command: string; t: Dictionary; id: string }) {
  return (
    <div className="cmd">
      <span className="prompt" aria-hidden="true">
        $
      </span>
      <code id={id}>{command}</code>
      <button className="copy" type="button" data-copy={id} aria-label={t.copy.aria}>
        <Glyph name="copy" className="i-16 i-copy" />
        <Glyph name="check" className="i-16 i-done" />
        <span className="lbl">{t.copy.label}</span>
      </button>
    </div>
  )
}

export function Version() {
  return <span className="badge badge-ver">Trady {LATEST_RELEASE}</span>
}

/**
 * A terminal: a title bar, lines of a session (built by the caller from spans with the classes p, c, o, s,
 * n, k, h), and an optional note under it. The block can take focus, so a keyboard can scroll a long line.
 */
export function Term({ title, children, foot, id }: { title: string; children: ReactNode; foot?: string; id?: string }) {
  return (
    <div className="term">
      <div className="term-bar">
        <span className="term-title">
          <Glyph name="terminal" className="i-16" />
          {title}
        </span>
        <Version />
      </div>
      {/* A named region: a <pre> alone is a generic element, which may not carry a name.
          biome-ignore lint/a11y/noNoninteractiveTabindex: a keyboard scrolls the block when a line is long */}
      <pre id={id} tabIndex={0} role="region" aria-label={title}>
        {children}
      </pre>
      {foot ? (
        <div className="term-foot">
          <span>{foot}</span>
        </div>
      ) : null}
    </div>
  )
}

/** One line of a terminal session: `$ command`. */
export function Prompt({ command, mark = '$' }: { command: string; mark?: string }) {
  return (
    <>
      <span className="p">{mark}</span>{' '}
      <span className="c">
        <Words text={command} />
      </span>
    </>
  )
}

/** The badge of the page parts (not the Meridian FeatureCard badge): available now or coming soon. */
export function StatusBadge({ status, t }: { status: Status; t: Dictionary }) {
  return status === 'today' ? (
    <span className="badge badge-ok">
      <Glyph name="check" />
      {t.status.today}
    </span>
  ) : (
    <span className="badge badge-soon">
      <Glyph name="clock" />
      {t.status.soon}
    </span>
  )
}

/** Meridian's Badge, size page: the success or the soon variant, with the site's glyph before the words. */
export function EfBadge({ status, t, label }: { status: Status; t: Dictionary; label?: string }) {
  return (
    <Badge variant={status === 'today' ? 'success' : 'soon'} size="page">
      <Glyph name={status === 'today' ? 'check' : 'clock'} />
      {label ?? t.status[status]}
    </Badge>
  )
}
