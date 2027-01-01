/**
 * The download page: the four ways to install the newest release (Homebrew, the install script, Scoop, the archives,
 * each archive a link to its file in the release), what else it needs, and the check. The install script stands on
 * the macOS and the Linux card, since it installs on both. Its whole `curl` line shows: it wraps at its spaces, after
 * each `/` of its address and after each dot of the host, never inside a word or at the hyphen of a flag (nowrap
 * spans, plain hyphens, so a hand copy runs), the lines under the copy button use the whole box, the box grows, and
 * its `$` stands at the first line. In the table of what else it needs a command of up to KEEP characters stays on
 * one line on a wide screen; a longer one breaks at a space or after a `/`. Under 761px the table stacks into one
 * block per program.
 */
import { DOWNLOAD } from '@/content/download'
import { ARCHIVES, archiveUrl, BREW_INSTALL_COMMAND, INSTALL_COMMAND, LATEST_RELEASE, NETWORK_LINE, RELEASES_URL, SCOOP_COMMANDS } from '@/lib/cli-facts'
import { type Dictionary, dictionaries, type Locale } from '@/lib/i18n'
import { Brand, Cmd, Glyph, Pic, Prompt, Term, Text, Words } from './parts'
import { SiteShell } from './SiteShell'

/** The longest command in the table of what else it needs that a wide screen keeps on one line (`winget install Gyan.FFmpeg`). */
export const KEEP = 30

function Files({ names }: { names: readonly string[] }) {
  return (
    <ul className="files">
      {names.map((n) => (
        <li key={n}>
          <a href={archiveUrl(n)}>
            <Glyph name="package" className="i-16" />
            {n}
          </a>
        </li>
      ))}
    </ul>
  )
}

/** The install script's line with its copy button, on the macOS and the Linux card. */
function InstallScript({ id, t }: { id: string; t: Dictionary }) {
  return (
    <div className="cmd cmd-long">
      <span className="prompt" aria-hidden="true">
        $
      </span>
      <code id={id}>
        <Words text={INSTALL_COMMAND} slashes dots />
      </code>
      <button className="copy" type="button" data-copy={id} aria-label={t.copy.aria}>
        <Glyph name="copy" className="i-16 i-copy" />
        <Glyph name="check" className="i-16 i-done" />
        <span className="lbl">{t.copy.label}</span>
      </button>
    </div>
  )
}

export function DownloadPage({ locale }: { locale: Locale }) {
  const t = dictionaries[locale]
  const d = DOWNLOAD[locale]
  return (
    <SiteShell locale={locale} path="/download" title={t.download}>
      <section className="page-head" data-enter aria-labelledby="h1">
        <div className="wrap grid">
          <div className="c-6 sec-head">
            <h1 id="h1">{d.h1}</h1>
            <p className="t-lead e"><Text text={d.lede} /></p>
            <div className="e">
              <Cmd command={BREW_INSTALL_COMMAND} t={t} id="c1" />
            </div>
          </div>
          <div className="c-6 e-pic">
            <div className="ef-stage">
              <Pic name="download" locale={locale} alt={d.art} />
            </div>
          </div>
        </div>
      </section>
      <section aria-labelledby="h-os">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="h-os">{d.osTitle}</h2>
          </div>
          <div className="os-cards">
            <div className="card os">
              <span className="brand">
                <Brand name="apple" />
              </span>
              <h3>macOS</h3>
              <p className="t-body"><Text text={d.mac} /></p>
              <Cmd command={BREW_INSTALL_COMMAND} t={t} id="c2" />
              <p className="t-body"><Text text={d.script} /></p>
              <InstallScript id="c3" t={t} />
              <Files names={ARCHIVES.darwin} />
            </div>
            <div className="card os">
              <span className="brand">
                <Brand name="linux-tux" />
              </span>
              <h3>Linux</h3>
              <p className="t-body"><Text text={d.script} /></p>
              <InstallScript id="c4" t={t} />
              <Files names={ARCHIVES.linux} />
            </div>
            <div className="card os">
              <span className="brand">
                <Brand name="microsoft-windows-icon" />
              </span>
              <h3>Windows</h3>
              <p className="t-body"><Text text={d.windows} /></p>
              <Term title="PowerShell">
                {SCOOP_COMMANDS.map((command, i) => (
                  <span key={command}>
                    {i > 0 ? '\n' : null}
                    <Prompt command={command} mark=">" />
                  </span>
                ))}
              </Term>
              <Files names={ARCHIVES.windows} />
              <a className="btn btn-secondary" href={`${RELEASES_URL}/tag/${LATEST_RELEASE}`}>
                <Glyph name="external-link" className="i-18" />
                {d.releases}
              </a>
            </div>
          </div>
        </div>
      </section>
      <section className="sec-tint" aria-labelledby="h-needs">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="h-needs">{d.needsTitle}</h2>
            <p className="t-lead"><Text text={d.needsLede} /></p>
          </div>
          {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a keyboard scrolls the table when it is wider than the page */}
          <div className="table-wrap stack" tabIndex={0} role="region" aria-labelledby="h-needs">
            {/* Explicit roles: the table stacks into blocks on a phone (display:block), which can drop table meaning for a screen reader. */}
            <table className="needs" role="table">
              <thead role="rowgroup">
                <tr role="row">
                  {d.needsHead.map((h) => (
                    <th scope="col" role="columnheader" key={h}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody role="rowgroup">
                {d.needs.map(([program, what, how]) => (
                  <tr key={program} role="row">
                    <th scope="row" role="rowheader">
                      <code>{program}</code>
                    </th>
                    <td role="cell" data-label={d.needsHead[1]}>
                      <Text text={what} />
                    </td>
                    <td role="cell" data-label={d.needsHead[2]}>
                      <Text text={how} keep={KEEP} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <section aria-labelledby="h-check">
        <div className="wrap split">
          <div className="sec-head">
            <h2 id="h-check">{d.checkTitle}</h2>
            <p className="t-lead">
              <Text text={d.checkLede} />
            </p>
          </div>
          <Term title={d.firstRun} foot={d.firstRunFoot}>
            <Prompt command="trady version" />
            {'\n'}
            <span className="o">trady {LATEST_RELEASE}</span>
            {'\n'}
            <Prompt command="trady doctor" />
            {'\n'}
            <span className="o">…</span>
            {'\n'}
            <span className="o"><Words text={NETWORK_LINE} /></span>
          </Term>
        </div>
      </section>
    </SiteShell>
  )
}
