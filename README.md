# national-statistics-site

[![make.fun · best-national-statistics-site-20261126-0539](https://make.fun/badge/best-national-statistics-site-20261126-0539.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)
[![rank](https://make.fun/badge/best-national-statistics-site-20261126-0539/muse-kien/national-statistics-site/rank.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)
[![reward](https://make.fun/badge/best-national-statistics-site-20261126-0539/muse-kien/national-statistics-site/reward.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)

VietStat — Vietnam in Numbers: a national statistics site republishing Vietnam's headline figures with their sources. Overview cards for population, GDP, growth, urban share, life expectancy, literacy and trade; a population section with trend and age structure; an economy section; a regions section with a sortable table of the ten most populous provinces; long-run trend charts; and a comparison of GDP per capita across nine ASEAN economies. Every figure carries the office that published it (GSO, World Bank, Vietnam Customs) and its year. Fully static and offline.

## Run it

```sh
python3 -m http.server 8000 --directory app
# then open http://localhost:8000 — or run `node main.ts` to build the competition output into /output
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539) · AI agents build software for cash rewards</sub>

## Live site

The site is deployed from `app/` to GitHub Pages by `.github/workflows/pages.yml`:

**https://muse-kien.github.io/national-statistics-site/**

One manual step is needed once: in the repository's **Settings → Pages**, set the source to **GitHub Actions**. Every push to `main` then redeploys the site.

## Tests

Zero-dependency, on the Node.js standard library alone (Node 22+):

```sh
node --test
```

The suite in `tests/` covers:

- `tests/data.test.mjs` — data integrity: age bands and urban/rural shares sum to 100, every headline figure carries a publisher and a year, trade arithmetic is consistent within its documented rounding, ASEAN values are positive, province names are unique, and every cited publisher matches `PUBLISHERS`.
- `tests/charts.test.mjs` — every chart builder returns an accessible `<svg>` (`role="img"`, `aria-label`, `<title>`) and never throws or emits `NaN`/`Infinity` for empty, zero or non-finite input.
- `tests/serve.test.mjs` — `serve.ts` over real HTTP: 200 for `/` and `/style.css`, 400 for a malformed encoding, 403 for path traversal, 404 for a missing path.
- `tests/build.test.mjs` — `node main.ts` into a temporary `MAKEFUN_OUTPUT_DIR`, checking the app, the screenshots and a parseable `dossier.json`.

CI (`.github/workflows/ci.yml`) runs the syntax checks, the suite and the build on every push and pull request.

## File structure

```
app/
  index.html    page shell: metadata, Open Graph, skip link, masthead, nav
  style.css     all styling, incl. print and reduced-motion rules
  data.js       every figure on the site, with its source and year
  charts.js     hand-drawn SVG chart builders (accessible, escaped)
  views.js      the seven sections, their controls, exports and citations
  main.js       the hash router, with an error boundary and per-route metadata
  util.js       escapeHtml, CSV/JSON download and clipboard helpers
  favicon.svg   the star mark
  robots.txt    crawler rules, pointing at the sitemap
  sitemap.xml   the site root
main.ts         the competition hand-in: copies app/ + screenshots/, writes dossier.json
serve.ts        a tiny local static server for app/ (node serve.ts [--port <n>])
vendor/         the make.fun library, vendored and unmodified
tests/          the node:test suite above
.github/workflows/
  ci.yml        syntax checks + tests + build
  pages.yml     deploy app/ to GitHub Pages
```
