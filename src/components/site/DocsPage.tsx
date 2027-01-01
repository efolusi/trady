/**
 * The docs page: the quick start, the guides (on this site or on GitHub, each card says which), every command of the
 * newest release, the exit codes, and what an agent reads.
 */
import { COMMAND_ROWS, DOCS } from '@/content/docs'
import { EXIT_CODES } from '@/lib/cli-facts'
import { dictionaries, type Locale, pageHref } from '@/lib/i18n'
import { docsArticle } from '@/lib/search'
import { Brand, brandName, Glyph, Pic, Prompt, Term, Text, Words } from './parts'
import { SiteShell } from './SiteShell'

const AGENTS = ['claude-code', 'codex', 'cursor', 'gemini'] as const

export function DocsPage({ locale }: { locale: Locale }) {
  const d = DOCS[locale]
  return (
    <SiteShell locale={locale} path="/docs" records={[docsArticle(locale, d.h1, dictionaries[locale].meta['/docs'].description)]}>
      <section className="page-head" data-enter aria-labelledby="h1">
        <div className="wrap grid">
          <div className="c-6 sec-head">
            <h1 id="h1">{d.h1}</h1>
            <p className="t-lead e"><Text text={d.lede} /></p>
            <div className="e" id="first-steps">
              <Term title={d.quick} foot={d.quickFoot}>
                <Prompt command="trady source add ep1 ./episode.mp4" />
                {'\n'}
                <Prompt command="trady clip create ep1 --to ./clips" />
                {'\n'}
                <Prompt command="trady clip list ep1" />
              </Term>
            </div>
          </div>
          <div className="c-6 e-pic">
            <div className="ef-stage">
              <Pic name="docs" locale={locale} alt={d.art} />
            </div>
          </div>
        </div>
      </section>
      <section className="sec-tint" aria-labelledby="h-guides">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="h-guides">{d.guidesTitle}</h2>
          </div>
          <div className="doc-cards">
            {d.cards.map(([icon, h, b, to]) => {
              const away = to.startsWith('https://')
              return (
                <a className="card" href={away ? to : pageHref(locale, to)} key={h}>
                  <span className="disc">
                    <Glyph name={icon} />
                  </span>
                  <Glyph name={away ? 'arrow-up-right' : 'arrow-right'} className="go" />
                  <h3>{h}</h3>
                  <p className="t-body">
                    <Text text={b} />
                  </p>
                  <p className="card-dest t-small">
                    <Glyph name={away ? 'github' : 'house'} className="i-16" />
                    {away ? d.onGithub : d.onSite}
                  </p>
                </a>
              )
            })}
          </div>
        </div>
      </section>
      <section id="commands" aria-labelledby="h-cmd">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="h-cmd">{d.commandsTitle}</h2>
            <p className="t-lead">
              <Text text={d.commandsLede} />
            </p>
          </div>
          {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a keyboard scrolls the table when it is wider than the page */}
          <div className="table-wrap" tabIndex={0} role="region" aria-labelledby="h-cmd">
            {/* Explicit roles: on a phone each command stacks over its text (display:block), which can drop table meaning for a screen reader. */}
            <table className="cmd-table cmd-list" role="table">
              <thead role="rowgroup">
                <tr role="row">
                  <th scope="col" role="columnheader">{d.command}</th>
                  <th scope="col" role="columnheader">{d.what}</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {d.groups.map(([group, texts], g) => [
                  <tr className="cmd-group" role="row" key={group}>
                    <td role="cell" colSpan={2}>{group}</td>
                  </tr>,
                  ...(COMMAND_ROWS[g] ?? []).map(([anchor, usage], i) => (
                    <tr id={anchor} role="row" key={anchor}>
                      <td role="cell">
                        <code>
                          <Words text={usage} />
                        </code>
                      </td>
                      <td role="cell">
                        <Text text={texts[i] ?? ''} />
                      </td>
                    </tr>
                  )),
                ])}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <section className="sec-tint" id="errors" aria-labelledby="h-errors">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="h-errors">{d.errorsTitle}</h2>
            <p className="t-lead">
              <Text text={d.errorsLede} />
            </p>
          </div>
          <div className="table-wrap">
            <table className="cmd-table exit-table">
              <thead>
                <tr>
                  <th scope="col">{d.exitHead[0]}</th>
                  <th scope="col">{d.exitHead[1]}</th>
                </tr>
              </thead>
              <tbody>
                {EXIT_CODES.map(([name, code], i) => (
                  <tr key={name}>
                    <td>
                      <code>{code}</code>
                    </td>
                    <td>{d.exits[i]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <section id="agents" aria-labelledby="h-agents">
        <div className="wrap split">
          <div className="sec-head">
            <h2 id="h-agents">{d.agentsTitle}</h2>
            <p className="t-lead">
              <Text text={d.agentsLede} />
            </p>
            <div className="agents">
              {AGENTS.map((n) => (
                <span className="agent-chip" key={n}>
                  <Brand name={n} />
                  {brandName(n)}
                </span>
              ))}
            </div>
          </div>
          <Term title="agent skill install">
            <Prompt command="trady agent skill install" />
            {'            '}
            <span className="o"># Claude Code, Codex, Cursor, Gemini CLI</span>
            {'\n'}
            <Prompt command="trady agent skill install --project" />
            {'  '}
            <span className="o"># {d.skillComments[0]}</span>
            {'\n'}
            <Prompt command="trady agent skill install --dry-run" />
            {'  '}
            <span className="o"># {d.skillComments[1]}</span>
          </Term>
        </div>
      </section>
    </SiteShell>
  )
}
