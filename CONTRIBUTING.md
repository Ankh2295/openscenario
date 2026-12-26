# Contributing to OpenScenario

Thanks for helping make small simulations worth playing and understanding.

## Choose a contribution

Start with a [good first issue](https://github.com/Ankh2295/openscenario/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) or an issue labeled `help wanted`. Comment with the approach you want to take so two people do not unknowingly build the same thing. You do not need to be an expert in the whole stack.

Small, focused pull requests are easier to review. Fix a reproducible bug, improve a keyboard interaction, strengthen one invariant test, or propose a small scenario. For a new simulation family, substantial UI change, or changed gameplay rules, open an issue first with a sample turn and expected outcome.

## Set up

1. Fork the repository and clone your fork.
2. Install Node.js 22.12+ and run `npm ci`.
3. Create a branch, then run `npm run dev`.
4. Open `/openscenario/` at the local address printed by Vite.

No secrets, database, or cloud account are needed.

## Find the right boundary

| Change                                | Starting point                  | Evidence to include                                                  |
| ------------------------------------- | ------------------------------- | -------------------------------------------------------------------- |
| Demand, cash, capacity, or reputation | `packages/engine/src/engine.ts` | A small independently calculated fixture and replay/invariant checks |
| Scenario data                         | `packages/scenarios/`           | CLI validation, a sample run, and balance reasoning                  |
| Café interface                        | `apps/web/src/`                 | Desktop/mobile screenshots and keyboard checks                       |
| Accessibility or persistence          | `tests/cafe.spec.ts`            | A failing regression case and the passing correction                 |
| CLI or docs                           | `scripts/`, `docs/`             | Actual commands run and clear expected output                        |

The engine must not import React, browser APIs, or scenario-specific product names. The interface must not invent a second calculation for sales or cash. Validate untrusted data at its boundary and surface errors visibly.

## Add a scenario

Copy `packages/scenarios/examples/flower-stall.json`, change the identifier and story, then:

```sh
npm run scenario:validate -- packages/scenarios/examples/my-market.json
```

Read [the complete format](docs/SCENARIO_FORMAT.md), add a contract test, and explain what decisions make the scenario interesting. Validation does not prove that a scenario is balanced. Test several seeds and both sensible and poor decisions.

Adding JSON does not automatically add a selectable web game: the café is the initial presentation. Coordinate a scenario adapter/selection issue separately rather than silently replacing the reference café or changing existing saved runs.

## Keep replays trustworthy

Model-v1 seeds and decisions must reproduce the same results. Do not change random keys, rounding, event ordering, capacity tie-breaking, demand equations, or published scenario parameters without an explicit compatibility plan.

Saves currently contain version `1`, scenario ID, seed, and decisions only. They are replayed against the bundled scenario; no previous versions are archived. An intentional rules change therefore needs a new compatible version/ID strategy, rejection or migration of old saves, documentation, and regression fixtures. Never make old saves silently produce new balances.

Use integer cents/pence/paise, not floating-point money. Keep all four supported currencies at two minor-unit digits. Revenue minus expenses must equal profit, and opening cash plus profit must equal closing cash. Unsold stock cost is explanatory, not an additional expense.

## Checks before a pull request

```sh
npm run format
npm run lint
npm test
npm run scenario:validate
npm run scenario:validate -- packages/scenarios/examples/flower-stall.json
npx playwright install chromium
npm run test:e2e
npm run build
```

For UI changes, also use the keyboard without a mouse, try a narrow viewport and reduced motion, and verify dialogs, focus, and visible errors. Automated axe checks are helpful but do not establish complete accessibility conformance.

For dependency changes, commit the lockfile and run `npm run licenses:generate`. Keep all registry URLs public and do not commit credentials, private data, generated build/test reports, or `node_modules`.

### Manual keyboard and screen-reader checklist

Try a fresh café at desktop and narrow widths, first with just the keyboard and then with a screen reader. Use Tab and Shift+Tab to follow the focus ring.

- [ ] Press Tab to reveal **Skip to your café**. Press Enter and check that the next Tab lands inside the café.
- [ ] Increase **House coffee stock** with Arrow Up. Check that you hear the field name and updated value.
- [ ] Work backwards to **Understand the little details**, then **New run**. Open each with Enter. Check that the dialog title is announced and focus stays inside as you tab. Press Escape and verify focus returns to the opener with the same order and challenge.
- [ ] Activate **Open for business** (announced as **Open day 1**). Check that focus moves to **Day 1, in the books.** and the heading is announced. Confirm the coffee row shows your order.

## Review and community

Describe the user-visible result, link the issue, and state what you tested. Include screenshots for visual changes. Explain compatibility implications rather than burying them in implementation details.

Be kind, specific, and constructive. Critique the work, not the person. No harassment, discrimination, doxxing, or unsolicited personal information. Keep discussion on the project and respect reviewers' time. Contributions are licensed under this repository's MIT license; third-party assets must include their compatible license and attribution.
