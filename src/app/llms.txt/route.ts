import {
  AGENT_ENV,
  BREW_INSTALL_COMMAND,
  CAPTION_STYLES,
  CHAT_FLAG,
  CHECKED_COMMIT,
  DEFAULT_MODEL_FILE,
  DOCS_INSTALL_URL,
  INSTALL_COMMAND,
  LANGUAGE_FLAG,
  LARGER_MODELS,
  LATEST_RELEASE,
  LICENSE_NAME,
  LINKS_ON_COMMAND,
  MAX_CLIP_SECONDS,
  MAX_MOMENTS,
  MCP_COMMAND,
  MIN_CLIP_SECONDS,
  MIN_MOMENTS,
  MODEL_ENV,
  MODEL_NAME,
  MODEL_URL,
  NETWORK_LINE,
  RELEASES_URL,
  REPO_URL,
  SCOOP_COMMANDS,
  SECONDS_PER_MOMENT,
  SIGNAL_NAMES,
  SIGNALS_FLAG,
  UNQUARANTINE_COMMAND,
  VERTICAL_HEIGHT,
  VERTICAL_WIDTH,
} from '@/lib/cli-facts'
import { COMMAND_ROWS } from '@/content/docs'
import { siteUrl } from '@/lib/site'

/**
 * /llms.txt: a plain-text brief for AI answer engines.
 *
 * Every line outside "Coming soon" is a claim about what the command line does at
 * CHECKED_COMMIT, built from the same constants as the landing page, because a
 * model will repeat it verbatim. The lines under "Coming soon" say so in their heading,
 * as the landing page labels them. A route handler rather than a public file so the origin comes from
 * the same siteUrl() the sitemap and robots use. Prerendered at build time.
 */
export const dynamic = 'force-static'

