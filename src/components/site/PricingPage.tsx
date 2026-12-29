/** The pricing page: the free command line and the paid plan, Coming soon, with no price. */
import '@efolusi/meridian/marketing/FeatureMatrix.css'
import { FeatureMatrix } from '@efolusi/meridian/marketing/FeatureMatrix.js'
import { ROWS } from '@/content/catalog'
import { cliValue, PRICING } from '@/content/pricing'
import { REPO_URL } from '@/lib/cli-facts'
import { dictionaries, type Locale, pageHref } from '@/lib/i18n'
import { Faq } from './HomePage'
import { Glyph, Pic, StatusBadge, Text } from './parts'
import { SiteShell } from './SiteShell'

export function PricingPage({ locale }: { locale: Locale }) {
  const t = dictionaries[locale]
  const p = PRICING[locale]
  const L = locale === 'id'
  const paid = (ROWS.find((r) => r.key === 'runs')?.cells ?? []).filter((c) => c.s === 'soon')
  const plans = [
    { id: 'cli', name: p.cli, note: `${p.free}, ${p.noAccount}` },
    { id: 'paid', name: p.paid, note: t.status.soon },
  ]
  const groups = ROWS.map((r) => ({ id: r.key, label: L ? r.id : r.en }))
  // The paid plan's cells are blank to the eye, and a screen reader hears Coming soon in each: no tick for a plan that
  // does not exist yet, and the one visible Coming soon is its column heading.
  const paidCell = <span className="visually-hidden">{t.status.soon}</span>
  const features = ROWS.flatMap((r) =>
    r.cells.map((c) => ({ id: `${r.key}:${c.en}`, name: L ? c.id : c.en, group: r.key, values: { cli: cliValue(c), paid: paidCell } })),
  )
  return (
    <SiteShell locale={locale} path="/pricing">
      <section className="page-head" data-enter aria-labelledby="h1">
        <div className="wrap grid">
          <div className="c-6 sec-head">
            <h1 id="h1">{p.h1}</h1>
            <p className="t-lead e"><Text text={p.lede} /></p>
          </div>
          <div className="c-6 e-pic">
            <div className="ef-stage">
              <Pic name="pricing" locale={locale} alt={p.art} />
            </div>
          </div>
        </div>
      </section>
      <section className="plans-sec" aria-label={p.plans}>
        <div className="wrap plans">
          <div className="card plan plan-free">
            <div className="card-head">
              <span className="disc">
                <Glyph name="terminal" />
              </span>
              <StatusBadge status="today" t={t} />
            </div>
            <h2 className="t-h3">{p.cli}</h2>
            <p className="price">
              {p.free}
              <small>{p.noAccount}</small>
            </p>
            <p className="t-body"><Text text={p.cliBody} /></p>
            <ul>
              {p.points.map((point) => (
                <li key={point}>
                  <Glyph name="check" />
                  <span>
                    <Text text={point} />
                  </span>
                </li>
              ))}
            </ul>
            <div className="btn-row">
              <a className="btn btn-primary" href={pageHref(locale, '/download')}>
                <Glyph name="download" className="i-18" />
                {p.install}
              </a>
              <a className="btn btn-secondary" href={REPO_URL}>
                <Glyph name="github" className="i-18" />
                {p.readSource}
              </a>
            </div>
          </div>
          <div className="card plan plan-paid">
            <div className="card-head">
              <span className="disc disc-quiet">
                <Glyph name="monitor" />
              </span>
              <StatusBadge status="soon" t={t} />
            </div>
            <h2 className="t-h3">{p.paid}</h2>
            <p className="price">{p.noPrice}</p>
            <p className="t-body"><Text text={p.paidBody} /></p>
            <ul className="paid-list">
              {paid.map((c) => (
                <li key={c.en}>
                  <Glyph name={c.icon} />
                  <span>
                    <span className="soon-title">{L ? c.id : c.en}</span>
                    <Text text={L ? c.did : c.den} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <section className="matrix-sec" aria-labelledby="h-matrix">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="h-matrix">{p.matrixTitle}</h2>
          </div>
          <FeatureMatrix plans={plans} features={features} groups={groups} label={p.matrixTitle} lang={locale} />
        </div>
      </section>
      <section className="sec-tint" aria-labelledby="h-faq">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="h-faq">{p.faqTitle}</h2>
          </div>
          <Faq items={p.faq} />
        </div>
      </section>
    </SiteShell>
  )
}
