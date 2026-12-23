import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

/**
 * A deploy never goes backwards: the step of the Deploy workflow, run as it is written there, in a
 * small repository with three commits, against a stand-in for /healthz.
 */
const WORKFLOW = readFileSync(join(process.cwd(), '.github/workflows/deploy.yml'), 'utf8')
const STEP = /- name: No deploy backwards\n[\s\S]*?\n {8}run: \|\n((?: {10}.*\n|\n)+)/.exec(WORKFLOW)?.[1] ?? ''
const SCRIPT = STEP.replace(/^ {10}/gm, '')

let repo: string
const sha: Record<'old' | 'live' | 'next' | 'side', string> = { old: '', live: '', next: '', side: '' }

const git = (...args: string[]) =>
  execFileSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], {
    encoding: 'utf8',
  }).trim()

beforeAll(() => {
  repo = mkdtempSync(join(tmpdir(), 'deploy-check-'))
  git('init', '-q', '-b', 'main')
  for (const name of ['old', 'live', 'next'] as const) {
    git('commit', '-q', '--allow-empty', '--no-gpg-sign', '-m', name)
    sha[name] = git('rev-parse', 'HEAD')
    git('tag', `v-${name}`)
  }
  git('checkout', '-q', '-b', 'side', sha.old)
  git('commit', '-q', '--allow-empty', '--no-gpg-sign', '-m', 'side')
  sha.side = git('rev-parse', 'HEAD')
  git('tag', 'v-side')
  mkdirSync(join(repo, 'scripts'))
  copyFileSync(join(process.cwd(), 'scripts/check-deploy.sh'), join(repo, 'scripts/check-deploy.sh'))
  mkdirSync(join(repo, 'bin'))
  // curl prints what the test says /healthz answers, or fails as curl -f does.
  writeFileSync(join(repo, 'bin/curl'), '#!/bin/sh\n[ -n "$ANSWER" ] || exit 22\nprintf %s "$ANSWER"\n')
  chmodSync(join(repo, 'bin/curl'), 0o755)
})

afterAll(() => rmSync(repo, { recursive: true, force: true }))

function deploy(tag: 'old' | 'live' | 'next' | 'side', answer: string, rollback = false, event = 'workflow_dispatch') {
  return spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', SCRIPT], {
    cwd: repo,
    encoding: 'utf8',
    env: {
      ...process.env,
      // Set here, not inherited: in CI the tests run in a run that a push or a pull request started.
      GITHUB_ACTIONS: 'true',
      GITHUB_EVENT_NAME: event,
      PATH: `${join(repo, 'bin')}:${process.env.PATH}`,
      ANSWER: answer,
      TAG: `v-${tag}`,
      LIVE_URL: 'https://site.invalid/healthz',
      ROLLBACK: rollback ? '--rollback' : '',
      GITHUB_SHA: sha[tag],
    },
  })
}

const health = (release: string) => JSON.stringify({ ok: true, release })

describe('the deploy workflow never goes backwards', () => {
  it('passes a newer commit, and the live commit again', () => {
    expect(deploy('next', health(sha.live)).status).toBe(0)
    expect(deploy('live', health(sha.live)).status).toBe(0)
  })

  it('stops a tag older than the live commit, and one on another line', () => {
    const old = deploy('old', health(sha.live))
    expect(old.status).not.toBe(0)
    expect(old.stderr).toContain('never goes backwards')
    const side = deploy('side', health(sha.live))
    expect(side.status).not.toBe(0)
    expect(side.stdout).toContain('does not hold the live commit')
  })

  it.each([
    ['no answer', ''],
    ['not JSON', '<html>error</html>'],
    ['no release field', '{"ok":true}'],
    ['a build outside CI', '{"ok":true,"release":"dev"}'],
    ['"none"', '{"ok":true,"release":"none"}'],
    ['a full sha that is not in the history', health('0123456789abcdef0123456789abcdef01234567')],
    ['a short sha', health('abc1234')],
  ])('fails closed on %s', (_, answer) => {
    expect(deploy('next', answer).status).not.toBe(0)
  })

  it('lets a rollback by hand go on while the site is down, and says so in the log', () => {
    const run = deploy('old', '', true)
    expect(run.status).toBe(0)
    expect(run.stdout).toContain('without a comparison with the live release')
    expect(deploy('old', '', true, 'push').status).not.toBe(0)
    expect(deploy('old', '').status).not.toBe(0)
  })

  it('lets a rollback asked for by hand put an older release live', () => {
    expect(deploy('old', health(sha.live), true).status).toBe(0)
    expect(deploy('old', health(sha.live), true, 'push').status).not.toBe(0)
  })

  it('reads the live site, takes the tag through env, and runs before the deploy', () => {
    expect(WORKFLOW).toContain('LIVE_URL: https://trady.efolusi.com/healthz')
    expect(SCRIPT).not.toContain('${{')
    expect(WORKFLOW.indexOf('No deploy backwards')).toBeLessThan(WORKFLOW.indexOf('opennextjs-cloudflare deploy'))
    expect(WORKFLOW).toContain("ROLLBACK: ${{ inputs.rollback && '--rollback' || '' }}")
  })
})
