import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Helpers for the tests that hold the page to the command line.
 *
 * Two sources of truth are used together:
 *
 *   USAGE, below: the usage lines of every command, copied from the command
 *   table in internal/cli/table.go at CHECKED_COMMIT (a command that starts a
 *   long run gets its four lines from runUsage there). It is always there, so
 *   the page is checked on every run.
 *
 *   The Go source itself, when TRADY_CLI_DIR names a checkout of
 *   github.com/sgnd/trady. cli-facts.test.ts then checks USAGE and every
 *   constant against the real file and line. In the CI workflow (and only
 *   there: deploy.yml also runs the tests and has no checkout) a missing
 *   checkout is a failure, not a skip; on a laptop it is skipped and says so.
 */

/** The `name:` of .github/workflows/ci.yml. A test ties it to the file. */
export const CI_WORKFLOW_NAME = 'CI'

/** Every command by its path, with its usage lines, as internal/cli/table.go lists them (lines 160 to 273). */
export const USAGE: Readonly<Record<string, readonly string[]>> = {
  list: ['trady list [--limit N]'],
  status: ['trady status [--limit N]'],
  version: ['trady version'],
  schema: ['trady schema [COMMAND...]'],
  doctor: ['trady doctor'],
  'source add': [
    'trady source add NAME PATH [--dry-run]',
    'trady source add PATH... [--dry-run]',
    'trady source add [NAME] LINK [--keep-info] [--dry-run]',
  ],
  'source list': ['trady source list [--limit N]'],
  'source show': ['trady source show NAME'],
  'source remove': ['trady source remove NAME [--dry-run]'],
  'transcript create': [
    'trady transcript create NAME [--language CODE] [--wait DURATION] [--dry-run]',
    'trady transcript create NAME --attach ID [--offset N] [--wait DURATION]',
    'trady transcript create NAME --attach ID --stop [--dry-run]',
    'trady transcript create NAME --attach ID --remove [--dry-run]',
  ],
  'transcript read': ['trady transcript read NAME'],
  'transcript remove': ['trady transcript remove NAME [--dry-run]'],
  'moment create': ['trady moment create NAME [--signals LIST] [--chat FILE] [--dry-run]'],
  'moment add': ['trady moment add NAME --start SEC --end SEC [--title TEXT] [--dry-run]'],
  'moment list': ['trady moment list NAME [--limit N]'],
  'moment remove': [
    'trady moment remove NAME ITEM [--dry-run]',
    'trady moment remove NAME --picked [--yes] [--dry-run]',
    'trady moment remove NAME --all [--yes] [--dry-run]',
  ],
  'clip create': [
    'trady clip create NAME [--to DIR] [--style STYLE] [--captions MODE] [--frame MODE] [--heading MODE] [--heading-text TEXT] [--heading-for SEC] [--teaser MODE] [--loudness MODE] [--sidecar MODE] [--overwrite] [--wait DURATION] [--dry-run]',
    'trady clip create NAME --attach ID [--offset N] [--wait DURATION]',
    'trady clip create NAME --attach ID --stop [--dry-run]',
    'trady clip create NAME --attach ID --remove [--dry-run]',
  ],
  'clip list': ['trady clip list NAME [--limit N]'],
  'style list': ['trady style list'],
  'style show': ['trady style show STYLE'],
  'style export': ['trady style export STYLE --to FILE [--dry-run]'],
  'config get': ['trady config get [KEY]'],
  'config set': ['trady config set KEY VALUE [--dry-run]'],
  'engine list': ['trady engine list'],
  'engine test': ['trady engine test [NAME...]'],
  'engine install': ['trady engine install NAME [--dry-run]'],
  'model list': ['trady model list'],
  'model test': ['trady model test [NAME...]'],
  'model install': [
    'trady model install NAME [--dry-run]',
    'trady model install NAME --from FILE [--overwrite] [--dry-run]',
  ],
  'agent skill install': ['trady agent skill install [--project] [--dry-run]'],
  'agent mcp start': ['trady agent mcp start [--dry-run]'],
}

/**
 * The global flags every command takes, with whether each takes a value
 * (internal/cli/table.go, `globalFlags`: --output FORMAT, short -o; --help, short -h).
 */
