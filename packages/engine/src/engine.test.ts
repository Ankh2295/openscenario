import { describe, expect, it } from 'vitest';
import {
  ScenarioSchema,
  createRun,
  advanceDay,
  defaultDecision,
  getDayContext,
  quotePlan,
  serializeRun,
  restoreRun,
} from './index';

const fixture = () =>
  ScenarioSchema.parse({
    schemaVersion: 1,
    id: 'test-market',
    title: 'The test market',
    description: 'A tiny, hand-calculated reference market.',
    currency: 'USD',
    durationDays: 30,
    startingCashCents: 100000,
    startingReputation: 50,
    dailyRentCents: 100,
    staffWageCents: 500,
    capacityPerStaff: 20,
    defaultStaff: 1,
    maxStaff: 4,
    demandVariance: 0,
    products: [
      {
        id: 'tea',
        name: 'Tea',
        unitCostCents: 50,
        basePriceCents: 200,
        minPriceCents: 100,
        maxPriceCents: 1000,
        baseDemand: 10,
        elasticity: 1,
        defaultStock: 12,
      },
      {
        id: 'cake',
        name: 'Cake',
        unitCostCents: 100,
        basePriceCents: 300,
        minPriceCents: 100,
        maxPriceCents: 1000,
        baseDemand: 5,
        elasticity: 1,
        defaultStock: 7,
      },
    ],
    events: [
      {
        id: 'ordinary',
        title: 'An ordinary day',
        description: 'Nothing unusual today.',
        icon: 'sun',
        weight: 1,
        demandMultiplier: 1,
        extraCostCents: 0,
      },
    ],
  });

