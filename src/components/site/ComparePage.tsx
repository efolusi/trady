/**
 * The compare page: Trady beside a web clipping service and cutting by hand, and when another way fits better. The
 * cards of that section carry no badge: each says in its own words what Trady does today and what is coming soon.
 */
import { COMPARE, type CompareCell } from '@/content/compare'
import type { Locale } from '@/lib/i18n'
import { Glyph, Pic, Text } from './parts'
import { SiteShell } from './SiteShell'

function Cell({ cell: [kind, text] }: { cell: CompareCell }) {
  return (
    <div className={`cell ${kind}`}>
      <Glyph name={kind === 'yes' ? 'check' : 'minus'} />
      <span>
        <Text text={text} />
      </span>
    </div>
  )
}

export function ComparePage({ locale }: { locale: Locale }) {
  const c = COMPARE[locale]
  return (
    <SiteShell locale={locale} path="/compare">
      <section className="page-head" data-enter aria-labelledby="h1">
        <div className="wrap grid">
          <div className="c-6 sec-head">
            <h1 id="h1">{c.h1}</h1>
            <p className="t-lead e"><Text text={c.lede} /></p>
          </div>
          <div className="c-6 e-pic">
            <div className="ef-stage">
              <Pic name="compare" locale={locale} alt={c.art} />
            </div>
          </div>
        </div>
      </section>
      <section aria-labelledby="h-table">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="h-table">{c.tableTitle}</h2>
          </div>
          {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a keyboard scrolls the table when it is wider than the page */}
          <div className="table-wrap stack" tabIndex={0} role="region" aria-labelledby="h-table">
            <table className="ctable">
              <thead>
                <tr>
                  <th scope="col">
                    <span className="visually-hidden">{c.question}</span>
                  </th>
                  <th scope="col" className="us">
                    Trady
                  </th>
                  <th scope="col">{c.columns[0]}</th>
                  <th scope="col">{c.columns[1]}</th>
                </tr>
              </thead>
              <tbody>
                {c.rows.map(([q, a, b, d]) => (
                  <tr key={q}>
                    <th scope="row">{q}</th>
                    <td className="us" data-label="Trady">
                      <Cell cell={a} />
                    </td>
                    <td data-label={c.columns[0]}>
                      <Cell cell={b} />
                    </td>
                    <td data-label={c.columns[1]}>
                      <Cell cell={d} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="scroll-hint stack-hint t-small">
            <Glyph name="arrow-right" className="i-16" />
            {c.scrollHint}
          </p>
        </div>
      </section>
      <section className="sec-tint" aria-labelledby="h-fit">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="h-fit">{c.fitTitle}</h2>
          </div>
          <div className="grid">
            {c.fits.map(([icon, h, b]) => (
              <div className="card c-4" key={h}>
                <span className="card-head">
                  <span className="disc disc-quiet">
                    <Glyph name={icon} />
                  </span>
                </span>
                <h3>{h}</h3>
                <p className="t-body">
                  <Text text={b} />
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </SiteShell>
  )
}
