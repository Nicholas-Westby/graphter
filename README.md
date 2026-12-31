# Graphter

A one-page geography game for a shared screen. One player enters the team’s guesses. There is no login, timer, persistent score or backend. A fresh visit deals a random round. Only the selected modes and topics are written to local storage. Muting, theme overrides, answers and round history stay in memory.

| Mode | Rounds | How to play |
| --- | ---: | --- |
| Mystery line | 108 | Identify one trend in five guesses. Use the data table, request clues or give up. Wrong guesses add dashed lines when the source reports data. |
| Country ranking | 225 | Order five flags from highest to lowest by dragging, tapping arrows or using Alt + Up/Down on a move button. |
| Map duel | 135 | Explore two countries at a time and make three picks. The recap shows both values in each pair. |
| Common ground | 43 | Start with three countries, find the other five on the map or by name, then pick the connection. Hints reveal one more member. |

## Themes

Open **Themes** with the palette button in the header. Pick **System**, **Light** or **Dark** to compare the illustrated samples, then select a style and choose **Apply theme**. The current round and guesses stay in place. Cancel or press Escape to keep your current settings.

**Studio** is the default, with a clean sans serif, blue accents and contour lines. **Alpine** keeps the original mountain landscape. **Field Notes** uses serif titles and a warm atlas palette. **Orbit** pairs rounded type with a starry background. All four styles include matching maps and charts. Each visit starts in Studio and follows the system color mode.

## Run locally

Use Node.js 24 and npm. The datasets and artwork are already checked in.

```sh
npm ci
npm run dev
```

Run `npm run build` followed by `npm run preview` to serve the static contents of `dist/`. Open the local URL printed by Vite. Use HTTP so the browser can fetch the JSON packs.

## Publish

Select **GitHub Actions** under **Settings → Pages → Build and deployment → Source** in the repository. The [workflow](.github/workflows/pages.yml) tests pushes and pull requests, and deploys the built site on pushes to `main`. To deploy a previously pushed commit, run **Check and deploy Graphter** from the Actions tab on `main`. The expected URL is [nicholas-westby.github.io/graphter/](https://nicholas-westby.github.io/graphter/). See the [GitHub Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Checks

```sh
npm run build
npm test
npx playwright install chromium
npm run test:browser
```

- The build type-checks the app, data scripts and tests. All application and test code is TypeScript with native browser APIs and plain CSS.
- The data suite checks every round, map coverage, source links, tied answers, deck cycling and file-size limits.
- The browser suite serves the production build at `/graphter/`. It plays all four modes with mouse, touch and keyboard, checks mobile layouts and scans all four styles in light and dark with axe. It also exercises dialogs, reduced motion, failed downloads and unavailable storage.
- The speed tests simulate 60 ms latency, 600 KB/s downloads and a 3× CPU slowdown. Each cold start must use fewer than 340,000 uncompressed bytes and at most 15 requests, with LCP below 2.5 s, layout shift below 0.1 and blocking time below 200 ms. These lab budgets are regression checks. Real devices and networks vary.
- Set `CHROME_CHANNEL=chrome` to test an installed copy of Chrome instead of Playwright Chromium. Set `SNAP_DIR` to an existing folder for screenshot captures.

## Data and growth

There are 511 distinct rounds drawn from 45 measures. Comparisons use 2023 to give the measures a common reference year. Charts show annual observations from 2000 through 2023. The country list includes UN members plus Palestine and Vatican City. Individual series may have fewer observations. Named comparison lines are selected examples. Top-eight sets use countries in the game with reported data. The maps are simplified for orientation, with some regions framed around the mainland. The two panels can use different zoom levels.

A tiny index in `src/catalog.json` stores counts by topic and mode. The app picks a round locally and fetches a single topic in `public/data/`. Charts request the corresponding history file. Map modes share `public/atlas.json`. Game modules and the theme picker load on demand. The Alpine landscapes load only when that style is active. There are no external tile, data, font or analytics requests. Each result links to the original indicator or data page. [Data credits and licenses](public/credits.txt) and [artwork notes](ARTWORK.md) are included.

To add a topic, add its definition and original explanation to `scripts/topics.ts`. The generator supports World Bank indicators, Our World in Data series and the separate FAOSTAT inland-water calculation. Run `npm run data`, review the generated answers and counts, then rerun the checks. Keep each topic independent. Update the counts above when the collection changes.

The generator downloads source files only when missing from the ignored `.cache/` folder. To refresh a source, remove its specific cached download and rerun the generator. Published datasets can be revised, including historical values. Use `npm run atlas` after updates to the geography, country names or flags. Regenerate rounds after atlas changes. Commit the resulting JSON and WebP assets so deployment never needs to contact data providers.
