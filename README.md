# Trady site

The website of Trady, in English and Indonesian: a landing page that presents the open-source command line
([sgnd/trady](https://github.com/sgnd/trady)), and the privacy and terms pages.
It is a Next.js site built with OpenNext and served by the Cloudflare Worker `trady` (`wrangler.jsonc`) on its own
custom domain.

The landing page shows the whole product as it ships: what the released command line does, and the rest of the
command line and the paid plan (the apps and a hosted service) labelled "Coming soon". Every capability carries a label,
"Available now" or "Coming soon", and nothing coming soon is written as a present fact. No visitor-facing text says
sample, example, placeholder or planned, and none names a price (`src/__tests__/visitor-words.test.tsx`). There is no
sign-in. `/en/pricing` and `/id/pricing` are the pricing page: the free command line, and the paid plan as "Coming
soon" with no price; `/pricing` goes to the one of the visitor's language, as `/` does. The terms and privacy pages are
the base text that every Efolusi product shares, with Trady's own part placed in it.

- `src/app/en`, `src/app/id`: one root layout and one set of pages for each language, so `<html lang>` is fixed by the
  folder and every page is prerendered. `/` and `/pricing` have no page: `src/middleware.ts` sends them to the page of
  the visitor's language.
- `src/lib/i18n.ts`: the text of the site, typed so both languages have the same keys.
- `src/lib/legal.ts`: the terms and the privacy notice. `legal-en.ts` and `legal-id.ts` hold Trady's part of each
  and name where each fact comes from; the base text is in the four copies named under "License".
- `src/lib/cli-facts.ts`: every number, address and file name a sentence states about the command line, each with the
  file and line of the Go source it was read from.
- `src/lib/demo-run.ts` and `src/lib/demo-run/`: the demo run the page shows, the JSON the released command line
  printed for a recording made for the page (a talk we wrote, read by a synthetic voice). The clip it cut and a frame
  of it are in `public/brand/demo/`.
- `src/app/healthz/route.ts`: `GET /healthz` answers `{ ok, release }`, the commit the build ran on, never cached.

## What the page was checked against

The page describes the command line at the commit named by `CHECKED_COMMIT` in `src/lib/cli-facts.ts`, and its newest
release (`LATEST_RELEASE`). The tests check it two ways: every command and flag against the usage lines of the command
line, and, when `TRADY_CLI_DIR` names a checkout of it, every constant against its file and line in the Go source.

```bash
git clone https://github.com/sgnd/trady.git ../trady-cli
git -C ../trady-cli checkout <commit>
TRADY_CLI_DIR=$PWD/../trady-cli pnpm test
```

CI does this at the commit in `.github/workflows/ci.yml`; it is required there and skipped on a laptop without a
checkout. To move the page to a newer command line: check out that commit, run the tests with `TRADY_CLI_DIR` set, fix
what fails, then set `CHECKED_COMMIT` (and `LATEST_RELEASE` when a release is out) in `cli-facts.ts` and the commit in
`ci.yml`.

## Develop

Node 26.13.1 and pnpm 11.24.0 (`npm install -g pnpm@11.24.0`).

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test
pnpm typecheck
pnpm preview    # builds with OpenNext and serves it with wrangler, the way Cloudflare runs it
```

## Deploy

`.github/workflows/deploy.yml` deploys from a `v*` tag on `main`, with the `CLOUDFLARE_API_TOKEN` secret and the
`CLOUDFLARE_ACCOUNT_ID` variable of the `production` environment. Every change reaches `main` through a pull request.
The Worker is bound to `trady.efolusi.com` as a custom domain, so the deploy creates the DNS record itself.
After the deploy, `scripts/check-live-pages.mjs` reads `/healthz` and the pages for about 3 minutes and fails when
the build before still answers at the end. `worker.ts` wraps OpenNext's Worker so every page leaves with
`public, max-age=0, must-revalidate` (`src/lib/page-cache.ts`) instead of OpenNext's one-year `s-maxage`.

## License

The site is held by PT Efolusi Dunia Teknologi and is under the Efolusi Reference License in `LICENSE`. The command
line it describes, [sgnd/trady](https://github.com/sgnd/trady), is Sugeng Agung Suganda's and has its own licence.

The files `src/lib/legal-base-en.js`, `src/lib/legal-base-id.js`, `src/lib/legal-compose.js` and
`src/lib/legal-inline.js` are copied from efolusi/efolusi and stay under the Efolusi Reference License of that
repository. They may stay, unchanged, in this repository and its forks, and may not be used for another product, site
or service.

A change to these four files is made in efolusi/efolusi and copied here at a new commit; do not edit or reformat them
here. `src/lib/__tests__/legal.test.ts` fails when a copy differs from the file at the commit its header names.
