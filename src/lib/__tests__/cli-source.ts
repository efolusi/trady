import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Helpers for the tests that hold the page to the command line.
 *
 * Two sources of truth are used together:
 *
 *   USAGE, below: the usage lines of every command, copied from `schemas` in
 *   internal/cli/schema.go at CHECKED_COMMIT. It is always there, so the page is
 *   checked on every run.
 *
 *   The Go source itself, when TRADY_CLI_DIR names a checkout of
 *   github.com/sgnd/trady. cli-facts.test.ts then checks USAGE and every
 *   constant against the real file and line. In the CI workflow (and only
 *   there: deploy.yml also runs the tests and has no checkout) a missing
 *   checkout is a failure, not a skip; on a laptop it is skipped and says so.
 */

/** The `name:` of .github/workflows/ci.yml. A test ties it to the file. */
export const CI_WORKFLOW_NAME = 'CI'
export const USAGE: Readonly<Record<string, readonly string[]>> = {
  version: ['trady version'],
  doctor: ['trady doctor'],
  guide: ['trady guide', 'trady guide install'],
  schema: ['trady schema [COMMAND]'],
  list: ['trady list'],
  secret: [
    'trady secret set NAME [--from-env VAR]',
    'trady secret list',
    'trady secret show NAME [--reveal]',
    'trady secret rm NAME',
  ],
  source: [
    'trady source add PATH [--name NAME]',
    'trady source list',
    'trady source transcribe NAME|ID',
    'trady source transcript NAME|ID',
    'trady source rm NAME|ID',
  ],
  project: [
    'trady project create SOURCE [--name NAME]',
    'trady project list',
    'trady project get NAME|ID',
    'trady project status NAME|ID',
    'trady project run NAME|ID [--out DIR]',
    'trady project rm NAME|ID',
  ],
  moment: ['trady moment list PROJECT'],
  clip: ['trady clip list PROJECT'],
  job: ['trady job list', 'trady job get ID'],
}

/** The global flag every command takes (internal/out/out.go ParseOutputFlag). */
export const GLOBAL_FLAGS = ['-o', '--output'] as const

export function cliDir(): string | undefined {
  const dir = process.env.TRADY_CLI_DIR
  if (!dir) return undefined
  if (!existsSync(join(dir, 'internal', 'cli', 'schema.go'))) {
    throw new Error(`TRADY_CLI_DIR=${dir} holds no checkout of the command line`)
  }
  return dir
}

/**
 * True where the Go source must be read: in the CI workflow, where a missing
 * checkout is a failure, not a skip. Not in the Deploy workflow, which runs the
 * same tests without a checkout.
 */
export function cliRequired(): boolean {
  return process.env.GITHUB_WORKFLOW === CI_WORKFLOW_NAME
}

/** The text of one file of the command line's checkout. */
export function goSource(relativePath: string): string {
  const dir = cliDir()
  if (!dir) throw new Error('TRADY_CLI_DIR is not set')
  return readFileSync(join(dir, relativePath), 'utf8')
}

/** One 1-indexed line of a file of the command line. */
export function goLine(relativePath: string, line: number): string {
  return goSource(relativePath).split('\n')[line - 1] ?? ''
}

export function cliHead(): string {
  const dir = cliDir()
  if (!dir) throw new Error('TRADY_CLI_DIR is not set')
  return execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
}

interface Parsed {
  words: string[]
  flags: Map<string, boolean>
  positionals: number
}

/** One usage line as the words of the command, its flags (true when a flag takes a value) and its positional count. */
function parseUsage(line: string): Parsed {
  const tokens = line.split(/\s+/).slice(1)
  const words: string[] = []
  const flags = new Map<string, boolean>()
  let positionals = 0
  let inOptional = false
  for (let i = 0; i < tokens.length; i += 1) {
    const raw = tokens[i] ?? ''
    const token = raw.replace(/^\[/, '').replace(/\]$/, '')
    const opens = raw.startsWith('[')
    if (opens) inOptional = true
    if (token.startsWith('--')) {
      const next = (tokens[i + 1] ?? '').replace(/\]$/, '')
      const takesValue = next !== '' && /^[A-Z|]+$/.test(next)
      flags.set(token, takesValue)
      if (takesValue) {
        i += 1
        if ((tokens[i] ?? '').endsWith(']')) inOptional = false
      }
    } else if (/^[A-Z][A-Z|]*$/.test(token)) {
      if (!inOptional) positionals += 1
    } else {
      words.push(token)
    }
    if (raw.endsWith(']')) inOptional = false
  }
  return { words, flags, positionals }
}

/**
 * The problems with one command line as the page writes it, or an empty list.
 * An `VAR=value` prefix is allowed; the program name must be `trady`.
 */
export function commandProblems(line: string): string[] {
  const tokens = line.trim().split(/\s+/)
  while (tokens[0] && /^[A-Z_]+=\S+$/.test(tokens[0])) tokens.shift()
  if (tokens[0] !== 'trady') return [`does not start with trady: ${line}`]
  const rest = tokens.slice(1)
  const usages = Object.values(USAGE).flat().map(parseUsage)
  // The longest command whose words open the line.
  const matches = usages
    .filter((u) => u.words.every((word, i) => rest[i] === word))
    .sort((a, b) => b.words.length - a.words.length)
  const usage = matches[0]
  if (!usage) return [`no such command: ${line}`]
  const problems: string[] = []
  let positionals = 0
  const args = rest.slice(usage.words.length)
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i] ?? ''
    if ((GLOBAL_FLAGS as readonly string[]).includes(arg)) {
      i += 1
    } else if (arg.startsWith('-')) {
      const takesValue = usage.flags.get(arg)
      if (takesValue === undefined) problems.push(`unknown flag ${arg}: ${line}`)
      else if (takesValue) i += 1
    } else {
      positionals += 1
    }
  }
  if (positionals !== usage.positionals) {
    problems.push(`expected ${usage.positionals} argument(s), found ${positionals}: ${line}`)
  }
  return problems
}

/** True when the words of a command in prose (`trady clip list`) are a command the command line has. */
export function commandExists(span: string): boolean {
  const rest = span.trim().split(/\s+/).slice(1)
  return Object.values(USAGE)
    .flat()
    .map(parseUsage)
    .some((u) => u.words.length === rest.length && u.words.every((word, i) => rest[i] === word))
}

/** Every flag the command line has, with the global ones. */
export function allFlags(): Set<string> {
  const flags = new Set<string>(GLOBAL_FLAGS)
  for (const line of Object.values(USAGE).flat()) {
    for (const flag of parseUsage(line).flags.keys()) flags.add(flag)
  }
  return flags
}
