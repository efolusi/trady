# Trady site

The website of Trady, at [trady.efolusi.com](https://trady.efolusi.com), in English and Indonesian: seven pages that
present the open-source command line ([sgnd/trady](https://github.com/sgnd/trady)): the home page, pricing, compare,
docs, download, and the privacy and terms pages. It is a Next.js site built with OpenNext and served by the Cloudflare
Worker `trady` (`wrangler.jsonc`) on its own custom domain.

The site shows the whole product as it ships: what the released command line does, and the rest of the command line
and the paid plan (the apps and rendering on our computers) labelled "Coming soon". Every capability carries a label,
"Available now" or "Coming soon", and nothing coming soon is written as a present fact. No visitor-facing text says
sample, example, placeholder or planned, and none names a price (`src/__tests__/visitor-words.test.tsx`). There is no
sign-in. The pricing page shows the free command line and the paid plan as "Coming soon", with no price, and a plan matrix
(Meridian's `FeatureMatrix`, one plan at a time on a phone) of every catalog cell in each plan; `/` goes to
the home page in the visitor's language. The terms and privacy pages are the base text that every Efolusi
product shares, with Trady's own part placed in it.

The look is the approved round-2 design (2026-12-23), built with the parts and tokens of Meridian 2.22.2. Nothing moves
for more than 5 seconds by itself and no button starts or pauses motion: the caption line and the pictures play once
and again when pointed at or scrolled back to, and reduced motion shows the finished frame.

- `src/app/en`, `src/app/id`: one root layout and one set of pages for each language, so `<html lang>` is fixed by the
  folder and every page is prerendered. `/` has no page: `src/middleware.ts` sends it to
  the visitor's language (the `lang` cookie, the browser, the country, then English) with a 307. An old address
  without a language, such as `/pricing`, moved for good to its English page (308). No answer sets a cookie: the
  page's own script remembers the language it is read in (`src/lib/language.ts`).
- `src/components/site`: the frame every page shares (`SiteShell`: the header, which is Meridian's
  `SiteHeader` with the site's words and addresses, the footer, the logo with and without box), one
  component per page, the small parts they draw with (`parts.tsx`), and `SiteScript`, the site's own client part,
  which wires up copy, the clip's play button and the motion, and remembers the language. The header brings its menu and
  its theme button, whose choice every Efolusi site shares (`efolusi-theme`, and the `efolusi_theme` cookie).
- `src/app/styles`: the design's stylesheets (`base.css`, `home.css`), `design-parts.css` (the design's values for the
  Meridian parts, whose own stylesheets come from `@efolusi/meridian`, and the rules Meridian lacks) and `site.css`, which holds
  what the build adds on top of the design, each rule with its reason.
- `src/lib/i18n.ts`: the words every page shares (header, footer, titles and descriptions); `src/content/`: the words of
  each page. Both are typed so the two languages have the same keys.
- `src/lib/art.ts` and `src/lib/glyphs.ts`: the isometric pictures and the interface glyphs, generated from the
  approved design.
- `src/lib/search.ts`: the JSON-LD of each page and the day each page last changed (the sitemap reads it);
  `/llms.txt` and `/llms-full.txt` brief AI assistants from the same words as the pages.
- `src/lib/legal.ts`: the terms and the privacy notice. `legal-en.ts` and `legal-id.ts` hold Trady's part of each
  and name where each fact comes from; the base text is in the four copies named under "License".
- `src/lib/cli-facts.ts`: every number, address and file name a sentence states about the command line, each with the
  file and line of the Go source it was read from.
- `src/lib/demo-run.ts` and `src/lib/demo-run/`: the demo run the site shows, the JSON the released command line
  printed for a recording made for the site (a talk we wrote, read by a synthetic voice, over the drawn kitchen-table
  scene of the design). The clip it cut and a frame of it are in `public/brand/demo/`.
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

Use the Node and pnpm versions that `package.json` names (`engines`, `packageManager`).

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test
pnpm typecheck
pnpm build && pnpm test:browser   # the browser checks, in the system's Chrome
pnpm preview    # builds with OpenNext and serves it with wrangler, the way Cloudflare runs it
```

The browser checks (`src/__tests__/browser/`) serve the built site and read it in Chrome, in both languages, light and
dark, at 390 and 1280 px, with reduced motion. axe fails a page on a serious or critical WCAG A or AA finding. A
keyboard walk presses Tab through the header and the phone menu: every control is reached, stands whole on the screen
and shows a focus ring, and Escape closes the menu and gives the focus back. At 390 px no word of a heading or a table
breaks across two lines. The copy buttons copy their command and say so, and the demo's control plays and pauses. CI
runs them on every pull request and keeps `browser-results/` with the run: a picture of every page and of every stop
of the walk, for the person who reads the change (nothing compares them), of the header and its open menu at 390,
1080, 1081 and 1440 px, and `accessibility.txt` with every axe finding, the minor ones too, and what axe could not
decide.

## Deploy

`.github/workflows/deploy.yml` deploys from a `v*` tag on `main`, with the `CLOUDFLARE_API_TOKEN` secret and the
`CLOUDFLARE_ACCOUNT_ID` variable of the `production` environment. Every change reaches `main` through a pull request.
The Worker is bound to `trady.efolusi.com` as a custom domain, so the deploy creates the DNS record itself.
After the deploy, `scripts/check-live-pages.mjs` reads `/healthz` and the pages for about 3 minutes and fails when
the build before still answers at the end. `worker.ts` wraps OpenNext's Worker so every page and text route
(`/llms.txt`, `/llms-full.txt`, `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`) leaves with
`public, max-age=0, must-revalidate` (`src/lib/page-cache.ts`) instead of OpenNext's one-year `s-maxage`; so do the
share pictures under `/og/`, whose names stay the same when they change. A 304 for any of these addresses carries no
content type, so the rule goes by path there. The files
under `/_next/static`, named by their content, never reach the Worker: `public/_headers` gives them
`public, max-age=31536000, immutable` in the static assets. The check reads both rules.

## License

The site is held by PT Efolusi Dunia Teknologi and is under the Efolusi Reference License in `LICENSE`. The command
line it describes, [sgnd/trady](https://github.com/sgnd/trady), belongs to its author and has its own licence.

The files `src/lib/legal-base-en.js`, `src/lib/legal-base-id.js`, `src/lib/legal-compose.js` and
`src/lib/legal-inline.js` are copied from efolusi/efolusi and stay under the Efolusi Reference License of that
repository. They may stay, unchanged, in this repository and its forks, and may not be used for another product, site
or service.

A change to these four files is made in efolusi/efolusi and copied here at a new commit; do not edit or reformat them
here. `src/lib/__tests__/legal.test.ts` fails when a copy differs from the file at the commit its header names. Trady's
own part does not list the base's Google Analytics item, because this site runs no Google Analytics.