export const GLOBAL_FLAGS: ReadonlyMap<string, boolean> = new Map([
  ['-o', true],
  ['--output', true],
  ['-h', false],
  ['--help', false],
])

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
  /** The positionals a line must have. */
  required: number
  /** The most it may have; Infinity after a `NAME...`. */
  most: number
}

/** A positional of a usage line: `NAME`, `NAME|ID`, or `PATH...` for one or more. */
const POSITIONAL = /^[A-Z][A-Z|]*(\.\.\.)?$/

/** One usage line as the words of the command, its flags (true when a flag takes a value) and its positionals. */
function parseUsage(line: string): Parsed {
  const tokens = line.split(/\s+/).slice(1)
  const words: string[] = []
  const flags = new Map<string, boolean>()
  let required = 0
  let most = 0
  let inOptional = false
  for (let i = 0; i < tokens.length; i += 1) {
    const raw = tokens[i] ?? ''
    const token = raw.replace(/^\[/, '').replace(/\]$/, '')
    if (raw.startsWith('[')) inOptional = true
    if (token.startsWith('--')) {
      const next = (tokens[i + 1] ?? '').replace(/\]$/, '')
      const takesValue = next !== '' && /^[A-Z|]+$/.test(next)
      flags.set(token, takesValue)
      if (takesValue) {
        i += 1
        if ((tokens[i] ?? '').endsWith(']')) inOptional = false
      }
    } else if (POSITIONAL.test(token)) {
      const many = token.endsWith('...')
      if (!inOptional) required += 1
      most = many ? Infinity : most + 1
    } else {
      words.push(token)
    }
    if (raw.endsWith(']')) inOptional = false
  }
  return { words, flags, required, most }
}

const USAGES = (): Parsed[] => Object.values(USAGE).flat().map(parseUsage)

/** The problems of the arguments of one line against one usage, or an empty list. */
function problemsAgainst(usage: Parsed, args: string[], line: string): string[] {
  const problems: string[] = []
  let positionals = 0
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i] ?? ''
    const global = GLOBAL_FLAGS.get(arg)
    if (global !== undefined) {
      if (global) i += 1
    } else if (arg.startsWith('-')) {
      const takesValue = usage.flags.get(arg)
      if (takesValue === undefined) problems.push(`unknown flag ${arg}: ${line}`)
      else if (takesValue) i += 1
    } else {
      positionals += 1
    }
  }
  if (positionals < usage.required || positionals > usage.most) {
    problems.push(`expected ${usage.required} argument(s), found ${positionals}: ${line}`)
  }
  return problems
}

/**
 * The problems with one command line as the page writes it, or an empty list.
 * An `VAR=value` prefix is allowed; the program name must be `trady`. A command
 * with several usage lines is right when one of them fits.
 */
export function commandProblems(line: string): string[] {
  const tokens = line.trim().split(/\s+/)
  while (tokens[0] && /^[A-Z_]+=\S+$/.test(tokens[0])) tokens.shift()
  if (tokens[0] !== 'trady') return [`does not start with trady: ${line}`]
  const rest = tokens.slice(1)
  // The usages of the longest command whose words open the line.
  const matches = USAGES().filter((u) => u.words.every((word, i) => rest[i] === word))
  const longest = Math.max(...matches.map((u) => u.words.length))
  const candidates = matches.filter((u) => u.words.length === longest)
  if (candidates.length === 0) return [`no such command: ${line}`]
  const results = candidates.map((u) => problemsAgainst(u, rest.slice(u.words.length), line))
  return results.find((r) => r.length === 0) ?? results[0] ?? []
}

/** True when the words of a command in prose (`trady clip list`) are a command the command line has. */
export function commandExists(span: string): boolean {
  const rest = span.trim().split(/\s+/).slice(1)
  return USAGES().some((u) => u.words.length === rest.length && u.words.every((word, i) => rest[i] === word))
}

/** Every flag the command line has, with the global ones. */
export function allFlags(): Set<string> {
  const flags = new Set<string>(GLOBAL_FLAGS.keys())
  for (const usage of USAGES()) {
    for (const flag of usage.flags.keys()) flags.add(flag)
  }
  return flags
}
