# Architecture and model

## Boundaries

```text
Scenario JSON -> strict schema -> pure market engine -> daily reports
                                      ^                    |
                                      |                    v
                               player decisions <---- React café view

Exported decision log -> save validation -> replay through the same engine
```

- **`@openscenario/engine`** owns validation, seeded randomness, decisions, accounting, capacity, outcomes, and save replay. No DOM, network, storage, clock, or React dependency.
- **`@openscenario/scenarios`** validates the reference café on import. The flower-stall file is a tested reusable-engine example.
- **`apps/web`** owns the café-specific experience, string input drafts, accessible presentation, local persistence, URL seeds, and backup import/export. It consumes reports rather than recalculating the model.
- **`scripts`** provides an actual file/stdin scenario validator and reproducible third-party notices.

Everything runs in one browser. The static production bundle deploys to GitHub Pages. There is no backend.

## One deterministic turn

Events use a stable pseudorandom value from the key:

```text
scenario.id | seed | day | event
```

The value selects a weighted event in definition order. Product variation uses:

```text
scenario.id | seed | day | product.id
```

For each product:

```text
priceFactor      = clamp((basePrice / selectedPrice) ^ elasticity, 0.1, 3)
reputationFactor = 0.7 + reputation * 0.006
variation        = 1 + (seededValue * 2 - 1) * demandVariance
demand           = round(baseDemand * priceFactor * reputationFactor
                         * event.demandMultiplier * variation)
potentialSales   = min(demand, orderedStock)
```

When total potential sales exceed staff capacity, the engine allocates capacity proportionally using the **largest-remainder method**. Equal remainder ties follow product definition order. Capacity counts items, not distinct customers.

```text
openingCosts = stockCost + staffCount * staffWage + rent + eventFee
revenue      = sum(itemsSold * selectedPrice)
profit       = revenue - openingCosts
closingCash  = openingCash + profit
```

The opening plan is rejected if its full cost exceeds cash. All money is integer minor units. Unused inventory is discarded. Its value is shown as waste but is **already included** in stock cost.

```text
satisfaction = totalDemand == 0 ? 75 : round(25 + 70 * itemsSold / totalDemand)
newReputation = clamp(reputation + round((satisfaction - 75) / 5), 0, 100)
```

Completion happens immediately after the final scheduled day. Otherwise the run closes if remaining cash cannot fund the **next announced day's** rent, one staff member, and event fee. A completed run does not subsequently become bankrupt.

## Saves and URLs

Backups contain version `1`, scenario ID, seed, and decisions, not trusted balances or reports. Import validates and replays every decision. Future versions, foreign scenario IDs, invalid/over-budget decisions, and decisions after the game ends are rejected.

The web import limit is 100 KB. Local storage holds one run at `openscenario:save:v1`. A matching seed resumes it. A different incoming `?seed=` starts a new challenge in memory and warns that playing replaces the saved run. Invalid saves are not overwritten merely by visiting the site.

Each tab tracks the exact storage revision it loaded. Writes are serialized within a tab and compare that revision under an exclusive Web Lock before replacing the shared save. A stale tab cannot overwrite a newer run. Storage events also invalidate its "saved" indicator. Conflicted progress stays playable and exportable in memory; reopening without a seed parameter adopts the saved run. A reload with a different seed retains the existing explicit replacement warning. Without Web Locks or usable storage, the application explicitly warns and does not claim successful automatic saving.

A seed link shares initial conditions only. It is not a save, multiplayer session, cryptographic proof, or anti-cheat mechanism. Saves depend on bundled model/scenario data; compatibility changes require explicit versioning or migration.

## Accessibility and failure handling

Native inputs and dialogs provide keyboard semantics. Reports receive focus after a turn; charts have a textual ledger; reduced-motion preferences are respected. Storage, imports, clipboard, and rendering failures have visible recovery paths.

Playwright checks the actual app at desktop and mobile widths, including persistence, corrupt imports, unaffordable decisions, a complete season, and axe checks in planning/report states. Automated checks supplement rather than replace manual keyboard and screen-reader testing.

## Extending the project

New content that fits this model starts with JSON and engine contract tests. New web scenarios need a presentation adapter/selector; new simulation families need a separate model design. Keep the existing café and version-1 replays stable while that work evolves.
