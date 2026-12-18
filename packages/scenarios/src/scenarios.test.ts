import { describe, expect, it } from 'vitest';
import {
  advanceDay,
  createRun,
  defaultDecision,
  restoreRun,
  ScenarioSchema,
  serializeRun,
} from '@openscenario/engine';
import { cafe } from './index';
import flowerData from '../examples/flower-stall.json';

describe('reference scenarios', () => {
  it('can simulate a different currency and product vocabulary without engine changes', () => {
    const flower = ScenarioSchema.parse(flowerData);
    let run = createRun(flower, 'market-day');
    while (run.status === 'active') run = advanceDay(flower, run, defaultDecision(flower));
    expect(run.status).toBe('completed');
    expect(run.history).toHaveLength(7);
    expect(run.history[0].products[0].id).toBe('bouquet');
    expect(restoreRun(flower, serializeRun(flower, run))).toEqual(run);
  });
  it('keeps ledger and capacity invariants over varied seeded café seasons', () => {
    for (let seed = 0; seed < 25; seed++) {
      let run = createRun(cafe, `season-${seed}`);
      while (run.status === 'active') {
        run = advanceDay(cafe, run, defaultDecision(cafe));
        const report = run.history.at(-1)!;
        expect(report.cashAfterCents).toBe(
          report.cashBeforeCents + report.revenueCents - report.expenseCents,
        );
        expect(report.totalSold).toBeLessThanOrEqual(report.capacity);
        expect(
          report.products.every(
            (product) => product.sold <= product.stock && product.sold <= product.demand,
          ),
        ).toBe(true);
        expect(Number.isInteger(report.cashAfterCents)).toBe(true);
      }
      expect(run.status).toBe('completed');
    }
  });
});
