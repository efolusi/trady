/**
 * Marketing copy in the two languages Trady is written in.
 *
 * The whole text of the site is in this one file, typed so that both languages
 * have the same keys. Every number, address and file name a sentence states
 * comes from ./cli-facts, which pins each of them to the command line's source;
 * none is typed into a sentence by hand.
 *
 * The page tells the whole product: what the released command line does today
 * (CHECKED_COMMIT in ./cli-facts) and where Trady is going. Every capability
 * carries a `status`. One marked `today` is a claim about the code and is held
 * to it by the tests; one marked `planned` is a goal, rendered with its label,
 * and never written as a present fact. There is no price, no date and no
 * sign-up, because none exists.
 */

import {
  AGENT_ENV,
  DEFAULT_MODEL_FILE,
  FALLBACK_CLIP_SECONDS,
  LARGER_MODELS,
  LICENSE_NAME,
  MAX_CLIP_SECONDS,
  MAX_MOMENTS,
  MIN_CLIP_SECONDS,
  MIN_MOMENTS,
  MODEL_DIR,
  MODEL_ENV,
  MODEL_SIZE_MB,
  NETWORK_LINE,
  STORE_CIPHER,
} from './cli-facts'

export const LOCALES = ['en', 'id'] as const
export type Locale = (typeof LOCALES)[number]

/**
 * One block of a legal document.
 *
 * Deliberately three shapes with no discriminant field: a `kind: 'paragraph'`
 * string would be a leaf the shape test walks and the untranslated-ratio test
 * counts, and there would be one of them per paragraph. `'p' in block` reads
 * the same and costs nothing.
 */
export type LegalBlock = { p: string } | { h3: string } | { list: string[] }

/**
 * A legal document, as data.
 *
 * The prose used to be JSX inside the page components, which made /id/privacy
 * impossible without duplicating the markup. It is strings here instead, and
 * the handful of things that are not prose (a link, a bolded lead-in, the one
 * measured number, the address that is still a placeholder) are `{tokens}`
 * substituted at render by LegalDocument. The tokens are:
 *
 *   {email}          the support address, as a mailto link
 *   {privacyLink}    a link to the privacy page in the reader's language
 *   {sessionDays}    the session lifetime, from SESSION_LIFETIME_DAYS
 *   {address}        the registered address of PT Efolusi Dunia Teknologi
 *   {openRouterLead} the bolded "OpenRouter." that opens its paragraph
 *
 * Sections are keyed by their anchor id rather than carrying one as a field,
 * for the same reason the blocks have no discriminant: the id is the same in
 * both languages by design, and a key is part of the path the shape test
 * compares rather than a value the ratio test scores as untranslated.
 */
export interface LegalDoc {
  /** The <title>, which is the tab and the search result. */
  metaTitle: string
  metaDescription: string
  eyebrow: string
  title: string
  lede: string
  /** The paragraphs of the honest note above the body. */
  note: string[]
  sections: Record<string, { title: string; blocks: LegalBlock[] }>
}

export function isLocale(value: string | undefined | null): value is Locale {
  return value === 'en' || value === 'id'
}

/** The four kinds of moment the command line labels (internal/media/score.go:18). */
export const MOMENT_CATEGORIES = ['hot_take', 'informational', 'story', 'quotable'] as const
export type MomentCategory = (typeof MOMENT_CATEGORIES)[number]

/** Whether a capability runs in the released command line, or is where the product is going. */
export type Status = 'today' | 'planned'

/** One thing Trady makes or does, labelled. */
export interface Capability {
  status: Status
  title: string
  body: string
}

/** The outputs of the sample run the page shows (lib/sample-run.ts). */
export type SampleOutput = 'projectRun' | 'agent'

/** One step of the sample run: a title, a sentence or two, the commands, and what they printed. */
export interface RunStep {
  title: string
  body: string
  commands: readonly string[]
  output: SampleOutput
}

export interface Dictionary {
  htmlLang: string
  /** The skip link, the first thing a keyboard user reaches on every page. */
  skipToContent: string
  nav: {
    /** Accessible name of the header's links. */
    label: string
    makes: string
    run: string
    install: string
    github: string
  }
  hero: {
    /** One sentence, no accent word and no full stop: the page's own headline, not the family formula. */
    headline: string
    lede: string
    ctaPrimary: string
    ctaSecondary: string
    /** Alt text of the frame of the sample clip. */
    clipLabel: string
    /** The link that plays the clip. `{seconds}`. */
    play: string
    /** The heading over the moment the command line picked. */
    momentLabel: string
    /** The picked stretch on the recording bar. `{start} {end}` as m:ss. */
    range: string
  }
  /** The sample recording: how it was made, and the label on everything that comes from it. */
  sample: { badge: string; note: string }
  /** The two labels every capability carries. A goal is never written as a present fact: it carries `planned`. */
  status: Record<Status, string>
  /** The light and dark switch in the header. `{theme}` is the name of the theme now shown. */
  theme: { aria: string; title: string; light: string; dark: string }
  /** What search results and share cards say about the landing page. */
  meta: {
    title: string
    description: string
    /** Alt text of the social card. */
    imageAlt: string
    /** The two lines on the social card. */
    card: { line: string; foot: string }
  }
  /** The whole product, grouped by what it does for a person, each item labelled as working today or planned. */
  makes: {
    title: string
    lede: string
    groups: Array<{ title: string; items: Capability[] }>
  }
  /** The sample run: what the command line did, with the output it printed. */
  run: {
    title: string
    lede: string
    /** The name of the step list in the page's structured data. */
    howTo: string
    commandLabel: string
    outputLabel: string
    steps: RunStep[]
  }
  /** What the apps and the hosted service add. All of it is planned. */
  paid: { title: string; lede: string; items: Array<{ title: string; body: string }> }
  data: { title: string; lede: string; quote: string; downloads: string }
  install: {
    title: string
    lede: string
    macLinux: { title: string; body: string }
    windows: { title: string; body: string; link: string }
    /** Said and shown in the macOS and Linux block, after the installer. */
    check: { body: string; commands: readonly string[] }
    fromSource: { body: string; link: string }
    /** The programs it runs, folded into a details block. */
    needs: {
      summary: string
      lede: string
      columns: { tool: string; job: string; without: string }
      rows: Array<{ tool: string; job: string; without: string }>
      get: {
        mac: { title: string; body: string }
        linux: { title: string; body: string }
        windows: { title: string; body: string }
        model: { title: string; body: string; link: string }
      }
    }
  }
  faq: { title: string; items: Array<{ question: string; answer: string }> }
  footer: {
    /** Accessible name of the footer's links. */
    label: string
    tagline: string
    privacy: string
    terms: string
    license: string
    rights: string
  }
  languageName: string
  switchTo: string
  /**
   * The page for an address that matches nothing. It sits under no language, so
   * it is one English document with the Indonesian line beside it.
   */
  notFound: { documentTitle: string; eyebrow: string; title: string; body: string; home: string }
  /**
   * The two legal documents, and the chrome around them.
   *
   * `governingNote` is rendered only on a translated route. English is the
   * text that binds, so saying so on the English page would be noise, but the
   * English wording lives here anyway: it is what the Indonesian sentence is a
   * translation of, and a translator with only the Indonesian has nothing to
   * check against.
   */
  legal: {
    lastUpdated: string
    governingNote: string
    /**
     * The note on top of both documents: the hosted service they describe is
     * not available. `{email}`. `retiredShort` is the same fact as one
     * sentence for the search description.
     */
    retired: string
    retiredShort: string
    /** The link text for {privacyLink}, used inside the terms. */
    privacyLinkLabel: string
    privacy: LegalDoc
    terms: LegalDoc
  }
}

