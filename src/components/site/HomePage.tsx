/**
 * The home page, composed from the Meridian 2.18.0 parts of the approved round-2 design (the ef-* classes):
 * Hero with a visual (Stage, ToolCall, PostCard), Marquee, Section tones, Stat with Counter, the demo in a
 * band-dark panel, FeatureGrid and FeatureCard for the catalog, PostCard for the kongkow hand-off, a rail of
 * the four commands, Thread for the agent, a quote moment, the questions and the close.
 *
 * Every number about the demo is the run's own (lib/demo-run.ts); the frame on every clip card is a real
 * frame of the clip, so poster and clip are the same.
 */
import { type CatalogCell, ROWS } from '@/content/catalog'
import { Bubble, BubbleContent } from '@efolusi/meridian/ai/Bubble.js'
import { Reveal } from '@efolusi/meridian/marketing/Reveal.js'
import { CAPTION_WORDS, FLOW_COMMANDS, HOME, MARQUEE_COMMANDS } from '@/content/home'
import { BREW_INSTALL_COMMAND, NETWORK_LINE, REPO_URL } from '@/lib/cli-facts'
import { DEMO, DEMO_CLIP, DEMO_RECORDING, pickedMoment, RAW } from '@/lib/demo-run'
import { dictionaries, type Locale, pageHref } from '@/lib/i18n'
import { homeRecords } from '@/lib/search'
import { Brand, brandName, Cmd, EfBadge, Glyph, Pic, Prompt, Term, Text, Version, Words } from './parts'
import { SiteShell } from './SiteShell'

const AGENTS = ['claude-code', 'codex', 'cursor', 'gemini'] as const
const POINT_ICONS = ['lock', 'download', 'cloud'] as const

/** A real frame of the clip (the poster), as every clip card shows it. */
function ClipFrame({ alt, eager, sizes }: { alt: string; eager?: boolean; sizes: string }) {
  return (
    <div className="scene">
      <img
        src={DEMO_CLIP.poster}
        srcSet={DEMO_CLIP.srcSet}
        sizes={sizes}
        width={DEMO_CLIP.width}
        height={DEMO_CLIP.height}
        alt={alt}
        {...(eager ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })}
      />
    </div>
  )
}

