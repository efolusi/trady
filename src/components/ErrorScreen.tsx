'use client'

import { usePathname } from 'next/navigation'

/**
 * What a reader sees when a page throws, shared by app/error.tsx and
 * app/global-error.tsx.
 *
 * Next's own fallback is a bare "Application error" line on a white page,
 * which reads as the site being down and tells nobody what to do. This keeps
 * the site's type and buttons, offers the two things that help (try again,
 * go home) and never prints the error itself: messages and stacks are for the
 * server logs, and Next already strips them from production builds anyway.
 * The digest is shown because it is an opaque id support can match to a log
 * line, not a detail of the failure.
 */
const COPY = {
  en: {
    eyebrow: 'Something went wrong',
    title: 'This page could not load.',
    body: 'It may be a hiccup on our side. Try again, and if it keeps happening, head back to the home page and start from there.',
    retry: 'Try again',
    home: 'Go to the home page',
    reference: 'Reference',
  },
  id: {
    eyebrow: 'Terjadi kesalahan',
    title: 'Halaman ini gagal dimuat.',
    body: 'Mungkin ada gangguan sesaat di sisi kami. Coba lagi, dan kalau masih terjadi, kembali ke halaman utama lalu mulai dari sana.',
    retry: 'Coba lagi',
    home: 'Ke halaman utama',
    reference: 'Kode referensi',
  },
} as const

/** Indonesian under /id, English everywhere else, which is how the site is split. */
export function errorLocale(pathname: string | null): 'en' | 'id' {
  return pathname !== null && /^\/id(?=\/|$)/.test(pathname) ? 'id' : 'en'
}

export function ErrorScreen({
  digest,
  onRetry,
}: {
  digest?: string | undefined
  onRetry: () => void
}): React.JSX.Element {
  const pathname = usePathname()
  const locale = errorLocale(pathname)
  const copy = COPY[locale]
  // `/` has no page of its own, so home is the landing page of the language.
  const home = `/${locale}`

  const content = (
    <section className="page-head">
      <div className="wrap">
        <div className="sec-head" role="alert">
          <p className="t-small">{copy.eyebrow}</p>
          <h1>{copy.title}</h1>
          <p className="t-lead">{copy.body}</p>
          <div className="btn-row">
            <button className="btn btn-primary" type="button" onClick={onRetry}>
              {copy.retry}
            </button>
            <a href={home} className="btn btn-secondary">
              {copy.home}
            </a>
          </div>
          {digest ? (
            <p className="t-small">
              {copy.reference}: <code>{digest}</code>
            </p>
          ) : null}
        </div>
      </div>
    </section>
  )

  return (
    <main id="main" tabIndex={-1}>
      {content}
    </main>
  )
}