const en: Dictionary = {
  htmlLang: 'en',
  skipToContent: 'Skip to content',
  nav: {
    label: 'Site',
    makes: 'What it makes',
    run: 'See it run',
    install: 'Install',
    github: 'GitHub',
  },
  hero: {
    headline: 'Turn what you said into what you post',
    lede: 'Trady finds the minutes worth sharing in a long recording, cuts them and captions them on your computer. Nothing is uploaded, and your AI agent can run the same commands you do.',
    ctaPrimary: 'Install the command line',
    ctaSecondary: 'Read the source',
    clipLabel: 'A frame of the clip Trady cut from the sample recording, with its caption burned in: So what changed, honestly, it was not a tool, it was time.',
    play: 'Play the {seconds} second clip',
    momentLabel: 'Why it picked this minute',
    range: '{start} to {end}',
  },
  sample: {
    badge: 'Sample',
    note: 'The sample is a talk we wrote and had a synthetic voice read on a Mac, so it can be published. Every output here is what the released command line printed for it.',
  },
  status: { today: 'Works today', planned: 'Planned' },
  theme: { aria: 'Colour theme: {theme}. Change it.', title: 'Theme: {theme}', light: 'Light', dark: 'Dark' },
  meta: {
    title: 'Trady · Turn what you said into what you post',
    description:
      'Trady finds the minutes worth sharing in a long recording, cuts them and captions them on your computer, with nothing uploaded. A free, open-source command line that you and your AI agent run.',
    imageAlt: 'Trady: turn what you said into what you post',
    card: {
      line: 'Turn what you said into what you post.',
      foot: 'Free, open-source command line · nothing uploaded',
    },
  },
  makes: {
    title: 'What one recording becomes',
    lede: 'A talk, a podcast or a stream already holds the posts. Some of this works today and the rest is where Trady is going; each line says which.',
    groups: [
      {
        title: 'Find the minutes worth sharing',
        items: [
          {
            status: 'today',
            title: 'Moments picked from the transcript',
            body: `Trady scores windows of ${MIN_CLIP_SECONDS} to ${MAX_CLIP_SECONDS} seconds that end on a sentence by cue words, questions, numbers and speech pace, and keeps one moment for every 2 minutes of recording, between ${MIN_MOMENTS} and ${MAX_MOMENTS}.`,
          },
          {
            status: 'planned',
            title: 'Moments your agent chooses',
            body: 'A local MCP server, so an agent reads the transcript and picks the moments itself, with a title, a hook and hashtags beside each clip.',
          },
        ],
      },
      {
        title: 'Make them ready to post',
        items: [
          {
            status: 'today',
            title: 'Clips with captions burned in',
            body: 'ffmpeg cuts each moment to an MP4 and burns in captions, one line per spoken segment, from a transcript whisper.cpp writes on your computer. Burning them in needs an ffmpeg built with libass, the subtitle library; the install notes below say which builds have it.',
          },
          {
            status: 'planned',
            title: 'Captions timed word by word',
            body: 'Each word lit as it is spoken, in a style you choose, with the model picked by measured accuracy in Indonesian and English.',
          },
          {
            status: 'planned',
            title: 'Vertical clips that follow the speaker',
            body: 'Cropped to 9:16 and following the face that is talking, tracked on your computer.',
          },
          {
            status: 'planned',
            title: 'Motion graphics from a moment',
            body: 'A title card, quote, lower third, audiogram, list or counter from built-in templates, filled with what was said.',
          },
          {
            status: 'planned',
            title: 'Scripts and audio',
            body: 'Written scripts and audio pieces from the same transcript.',
          },
        ],
      },
      {
        title: 'Run it your way',
        items: [
          {
            status: 'today',
            title: 'Commands an agent can run',
            body: `With \`${AGENT_ENV}\` it never stops to ask, and \`-o json\` gives one JSON result for each command. \`trady guide\` prints instructions an agent can follow.`,
          },
          {
            status: 'planned',
            title: 'One install for everything it needs',
            body: 'A Homebrew formula that brings ffmpeg and whisper.cpp, and `trady doctor` printing the command for anything missing.',
          },
        ],
      },
    ],
  },
  run: {
    title: 'One recording, start to finish',
    lede: 'Two steps, with the commands and what they printed.',
    howTo: 'How to turn a long recording into short captioned clips with Trady',
    commandLabel: 'Command',
    outputLabel: 'Output, trimmed',
    steps: [
      {
        title: 'Add the recording, transcribe it, let it cut',
        body: 'whisper.cpp writes the transcript on your computer, and the project scores it and renders one clip for each moment, captions burned in.',
        commands: [
          'trady source add ./kitchen-notes.mp4 --name kitchen -o json',
          'trady source transcribe kitchen -o json',
          'trady project create kitchen --name kitchen-cuts -o json',
          'trady project run kitchen-cuts --out ./exports -o json',
        ],
        output: 'projectRun',
      },
      {
        title: 'Hand it to an agent',
        body: `An agent sets \`${AGENT_ENV}\` and reads JSON. A person runs \`trady guide install\` once, in their own terminal, to save the instructions as a Cursor skill; run by an agent, it stops and asks for a person.`,
        commands: [`${AGENT_ENV} trady moment list kitchen-cuts -o json`],
        output: 'agent',
      },
    ],
  },
  paid: {
    title: 'What the paid plan adds',
    lede: 'The command line stays free. The paid plan is for a screen instead of a terminal, or a faster computer than your own. None of it is available yet, and there is nothing to buy.',
    items: [
      {
        title: 'Apps for Mac, iPhone and iPad',
        body: 'Review and trim the picked moments, and render long recordings on the device, without uploading.',
      },
      {
        title: 'An editor for motion graphics',
        body: 'Shape a template with keyframes and watch the result as you change it.',
      },
      {
        title: 'Rendering on our computers',
        body: 'For a laptop too slow for a long recording: you choose to send it, and a hosted service renders the clips, with a full web app after that.',
      },
      {
        title: 'Review links and sync',
        body: 'Share a clip for someone to review, and keep projects in step across your devices.',
      },
    ],
  },
  data: {
    title: 'The command line never uploads your footage',
    lede: `Trady makes no network calls. ffmpeg and whisper.cpp read files on your disk, and Trady’s records are sealed with ${STORE_CIPHER} in \`~/.trady\`. A test in the command line’s repository keeps network code out of the program, and \`trady doctor\` prints the rule:`,
    quote: NETWORK_LINE,
    downloads: 'The only downloads are the installer and the speech model, and you run both.',
  },
  install: {
    title: 'Install the command line',
    lede: `One file, free and open source under ${LICENSE_NAME}.`,
    macLinux: {
      title: 'macOS and Linux',
      body: 'The installer downloads the newest release from GitHub and installs it only when the checksum matches.',
    },
    windows: {
      title: 'Windows',
      body: 'Download `trady_windows_amd64.zip` (or arm64) from the releases page and put `trady.exe` in a folder on your `PATH`.',
      link: 'Releases on GitHub',
    },
    check: {
      body: 'Then check it: `trady doctor` lists each tool it found and the model it will use.',
      commands: ['trady version', 'trady doctor'],
    },
    fromSource: { body: 'Building from source is described in the install guide.', link: 'Install guide on GitHub' },
    needs: {
      summary: 'What else it needs: ffmpeg, whisper.cpp and a speech model',
      lede: 'Trady runs these programs and downloads none of them. To burn in captions, ffmpeg needs libass: `ffmpeg -filters` lists `subtitles` when it has it.',
      columns: { tool: 'Program', job: 'What it does for Trady', without: 'Without it' },
      rows: [
        {
          tool: 'ffmpeg and ffprobe',
          job: 'Read the recording, cut the clips and burn in the captions (with libass).',
          without: `No transcript can be made, and clips are marked skipped with no file. The moments are still saved. Without ffprobe the length of the recording is unknown, so Trady looks for one moment (${FALLBACK_CLIP_SECONDS} seconds long when there is no transcript).`,
        },
        {
          tool: 'whisper-cli (whisper.cpp)',
          job: 'Turns speech into timed text.',
          without: 'There is no transcript, so the moments are evenly spaced windows and the clips have no captions.',
        },
        {
          tool: 'A whisper model file',
          job: 'The speech model whisper-cli uses.',
          without: 'The same as without whisper-cli.',
        },
      ],
      get: {
        mac: {
          title: 'macOS',
          body: 'Homebrew’s `ffmpeg` formula is built without libass, so it cannot burn in captions, and a clip with captions to burn in fails. Homebrew’s formula data lists libass for `ffmpeg-full`; we have not run Trady with it. That formula is not linked into Homebrew’s own `bin` folder, so put the `bin` folder of `brew --prefix ffmpeg-full` at the front of your `PATH`. `trady doctor` does not check for libass yet.',
        },
        linux: {
          title: 'Linux (Debian, Ubuntu)',
          body: 'Install ffmpeg with apt, then build whisper.cpp from its repository. The `ffmpeg` package of Debian 13 has libass and lists `subtitles`.',
        },
        windows: {
          title: 'Windows',
          body: 'Put ffmpeg and whisper-cli in a folder on your `PATH`.',
        },
        model: {
          title: 'The speech model',
          body: `Download the base model (about ${MODEL_SIZE_MB} MB) into \`${MODEL_DIR}\`. To use another file, point \`${MODEL_ENV}\` at it. \`${LARGER_MODELS[0]}\` and \`${LARGER_MODELS[1]}\` are more accurate and slower than \`${DEFAULT_MODEL_FILE}\`.`,
          link: 'Captions guide on GitHub',
        },
      },
    },
  },
  faq: {
    title: 'Questions people ask first',
    items: [
      {
        question: 'Why a command line first?',
        answer: 'Because it does the whole job on its own, and an agent can run it as easily as a person. The apps and the hosted service come after it.',
      },
      {
        question: 'Which languages does it work with?',
        answer: `whisper.cpp picks the spoken language by itself, so a recording in Indonesian or English is transcribed the same way. How well depends on the model: \`${DEFAULT_MODEL_FILE}\` is small, and larger models are more accurate. The cue words of the moment scoring are English; in other languages questions, numbers and speech pace still count, and most moments are labelled story.`,
      },
      {
        question: 'Does it cost anything, or need an account?',
        answer: `No account and no price. Trady is open source under ${LICENSE_NAME}. A commercial licence exists for use that ${LICENSE_NAME} does not allow: see \`COMMERCIAL-LICENSE.md\` in the repository.`,
      },
    ],
  },
  footer: {
    label: 'More',
    tagline: 'Turn what you said into what you post. Built by Efolusi in Indonesia.',
    privacy: 'Privacy',
    terms: 'Terms',
    license: `Licence (${LICENSE_NAME})`,
    rights: '© {year} PT Efolusi Dunia Teknologi',
  },
  languageName: 'English',
  switchTo: 'Ganti ke Bahasa Indonesia',
  notFound: {
    documentTitle: 'Trady · page not found',
    eyebrow: 'Error 404',
    title: 'This page does not exist.',
    body: 'The link may be old, or the address may have a typo. The home page is one click away.',
    home: 'Go to the home page',
  },
  legal: {
    lastUpdated: 'Last updated',
    governingNote:
      'This is a translation. If it disagrees with the English version, the English version governs.',
    retired:
      'Notice: the hosted service this document describes is not available. Trady is a free command line that runs on your machine, with no account, sign-in or hosted service. The text below is kept as it was written and does not describe the command line. Questions go to {email}.',
    retiredShort: 'Describes a hosted service that is not available. Trady is now a command line.',
    privacyLinkLabel: 'privacy page',
    /**
     * Every claim on this page is a claim about code that exists.
     *
     *   sign-in via Efolusi SSO        apps/api/src/auth/session.ts, users.sso_user_id
     *   SHA-256 session token digests  apps/api/src/adapters/db-accounts.ts
     *   14 day session lifetime        apps/api/src/auth/session.ts (SESSION_TTL_SECONDS)
     *   row level security per tenant  packages/db/src/rls.ts
     *   object storage buckets         .env.example (S3_BUCKET_MEDIA, S3_BUCKET_RENDERS)
     *   OpenRouter for ASR and the LLM .env.example (OPENROUTER_ASR_MODEL, OPENROUTER_LLM_MODEL)
     *   ...reached through Relay       packages/pipeline/src/llm-endpoint.ts (RELAY_API_URL)
     *   Cloudflare in front, country   apps/web/src/middleware.ts (cf-ipcountry)
     *   link ingest with yt-dlp        packages/pipeline/src/ingest/source.ts
     *   Composio for channel connect   apps/api/src/adapters/composio-connector.ts (UI withheld,
     *                                  apps/web/src/lib/unshipped-features.ts)
     *   delete marks, does not erase   packages/persistence/src/projects.ts (softDeleteProject)
     *
     * If one of those changes, this page is wrong and has to change with it,
     * in BOTH languages. The Indonesian below is a translation and nothing
     * more: it must not soften a claim, drop a number, or promise anything the
     * English does not.
     */
    privacy: {
      metaTitle: 'Privacy',
      metaDescription:
        'What Trady collects, where it is stored, who else sees it, and how long it is kept.',
      eyebrow: 'Legal',
      title: 'Privacy',
      lede: 'What we collect, where it is kept, who else sees it, and how to get it removed.',
      note: [
        'Trady is new, and this page describes what the software does today rather than what we plan for it. Where something is not automated yet, it says so instead of promising a schedule.',
        'This page will change as the product does. Questions go to {email}.',
      ],
      sections: {
        'what-we-collect': {
          title: 'What we collect',
          blocks: [
            {
              p: 'Only what the product needs to run. There is no analytics service, no advertising code and no third party tracker on this site.',
            },
            { h3: 'Your account' },
            {
              list: [
                'An email address, which comes from your Efolusi account and is the only way we can reach you.',
                'No password. You sign in at my.efolusi.com, so a Trady password is never typed, sent or stored here. There is no password field in our database to leak.',
                'Sessions. When you sign in, your browser gets a random token in one cookie. The server keeps only a SHA-256 digest of that token, so a copy of the database does not let anyone sign in as you. A session lasts {sessionDays} days, and signing out revokes it immediately.',
              ],
            },
            { h3: 'What you upload and what we make from it' },
            {
              list: [
                'The video files you submit.',
                'The transcript we derive from each video, including the timing of individual words, because that is what word by word captions are made of.',
                'The moments we select, with their scores and categories, and the vertical clips we render from them.',
              ],
            },
            { h3: 'Running the account' },
            {
              list: [
                'A credit ledger. Every charge, release and top up is an entry with a timestamp, so your balance can always be explained line by line.',
                'An audit record of privileged actions, such as creating or deleting a project: who did it, when, and what changed.',
                'Ordinary server logs, which include IP addresses and request paths, kept for debugging and abuse handling.',
              ],
            },
          ],
        },
        'where-it-goes': {
          title: 'Where it is stored',
          blocks: [
            {
              p: 'Trady runs on a single server. Account data, projects, transcripts, clip metadata and the credit ledger live in one PostgreSQL database. Video files and rendered clips live in MinIO object storage on the same machine.',
            },
            {
              p: 'Every table that holds workspace data carries a workspace id and is protected by Postgres row level security, so a query made on behalf of one workspace cannot read another workspace’s rows even if the application code asks it to. Traffic to the site is served over HTTPS.',
            },
          ],
        },
        'who-else-sees-it': {
          title: 'Who else sees it',
          blocks: [
            {
              p: 'A few companies outside our server handle part of the work. This is the full list of what leaves the machine and who receives it.',
            },
            { h3: 'Transcripts and clip selection' },
            {
              p: '{openRouterLead} We send the audio of your video to a speech to text model to produce the transcript, and we send the resulting transcript text to a language model to pick the moments worth cutting. Both requests go through Relay, the AI gateway Efolusi runs, which passes them on to OpenRouter. That means your audio and the words spoken in your video leave our server and are processed by OpenRouter and by the model provider behind the model in use.',
            },
            {
              p: 'We do not control how OpenRouter or its upstream providers handle what they receive. Their own terms and privacy policies govern that, and if the content of a video makes this a problem, do not upload it.',
            },
            { h3: 'Cloudflare' },
            {
              p: 'The site is served through Cloudflare, which acts as our content delivery network and protects the site from attacks. Cloudflare sees your IP address and the requests your browser makes to the site. It also tells our server which country a request comes from, and we use that only to choose between the English and Indonesian pages.',
            },
            { h3: 'Videos you add by link' },
            {
              p: 'When you add a video by pasting a link instead of uploading a file, our server downloads it from the site you linked, such as YouTube, Vimeo, Google Drive or Dropbox, using the open source tool yt-dlp. That site receives a request from our server for the video, and its own terms and privacy policy apply. Only link to videos you have the right to use.',
            },
            { h3: 'Channel connections' },
            {
              p: 'Connecting a YouTube or Facebook channel is switched off in Trady today, so nothing about your channels is sent anywhere. The code for it uses Composio, a service that handles the sign-in to the platform. Before it is switched on, this page will say what Composio receives and which YouTube and Google terms apply.',
            },
            {
              p: 'Beyond that: nobody. We do not sell your data, we do not share it with advertisers, and we do not use your videos, transcripts or clips to train any model of our own.',
            },
          ],
        },
        retention: {
          title: 'How long we keep it',
          blocks: [
            {
              p: 'The honest answer is that deletion is manual today, and we would rather say that than publish a retention schedule no code enforces.',
            },
            {
              list: [
                'Deleting a project marks it as deleted and removes it from your workspace. The source video and the rendered clips stay in object storage until someone removes them by hand. There is no automatic purge yet.',
                'Expired and revoked sessions stay as rows until they are cleared manually. They cannot be used to sign in once expired or revoked.',
                'Credit ledger entries and audit records are kept for as long as the account exists, because they are the record of what you were charged and what happened.',
                'If you want your videos, clips and account erased, write to {email} and we will do it by hand and confirm when it is done.',
              ],
            },
          ],
        },
        cookies: {
          title: 'Cookies',
          blocks: [
            {
              p: 'One cookie, set when you sign in, holding the session token described above. It is marked http only so page scripts cannot read it. There are no analytics or advertising cookies, which is why this site has no cookie banner.',
            },
          ],
        },
        payments: {
          title: 'Payments',
          blocks: [
            {
              p: 'When paid checkout is enabled, Trady sends the selected server-priced plan and invoice reference to Efolusi Pay. Pay handles payment details and its underlying providers on its own systems; Trady receives only the settlement evidence needed to credit the correct tenant.',
            },
          ],
        },
        'your-choices': {
          title: 'Your choices',
          blocks: [
            {
              p: 'You can delete a project from the dashboard at any time. For a copy of your data, or for erasure of an account and everything in it, write to {email}. We will answer as a person, not a ticket system.',
            },
            {
              p: 'Trady is not built for children and we do not knowingly collect anything from them.',
            },
          ],
        },
        changes: {
          title: 'Changes to this page',
          blocks: [
            {
              p: 'When what the software does changes, this page changes with it, and the date at the top moves. If a change is significant, such as a new company processing your content, we will email account holders rather than quietly editing the text.',
            },
            { p: 'The operator of Trady is PT Efolusi Dunia Teknologi, at {address}.' },
          ],
        },
      },
    },
    /**
     * Grounded in the same code the privacy document is.
     *
     *   credits are whole seconds of source media, charged once per project
     *                                  packages/persistence/src/credits.ts
     *   a failed run releases the reservation back to the balance
     *                                  packages/persistence/src/credits.ts (releaseReservation)
     *   deleting a project marks it deleted
     *                                  packages/persistence/src/projects.ts
     *   no checkout exists yet         payment will go through Efolusi Pay (unimplemented)
     */
    terms: {
      metaTitle: 'Terms',
      metaDescription:
        'The rules for using Trady: what you may upload, how credits are charged, and how either side ends the arrangement.',
      eyebrow: 'Legal',
      title: 'Terms',
      lede: 'The short version: bring video you have the right to use, we charge credits for the minutes we process, and either of us can walk away.',
      note: [
        'Trady is a young product. These terms describe how it works today, and they will change as it grows. When they do, the date at the top moves and account holders get an email before anything material takes effect.',
        'If a line here is unclear, ask rather than guess: {email}.',
      ],
      sections: {
        'what-this-covers': {
          title: 'What this covers',
          blocks: [
            {
              p: 'These terms apply to Trady, the service at trady.efolusi.com that takes one long video and returns vertical clips with word by word captions. Using the service means you accept them. If you are using Trady for a company, you are confirming you may accept them on that company’s behalf.',
            },
          ],
        },
        'your-account': {
          title: 'Your account',
          blocks: [
            {
              p: 'You need an Efolusi account to use Trady. Sign-in happens at my.efolusi.com, not here. Keep the email address accurate, because it is the only way we can reach you, and keep your Efolusi credentials to yourself. Anything done through your account is treated as done by you, so tell us quickly if you think someone else has gotten in.',
            },
            {
              p: 'Work lives inside a workspace. Anyone you add to a workspace can see and act on the projects in it.',
            },
          ],
        },
        'acceptable-use': {
          title: 'What you may upload',
          blocks: [
            {
              p: 'This is the part that matters most. You must have the right to the video you upload, and the right to have clips made from it.',
            },
            {
              list: [
                'You own the video, or you have permission from whoever does, including permission for the music, footage and voices inside it.',
                'The people recorded in it agreed to be recorded, where their agreement is required.',
                'The content is lawful. No sexual content involving minors, no material that exists to harass or threaten someone, nothing that breaks the law where you are.',
                'You will not use Trady to impersonate someone, to build a deceptive edit of someone else’s words, or to publish something that pretends to be a statement they made.',
              ],
            },
            {
              p: 'You also agree not to attack the service itself: no attempts to reach another workspace’s data, no scraping the site with automated clients, no probing for holes without asking us first. If you find a security problem, tell us at {email} and we will thank you for it.',
            },
          ],
        },
        'your-content': {
          title: 'Who owns what',
          blocks: [
            {
              p: 'Your video is yours. The transcript and the clips made from it are yours. We take only the permission we need to run the service: to store your video, to send its audio and transcript to the processors named in the {privacyLink}, and to produce and hand back the clips.',
            },
            {
              p: 'We do not use your content to promote Trady, and we do not use it to train models of our own.',
            },
            {
              p: 'The sample clips on the front page were cut by Trady from episodes of podcasts made by other people. They are shown only as examples of what the product produces, and the rights in those recordings stay with their owners. If you own one of them and want it taken down, write to {email} and we will remove it.',
            },
            { p: 'Trady itself, the software and the site, stays ours.' },
          ],
        },
        credits: {
          title: 'Credits and billing',
          blocks: [
            {
              p: 'Trady is charged by the length of the video you put in, not by the number of clips it finds. Credits are held as whole seconds of source media, so a sixty minute video costs sixty minutes of credit whether it yields five clips or thirty.',
            },
            {
              list: [
                'The charge is taken once, when the project starts processing, and it is taken once per project. Retrying a project that already charged does not charge again.',
                'If a run fails on our side, the credits go back to your balance automatically.',
                'If your balance is short, the project does not start and we tell you how much is missing. Nothing runs on a negative balance.',
                'Every charge and every release is a line in a ledger you can read on the usage page, so your balance can always be explained.',
              ],
            },
            { h3: 'Buying credits' },
            {
              p: 'A plan is bought once. Its minutes are added to your balance a single time and your workspace moves onto that plan. It is not a subscription, it does not renew, and nothing is charged again unless you buy again.',
            },
            {
              p: 'Paid checkout is offered only when Efolusi Pay is enabled. Trady sends a server-priced plan and immutable invoice reference (never a price supplied by the browser) and applies a verified settlement once. If checkout is unavailable, no charge is attempted. If a balance is wrong, write to us and we will investigate the ledger.',
            },
          ],
        },
        availability: {
          title: 'Availability',
          blocks: [
            {
              p: 'We make no uptime promise. Trady runs on a single server, it is early, and we will take it down to deploy, to migrate the database, or to fix something that is broken. Processing time depends on the length of your video and on services outside our control.',
            },
            {
              p: 'Keep your own copy of any video you care about. Trady is not a backup service, and you should not treat it as the only place a file exists.',
            },
            {
              p: 'The service is provided as it is, without warranties. To the extent the law allows, we are not liable for lost revenue, lost work or lost data, and our total liability for any claim is limited to what you paid us for the service in the three months before it arose.',
            },
          ],
        },
        'ending-it': {
          title: 'Ending it',
          blocks: [
            {
              p: 'You can stop using Trady whenever you want. Ask us to close your account and we will, along with erasing the videos and clips in it, by hand, and we will confirm when it is done.',
            },
            {
              p: 'We can suspend or close an account that breaks the rules above, that is not paying for the minutes it processes, or that is putting the service at risk for everyone else. Unless something is urgent or unlawful, we will tell you what happened and give you a chance to respond first. Unused credits on an account we close for a rule we made up after the fact are refunded; unused credits on an account closed for abuse are not.',
            },
          ],
        },
        changes: {
          title: 'Changes and contact',
          blocks: [
            {
              p: 'We will change these terms as the product changes. The date at the top always says when they last moved, and material changes are emailed to account holders before they take effect. Carrying on using Trady after that is how you accept them.',
            },
            {
              p: 'Trady is operated by PT Efolusi Dunia Teknologi, at {address}. These terms are governed by the law of the Republic of Indonesia. Questions, complaints and anything else go to {email}.',
            },
          ],
        },
      },
    },
  },
}