export function HomePage({ locale }: { locale: Locale }) {
  const t = dictionaries[locale]
  const h = HOME[locale]
  const L = locale === 'id'
  const moment = pickedMoment()
  const end = moment.end_sec
  /** The four figures of the timed demo, each with its label and hint; a number counts up, the length stands. */
  const values: ReadonlyArray<readonly [string, number | null]> = [
    [clockOf(DEMO_RECORDING.durationSec), null],
    [String(DEMO.transcribeSec), DEMO.transcribeSec],
    [String(DEMO.cutSec), DEMO.cutSec],
    ['0', 0],
  ]
  const stats = h.stats.map(([label, hint], i) => ({ label, hint, value: values[i]?.[0] ?? '', n: values[i]?.[1] ?? null }))
  const row = (key: string) => {
    const found = ROWS.find((r) => r.key === key)
    if (!found) throw new Error(`No catalog row ${key}`)
    return found
  }
  let copy = 0
  const id = () => `c${++copy}`
  const sources = row('sources')
  const clips = row('clips')
  const picks = row('picks')
  const runs = row('runs')

  return (
    <SiteShell locale={locale} path="" records={homeRecords(locale)}>
      <section className="ef-section hero-sec" data-enter aria-labelledby="h1">
        <div className="wrap ef-hero" data-align="start">
          <div className="ef-hero__text">
            <h1 id="h1" className="ef-hero__title">
              {h.h1}
            </h1>
            <p className="ef-hero__sub t-lead e"><Text text={h.lede} /></p>
            <div className="e">
              <Cmd command={BREW_INSTALL_COMMAND} t={t} id={id()} />
            </div>
            <div className="ef-hero__actions btn-row e">
              <a className="btn btn-primary" href={pageHref(locale, '/download')}>
                <Glyph name="download" className="i-18" />
                {h.install}
              </a>
              <a className="btn btn-secondary" href="#demo">
                <Glyph name="play" className="i-18" />
                {h.watch}
              </a>
            </div>
            <p className="ef-hero__proof e">
              <span className="pf">
                <Glyph name="badge-check" className="i-16" />
                {h.proofFree}
              </span>
              <span className="sep" aria-hidden="true" />
              <span className="pf">
                <Glyph name="laptop" className="i-16" />
                macOS, Linux, Windows
              </span>
            </p>
          </div>
          <div className="ef-hero__visual">
            <div className="ef-stage hero-stage e-pic">
              <div className="stage-bar">
                <span className="badge badge-demo">
                  <Glyph name="video" />
                  {t.demo}
                </span>
                <Version />
              </div>
              <div className="ef-stage__art">
                <Pic name="hero" locale={locale} alt={L ? `Gambar demo: rekaman ${clockOf(DEMO_RECORDING.durationSec)} pada pita, bagian 0:00 sampai ${clockOf(end)} ditandai, momen dengan skor ${moment.score}, dan klip ${DEMO.clipFile} berdiri dengan satu bingkainya.` : `The demo run drawn: a recording of ${clockOf(DEMO_RECORDING.durationSec)} on a strip, the stretch from 0:00 to ${clockOf(end)} marked, the moment scored ${moment.score}, and the clip ${DEMO.clipFile} standing with a frame of it.`} />
              </div>
            </div>
            <div className="ef-toolcall hero-tool e-left">
              <div className="ef-toolcall__head">
                <span className="ef-toolcall__icon">
                  <Glyph name="terminal" className="i-16" />
                </span>
                <span className="ef-toolcall__label">
                  <Words text={FLOW_COMMANDS[3][1]} />
                </span>
                <span className="ef-toolcall__state">
                  <Glyph name="check" className="i-16" />
                  {RAW.clipCreate.data.status}
                </span>
              </div>
              <div className="ef-toolcall__body">
                <div className="ef-toolcall__grid">
                  <div className="ef-toolcall__row">
                    <span className="ef-toolcall__key">log</span>
                    <span className="ef-toolcall__val">{DEMO.cutLine}</span>
                  </div>
                  <div className="ef-toolcall__row">
                    <span className="ef-toolcall__key">clip 1</span>
                    <span className="ef-toolcall__val">…/clips/{DEMO.clipFile}</span>
                  </div>
                </div>
              </div>
            </div>
            <figure className="ef-postcard hero-post e-up" data-size="compact">
              <div className="ef-postcard__head">
                <span className="ef-postcard__disc">
                  <Glyph name="film" />
                </span>
                <span className="ef-postcard__label ef-postcard__path">{DEMO.clipFile}</span>
                <span className="ef-postcard__meta">
                  {clockOf(end)} · {h.score} {moment.score}
                </span>
              </div>
              <div className="ef-postcard__media">
                <ClipFrame alt={h.sceneAlt} eager sizes="(max-width: 760px) 60vw, 300px" />
              </div>
            </figure>
          </div>
        </div>
      </section>

      <div className="ef-marquee" id="marquee">
        <ul className="ef-marquee__list" aria-label={h.marqueeLabel}>
          {MARQUEE_COMMANDS.map((c) => (
            <li key={c}>trady {c}</li>
          ))}
        </ul>
        <div className="ef-marquee__viewport" aria-hidden="true">
          <div className="ef-marquee__track">
            {[...MARQUEE_COMMANDS, ...MARQUEE_COMMANDS].map((c, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: the track repeats the list once, in a fixed order
              <span className="ef-marquee__item" key={i}>
                trady {c}
              </span>
            ))}
          </div>
        </div>
      </div>

      <section className="ef-section stats-sec" data-tone="band" aria-labelledby="h-num">
        <div className="wrap stats-grid">
          <div className="ef-section-head">
            <h2 id="h-num" className="ef-section-head__title">
              {h.numbersTitle}
            </h2>
            <p className="ef-section-head__lede">{h.numbersLede}</p>
          </div>
          <dl className="stat-row">
            {stats.map(({ label, hint, value, n }) => (
              <div className="ef-stat" key={label}>
                <dt className="ef-stat__label">{label}</dt>
                <dd>
                  {n === null ? (
                    <span className="ef-stat__value num">{value}</span>
                  ) : (
                    <span className="ef-stat__value num ef-counter" data-value={n}>
                      <span className="ef-counter__live" aria-hidden="true">
                        {value}
                      </span>
                      <span className="ef-counter__final">{value}</span>
                    </span>
                  )}
                  <span className="ef-stat__hint">
                    <Text text={hint} />
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="ef-section demo-sec" data-tone="band-dark" id="demo" aria-labelledby="h-demo">
        <div className="wrap">
          <div className="ef-section__panel on-dark-panel">
            <div className="ef-section-head" data-align="center">
              <h2 id="h-demo" className="ef-section-head__title">
                {h.demoTitle}
              </h2>
              <p className="ef-section-head__lede"><Text text={h.demoLede} /></p>
            </div>
            <div className="spread-player">
              <div className="player">
                <video
                  id="demo-video"
                  preload="none"
                  playsInline
                  controls
                  poster={DEMO_CLIP.poster}
                  width={DEMO_CLIP.width}
                  height={DEMO_CLIP.height}
                  aria-label={h.clipLabel}
                >
                  <source src={DEMO_CLIP.video} type="video/mp4" />
                </video>
                <button className="player-play" type="button" aria-controls="demo-video" data-play={h.playClip} data-pause={h.pauseClip}>
                  <Glyph name="play" className="i-18 i-play" />
                  <Glyph name="pause" className="i-18 i-pause" />
                  <span className="lbl">{h.playClip}</span>
                </button>
                <span className="player-time t-num">{clockOf(end)}</span>
              </div>
              <div className="card-row centre-row">
                <div className="karaoke" role="img" aria-label={CAPTION_WORDS.join(' ')}>
                  {CAPTION_WORDS.map((w) => (
                    <span data-w={w} aria-hidden="true" key={w}>
                      {w}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="spread-low">
              <div className="spread-note">
                <h3>{h.lookingTitle}</h3>
                <p className="t-body"><Text text={h.lookingBody} /></p>
                <ul className="mini-facts">
                  <li>
                    <Glyph name="captions" className="i-16" />
                    <span>
                      {L ? 'Gaya' : 'Style'} <code>{DEMO.style}</code>, {h.styleFact}
                    </span>
                  </li>
                  <li>
                    <Glyph name="film" className="i-16" />
                    <span>
                      {DEMO_RECORDING.width} × {DEMO_RECORDING.height}, H.264
                    </span>
                  </li>
                </ul>
              </div>
              <Term title={h.termTitle} foot={h.termFoot}>
                <Prompt command={`trady source add ${DEMO_RECORDING.name} ./${DEMO_RECORDING.file} -o json`} />
                {'\n'}
                <span className="o">&quot;name&quot;:</span> <span className="s">&quot;{DEMO_RECORDING.name}&quot;</span>
                <span className="o">, &quot;duration_sec&quot;:</span> <span className="n">{DEMO_RECORDING.durationSec}</span>
                <span className="o">,</span>
                {'\n'}
                <span className="o">&quot;width&quot;:</span> <span className="n">{DEMO_RECORDING.width}</span>
                <span className="o">, &quot;height&quot;:</span> <span className="n">{DEMO_RECORDING.height}</span>
                <span className="o">, &quot;codec&quot;:</span> <span className="s">&quot;{DEMO_RECORDING.codec}&quot;</span>
                {'\n\n'}
                <Prompt command={`trady transcript create ${DEMO_RECORDING.name} -o json`} />
                {'\n'}
                <Prompt command={`trady moment create ${DEMO_RECORDING.name} -o json`} />
                {'\n'}
                <Prompt command={`trady clip create ${DEMO_RECORDING.name} --to ./clips -o json`} />
                {'\n'}
                <span className="o">&quot;log&quot;:</span> <span className="s">&quot;…<Words text={DEMO.cutLine} />…&quot;</span>
                {'\n'}
                <span className="o">&quot;style&quot;:</span> <span className="s">&quot;{DEMO.style}&quot;</span>
                <span className="o">, &quot;rendered&quot;:</span> <span className="n">{DEMO.rendered}</span>
                {'\n'}
                <span className="o">&quot;captions&quot;:</span> <span className="s">&quot;{DEMO.captions}&quot;</span>
                {'\n'}
                <span className="o">&quot;duration_ms&quot;:</span> <span className="n">{DEMO.clipCreateMs}</span>
              </Term>
            </div>
          </div>
        </div>
      </section>

      <section className="ef-section catalog-sec" id="catalog" aria-labelledby="h-cat">
        <div className="wrap">
          <div className="cat-intro">
            <div className="ef-section-head">
              <h2 id="h-cat" className="ef-section-head__title">
                {h.catalogTitle}
              </h2>
              <p className="ef-section-head__lede"><Text text={h.catalogLede} /></p>
            </div>
            <div className="ef-stage cat-art">
              <Pic name="soon" locale={locale} alt={L ? 'Klip 16:9 hari ini, tersambung ke klip 9:16 yang digambar tembus pandang dan bertanda Segera hadir.' : 'A 16:9 clip today, linked to a 9:16 clip drawn see-through and marked Coming soon.'} />
            </div>
          </div>
          <h3 className="cat-h">
            <Glyph name={sources.icon} className="i-18" />
            {sources[locale]}
          </h3>
          <div className="ef-feature-grid grid-4">
            {sources.cells.map((c) => (
              <FeatureCard key={c.en} cell={c} locale={locale} />
            ))}
          </div>
          <h3 className="cat-h">
            <Glyph name={clips.icon} className="i-18" />
            {clips[locale]}
          </h3>
          <div className="ef-feature-grid clips-grid">
            {clips.cells.map((c, i) => (
              <FeatureCard key={c.en} cell={c} locale={locale} className={i === 0 ? 'lead-card' : undefined}>
                {i === 0 ? <ClipFrame alt={h.sceneAlt} sizes="(max-width: 760px) 100vw, 380px" /> : null}
              </FeatureCard>
            ))}
          </div>
          <div className="cat-split">
            <div>
              <h3 className="cat-h">
                <Glyph name={picks.icon} className="i-18" />
                {picks[locale]}
              </h3>
              <div className="ef-feature-grid grid-2">
                {picks.cells.map((c) => (
                  <FeatureCard key={c.en} cell={c} locale={locale} />
                ))}
              </div>
            </div>
            <div>
              <h3 className="cat-h">
                <Glyph name={runs.icon} className="i-18" />
                {runs[locale]}
              </h3>
              <ul className="run-list">
                {runs.cells.map((c) => (
                  <li key={c.en}>
                    <span className="cat-ic">
                      <Glyph name={c.icon} />
                    </span>
                    <span className="run-t">
                      <b>{L ? c.id : c.en}</b>
                      <span>
                        <Text text={L ? c.did : c.den} />
                      </span>
                    </span>
                    <EfBadge status={c.s} t={t} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="ef-section share-sec" data-tone="band-strong" aria-labelledby="h-share">
        <div className="wrap share-grid">
          <div className="ef-section-head">
            <h2 id="h-share" className="ef-section-head__title">
              {h.shareTitle}
            </h2>
            <p className="ef-section-head__lede"><Text text={h.shareLede} /></p>
            <div className="btn-row">
              <a className="btn btn-primary" href="https://kongkow.efolusi.com">
                <Glyph name="external-link" className="i-18" />
                {h.meetKongkow}
              </a>
            </div>
          </div>
          <div className="handoff">
            <figure className="ef-postcard hand-from" data-size="compact">
              <div className="ef-postcard__head">
                <span className="ef-postcard__disc">
                  <Glyph name="scissors" />
                </span>
                <span className="ef-postcard__label">Trady</span>
                <span className="ef-postcard__meta">{t.status.today}</span>
              </div>
              <div className="ef-postcard__media">
                <ClipFrame alt={h.sceneAlt} sizes="(max-width: 760px) 100vw, 280px" />
              </div>
              <p className="ef-postcard__path">clips/{DEMO.clipFile}</p>
            </figure>
            <div className="hand-line" aria-hidden="true">
              <span />
            </div>
            <Reveal as="figure" className="ef-postcard hand-to kongkow-card">
              <div className="ef-postcard__head">
                <span className="ef-postcard__disc">
                  <Glyph name="send" />
                </span>
                <span className="ef-postcard__label">kongkow</span>
                <span className="ef-postcard__meta">
                  <EfBadge status="soon" t={t} label={h.fromTrady} />
                </span>
              </div>
              <p className="ef-postcard__text"><Text text={h.kongkowText} /></p>
              <dl className="ef-postcard__facts">
                <div>
                  <dt>{h.kongkowPosts}</dt>
                  <dd>
                    {(['telegram', 'mastodon-icon', 'bluesky'] as const).map((b) => (
                      <span className="chan" key={b}>
                        <Brand name={b} />
                        {brandName(b)}
                      </span>
                    ))}
                  </dd>
                </div>
              </dl>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="ef-section rail-sec" data-ruled aria-labelledby="h-flow">
        <div className="wrap">
          <div className="ef-section-head">
            <h2 id="h-flow" className="ef-section-head__title">
              {h.flowTitle}
            </h2>
            <p className="ef-section-head__lede">
              <Text text={h.flowLede} />
            </p>
          </div>
          <div className="rail-grid">
            <div className="ef-stage rail-pic">
              <Pic name="flow" locale={locale} alt={L ? 'Empat perintah dari kiri ke kanan: source add menaruh rekaman di pita, transcript create menulis lembar baris berpenanda waktu, moment create menaikkan jendela dengan skor terbaik, clip create mendirikan klipnya.' : 'The four commands drawn left to right: source add puts the recording on a strip, transcript create writes a sheet of timed lines, moment create raises the best of the scored windows, clip create stands the clip.'} />
            </div>
            <ol className="rail">
              {FLOW_COMMANDS.map(([anchor, command], i) => (
                <li key={anchor}>
                  <a className="rail-step" href={`${pageHref(locale, '/docs')}#${anchor}`}>
                    <span className="rail-dot">{i + 1}</span>
                    <span className="rail-body">
                      <code>
                        <Words text={command} />
                      </code>
                      <span className="t-small">
                        <Text text={h.steps[i] ?? ''} />
                      </span>
                    </span>
                    <span className="rail-time t-num">{L ? DEMO.stepTimes[i]?.replace('.', ',') : DEMO.stepTimes[i]}</span>
                    <Glyph name="arrow-up-right" className="go" />
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="ef-section agent-sec sec-tint" aria-labelledby="h-agent">
        <div className="wrap agent-grid">
          <div className="agent-copy">
            <div className="ef-section-head">
              <h2 id="h-agent" className="ef-section-head__title">
                {h.agentTitle}
              </h2>
              <p className="ef-section-head__lede">
                <Text text={h.agentLede} />
              </p>
            </div>
            <div className="agents">
              {AGENTS.map((n) => (
                <span className="agent-chip" key={n}>
                  <Brand name={n} />
                  {brandName(n)}
                </span>
              ))}
            </div>
            <p className="soon-line">
              <EfBadge status="soon" t={t} />
              <span>{h.mcp}</span>
            </p>
          </div>
          <div className="agent-art">
            <div className="ef-stage agent-stage">
              <Pic name="agent" locale={locale} alt={L ? 'Anda dan agen dengan TRADY_AGENT=1 sama-sama mengirim perintah ke trady, yang menjawab dengan satu hasil JSON.' : 'You and an agent with TRADY_AGENT=1 both send commands to trady, which answers with one JSON result.'} />
            </div>
            <div className="ef-thread" data-animate role="group" aria-label={h.threadLabel}>
              <ol className="ef-thread__list">
                <li className="ef-thread__msg" data-from="person">
                  <p className="ef-thread__who">
                    <span className="ef-thread__disc">
                      <Glyph name="user" />
                    </span>
                    {h.you}
                  </p>
                  <Bubble variant="default">
                    <BubbleContent>
                      <Words text={h.ask} />
                    </BubbleContent>
                  </Bubble>
                </li>
                <li className="ef-thread__msg" data-from="agent">
                  <p className="ef-thread__who">
                    <span className="ef-thread__disc">
                      <Glyph name="bot" />
                    </span>
                    {h.yourAgent}
                  </p>
                  <div className="ef-toolcall">
                    <div className="ef-toolcall__head">
                      <span className="ef-toolcall__icon">
                        <Glyph name="terminal" className="i-16" />
                      </span>
                      <span className="ef-toolcall__label">
                        <Words text={`TRADY_AGENT=1 trady moment list ${DEMO_RECORDING.name} -o json`} />
                      </span>
                      <span className="ef-toolcall__state">
                        <Glyph name="check" className="i-16" />
                        ok
                      </span>
                    </div>
                    <div className="ef-toolcall__body">
                      <div className="ef-toolcall__grid">
                        <div className="ef-toolcall__row">
                          <span className="ef-toolcall__key">score</span>
                          <span className="ef-toolcall__val">{moment.score}</span>
                        </div>
                        <div className="ef-toolcall__row">
                          <span className="ef-toolcall__key">category</span>
                          <span className="ef-toolcall__val">{moment.category}</span>
                        </div>
                        <div className="ef-toolcall__row">
                          <span className="ef-toolcall__key">window</span>
                          <span className="ef-toolcall__val">
                            {moment.start_sec} → {end} s
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
                <li className="ef-thread__msg" data-from="agent">
                  <div className="ef-toolcall">
                    <div className="ef-toolcall__head">
                      <span className="ef-toolcall__icon">
                        <Glyph name="terminal" className="i-16" />
                      </span>
                      <span className="ef-toolcall__label">
                        <Words text={`trady clip create ${DEMO_RECORDING.name} --to ./clips -o json`} />
                      </span>
                      <span className="ef-toolcall__state">
                        <Glyph name="check" className="i-16" />
                        rendered {DEMO.rendered}
                      </span>
                    </div>
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section className="ef-section quote-sec" data-tone="band" aria-labelledby="h-private">
        <div className="wrap">
          <div className="ef-section-head" data-align="center">
            <h2 id="h-private" className="ef-section-head__title">
              {h.privateTitle}
            </h2>
            <p className="ef-section-head__lede"><Text text={h.privateLede} /></p>
          </div>
          <figure className="big-quote">
            <div className="q-head">
              <span>
                <Glyph name="terminal" className="i-16" />$ trady doctor
              </span>
              <Version />
            </div>
            <blockquote>
              <code>
                <mark>network: none</mark>
                <Words text={NETWORK_LINE.slice('network: none'.length)} />
              </code>
            </blockquote>
          </figure>
          <div className="quote-low">
            <div className="ef-stage">
              <Pic name="private" locale={locale} alt={L ? 'Satu komputer digambar sebagai garis putus-putus: rekaman, ffmpeg, whisper-cli, dan penyimpanan tersegel di ~/.trady, tersambung di dalamnya, dengan baris network: none.' : 'One computer drawn as a dashed outline: the recording, ffmpeg, whisper-cli and the sealed store in ~/.trady, linked inside it, with the line network: none.'} />
            </div>
            <ul className="points">
              {h.points.map(([title, body], i) => (
                <li key={title}>
                  <span className="disc disc-s">
                    <Glyph name={POINT_ICONS[i] ?? 'lock'} />
                  </span>
                  <div>
                    <h3>{title}</h3>
                    <p>
                      <Text text={body} />
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="ef-section" data-ruled aria-labelledby="h-faq">
        <div className="wrap faq-grid">
          <div className="ef-section-head faq-side">
            <h2 id="h-faq" className="ef-section-head__title">
              {h.faqTitle}
            </h2>
            <p className="ef-section-head__lede">
              {h.faqLede} <a href={pageHref(locale, '/docs')}>{h.readDocs}</a>
            </p>
          </div>
          <Faq items={h.faq} />
        </div>
      </section>

      <section className="close" aria-labelledby="h-close">
        <div className="wrap">
          <div className="close-card">
            <div className="ef-section-head">
              <h2 id="h-close" className="ef-section-head__title">
                {h.closeTitle}
              </h2>
              <p className="ef-section-head__lede">
                <Text text={h.closeLede} />
              </p>
            </div>
            <div className="demo-side">
              <Cmd command={BREW_INSTALL_COMMAND} t={t} id={id()} />
              <div className="btn-row">
                <a className="btn btn-primary" href={pageHref(locale, '/download')}>
                  <Glyph name="download" className="i-18" />
                  {h.getTrady}
                </a>
                <a className="btn btn-secondary" href={REPO_URL}>
                  <Glyph name="github" className="i-18" />
                  {h.readSource}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </SiteShell>
  )
}

/** Seconds as m:ss. */
function clockOf(seconds: number): string {
  const whole = Math.round(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

/** The questions: native details and summary, the first one open; each question is a heading (h3 under its h2). */
export function Faq({ items }: { items: ReadonlyArray<readonly [string, string]> }) {
  return (
    <div className="faq">
      {items.map(([q, a], i) => (
        <details key={q} open={i === 0}>
          <summary>
            <h3 className="faq-q">{q}</h3>
            <Glyph name="chevron-down" />
          </summary>
          <p className="a">
            <Text text={a} />
          </p>
        </details>
      ))}
    </div>
  )
}

/** A card of the catalog: Meridian's FeatureCard with its badge slot and tone. */
function FeatureCard({
  cell,
  locale,
  className,
  children,
}: {
  cell: CatalogCell
  locale: Locale
  className?: string | undefined
  children?: React.ReactNode
}) {
  const t = dictionaries[locale]
  return (
    <article className={className ? `ef-feature-card ${className}` : 'ef-feature-card'} data-tone={cell.tone || undefined}>
      <div className="ef-feature-card__head">
        <span className="ef-feature-card__icon">
          <Glyph name={cell.icon} />
        </span>
        <EfBadge status={cell.s} t={t} />
      </div>
      <h4 className="ef-feature-card__title">{locale === 'id' ? cell.id : cell.en}</h4>
      <p className="ef-feature-card__body">
        <Text text={locale === 'id' ? cell.did : cell.den} />
      </p>
      {children}
    </article>
  )
}

