# Trady site

The website of Trady, in English and Indonesian: a landing page that presents the open-source command line
([sgnd/trady](https://github.com/sgnd/trady)), and the privacy and terms pages.
It is a Next.js site built with OpenNext and served by the Cloudflare Worker `trady` (`wrangler.jsonc`) on its own
custom domain.

The landing page tells the whole product: what the released command line does today, and where Trady is going, the
command line's roadmap and what the paid plan (the apps and a hosted service) will add. Every capability carries a
label, "works today" or "planned"; a planned one is a goal and never written as a present fact. There is no sign-in, no
plan and no price. The terms and privacy pages are the base text that every Efolusi product shares, with Trady's own
part placed in it. `/pricing` redirects to the landing page of the language.

- `src/app/en`, `src/app/id`: one root layout and one set of pages for each language, so `<html lang>` is fixed by the
  folder and every page is prerendered. `/` has no page: `src/middleware.ts` sends it to `/en` or `/id`.
- `src/lib/i18n.ts`: the text of the site, typed so both languages have the same keys.
- `src/lib/legal.ts`: the terms and the privacy notice. `legal-en.ts` and `legal-id.ts` hold Trady's part of each
  and name where each fact comes from; the base text is in the four copies named under "License".
- `src/lib/cli-facts.ts`: every number, address and file name a sentence states about the command line, each with the
  file and line of the Go source it was read from.
- `src/lib/sample-run.ts` and `src/lib/sample-run/`: the sample run the page shows, the JSON the released command line
  printed for a recording made for the page (a talk we wrote, read by a synthetic voice). The clip it cut and a frame
  of it are in `public/brand/sample/`.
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

## License

The site is held by PT Efolusi Dunia Teknologi and is under the Efolusi Reference License in `LICENSE`. The command
line it describes, [sgnd/trady](https://github.com/sgnd/trady), is Sugeng Agung Suganda's and has its own licence.

The files `src/lib/legal-base-en.js`, `src/lib/legal-base-id.js`, `src/lib/legal-compose.js` and
`src/lib/legal-inline.js` are copied from efolusi/efolusi and stay under the Efolusi Reference License of that
repository. They may stay, unchanged, in this repository and its forks, and may not be used for another product, site
or service.

A change to these four files is made in efolusi/efolusi and copied here at a new commit; do not edit or reformat them
here. `src/lib/__tests__/legal.test.ts` fails when a copy differs from the file at the commit its header names.