describe('market simulation', () => {
  it('accounts for purchases once, records waste, and reconciles every cent', () => {
    const scenario = fixture();
    const before = createRun(scenario, 'reference');
    const decision = defaultDecision(scenario);
    expect(quotePlan(scenario, before, decision).totalCents).toBe(1900);
    const after = advanceDay(scenario, before, decision);
    const report = after.history[0];
    expect(report.revenueCents).toBe(3500);
    expect(report.expenseCents).toBe(1900);
    expect(report.profitCents).toBe(1600);
    expect(report.wasteCostCents).toBe(300);
    expect(after.cashCents).toBe(101600);
    expect(report.products.map((product) => product.sold)).toEqual([10, 5]);
    expect(report.products.map((product) => product.waste)).toEqual([2, 2]);
    expect(before.day).toBe(1);
    expect(before.history).toEqual([]);
    expect(decision.products.tea.stock).toBe(12);
  });

  it('allocates shared service capacity proportionally, without overselling', () => {
    const scenario = { ...fixture(), capacityPerStaff: 10 };
    const report = advanceDay(scenario, createRun(scenario, 'limited'), defaultDecision(scenario))
      .history[0];
    expect(report.products.map((product) => product.sold)).toEqual([7, 3]);
    expect(report.totalSold).toBe(10);
    expect(report.unserved).toBe(5);
    expect(report.revenueCents).toBe(2300);
  });

  it.each([
    // Tea, cake, apple. Demand is 10, 5, 5 at the default prices.
    {
      name: 'awards the two extra places to apple and cake (3 + 9/17, 12/17, 1 + 13/17)',
      capacity: 6,
      cakeStock: 2,
      sold: [3, 1, 2],
    },
    {
      name: 'breaks the 1.5 tie in definition order, cake before apple (3, 1.5, 1.5)',
      capacity: 6,
      cakeStock: 7,
      sold: [3, 2, 1],
    },
    {
      name: 'shares capacity only among stocked products (5⅓, 0, 2⅔)',
      capacity: 8,
      cakeStock: 0,
      sold: [5, 0, 3],
    },
    {
      name: 'leaves five places unused when demand is only twenty',
      capacity: 25,
      cakeStock: 7,
      sold: [10, 5, 5],
    },
  ])('with three products, $name', ({ capacity, cakeStock, sold }) => {
    const scenario = fixture();
    scenario.capacityPerStaff = capacity;
    scenario.products.push({ ...scenario.products[1], id: 'apple', name: 'Apple' });
    const decision = defaultDecision(scenario);
    decision.products.cake.stock = cakeStock;
    const report = advanceDay(scenario, createRun(scenario, 'three-products'), decision).history[0];

    expect(report.products.map((product) => product.demand)).toEqual([10, 5, 5]);
    expect(report.products.map((product) => product.sold)).toEqual(sold);
    expect(report.totalSold).toBe(Math.min(capacity, 20));
    for (const product of report.products) {
      expect(product.sold).toBeLessThanOrEqual(product.demand);
      expect(product.sold).toBeLessThanOrEqual(product.stock);
    }
  });

  it('uses prices and stock in the actual outcome, not only the interface', () => {
    const scenario = fixture();
    const before = createRun(scenario, 'prices');
    const normal = defaultDecision(scenario);
    const expensive = structuredClone(normal);
    expensive.products.tea.priceCents = 1000;
    expect(advanceDay(scenario, before, expensive).history[0].products[0].demand).toBe(2);
    const empty = structuredClone(normal);
    empty.products.tea.stock = 0;
    expect(advanceDay(scenario, before, empty).history[0].products[0].sold).toBe(0);
  });

  it('rejects invalid or unaffordable plans instead of charging or defaulting them', () => {
    const scenario = fixture();
    const run = createRun(scenario, 'validation');
    const decision = defaultDecision(scenario);
    expect(() => advanceDay(scenario, run, { ...decision, staff: -1 })).toThrow();
    expect(() => advanceDay(scenario, run, { ...decision, products: {} })).toThrow();
    const invalid = structuredClone(decision);
    invalid.products.tea.stock = 1.5;
    expect(() => advanceDay(scenario, run, invalid)).toThrow();
    expect(() => advanceDay(scenario, { ...run, cashCents: 1000 }, decision)).toThrow(/budget/i);
    expect(run.cashCents).toBe(100000);
  });

  it('ends a run when the next minimum operating day is unaffordable', () => {
    const scenario = { ...fixture(), startingCashCents: 2000 };
    const plan = defaultDecision(scenario);
    plan.products.tea.stock = 0;
    plan.products.cake.stock = 0;
    let run = createRun(scenario, 'runway');
    for (let day = 0; day < 3; day++) run = advanceDay(scenario, run, plan);
    expect(run.cashCents).toBe(200);
    expect(run.status).toBe('bankrupt');
    expect(() => advanceDay(scenario, run, plan)).toThrow(/ended/i);
  });

  it('finishes the final day even if there is not enough cash for a hypothetical next day', () => {
    const scenario = { ...fixture(), durationDays: 1, startingCashCents: 700 };
    const plan = defaultDecision(scenario);
    plan.products.tea.stock = 0;
    plan.products.cake.stock = 0;
    expect(advanceDay(scenario, createRun(scenario, 'last-day'), plan).status).toBe('completed');
  });

  it('makes seeded events and complete replays deterministic', () => {
    const scenario = fixture();
    scenario.events.push({
      ...scenario.events[0],
      id: 'rain',
      title: 'Rain',
      icon: 'rain',
      demandMultiplier: 0.6,
      weight: 2,
    });
    const plan = defaultDecision(scenario);
    let a = createRun(scenario, 'shared-seed');
    let b = createRun(scenario, 'shared-seed');
    for (let day = 0; day < 8; day++) {
      expect(getDayContext(scenario, a)).toEqual(getDayContext(scenario, b));
      a = advanceDay(scenario, a, plan);
      b = advanceDay(scenario, b, plan);
    }
    expect(a).toEqual(b);
    expect(restoreRun(scenario, serializeRun(scenario, a))).toEqual(a);
  });

  it('rejects foreign, corrupt, future-version and impossible save files', () => {
    const scenario = fixture();
    expect(() => restoreRun(scenario, null)).toThrow();
    const save = serializeRun(scenario, createRun(scenario, 'save'));
    expect(() => restoreRun(scenario, { ...save, version: 99 })).toThrow();
    expect(() => restoreRun(scenario, { ...save, scenarioId: 'other' })).toThrow();
    expect(() => createRun(scenario, '<script>')).toThrow();
    expect(() =>
      restoreRun(scenario, { ...save, decisions: [{ staff: 0, products: {} }] }),
    ).toThrow();
  });

  it('validates unique IDs and coherent price bounds in contributor scenarios', () => {
    const scenario = fixture();
    expect(
      ScenarioSchema.safeParse({
        ...scenario,
        products: [scenario.products[0], scenario.products[0]],
      }).success,
    ).toBe(false);
    expect(ScenarioSchema.safeParse({ ...scenario, defaultStaff: 6 }).success).toBe(false);
    expect(
      ScenarioSchema.safeParse({
        ...scenario,
        products: [{ ...scenario.products[0], minPriceCents: 900 }],
      }).success,
    ).toBe(false);
  });
});
