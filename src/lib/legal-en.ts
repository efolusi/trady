/*
 * Trady's part of the terms of service and the privacy notice, English, placed in the base text of
 * legal-base-en.js. Keep legal-id.ts in step: the same section ids, the same facts.
 *
 * Each fact about the command line is from sgnd/trady at CHECKED_COMMIT (./cli-facts) and at its main
 * branch, which agree on all of them: the store in ~/.trady or TRADY_HOME (internal/home/home.go),
 * sealed with AES-256-GCM (internal/sealrow; internal/cli/route.go on main), its key in the macOS Keychain under "trady vault",
 * in store.key or from a passphrase (internal/store, docs/features/store.md), clips to --to or to
 * exports (internal/cli), no network code (docs/features/privacy.md and its test). One fact is from main
 * only: when ffmpeg has no libass, Trady saves the captions as a plain .srt beside the clip
 * (internal/media/probe.go). Each fact about the
 * site is from its own code: src/middleware.ts (the `lang` cookie and the country), src/lib/theme.ts
 * (the storage key), next.config.ts (fonts, pictures and scripts from the site itself, and the Web Analytics
 * beacon that Cloudflare adds, as its comment records) and wrangler.jsonc (served by Cloudflare, with
 * observability off, so the site keeps no request log of its own). A part names
 * nothing that is not built.
 */

import { LICENSE_NAME, STORE_CIPHER } from './cli-facts'
import type { LegalDocument, LegalPart } from './legal'
import { privacy as basePrivacy, terms as baseTerms } from './legal-base-en.js'
import { composeLegal } from './legal-compose.js'
import { THEME_STORAGE_KEY } from './theme'

const LINKS = { terms: '/{lang}/terms', privacy: '/{lang}/privacy' }

/**
 * The base text's line of holder, version and date, with the date of the part's last change in place of
 * the base date. The base section "Changes to this notice" promises a new date with every change. Throws
 * when the base line no longer holds `baseDate`, so a new copy of the base cannot leave a stale date.
 */
export function datedLine(baseLine: string, baseDate: string, partDate: string): string {
  if (!baseLine.includes(baseDate)) throw new Error(`The base line "${baseLine}" has no "${baseDate}"`)
  return baseLine.replace(baseDate, partDate)
}

export const termsPart: LegalPart = {
  links: LINKS,
  meta: {
    title: 'Terms of service',
    description:
      'The terms for Trady from PT Efolusi Dunia Teknologi: the base text for every Efolusi product, and the part for the Trady command line and this website.',
  },
  title: 'Trady terms of service',
  scope: [
    {
      ul: [
        '**Trady**, a command line that makes short clips with captions from long recordings, on your own computer. See [Trady](#trady).',
        '**trady.efolusi.com**, this website. See [This website](#site).',
      ],
    },
  ],
  sections: [
    {
      id: 'trady',
      head: 'Trady',
      blocks: [
        'Trady is a command line that finds the moments worth sharing in a long recording and cuts them into short clips with captions. You, or an AI agent you run, use it on your own computer, so [Software that runs on your device](#device) applies to it. We do not run Trady for anyone, and Trady has no account to sign in to.',
        `Sugeng Agung Suganda publishes the code of the command line at [github.com/sgnd/trady](https://github.com/sgnd/trady) under the GNU Affero General Public License, version 3 (${LICENSE_NAME}), and that licence governs how you may use, copy, change and share it. The ${LICENSE_NAME} covers the command line only. This website has a licence of its own (see [This website](#site)).`,
        'To make transcripts and clips, Trady runs programs that others made: ffmpeg, which reads and cuts the recording, and whisper.cpp, which turns speech into text with a speech model. You install these programs and download the model yourself; Trady installs nothing. Each comes under its own licence, as [Open-source licences](#licences) says.',
        'What you record, and the transcripts, moments and clips Trady makes from it, stay yours (see [Your content](#content)). You are responsible for having the right to record and use what you put into Trady, and to publish the clips you make from it.',
        'Trady picks moments with simple rules on the words of the transcript, and a speech model can mishear words. Check a clip and its captions before you publish it (see [Output and advice](#output)).',
      ],
    },
    {
      id: 'site',
      head: 'This website',
      blocks: [
        'The website trady.efolusi.com describes Trady. PT Efolusi Dunia Teknologi makes and runs it, and holds the rights in it. You cannot sign in or send a form on it, and it sells nothing. We work to keep its information accurate but do not guarantee it.',
        'Its source code is published at [github.com/efolusi/trady](https://github.com/efolusi/trady) under the Efolusi Reference License in its LICENSE file. That licence lets you read the code and run the site on your own machine. It does not let you copy the site, or a substantial part of it, into another site or product, and it does not cover the Trady name, the logo or the text. Meridian, the design system the site is built with, stays under the Apache License 2.0.',
      ],
    },
  ],
}

