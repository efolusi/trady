import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import {
  AGENT_ENV,
  CHECKED_COMMIT,
  CLIP_NAME_CHARS,
  DEFAULT_MODEL_FILE,
  FALLBACK_CLIP_SECONDS,
  INSTALL_COMMAND,
  LARGER_MODELS,
  MAX_CLIP_SECONDS,
  MAX_MOMENTS,
  MIN_CLIP_SECONDS,
  MIN_MOMENTS,
  MODEL_ENV,
  MODEL_SIZE_MB,
  MODEL_URL,
  momentCount,
  NETWORK_LINE,
  SECONDS_PER_MOMENT,
  STORE_CIPHER,
} from '../cli-facts'
import { MOMENT_CATEGORIES } from '../i18n'
import { CI_WORKFLOW_NAME, cliDir, cliHead, cliRequired, goLine, goSource, USAGE } from './cli-source'

/**
 * Every number, name and address the page states, held to the command line.
 *
 * The first block pins each value to a literal, so a change to cli-facts.ts is a
 * visible decision in the diff. The second block reads the Go source at the file
 * and line each value names, so a change in the command line is seen the next
 * time the tests run with TRADY_CLI_DIR set. CI sets it (see ci.yml).
 */
describe('the facts of the command line, as the page states them', () => {
  it('is checked against one commit of the command line', () => {
    expect(CHECKED_COMMIT).toBe('5e18fa1')
  })

  it('has the clip window and the moment count the scorer has', () => {
    expect([MIN_CLIP_SECONDS, MAX_CLIP_SECONDS]).toEqual([15, 60])
    expect([SECONDS_PER_MOMENT, MIN_MOMENTS, MAX_MOMENTS]).toEqual([120, 1, 8])
  })

  it('counts moments the way score.go does: one for every 2 minutes, from 1 to 8', () => {
    expect(momentCount(0)).toBe(1)
    expect(momentCount(119)).toBe(1)
    expect(momentCount(120)).toBe(1)
    expect(momentCount(239)).toBe(1)
    expect(momentCount(240)).toBe(2)
    expect(momentCount(960)).toBe(8)
    expect(momentCount(961)).toBe(8)
    expect(momentCount(86400)).toBe(8)
  })

  it('names the model, its variable, its size and the other files the docs name', () => {
    expect(DEFAULT_MODEL_FILE).toBe('ggml-base.bin')
    expect(MODEL_ENV).toBe('TRADY_WHISPER_MODEL')
    expect(MODEL_SIZE_MB).toBe(150)
    expect(LARGER_MODELS).toEqual(['ggml-small.bin', 'ggml-medium.bin'])
    expect(MODEL_URL).toBe('https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin')
  })

  it('states the network rule exactly as trady doctor prints it', () => {
    expect(NETWORK_LINE).toBe(
      'network: none: trady makes no network calls; ffmpeg, ffprobe and whisper-cli run on local files',
    )
  })

  it('makes a placeholder moment of 45 seconds when there is no transcript', () => {
    expect(FALLBACK_CLIP_SECONDS).toBe(45)
  })

  it('names the cipher, the agent variable and the clip file name length', () => {
    expect(STORE_CIPHER).toBe('AES-256-GCM')
    expect(AGENT_ENV).toBe('TRADY_AGENT=1')
    expect(CLIP_NAME_CHARS).toBe(8)
  })

  it('installs from the one address the command line documents, over https only', () => {
    expect(INSTALL_COMMAND).toBe(
      "curl --proto '=https' --tlsv1.2 -fsSL https://raw.githubusercontent.com/sgnd/trady/main/install.sh | sh",
    )
  })

  it('has the four categories the scorer labels', () => {
    expect([...MOMENT_CATEGORIES]).toEqual(['hot_take', 'informational', 'story', 'quotable'])
  })
})

