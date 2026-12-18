# Scenario format: market model v1

The runtime contract is [`ScenarioSchema`](../packages/engine/src/schema.ts), a strict Zod schema. Unknown fields are rejected. This document describes the existing **market model**, not an arbitrary scripting format.

## Start with a working example

Copy [`flower-stall.json`](../packages/scenarios/examples/flower-stall.json). It runs for seven days, uses GBP, and defines bouquets and posies instead of café products.

```sh
npm run scenario:validate -- packages/scenarios/examples/flower-stall.json
```

The command defaults to the reference café with no argument. Pass `-` to read JSON from standard input. It exits `0` on valid input and `1` on file, JSON, or schema errors; field paths appear in schema errors. Inputs are limited to 128 KB.

## Scenario fields

| Field                      | Contract                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------ |
| `schemaVersion`            | Exactly `1`                                                                                      |
| `id`                       | Lowercase slug, starts with a letter, at most 48 characters; product/event IDs use the same rule |
| `title`, `description`     | Nonempty, at most 80 and 500 characters respectively                                             |
| `currency`                 | `USD`, `EUR`, `GBP`, or `INR`; all amounts use two-digit minor units                             |
| `durationDays`             | Integer, 1-90                                                                                    |
| `startingCashCents`        | Integer, 1-100,000,000                                                                           |
| `startingReputation`       | Integer, 0-100                                                                                   |
| `dailyRentCents`           | Integer, 0-100,000,000                                                                           |
| `staffWageCents`           | Integer, 1-100,000,000                                                                           |
| `capacityPerStaff`         | Integer items per day, 1-1,000                                                                   |
| `defaultStaff`, `maxStaff` | Integer, 1-12; default cannot exceed maximum                                                     |
| `demandVariance`           | Number, 0-0.4; `0.12` means bounded plus/minus 12%                                               |
| `products`                 | 1-8 unique-ID product objects                                                                    |
| `events`                   | 1-30 unique-ID weighted event objects                                                            |

Starting cash must cover rent plus one staff wage plus the **largest** event fee. This guarantees a minimum first opening, not that the default stock order is affordable or profitable.

## Product fields

| Field                            | Contract                                                    |
| -------------------------------- | ----------------------------------------------------------- |
| `id`, `name`                     | Slug and nonempty display name of at most 50 characters     |
| `unitCostCents`                  | Purchase cost per item, integer 0-100,000,000               |
| `basePriceCents`                 | Reference/default price, integer 1-100,000,000              |
| `minPriceCents`, `maxPriceCents` | Allowed positive integer prices; minimum <= base <= maximum |
| `baseDemand`                     | Positive integer reference daily demand, 1-500              |
| `elasticity`                     | Number, 0-3; how strongly higher prices reduce demand       |
| `defaultStock`                   | Initial daily purchase choice, integer 0-500                |

Demand is not capped at `baseDemand`; event, price, reputation, and variation factors can increase it. Inventory and staff still constrain actual sales.

## Event fields

| Field                        | Contract                                                              |
| ---------------------------- | --------------------------------------------------------------------- |
| `id`, `title`, `description` | Slug; nonempty title <= 80 characters; description <= 300             |
| `icon`                       | `sun`, `rain`, `cloud`, `sparkles`, or `tool`                         |
| `weight`                     | Integer 1-100; relative likelihood, not percentage                    |
| `demandMultiplier`           | Number 0.1-3; `0.7` means 70% of ordinary demand before other factors |
| `extraCostCents`             | Integer 0-100,000,000; charged once for that day                      |

The chosen event and fee are known **before** the player commits a plan. Reordering events changes seeded outcomes.

## Decisions and engine use

```ts
import { readFileSync } from 'node:fs';
import {
  ScenarioSchema,
  createRun,
  defaultDecision,
  advanceDay,
  serializeRun,
  restoreRun,
} from '@openscenario/engine';

const scenario = ScenarioSchema.parse(
  JSON.parse(readFileSync('packages/scenarios/examples/flower-stall.json', 'utf8')),
);
const opening = createRun(scenario, 'a-week-in-bloom');
const decision = defaultDecision(scenario);
const next = advanceDay(scenario, opening, decision);
const backup = serializeRun(scenario, next);
const restored = restoreRun(scenario, backup); // Exact deterministic replay
```

Run TypeScript examples with the repository's `tsx` tool. Workspace packages export TypeScript source for Vite/tsx; they are not published npm packages.

A decision contains:

```json
{
  "staff": 1,
  "products": {
    "bouquet": { "priceCents": 850, "stock": 24 },
    "posy": { "priceCents": 400, "stock": 18 }
  }
}
```

It must contain **exactly** the scenario's product IDs, integer staff within the scenario limit, allowed integer prices, and integer stocks from 0 to 500. `quotePlan` provides upfront expenses; `advanceDay` rejects an unaffordable or ended run.

Seeds contain 1-48 letters, digits, underscores, or dashes and start with a letter or digit.

## What this format cannot express

There are no executable event scripts, arbitrary callbacks, persistent inventory, loans, multiple locations, supply chains, or asynchronous multiplayer. An event changes demand and/or adds a fee. Stock expires after every turn.

The café interface has café-specific copy and illustrations. This CLI validates engine data; it does not install a new web scenario. Propose a view adapter or new model separately with tests and an agreed scope.

## Versioning and contribution evidence

Model v1 replay depends on the scenario ID, exact scenario data, product/event order, seed, decisions, equations, and random-key implementation. Published data is therefore part of the compatibility contract. See [the contribution guide](../CONTRIBUTING.md#keep-replays-trustworthy) before changing it.

A scenario pull request should include schema validation, a deterministic replay test, ledger/capacity checks, sensible-plan and bad-plan examples, and a short explanation of its trade-offs. The schema validates structure; it does not guarantee game balance.