const id: Dictionary = {
  htmlLang: 'id',
  skipToContent: 'Langsung ke konten',
  nav: {
    label: 'Situs',
    makes: 'Hasilnya',
    run: 'Lihat jalannya',
    install: 'Pasang',
    github: 'GitHub',
  },
  hero: {
    headline: 'Ubah ucapan jadi unggahan',
    lede: 'Trady mencari menit yang layak dibagikan dalam rekaman panjang, lalu memotong dan memberinya caption di komputer sendiri. Tidak ada yang diunggah, dan agen AI bisa menjalankan perintah yang sama.',
    ctaPrimary: 'Pasang program baris perintahnya',
    ctaSecondary: 'Baca kode sumbernya',
    clipLabel: 'Satu bingkai dari klip yang dipotong Trady dari rekaman contoh, dengan caption yang menyatu: So what changed, honestly, it was not a tool, it was time.',
    play: 'Putar klip {seconds} detik',
    momentLabel: 'Alasan menit ini dipilih',
    range: '{start} sampai {end}',
  },
  sample: {
    badge: 'Contoh',
    note: 'Contohnya ceramah yang kami tulis dan bacakan dengan suara sintetis di Mac agar boleh diterbitkan. Setiap keluaran di sini dicetak program versi rilis untuk rekaman itu.',
  },
  status: { today: 'Sudah berjalan', planned: 'Direncanakan' },
  theme: { aria: 'Tema warna: {theme}. Ubah.', title: 'Tema: {theme}', light: 'Terang', dark: 'Gelap' },
  meta: {
    title: 'Trady · Ubah ucapan jadi unggahan',
    description:
      'Trady mencari menit yang layak dibagikan dalam rekaman panjang, lalu memotong dan memberinya caption di komputer sendiri, tanpa mengunggah apa pun. Program baris perintah gratis dan bersumber terbuka untuk manusia dan agen AI.',
    imageAlt: 'Trady: ubah ucapan jadi unggahan',
    card: {
      line: 'Ubah ucapan jadi unggahan.',
      foot: 'Program baris perintah bersumber terbuka · tanpa unggahan',
    },
  },
  makes: {
    title: 'Hasil dari satu rekaman',
    lede: 'Ceramah, siniar, atau siaran langsung sudah berisi bahan unggahan. Sebagian sudah berjalan hari ini dan sisanya arah Trady; setiap baris menyebut yang mana.',
    groups: [
      {
        title: 'Temukan menit yang layak dibagikan',
        items: [
          {
            status: 'today',
            title: 'Momen dipilih dari transkrip',
            body: `Trady menilai jendela waktu ${MIN_CLIP_SECONDS} sampai ${MAX_CLIP_SECONDS} detik yang berakhir di akhir kalimat. Penilaiannya berdasarkan kata kunci, pertanyaan, angka, dan kecepatan bicara, lalu Trady menyimpan satu momen untuk setiap 2 menit rekaman, antara ${MIN_MOMENTS} dan ${MAX_MOMENTS}.`,
          },
          {
            status: 'planned',
            title: 'Momen yang dipilih agen',
            body: 'Peladen MCP lokal, agar agen membaca transkrip dan memilih momennya sendiri, dengan judul, pembuka, dan tagar per klip.',
          },
        ],
      },
      {
        title: 'Siapkan untuk diunggah',
        items: [
          {
            status: 'today',
            title: 'Klip dengan caption yang menyatu',
            body: 'ffmpeg memotong tiap momen menjadi MP4 dengan caption menyatu, satu baris per segmen ucapan, dari transkrip whisper.cpp di komputer sendiri. Untuk menyatukan caption, ffmpeg wajib dibangun dengan libass, pustaka subtitle; catatan pemasangan di bawah menyebut ffmpeg mana yang memilikinya.',
          },
          {
            status: 'planned',
            title: 'Caption kata demi kata',
            body: 'Setiap kata menyala saat diucapkan, dengan gaya pilihan sendiri dan model yang dipilih dari ketepatan terukur bahasa Indonesia dan Inggris.',
          },
          {
            status: 'planned',
            title: 'Klip tegak yang mengikuti pembicara',
            body: 'Dipangkas ke 9:16 dan mengikuti wajah yang berbicara, dilacak di komputer sendiri.',
          },
          {
            status: 'planned',
            title: 'Grafik gerak dari sebuah momen',
            body: 'Kartu judul, kutipan, keterangan nama, audiogram, daftar, atau penghitung dari templat bawaan, berisi yang diucapkan.',
          },
          {
            status: 'planned',
            title: 'Naskah dan audio',
            body: 'Naskah tertulis dan potongan audio dari transkrip yang sama.',
          },
        ],
      },
      {
        title: 'Jalankan dengan cara sendiri',
        items: [
          {
            status: 'today',
            title: 'Perintah yang bisa dijalankan agen',
            body: `Dengan \`${AGENT_ENV}\` Trady tidak pernah bertanya, dan \`-o json\` memberi satu hasil JSON per perintah. \`trady guide\` mencetak petunjuk untuk agen.`,
          },
          {
            status: 'planned',
            title: 'Sekali pasang untuk semua kebutuhannya',
            body: 'Formula Homebrew yang membawa ffmpeg dan whisper.cpp, dan `trady doctor` yang mencetak perintah untuk yang kurang.',
          },
        ],
      },
    ],
  },
  run: {
    title: 'Satu rekaman, awal sampai akhir',
    lede: 'Dua langkah, dengan perintah dan cetakannya.',
    howTo: 'Cara mengubah rekaman panjang menjadi klip pendek ber-caption dengan Trady',
    commandLabel: 'Perintah',
    outputLabel: 'Keluaran, dipangkas',
    steps: [
      {
        title: 'Tambah rekaman, transkripsikan, biarkan Trady memotong',
        body: 'whisper.cpp menulis transkrip di komputer sendiri, lalu proyek menilainya dan merender satu klip untuk tiap momen, dengan caption yang menyatu.',
        commands: [
          'trady source add ./kitchen-notes.mp4 --name kitchen -o json',
          'trady source transcribe kitchen -o json',
          'trady project create kitchen --name kitchen-cuts -o json',
          'trady project run kitchen-cuts --out ./exports -o json',
        ],
        output: 'projectRun',
      },
      {
        title: 'Serahkan ke agen',
        body: `Agen menyetel \`${AGENT_ENV}\` dan membaca JSON. Satu kali, seseorang menjalankan \`trady guide install\` di terminalnya sendiri untuk menyimpan petunjuk sebagai skill Cursor; jika agen yang menjalankannya, perintah itu berhenti dan meminta seseorang menjalankannya.`,
        commands: [`${AGENT_ENV} trady moment list kitchen-cuts -o json`],
        output: 'agent',
      },
    ],
  },
  paid: {
    title: 'Isi paket berbayar',
    lede: 'Program baris perintahnya tetap gratis. Paket berbayar untuk layar sebagai ganti terminal, atau komputer yang lebih cepat. Belum ada yang tersedia, dan belum ada yang bisa dibeli.',
    items: [
      {
        title: 'Aplikasi untuk Mac, iPhone, dan iPad',
        body: 'Tinjau dan pangkas momen yang terpilih, lalu render rekaman panjang di perangkat, tanpa mengunggah.',
      },
      {
        title: 'Penyunting grafik gerak',
        body: 'Bentuk templat dengan keyframe dan lihat hasilnya selagi diubah.',
      },
      {
        title: 'Render di komputer kami',
        body: 'Untuk laptop yang terlalu lambat bagi rekaman panjang: rekaman dikirim hanya jika dipilih, layanan terkelola merender klipnya, lalu aplikasi web lengkap menyusul.',
      },
      {
        title: 'Tautan tinjauan dan sinkronisasi',
        body: 'Bagikan klip untuk ditinjau orang lain, dan jaga proyek tetap sama di semua perangkat.',
      },
    ],
  },
  data: {
    title: 'Program ini tidak pernah mengunggah rekaman',
    lede: `Trady tidak melakukan panggilan jaringan. ffmpeg dan whisper.cpp membaca berkas di komputer, dan catatan Trady disegel dengan ${STORE_CIPHER} di \`~/.trady\`. Pengujian di repositori program menjaga kode jaringan tetap di luar, dan \`trady doctor\` mencetak aturannya:`,
    quote: NETWORK_LINE,
    downloads: 'Unduhan hanya skrip pemasangan dan model ucapan, dan keduanya dijalankan sendiri.',
  },
  install: {
    title: 'Pasang program baris perintahnya',
    lede: `Satu berkas, gratis dan bersumber terbuka di bawah ${LICENSE_NAME}.`,
    macLinux: {
      title: 'macOS dan Linux',
      body: 'Skrip pemasangan memasang rilis terbaru dari GitHub hanya jika checksum-nya cocok.',
    },
    windows: {
      title: 'Windows',
      body: 'Unduh `trady_windows_amd64.zip` (atau arm64) dari halaman rilis, lalu taruh `trady.exe` di map dalam `PATH`.',
      link: 'Rilis di GitHub',
    },
    check: {
      body: 'Lalu periksa: `trady doctor` menampilkan program yang ditemukan dan model yang dipakai.',
      commands: ['trady version', 'trady doctor'],
    },
    fromSource: { body: 'Cara membangun dari kode sumber ada di panduan pemasangan.', link: 'Panduan pemasangan di GitHub' },
    needs: {
      summary: 'Kebutuhan lainnya: ffmpeg, whisper.cpp, dan model ucapan',
      lede: 'Trady menjalankan program-program ini dan tidak mengunduh satu pun. Untuk menyatukan caption, ffmpeg wajib memiliki libass: `ffmpeg -filters` mencantumkan `subtitles` jika libass ada.',
      columns: { tool: 'Program', job: 'Fungsinya bagi Trady', without: 'Jika tidak ada' },
      rows: [
        {
          tool: 'ffmpeg dan ffprobe',
          job: 'Membaca rekaman, memotong klip, dan menyatukan caption (dengan libass).',
          without: `Transkrip tidak bisa dibuat, dan klip ditandai dilewati tanpa berkas. Momennya tetap tersimpan. Tanpa ffprobe, panjang rekaman tidak diketahui, sehingga Trady hanya mencari satu momen (berdurasi ${FALLBACK_CLIP_SECONDS} detik jika tidak ada transkrip).`,
        },
        {
          tool: 'whisper-cli (whisper.cpp)',
          job: 'Mengubah ucapan menjadi teks berpenanda waktu.',
          without: 'Tidak ada transkrip, sehingga momennya berupa jendela waktu berjarak sama dan klipnya tanpa caption.',
        },
        {
          tool: 'Berkas model whisper',
          job: 'Model ucapan yang dipakai whisper-cli.',
          without: 'Sama seperti tanpa whisper-cli.',
        },
      ],
      get: {
        mac: {
          title: 'macOS',
          body: 'Formula `ffmpeg` dari Homebrew dibangun tanpa libass. Karena itu caption tidak bisa disatukan, dan klip dengan caption gagal dibuat. Menurut data formula Homebrew, `ffmpeg-full` membawa libass; Trady belum kami jalankan dengannya. Formula itu tidak ditautkan ke map `bin` milik Homebrew, jadi taruh map `bin` dari `brew --prefix ffmpeg-full` paling depan di `PATH`. `trady doctor` belum memeriksa libass.',
        },
        linux: {
          title: 'Linux (Debian, Ubuntu)',
          body: 'Pasang ffmpeg dengan apt, lalu bangun whisper.cpp dari repositorinya. Paket `ffmpeg` Debian 13 memiliki libass dan mencantumkan `subtitles`.',
        },
        windows: {
          title: 'Windows',
          body: 'Taruh ffmpeg dan whisper-cli di map yang termasuk dalam `PATH`.',
        },
        model: {
          title: 'Model ucapan',
          body: `Unduh model dasar (sekitar ${MODEL_SIZE_MB} MB) ke \`${MODEL_DIR}\`. Untuk memakai berkas lain, arahkan \`${MODEL_ENV}\` ke berkas itu. \`${LARGER_MODELS[0]}\` dan \`${LARGER_MODELS[1]}\` lebih akurat dan lebih lambat daripada \`${DEFAULT_MODEL_FILE}\`.`,
          link: 'Panduan caption di GitHub',
        },
      },
    },
  },
  faq: {
    title: 'Sering ditanyakan',
    items: [
      {
        question: 'Mengapa baris perintah lebih dulu?',
        answer: 'Karena program ini mengerjakan semuanya sendiri, dan agen bisa menjalankannya semudah manusia. Aplikasi dan layanan terkelola menyusul sesudahnya.',
      },
      {
        question: 'Bahasa apa saja yang bisa dipakai?',
        answer: `whisper.cpp memilih sendiri bahasa ucapan, jadi rekaman berbahasa Indonesia atau Inggris ditranskripsi dengan cara yang sama. Hasilnya bergantung pada model: \`${DEFAULT_MODEL_FILE}\` berukuran kecil, dan model yang lebih besar lebih akurat. Kata kunci penilaian momen berbahasa Inggris; pada bahasa lain, pertanyaan, angka, dan kecepatan bicara tetap dihitung, dan sebagian besar momen diberi label cerita.`,
      },
      {
        question: 'Apakah berbayar atau perlu akun?',
        answer: `Tanpa akun dan tanpa biaya. Trady bersumber terbuka di bawah ${LICENSE_NAME}. Ada lisensi komersial untuk penggunaan yang tidak diizinkan ${LICENSE_NAME}: lihat \`COMMERCIAL-LICENSE.md\` di repositori.`,
      },
    ],
  },
  footer: {
    label: 'Lainnya',
    tagline: 'Ubah ucapan jadi unggahan. Dibuat oleh Efolusi di Indonesia.',
    privacy: 'Privasi',
    terms: 'Ketentuan',
    license: `Lisensi (${LICENSE_NAME})`,
    rights: '© {year} PT Efolusi Dunia Teknologi',
  },
  languageName: 'Bahasa Indonesia',
  switchTo: 'Switch to English',
  notFound: {
    documentTitle: 'Trady · halaman tidak ditemukan',
    eyebrow: 'Galat 404',
    title: 'Halaman ini tidak ada.',
    body: 'Tautannya mungkin sudah lama, atau alamatnya salah ketik. Halaman utama hanya sekali klik.',
    home: 'Ke halaman utama',
  },
  legal: {
    lastUpdated: 'Terakhir diperbarui',
    governingNote:
      'Halaman ini adalah terjemahan. Jika isinya berbeda dengan versi bahasa Inggris, versi bahasa Inggris yang berlaku.',
    retired:
      'Pemberitahuan: layanan daring yang dijelaskan dokumen ini tidak tersedia. Trady kini berupa program baris perintah gratis yang berjalan di komputer Anda, tanpa akun, tanpa fitur masuk, dan tanpa layanan daring. Teks di bawah dipertahankan seperti semula dan tidak menjelaskan program baris perintah itu. Pertanyaan silakan kirim ke {email}.',
    retiredShort: 'Menjelaskan layanan daring yang tidak tersedia. Trady kini berupa program baris perintah.',
    privacyLinkLabel: 'halaman privasi',
    privacy: {
      metaTitle: 'Privasi',
      metaDescription:
        'Apa yang dikumpulkan Trady, di mana disimpan, siapa lagi yang melihatnya, dan berapa lama disimpan.',
      eyebrow: 'Legal',
      title: 'Privasi',
      lede: 'Apa yang kami kumpulkan, di mana disimpan, siapa lagi yang melihatnya, dan cara menghapusnya.',
      note: [
        'Trady masih baru, dan halaman ini menjelaskan apa yang dilakukan perangkat lunaknya hari ini, bukan apa yang kami rencanakan. Kalau sesuatu belum otomatis, itu dinyatakan apa adanya alih-alih dijanjikan jadwalnya.',
        'Halaman ini akan berubah seiring produknya berubah. Pertanyaan silakan kirim ke {email}.',
      ],
      sections: {
        'what-we-collect': {
          title: 'Apa yang kami kumpulkan',
          blocks: [
            {
              p: 'Hanya yang dibutuhkan produk ini untuk berjalan. Tidak ada layanan analitik, tidak ada kode iklan, dan tidak ada pelacak pihak ketiga di situs ini.',
            },
            { h3: 'Akun Anda' },
            {
              list: [
                'Alamat email, yang berasal dari akun Efolusi Anda dan merupakan satu-satunya cara kami menghubungi Anda.',
                'Tidak ada kata sandi. Anda masuk di my.efolusi.com, jadi kata sandi Trady tidak pernah diketik, dikirim, atau disimpan di sini: tidak ada kolom kata sandi di basis data kami yang bisa bocor.',
                'Sesi. Saat Anda masuk, peramban Anda menerima token acak di satu cookie. Server hanya menyimpan digest SHA-256 dari token itu, sehingga salinan basis data tidak membuat siapa pun bisa masuk sebagai Anda. Satu sesi berlaku {sessionDays} hari, dan keluar dari akun langsung mencabutnya.',
              ],
            },
            { h3: 'Apa yang Anda unggah dan apa yang kami buat darinya' },
            {
              list: [
                'Berkas video yang Anda kirim.',
                'Transkrip yang kami turunkan dari tiap video, termasuk waktu tiap kata, karena itulah bahan caption per kata.',
                'Momen yang kami pilih, lengkap dengan skor dan kategorinya, serta klip vertikal yang kami render dari momen itu.',
              ],
            },
            { h3: 'Menjalankan akun' },
            {
              list: [
                'Buku besar kredit. Setiap penagihan, pengembalian, dan penambahan adalah satu entri bertanda waktu, sehingga saldo Anda selalu bisa dijelaskan baris per baris.',
                'Catatan audit atas tindakan istimewa, seperti membuat atau menghapus proyek: siapa yang melakukannya, kapan, dan apa yang berubah.',
                'Log server biasa, yang memuat alamat IP dan jalur permintaan, disimpan untuk penelusuran masalah dan penanganan penyalahgunaan.',
              ],
            },
          ],
        },
        'where-it-goes': {
          title: 'Di mana datanya disimpan',
          blocks: [
            {
              p: 'Trady berjalan di satu server. Data akun, proyek, transkrip, metadata klip, dan buku besar kredit berada dalam satu basis data PostgreSQL. Berkas video dan klip hasil render berada di object storage MinIO pada mesin yang sama.',
            },
            {
              p: 'Setiap tabel yang memuat data workspace membawa id workspace dan dilindungi row level security Postgres, sehingga kueri yang dijalankan atas nama satu workspace tidak dapat membaca baris milik workspace lain sekalipun kode aplikasinya memintanya. Lalu lintas ke situs ini disajikan lewat HTTPS.',
            },
          ],
        },
        'who-else-sees-it': {
          title: 'Siapa lagi yang melihatnya',
          blocks: [
            {
              p: 'Beberapa perusahaan di luar server kami mengerjakan sebagian prosesnya. Berikut daftar lengkap apa yang keluar dari mesin ini dan siapa yang menerimanya.',
            },
            { h3: 'Transkrip dan pemilihan klip' },
            {
              p: '{openRouterLead} Kami mengirim audio video Anda ke model speech to text untuk menghasilkan transkrip, lalu kami kirim teks transkrip itu ke sebuah language model untuk memilih momen yang layak dipotong. Kedua permintaan itu lewat Relay, gateway AI yang dijalankan Efolusi, lalu diteruskan ke OpenRouter. Artinya audio Anda dan kata-kata yang diucapkan di video Anda keluar dari server kami dan diproses oleh OpenRouter serta oleh penyedia model di balik model yang sedang dipakai.',
            },
            {
              p: 'Kami tidak mengendalikan cara OpenRouter atau penyedia di hulunya memperlakukan apa yang mereka terima. Ketentuan dan kebijakan privasi mereka sendiri yang mengaturnya, dan kalau isi sebuah video membuat hal ini jadi masalah, jangan diunggah.',
            },
            { h3: 'Cloudflare' },
            {
              p: 'Situs ini disajikan lewat Cloudflare, yang menjadi jaringan pengiriman konten kami dan melindungi situs dari serangan. Cloudflare melihat alamat IP Anda dan permintaan yang dikirim browser Anda ke situs ini. Cloudflare juga memberi tahu server kami dari negara mana sebuah permintaan datang, dan kami memakainya hanya untuk memilih antara halaman berbahasa Inggris dan Indonesia.',
            },
            { h3: 'Video yang Anda tambahkan lewat tautan' },
            {
              p: 'Saat Anda menambahkan video dengan menempel tautan alih-alih mengunggah berkas, server kami mengunduhnya dari situs yang Anda tautkan, misalnya YouTube, Vimeo, Google Drive, atau Dropbox, memakai alat open source yt-dlp. Situs itu menerima permintaan dari server kami untuk video tersebut, dan ketentuan serta kebijakan privasinya sendiri yang berlaku. Tautkan hanya video yang memang berhak Anda pakai.',
            },
            { h3: 'Koneksi kanal' },
            {
              p: 'Menghubungkan kanal YouTube atau Facebook saat ini dimatikan di Trady, jadi tidak ada data kanal Anda yang dikirim ke mana pun. Kode untuk fitur itu memakai Composio, layanan yang menangani proses masuk ke platform tersebut. Sebelum fitur itu dinyalakan, halaman ini akan menjelaskan apa yang diterima Composio dan ketentuan YouTube serta Google mana yang berlaku.',
            },
            {
              p: 'Selain itu: tidak ada. Kami tidak menjual data Anda, tidak membagikannya ke pengiklan, dan tidak memakai video, transkrip, atau klip Anda untuk melatih model apa pun milik kami.',
            },
          ],
        },
        retention: {
          title: 'Berapa lama kami menyimpannya',
          blocks: [
            {
              p: 'Jawaban jujurnya: penghapusan hari ini masih manual, dan kami lebih memilih mengatakannya daripada menerbitkan jadwal retensi yang tidak ditegakkan kode apa pun.',
            },
            {
              list: [
                'Menghapus proyek menandainya sebagai terhapus dan mengeluarkannya dari workspace Anda. Video sumber dan klip hasil render tetap ada di object storage sampai seseorang menghapusnya secara manual. Belum ada pembersihan otomatis.',
                'Sesi yang kedaluwarsa dan yang dicabut tetap tersimpan sebagai baris sampai dibersihkan secara manual. Sesi itu tidak bisa dipakai untuk masuk begitu kedaluwarsa atau dicabut.',
                'Entri buku besar kredit dan catatan audit disimpan selama akunnya ada, karena keduanya adalah rekaman atas apa yang ditagihkan kepada Anda dan apa yang terjadi.',
                'Kalau Anda ingin video, klip, dan akun Anda dihapus, kirim surel ke {email} dan kami akan melakukannya secara manual serta mengonfirmasi setelah selesai.',
              ],
            },
          ],
        },
        cookies: {
          title: 'Cookie',
          blocks: [
            {
              p: 'Satu cookie, dipasang saat Anda masuk, berisi token sesi yang dijelaskan di atas. Cookie itu ditandai http only sehingga skrip halaman tidak bisa membacanya. Tidak ada cookie analitik atau iklan, dan itulah sebabnya situs ini tidak punya banner cookie.',
            },
          ],
        },
        payments: {
          title: 'Pembayaran',
          blocks: [
            {
              p: 'Saat checkout berbayar diaktifkan, Trady mengirim paket yang dihargai server dan referensi invoice ke Efolusi Pay. Pay menangani detail pembayaran serta penyedia dasarnya di sistemnya sendiri; Trady hanya menerima bukti settlement yang diperlukan untuk mengkredit tenant yang benar.',
            },
          ],
        },
        'your-choices': {
          title: 'Pilihan Anda',
          blocks: [
            {
              p: 'Anda bisa menghapus proyek dari dasbor kapan saja. Untuk salinan data Anda, atau untuk penghapusan akun beserta seluruh isinya, kirim surel ke {email}. Kami akan menjawab sebagai manusia, bukan sistem tiket.',
            },
            {
              p: 'Trady tidak dibuat untuk anak-anak dan kami tidak dengan sengaja mengumpulkan apa pun dari mereka.',
            },
          ],
        },
        changes: {
          title: 'Perubahan pada halaman ini',
          blocks: [
            {
              p: 'Ketika perilaku perangkat lunaknya berubah, halaman ini ikut berubah, dan tanggal di bagian atas bergeser. Kalau perubahannya signifikan, misalnya ada perusahaan baru yang memproses konten Anda, kami akan mengirim surel ke pemilik akun alih-alih diam-diam menyunting teksnya.',
            },
            { p: 'Trady dioperasikan oleh PT Efolusi Dunia Teknologi, di {address}.' },
          ],
        },
      },
    },
    terms: {
      metaTitle: 'Ketentuan',
      metaDescription:
        'Aturan memakai Trady: apa yang boleh diunggah, bagaimana kredit ditagihkan, dan bagaimana masing-masing pihak mengakhirinya.',
      eyebrow: 'Legal',
      title: 'Ketentuan',
      lede: 'Versi singkatnya: bawa video yang memang berhak Anda pakai, kami menagih kredit untuk menit yang kami proses, dan siapa pun di antara kita boleh berhenti.',
      note: [
        'Trady adalah produk yang masih muda. Ketentuan ini menjelaskan cara kerjanya hari ini, dan akan berubah seiring produknya tumbuh. Kalau berubah, tanggal di bagian atas bergeser dan pemilik akun menerima surel sebelum hal yang material mulai berlaku.',
        'Kalau ada baris di sini yang tidak jelas, tanyakan alih-alih menebak: {email}.',
      ],
      sections: {
        'what-this-covers': {
          title: 'Apa yang dicakup',
          blocks: [
            {
              p: 'Ketentuan ini berlaku untuk Trady, layanan di trady.efolusi.com yang menerima satu video panjang dan mengembalikan klip vertikal dengan caption per kata. Memakai layanan ini berarti Anda menerimanya. Kalau Anda memakai Trady untuk sebuah perusahaan, Anda menyatakan bahwa Anda boleh menerimanya atas nama perusahaan itu.',
            },
          ],
        },
        'your-account': {
          title: 'Akun Anda',
          blocks: [
            {
              p: 'Anda perlu akun Efolusi untuk memakai Trady: proses masuk terjadi di my.efolusi.com, bukan di sini. Jaga agar alamat email tetap akurat, karena itu satu-satunya cara kami menghubungi Anda, dan simpan kredensial Efolusi Anda untuk diri sendiri. Apa pun yang dilakukan lewat akun Anda dianggap dilakukan oleh Anda, jadi beri tahu kami segera kalau Anda merasa orang lain berhasil masuk.',
            },
            {
              p: 'Pekerjaan berada di dalam sebuah workspace. Siapa pun yang Anda tambahkan ke satu workspace bisa melihat dan menindaklanjuti proyek di dalamnya.',
            },
          ],
        },
        'acceptable-use': {
          title: 'Apa yang boleh Anda unggah',
          blocks: [
            {
              p: 'Ini bagian yang paling penting. Anda harus punya hak atas video yang Anda unggah, dan hak untuk membuat klip darinya.',
            },
            {
              list: [
                'Video itu milik Anda, atau Anda punya izin dari pemiliknya, termasuk izin atas musik, cuplikan, dan suara di dalamnya.',
                'Orang-orang yang terekam di dalamnya setuju untuk direkam, bila persetujuan mereka memang diperlukan.',
                'Isinya sah menurut hukum. Tidak ada konten seksual yang melibatkan anak di bawah umur, tidak ada materi yang dibuat untuk melecehkan atau mengancam seseorang, dan tidak ada yang melanggar hukum di tempat Anda berada.',
                'Anda tidak akan memakai Trady untuk menyamar sebagai orang lain, untuk menyusun suntingan yang menyesatkan atas ucapan orang lain, atau untuk menerbitkan sesuatu yang berpura-pura sebagai pernyataan yang pernah mereka buat.',
              ],
            },
            {
              p: 'Anda juga setuju untuk tidak menyerang layanannya sendiri: tidak ada upaya menjangkau data workspace lain, tidak ada scraping situs ini dengan klien otomatis, dan tidak ada penyelidikan celah tanpa bertanya lebih dulu kepada kami. Kalau Anda menemukan masalah keamanan, beri tahu kami di {email} dan kami akan berterima kasih untuk itu.',
            },
          ],
        },
        'your-content': {
          title: 'Siapa memiliki apa',
          blocks: [
            {
              p: 'Video Anda milik Anda. Transkrip dan klip yang dibuat darinya juga milik Anda. Kami hanya mengambil izin yang kami butuhkan untuk menjalankan layanan ini: menyimpan video Anda, mengirim audio dan transkripnya ke pemroses yang disebut di {privacyLink}, serta membuat dan menyerahkan kembali klipnya.',
            },
            {
              p: 'Kami tidak memakai konten Anda untuk mempromosikan Trady, dan tidak memakainya untuk melatih model kami sendiri.',
            },
            {
              p: 'Contoh klip di halaman depan dipotong oleh Trady dari episode podcast buatan pihak lain. Klip itu ditampilkan hanya sebagai contoh hasil produk ini, dan hak atas rekaman tersebut tetap milik pemiliknya. Kalau Anda pemilik salah satunya dan ingin klip itu diturunkan, kirim surel ke {email} dan kami akan menghapusnya.',
            },
            { p: 'Trady itu sendiri, perangkat lunak dan situsnya, tetap milik kami.' },
          ],
        },
        credits: {
          title: 'Kredit dan penagihan',
          blocks: [
            {
              p: 'Trady ditagih berdasarkan panjang video yang Anda masukkan, bukan berdasarkan jumlah klip yang ditemukan. Kredit dihitung dalam detik bulat media sumber, jadi video enam puluh menit berbiaya enam puluh menit kredit entah menghasilkan lima klip atau tiga puluh.',
            },
            {
              list: [
                'Penagihan diambil sekali, saat proyek mulai diproses, dan diambil sekali per proyek. Mengulang proyek yang sudah ditagih tidak menagih lagi.',
                'Kalau prosesnya gagal di sisi kami, kreditnya kembali ke saldo Anda secara otomatis.',
                'Kalau saldo Anda kurang, proyeknya tidak dimulai dan kami memberi tahu berapa kekurangannya. Tidak ada yang berjalan di atas saldo negatif.',
                'Setiap penagihan dan setiap pengembalian adalah satu baris di buku besar yang bisa Anda baca di halaman penggunaan, sehingga saldo Anda selalu bisa dijelaskan.',
              ],
            },
            { h3: 'Membeli kredit' },
            {
              p: 'Paket dibeli sekali bayar. Menitnya ditambahkan ke saldo Anda satu kali dan workspace Anda pindah ke paket itu. Ini bukan langganan, tidak diperpanjang otomatis, dan tidak ada penagihan lagi kecuali Anda membeli lagi.',
            },
            {
              p: 'Checkout berbayar hanya ditawarkan saat Efolusi Pay diaktifkan. Trady mengirim paket yang dihargai server dan referensi invoice tetap (bukan harga dari browser), lalu menerapkan settlement terverifikasi satu kali. Jika checkout tidak tersedia, tidak ada penagihan yang dicoba. Jika saldo keliru, hubungi kami agar buku besarnya dapat diperiksa.',
            },
          ],
        },
        availability: {
          title: 'Ketersediaan',
          blocks: [
            {
              p: 'Kami tidak menjanjikan uptime. Trady berjalan di satu server, usianya masih dini, dan kami akan menurunkannya untuk deploy, untuk migrasi basis data, atau untuk memperbaiki yang rusak. Lama pemrosesan bergantung pada panjang video Anda dan pada layanan di luar kendali kami.',
            },
            {
              p: 'Simpan salinan sendiri untuk video apa pun yang Anda pedulikan. Trady bukan layanan cadangan, dan Anda sebaiknya tidak memperlakukannya sebagai satu-satunya tempat sebuah berkas berada.',
            },
            {
              p: 'Layanan ini disediakan apa adanya, tanpa jaminan. Sejauh diizinkan hukum, kami tidak bertanggung jawab atas kehilangan pendapatan, kehilangan pekerjaan, atau kehilangan data, dan total tanggung jawab kami atas klaim apa pun dibatasi sebesar yang Anda bayarkan kepada kami untuk layanan ini dalam tiga bulan sebelum klaim itu muncul.',
            },
          ],
        },
        'ending-it': {
          title: 'Mengakhirinya',
          blocks: [
            {
              p: 'Anda bisa berhenti memakai Trady kapan pun Anda mau. Minta kami menutup akun Anda dan kami akan melakukannya, sekaligus menghapus video dan klip di dalamnya, secara manual, dan kami akan mengonfirmasi setelah selesai.',
            },
            {
              p: 'Kami bisa menangguhkan atau menutup akun yang melanggar aturan di atas, yang tidak membayar menit yang diprosesnya, atau yang menempatkan layanan ini dalam risiko bagi semua orang. Kecuali ada hal yang mendesak atau melanggar hukum, kami akan memberi tahu apa yang terjadi dan memberi Anda kesempatan menanggapi lebih dulu. Kredit yang belum terpakai pada akun yang kami tutup karena aturan yang baru kami buat belakangan akan dikembalikan; kredit yang belum terpakai pada akun yang ditutup karena penyalahgunaan tidak dikembalikan.',
            },
          ],
        },
        changes: {
          title: 'Perubahan dan kontak',
          blocks: [
            {
              p: 'Kami akan mengubah ketentuan ini seiring produknya berubah. Tanggal di bagian atas selalu menyatakan kapan terakhir berubah, dan perubahan yang material dikirimkan lewat surel ke pemilik akun sebelum mulai berlaku. Meneruskan pemakaian Trady setelah itu adalah cara Anda menerimanya.',
            },
            {
              p: 'Trady dioperasikan oleh PT Efolusi Dunia Teknologi, di {address}. Ketentuan ini tunduk pada hukum Republik Indonesia. Pertanyaan, keluhan, dan hal lainnya silakan kirim ke {email}.',
            },
          ],
        },
      },
    },
  },
}

export const dictionaries: Record<Locale, Dictionary> = { en, id }