describe('CI reads the Go source at the commit the page was checked against', () => {
  const ci = readFileSync(join(process.cwd(), '.github/workflows/ci.yml'), 'utf8')

  it('checks out sgnd/trady at a full commit that starts with CHECKED_COMMIT', () => {
    const sha = /repository: sgnd\/trady[\s\S]*?ref: ([0-9a-f]{40})/.exec(ci)?.[1]
    expect(sha, 'ci.yml has no checkout of sgnd/trady at a full commit').toBeDefined()
    expect(sha?.startsWith(CHECKED_COMMIT)).toBe(true)
  })

  it('runs the tests with the checkout named', () => {
    expect(ci).toMatch(/TRADY_CLI_DIR: \$\{\{ github\.workspace \}\}\/trady-cli/)
    expect(ci).toMatch(/path: trady-cli/)
  })

  it('is the workflow the guard names, so the Go tests cannot be skipped there', () => {
    // The guard is GITHUB_WORKFLOW === CI_WORKFLOW_NAME. If the name: line moved, the guard would never fire.
    expect(/^name: (.+)$/m.exec(ci)?.[1]).toBe(CI_WORKFLOW_NAME)
  })

  it('does not make the Deploy workflow need a checkout it does not have', () => {
    const deploy = readFileSync(join(process.cwd(), '.github/workflows/deploy.yml'), 'utf8')
    expect(/^name: (.+)$/m.exec(deploy)?.[1]).not.toBe(CI_WORKFLOW_NAME)
    expect(deploy).not.toContain('TRADY_CLI')
  })
})

const dir = cliDir()
if (cliRequired() && !dir) {
  describe('the Go source', () => {
    it('is checked out, because the CI workflow requires it', () => {
      expect(dir, 'running in the CI workflow but TRADY_CLI_DIR is not set').toBeDefined()
    })
  })
}

