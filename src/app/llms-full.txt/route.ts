import { COMMAND_ROWS, DOCS } from '@/content/docs'
import { HOME } from '@/content/home'
import { LATEST_RELEASE, REPO_URL } from '@/lib/cli-facts'
import { siteUrl } from '@/lib/site'

/**
 * /llms-full.txt: the docs page as plain text for agents (the search and AI visibility plan, part 4), made
 * from the same words as the docs page and the home page's questions (src/content), so it cannot drift from
 * them. Prerendered at build time.
 */
export const dynamic = 'force-static'

const plain = (text: string) => text.replaceAll('`', '')

export function GET(): Response {
  const d = DOCS.en
  const h = HOME.en
  const commands = d.groups.flatMap(([group, texts], g) => [
    '',
    `### ${group}`,
    ...(COMMAND_ROWS[g] ?? []).map(([, usage], i) => `- \`${usage}\`: ${texts[i] ?? ''}`),
  ])
  const body = [
    '# Trady',
    '',
    `> ${h.lede}`,
    '',
    `Version ${LATEST_RELEASE}. Source: ${REPO_URL}. Docs page: ${siteUrl()}/en/docs`,
    '',
    '## Questions',
    ...h.faq.flatMap(([q, a]) => ['', `### ${q}`, plain(a)]),
    '',
    `## ${d.guidesTitle}`,
    ...d.cards.map(([, title, text, to]) => `- [${title}](${to.startsWith('https://') ? to : `${siteUrl()}/en${to}`}): ${plain(text)}`),
    '',
    `## ${d.commandsTitle}`,
    '',
    plain(d.commandsLede),
    ...commands,
    '',
    `## ${d.agentsTitle}`,
    '',
    plain(d.agentsLede),
    '',
  ].join('\n')
  return new Response(body, {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  })
}
