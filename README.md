<p align="center">
  <img src="apps/web/public/favicon.svg" width="56" alt="" />
</p>

<h1 align="center">OpenScenario</h1>
<p align="center"><strong>Small worlds. Real trade-offs. Built in the open.</strong></p>
<p align="center">
  <a href="https://ankh2295.github.io/openscenario/">Play the café</a> &middot;
  <a href="CONTRIBUTING.md">Start contributing</a> &middot;
  <a href="docs/SCENARIO_FORMAT.md">Build a scenario</a> &middot;
  <a href="https://github.com/Ankh2295/openscenario/issues">Find an issue</a>
</p>
<p align="center">
  <a href="https://github.com/Ankh2295/openscenario/actions/workflows/ci.yml"><img src="https://github.com/Ankh2295/openscenario/actions/workflows/ci.yml/badge.svg" alt="Verification and deployment" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-48694d" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/TypeScript-strict-3178c6" alt="Strict TypeScript" />
</p>

What happens when a rainy morning meets too many croissants, a tiny team, and a rent bill?

**OpenScenario is a collaborative home for explainable, turn-based simulations.** Its first playable story, **30 Days, One Café**, puts a neighborhood café in your hands. Make a plan, open the doors, and see exactly why the day turned out the way it did.

![The café playground, with daily decisions and an explainable business forecast](docs/images/cafe-planning.png)

## Play something complete

- **Run the whole month.** Set prices, order fresh supplies, and choose your staffing. Finish 30 days or close when you cannot fund the next opening.
- **Understand the result.** Every report reconciles opening cash, sales, costs, and closing cash. Demand, unused stock, service capacity, satisfaction, and reputation are visible.
- **Try the same what-if together.** Challenge links share a seed, so identical decisions produce identical outcomes. No hidden server randomness.
- **Keep your progress.** Automatic local saves, replay-validated JSON backups, and confirmed restarts. Tabs coordinate saves rather than silently overwrite newer progress. A seed link shares starting conditions, not your saved decisions.
- **Use the interface your way.** Responsive layouts, native keyboard controls, focused reports, reduced-motion support, and a text ledger alongside the chart.
- **No account, backend, paid API, analytics, or runtime third-party requests.** Fonts are self-hosted. Progress stays in your browser unless you export it.

**[Open the live playground](https://ankh2295.github.io/openscenario/)**

## Built for more than one developer

This is not a finished game with a vague "contributions welcome" footer. The engine, scenario data, web presentation, and contributor tooling have separate boundaries and tests.

| Your interest                   | A useful place to start                                                                       |
| ------------------------------- | --------------------------------------------------------------------------------------------- |
| Simulation and algorithms       | Deterministic market engine, capacity allocation, and invariant tests in `packages/engine`    |
| Game design and writing         | Versioned JSON scenarios, event balance, and the flower-stall example in `packages/scenarios` |
| Frontend and data visualization | Reports, controls, responsive layouts, and accessible charts in `apps/web`                    |
| Quality and accessibility       | Desktop/mobile interaction tests, storage edge cases, and axe checks in `tests`               |
| Developer experience            | Scenario CLI, documentation, fixtures, and CI in `scripts` and `.github`                      |

Pick a [good first issue](https://github.com/Ankh2295/openscenario/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22), or read the [contribution guide](CONTRIBUTING.md). Please discuss a new simulation model or major feature before implementation so independent contributions fit together.

### Honest v1 boundaries

The current engine models **perishable-stock market businesses**: prices, demand, stock, staffing, daily costs, and reputation. The web application is the polished **café reference experience**, not an arbitrary scenario uploader.

[`flower-stall.json`](packages/scenarios/examples/flower-stall.json) is a validated, tested engine example with different products, currency, and duration. It is not a second selectable web game yet. New simulation families will need their own reviewed models and presentation adapters. A visual scenario editor, accounts, and leaderboards are not included.

This project is independent of the ASAM OpenSCENARIO automotive simulation standard.

## Run locally

Use **Node.js 22.12+** and npm. No environment variables or external services are required.

```sh
git clone https://github.com/Ankh2295/openscenario.git
cd openscenario
npm ci
npm run dev
```

Open the address printed by Vite, including `/openscenario/`.

```sh
npm test                     # Engine, scenario contracts, and the real CLI
npm run scenario:validate    # Validate the reference café
npm run scenario:validate -- packages/scenarios/examples/flower-stall.json
npx playwright install chromium
npm run test:e2e             # Desktop + mobile gameplay and accessibility
npm run lint
npm run format:check
npm run build               # Strict type-check + production bundle
npm run preview             # Serve the production build
```

On Linux, Playwright may need system libraries: `npx playwright install --with-deps chromium`.

## How a day works

1. A weighted, seeded event announces the day's conditions and any repair fee.
2. You choose prices, fresh stock, and staffing. The full day's opening costs must fit your current cash.
3. Demand responds to price, reputation, the event, and bounded seeded variation. Staff capacity is shared fairly across products.
4. Sales earn revenue. Unsold supplies are discarded. The report explains the ledger and reputation change.
5. Continue until day 30, or close if cash cannot cover the next day's rent, one staff member, and announced event fee.

All money uses **integer minor units**. Waste is already paid for in supplies; it is **not charged twice**. No real money is involved. These are deliberately simplified learning models, not economic forecasts or business advice.

See the exact [model and architecture](docs/ARCHITECTURE.md) and [scenario contract](docs/SCENARIO_FORMAT.md).

## Project map

```text
apps/web/                    React café experience and original SVG artwork
packages/engine/src/         Pure TypeScript model, schemas, replay, and tests
packages/scenarios/src/      Validated reference café data
packages/scenarios/examples/ Non-café starter scenario
scripts/                     Scenario validation and license-notice generation
tests/                       Browser, mobile, persistence, and accessibility tests
docs/                        Model, extension contract, and real screenshots
.github/                     CI, Pages deployment, contribution templates
```

## Privacy, licenses, and deployment

The game stores one run under `openscenario:save:v1` in local storage. Clearing browser data removes it; export a backup first. GitHub Pages serves the static site and has its own infrastructure policies.

Automatic saving needs local storage and the Web Locks API, available in current major browsers on HTTPS or localhost. If either is unavailable, you can still play and export a backup, with a visible warning. A conflicting tab preserves its run in memory: export it before leaving, or reopen the playground without a seed parameter to resume the saved run.

Project source, scenario data, and original artwork are [MIT licensed](LICENSE). Bundled dependencies and fonts keep their own licenses; the full [third-party notices](apps/web/public/THIRD_PARTY_NOTICES.txt) ship with the live site. Regenerate those notices with `npm run licenses:generate` after dependency updates.

GitHub Actions checks formatting, lint, engine/scenario tests, real-browser gameplay, accessibility, and the build before deploying `main` to Pages.