describe.skipIf(!dir)('the Go source (TRADY_CLI_DIR)', () => {
  it('is the commit the page says it was checked against', () => {
    expect(cliHead().startsWith(CHECKED_COMMIT)).toBe(true)
  })

  it('holds the clip window at internal/media/score.go lines 13 and 14', () => {
    expect(goLine('internal/media/score.go', 13)).toMatch(new RegExp(`minClip = ${MIN_CLIP_SECONDS}\\.0`))
    expect(goLine('internal/media/score.go', 14)).toMatch(new RegExp(`maxClip = ${MAX_CLIP_SECONDS}\\.0`))
  })

  it('holds the moment count at score.go line 169', () => {
    expect(goLine('internal/media/score.go', 169)).toContain(
      `clamp(int(durationSec/${SECONDS_PER_MOMENT}), ${MIN_MOMENTS}, ${MAX_MOMENTS})`,
    )
  })

  it('holds the score range at score.go line 80 and the title length at line 153', () => {
    expect(goLine('internal/media/score.go', 80)).toContain('clamp(int(c.score), 1, 99)')
    expect(goLine('internal/media/score.go', 153)).toContain('<= 60')
  })

  it('labels exactly the four categories the page shows, at score.go lines 19 to 22', () => {
    const keys = [19, 20, 21, 22].map((n) => /^\t"([^"]+)":/.exec(goLine('internal/media/score.go', n))?.[1])
    expect(keys).toEqual(['hot take', 'informational', 'story', 'quotable'])
    expect(MOMENT_CATEGORIES.map((c) => c.replace('_', ' '))).toEqual(keys)
  })

  it('holds the default model and its variable at transcribe.go lines 18 and 33', () => {
    expect(goLine('internal/media/transcribe.go', 18)).toContain(`"${DEFAULT_MODEL_FILE}"`)
    expect(goLine('internal/media/transcribe.go', 33)).toContain(`"${MODEL_ENV}"`)
  })

  it('detects the spoken language itself, which the page says (transcribe.go line 73)', () => {
    expect(goLine('internal/media/transcribe.go', 73)).toContain('"-l", "auto"')
  })

  it('prints the network rule at doctor.go line 112, word for word', () => {
    expect(goLine('internal/cli/doctor.go', 112)).toContain(`"${NETWORK_LINE.replace('network: ', '')}"`)
    expect(goSource('internal/cli/doctor.go')).toContain('fmt.Fprintf(&b, "network: %s\\n", d.Network)')
  })

  it('names the cipher at cli.go line 73', () => {
    expect(goLine('internal/cli/cli.go', 73)).toContain(STORE_CIPHER)
  })

  it('scores a window by cue words, questions, numbers and speech pace, as the page lists them (score.go lines 96 to 109)', () => {
    expect(goLine('internal/media/score.go', 96)).toContain('countPhrase(words, cue)')
    expect(goLine('internal/media/score.go', 103)).toContain('strings.Count(text, "?")')
    expect(goLine('internal/media/score.go', 105)).toContain('unicode.IsDigit')
    expect(goLine('internal/media/score.go', 109)).toContain('rate := float64(len(words)) / dur')
  })

  it('labels a window story when no cue word matched, so most moments are story in a language without cue words (score.go line 92)', () => {
    expect(goLine('internal/media/score.go', 92)).toContain('best, bestHits := "story", 0')
    expect(goLine('internal/media/score.go', 99)).toContain('if hits > bestHits {')
  })

  it('writes one caption for each segment, not for each word (captions.go lines 17 and 24)', () => {
    expect(goLine('internal/media/captions.go', 17)).toContain('for _, s := range segs {')
    expect(goLine('internal/media/captions.go', 24)).toContain('plainCaption(s.Text)')
  })

  it('needs ffmpeg to transcribe, and has no duration without ffprobe (transcribe.go line 52, probe.go line 40)', () => {
    expect(goLine('internal/media/transcribe.go', 52)).toContain('ffmpeg not found in PATH')
    expect(goLine('internal/media/probe.go', 40)).toContain('ffprobe not found; duration unknown')
  })

  it('makes one 45 second placeholder moment when there is no transcript and no duration (probe.go lines 123 to 130)', () => {
    expect(goLine('internal/media/probe.go', 123)).toContain('if durationSec <= 0 {')
    expect(goLine('internal/media/probe.go', 124)).toContain('durationSec = 60')
    expect(goLine('internal/media/probe.go', 126)).toContain(`const clipLen = ${FALLBACK_CLIP_SECONDS}.0`)
    expect(goLine('internal/media/probe.go', 128)).toContain('n := int(durationSec / 90)')
    expect(goLine('internal/media/probe.go', 129)).toContain('if n < 1 {')
    expect(momentCount(0)).toBe(1)
  })

  it('refuses `guide install` from an agent, so the page cannot tell an agent to run it (guide.go lines 31 and 32, out.go line 149)', () => {
    expect(goLine('internal/cli/guide.go', 30)).toContain('func guideInstall() int {')
    expect(goLine('internal/cli/guide.go', 31)).toContain('if out.IsAgent() {')
    expect(goLine('internal/cli/guide.go', 32)).toContain('out.NeedsPerson("guide install")')
    expect(goLine('internal/out/out.go', 156)).toContain('func NeedsPerson(')
    expect(goLine('internal/out/out.go', 157)).toContain('"NEEDS_PERSON"')
  })

  // The capabilities the page labels "works today", each held to the line that does it.
  it('cuts a clip with ffmpeg and burns the captions in, which the page says works today (probe.go lines 96, 111, 114)', () => {
    expect(goLine('internal/media/probe.go', 96)).toContain('"-ss"')
    expect(goLine('internal/media/probe.go', 111)).toContain('subtitles=captions.srt')
    expect(goLine('internal/media/probe.go', 114)).toContain('"libx264"')
  })

  it('prints instructions for an agent with `trady guide`, which the page says works today (cli.go line 37)', () => {
    expect(goLine('internal/cli/cli.go', 37)).toContain('case "guide":')
  })

  it('names the agent variable at out.go line 149', () => {
    expect(goLine('internal/out/out.go', 149)).toContain(`"${AGENT_ENV.split('=')[0]}") == "1"`)
  })

  it('cuts a clip file name at 8 characters of the moment id (project.go lines 165 to 168)', () => {
    const lines = [165, 166, 167, 168].map((n) => goLine('internal/cli/project.go', n))
    expect(lines.join('\n')).toContain(`len(name) > ${CLIP_NAME_CHARS}`)
    expect(lines.join('\n')).toContain(`name[:${CLIP_NAME_CHARS}]`)
  })

  it('has the usage lines the page is checked against, line for line (schema.go lines 11 to 41)', () => {
    const source = goSource('internal/cli/schema.go')
    const found: Record<string, string[]> = {}
    const block = /var schemas = map\[string\]\[\]string\{([\s\S]*?)\n\}\n/.exec(source)?.[1] ?? ''
    // No usage line holds a brace, so the first `}` after a key closes its list.
    for (const entry of block.matchAll(/"(\w+)":\s*\{([^}]*)\}/g)) {
      found[entry[1] as string] = [...(entry[2] as string).matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1] as string)
    }
    expect(found).toEqual(USAGE)
  })

  it('states the model size and download in the captions guide', () => {
    const guide = goSource('docs/features/captions.md')
    expect(guide).toContain(`about ${MODEL_SIZE_MB} MB`)
    expect(guide).toContain(MODEL_URL)
    for (const file of LARGER_MODELS) expect(guide).toContain(file)
  })

  it('documents the install command and the network rule in its README and privacy guide', () => {
    expect(goSource('README.md')).toContain(INSTALL_COMMAND)
    expect(goSource('docs/features/privacy.md')).toContain('trady makes no network calls')
  })
})