export const privacyPart: LegalPart = {
  links: LINKS,
  // Changed on 23 December 2026: the notice names Cloudflare Web Analytics.
  metaLine: datedLine(basePrivacy.metaLine, 'Last updated 21 December 2026', 'Last updated 23 December 2026'),
  meta: {
    title: 'Privacy notice',
    description:
      'How PT Efolusi Dunia Teknologi handles personal data for Trady: the base text for every Efolusi product, and the part for the Trady command line and this website.',
  },
  title: 'Trady privacy notice',
  scope: [
    {
      ul: ['**Trady**, the command line. See [Trady](#trady).', '**trady.efolusi.com**, this website. See [trady.efolusi.com](#site).'],
    },
  ],
  sections: [
    {
      id: 'trady',
      head: 'Trady',
      blocks: [
        `Trady runs on your own computer, so [Software on your device](#device) applies to it. Your recordings stay where you keep them. The transcripts and moments Trady makes, and its records of each run, are kept in \`~/.trady\`, or in the folder that \`TRADY_HOME\` names, encrypted with ${STORE_CIPHER}. The key stays on that computer: in the macOS Keychain, in a key file in that folder, or derived from a passphrase you set. We hold no key. Clips, and the caption files Trady saves beside them when ffmpeg cannot burn captions in, are not encrypted: they are saved to the folder you choose, or to \`exports\` in that folder.`,
        'Trady makes no network calls. It gives ffmpeg and whisper.cpp only files on your computer, and it sends nothing to us or to an AI service. So we receive no recording, transcript, clip or usage data from Trady, and we hold no personal data from it.',
        'To delete what Trady stored, delete `~/.trady`, or the folder that `TRADY_HOME` names. On macOS, also delete the Keychain item whose name starts with `trady vault`. Clips and caption files you saved to another folder stay until you delete them. What you are responsible for when you use Trady is in the [terms]({terms}#trady).',
      ],
    },
    {
      id: 'site',
      head: 'trady.efolusi.com',
      blocks: [
        {
          ul: [
            '**Requests and security:** Cloudflare, our service provider, delivers the site (see [Who we share data with](#sharing)). It processes each request, with data such as your IP address and browser, to deliver and protect the site. The site keeps no request log of its own. When a page fails to load, your browser can send Cloudflare a short report of the failure. Legal basis: legitimate interests, to run and protect the site.',
            '**Visit statistics:** Cloudflare Web Analytics runs on this website. For each page view it reports to Cloudflare the address of the page, the page you came from, your country, your browser, your operating system, the type of your device and how long the page took to load. It sets no cookie. Legal basis: legitimate interests, to see how the website is used and how fast it loads.',
            '**Language:** when you open trady.efolusi.com with no language in the address, the site picks English or Indonesian from the country that Cloudflare finds for your IP address. The site itself does not store that country. When you open a page in one language, a cookie named `lang` remembers that language for one year. Legal basis: legitimate interests, to show the site in your language.',
            `**Theme:** when you choose light, dark or the setting of your device with the switch at the top of the page, your browser keeps the choice in its own storage, under \`${THEME_STORAGE_KEY}\`. The choice stays in your browser and is not sent to us.`,
          ],
        },
        'The pages load their fonts, pictures and scripts from trady.efolusi.com itself, apart from the Web Analytics script, which comes from Cloudflare. The site has no form and no sign-in, so it collects nothing you type. A link to GitHub takes you to GitHub, which handles your visit under its own privacy policy.',
        'How long:',
        { ul: ['The `lang` cookie: one year.', 'The theme choice: until you clear the storage of your browser.'] },
        'Service provider for trady.efolusi.com: Cloudflare (delivery, protection and visit statistics).',
      ],
    },
  ],
}

export const terms: LegalDocument = composeLegal(baseTerms, termsPart)
export const privacy: LegalDocument = composeLegal(basePrivacy, privacyPart)
