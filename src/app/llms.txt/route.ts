import {
  AGENT_ENV,
  CHECKED_COMMIT,
  DEFAULT_MODEL_FILE,
  INSTALL_COMMAND,
  LATEST_RELEASE,
  LICENSE_NAME,
  MAX_CLIP_SECONDS,
  MAX_MOMENTS,
  MIN_CLIP_SECONDS,
  MIN_MOMENTS,
  NETWORK_LINE,
  REPO_URL,
  SECONDS_PER_MOMENT,
} from '@/lib/cli-facts'
import { siteUrl } from '@/lib/site'

/**
 * /llms.txt: a plain-text brief for AI answer engines.
 *
 * Every line is a claim about what the command line does at CHECKED_COMMIT, built
 * from the same constants as the landing page, because a model will repeat it
 * verbatim. A route handler rather than a public file so the origin comes from
 * the same siteUrl() the sitemap and robots use. Prerendered at build time.
 */
export const dynamic = 'force-static'

export function GET(): Response {
  const base = siteUrl()
  const body = `# Trady

> Trady is a free, open-source command line (${LICENSE_NAME}) that turns a long
> recording into short captioned clips on your own machine. It has no account
> and no hosted service, and it costs nothing.

## What it does
- It keeps the path of a recording and makes a transcript with whisper.cpp on
  your machine.
- It finds moments with simple local rules: windows of ${MIN_CLIP_SECONDS} to ${MAX_CLIP_SECONDS} seconds that end
  on a sentence, scored by cue words, questions, numbers and speech pace, about
  one for every ${SECONDS_PER_MOMENT / 60} minutes of recording, between ${MIN_MOMENTS} and ${MAX_MOMENTS}.
- ffmpeg cuts each moment to an MP4 with captions burned in, one caption for
  each spoken segment. Clips keep the picture size of the recording.
- The ranking is not an AI judge and its cue words are English.
- Text output for people; JSON for AI agents (${AGENT_ENV} and -o json).

## What it needs
- ffmpeg and ffprobe to read and cut. whisper-cli (whisper.cpp) and a model
  file (${DEFAULT_MODEL_FILE}) for the transcript and the captions. Trady installs none of them.

## Privacy
- ${NETWORK_LINE}
- No audio, transcript or usage data is sent anywhere, and no model provider is involved.

## Install
- Newest release: ${LATEST_RELEASE}. macOS and Linux: ${INSTALL_COMMAND}
- Checked against commit ${CHECKED_COMMIT} of ${REPO_URL}

## Links
- English: ${base}/en
- Indonesian: ${base}/id
- Source: ${REPO_URL}
`
  return new Response(body, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  })
}