export function GET(): Response {
  const base = siteUrl()
  const body = `# Trady

> Trady turns what people said in a recording into what they post. Today it
> is a free, open-source command line (${LICENSE_NAME}) that turns a recording
> into short captioned clips on your own machine. It has no account and no hosted
> service, and it costs nothing.

## Facts
- Licence: ${LICENSE_NAME}, free of charge, no account. A paid plan is coming soon.
- Systems: macOS, Linux and Windows, each on amd64 and arm64.
- Version: ${LATEST_RELEASE}.
- Made and published by Sugeng Agung Suganda: the command line (AGPL-3.0). This site and the paid plan: PT Efolusi
  Dunia Teknologi.
- Contact: hi@efolusi.com (PT Efolusi Dunia Teknologi).

## What it does
- It keeps the path of a recording and makes a transcript on your machine with
  whisper.cpp, with the time of each word. whisper.cpp finds the spoken language
  (auto, the default), or \`trady transcript create NAME ${LANGUAGE_FLAG} id\` names it.
- It adds the one video of a YouTube or TikTok link with \`trady source add LINK\`, fetched by the
  yt-dlp you installed. Links are off until a person runs \`${LINKS_ON_COMMAND}\` at a terminal and
  types a phrase; Trady refuses this step for an agent, and for a call with no terminal to ask at. It records a decision; it is not a sandbox. With \`--keep-info\` it also keeps the
  subtitles and the video's info file, cut to title, uploader, date, length, chapters, language and link.
- It finds moments with simple local rules: windows of ${MIN_CLIP_SECONDS} to ${MAX_CLIP_SECONDS} seconds that end
  on a sentence, scored by cue words, questions, numbers and speech pace, about
  one for every ${SECONDS_PER_MOMENT / 60} minutes of recording, between ${MIN_MOMENTS} and ${MAX_MOMENTS}. The edges
  of each moment move into a pause of the recording when one is close by.
- On request \`moment create ${SIGNALS_FLAG}\` adds local signals to the words (the
  default), from \`${SIGNAL_NAMES.join(',')}\`: loud peaks (laughter, shouting, applause), spikes in a chat
  file (\`chat\` needs \`${CHAT_FLAG} FILE\`: yt-dlp's live_chat.json or lines of "time text") and scene
  changes, read with ffmpeg or from the file, without a model. Saved moments keep
  their scores until \`moment create\` runs again, or until \`clip create\` makes a
  missing transcript and scores them again by the words.
- A person or an agent can pick moments instead: read the transcript with
  \`trady transcript read\`, mark a stretch with \`trady moment add\`.
- ffmpeg cuts each moment to an MP4 with captions burned in word by word: up to
  four words a line in the default style, each word filling with colour as it
  is spoken. \`--style\` picks another built-in style (\`${CAPTION_STYLES.slice(1).join('\`, \`')}\`) or a
  style file: \`trady style export NAME --to FILE\` writes one to change, and
  \`trady style list\` and \`show\` print them. Clips keep the picture size of the recording, or with \`--frame crop\`
  or \`--frame blur\` are vertical 9:16 at ${VERTICAL_WIDTH}x${VERTICAL_HEIGHT}: filled from the middle of the
  picture, or the whole picture over a blurred copy of itself.
- A clip never goes over a file that is there: \`clip create\` stops with FILE_EXISTS before it cuts,
  and \`--overwrite\` replaces only clips Trady made. Its result names every file it wrote by its full path
  (\`files\` in JSON). Without \`--to\`, the clips go into ~/.trady/exports.
- \`transcript create\` and \`clip create\` start a run that goes on in the background:
  \`--wait 0\` returns at once, \`--attach ID\` reads its log on, \`--stop\` ends it. One
  transcript or cut works at a time; the next waits as queued.
- A JSON file beside each clip says what it is: the recording, the times, the
  moment, the frame, the captions and the words spoken. \`--sidecar off\` writes none.
- On request a clip shows the moment's title as a heading at the top for the first
  3 seconds of the moment in the default style (\`--heading on\`), and plays the moment's strongest 2 to 3 seconds of
  speech before it as a teaser (\`--teaser on\`), and brings its sound to one level (\`--loudness on\`).
- The ranking is not an AI judge. Its cue words are English or Indonesian, chosen by
  the language of the transcript; another language is scored without cue words.
- Text output for people; JSON for AI agents (${AGENT_ENV} and -o json).
  \`trady agent skill install\` teaches Claude Code, Codex, Cursor and Gemini CLI to
  use it; \`trady schema\` prints every command, exit code and error code.
- \`${MCP_COMMAND}\` serves the commands an agent may run as MCP tools to an MCP client, on
  stdin and stdout; it listens on no port.
- An agent may run \`trady engine install NAME\`, which only prints the command that installs a program, and
  \`trady model install\`, which copies in only a file whose size and SHA-256 Trady knows.

## Coming soon
- A speech model chosen by measured accuracy in Indonesian and English; clips
  cropped to 9:16 that follow the speaker; motion graphics from built-in
  templates; scripts and audio from the same transcript; a title and hashtags
  for each clip; a Homebrew install that brings ffmpeg and whisper.cpp with it.
- A paid plan: the Mac, iPhone and iPad apps, and rendering on our computers for a
  laptop too slow for a long recording.

## What it needs
- ffmpeg and ffprobe to read and cut. whisper-cli (whisper.cpp) and a model
  file (${DEFAULT_MODEL_FILE}) for the transcript and the captions. Trady installs none of them;
  \`trady doctor\` prints the command for each one that is missing. Download the model from
  ${MODEL_URL}; then \`trady model install ${MODEL_NAME} --from ${DEFAULT_MODEL_FILE}\` checks it and copies it in.
- A larger model (${LARGER_MODELS.join(' or ')}) is more accurate and slower: download it and set
  ${MODEL_ENV} to its full path. Trady does not check its checksum.
- Only for links: yt-dlp 2026.10.26 or newer, which you install.
- burning in captions needs an ffmpeg built with libass: \`ffmpeg -filters\` lists
  \`subtitles\`. Homebrew's ffmpeg formula has no libass, so there the captions
  are saved as an .srt beside each clip; Homebrew's ffmpeg-full has libass, and the
  demo on the landing page was cut with it. Debian 13's ffmpeg package has it.
  \`trady doctor\` says when the ffmpeg it found has no libass.

## Privacy
- ${NETWORK_LINE}
- A chat file is read on your machine; only message counts per second are used, no
  name and no text; a moment keeps a score from it.
- The store's key is in the macOS keychain, in ~/.trady/store.key, or comes from a generated
  passphrase in TRADY_VAULT_PASS.
- With links on, the video site receives the link and your IP address through your yt-dlp; nothing
  goes to Efolusi.
- No audio, transcript or usage data is sent anywhere, and no model provider is involved.

## Install
- Newest release: ${LATEST_RELEASE}. macOS and Linux: ${INSTALL_COMMAND}
- Homebrew (macOS and Linux): ${BREW_INSTALL_COMMAND}
- Scoop (Windows): ${SCOOP_COMMANDS.join(', then ')}
- Release archives for macOS, Linux and Windows: ${RELEASES_URL}, each checked by checksums.txt and with
  build provenance: \`gh attestation verify FILE --repo sgnd/trady\`
- The macOS build is not notarized: a file a browser downloaded runs after \`${UNQUARANTINE_COMMAND}\`.
- Install by hand, and uninstall: ${DOCS_INSTALL_URL}
- Checked against commit ${CHECKED_COMMIT} of ${REPO_URL}

## Links
- [Overview](${base}/en): what Trady does, the demo run and the questions before you start (Indonesian: ${base}/id)
- [Docs](${base}/en/docs): the guides and all ${COMMAND_ROWS.flat().length} commands; the full text for agents: ${base}/llms-full.txt
- [Download](${base}/en/download): every way to install, and what else it needs
- [The free command line and the paid plan](${base}/en/pricing), and [Trady beside other ways to get clips](${base}/en/compare)
- [Source](${REPO_URL}), with the guides in docs/features and AGENTS.md
`
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8' } })
}
