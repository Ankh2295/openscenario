import { SeedSchema, validateDecision, type Decision, type Scenario } from './schema';
import { randomFrom } from './random';

export interface ProductReport {
  id: string;
  name: string;
  priceCents: number;
  stock: number;
  demand: number;
  sold: number;
  waste: number;
  revenueCents: number;
}

export interface DayReport {
  day: number;
  event: Scenario['events'][number];
  decision: Decision;
  cashBeforeCents: number;
  cashAfterCents: number;
  revenueCents: number;
  expenseCents: number;
  profitCents: number;
  stockCostCents: number;
  wageCents: number;
  rentCents: number;
  eventCostCents: number;
  wasteCostCents: number;
  capacity: number;
  totalSold: number;
  unserved: number;
  satisfaction: number;
  reputationBefore: number;
  reputationAfter: number;
  products: ProductReport[];
}

export interface RunState {
  scenarioId: string;
  seed: string;
  day: number;
  cashCents: number;
  reputation: number;
  status: 'active' | 'completed' | 'bankrupt';
  history: DayReport[];
}

export function createRun(scenario: Scenario, seed: string): RunState {
  return {
    scenarioId: scenario.id,
    seed: SeedSchema.parse(seed),
    day: 1,
    cashCents: scenario.startingCashCents,
    reputation: scenario.startingReputation,
    status: 'active',
    history: [],
  };
}

export function defaultDecision(scenario: Scenario): Decision {
  return {
    staff: scenario.defaultStaff,
    products: Object.fromEntries(
      scenario.products.map((product) => [
        product.id,
        { priceCents: product.basePriceCents, stock: product.defaultStock },
      ]),
    ),
  };
}

export function getDayContext(scenario: Scenario, state: RunState) {
  let ticket =
    randomFrom(`${scenario.id}|${state.seed}|${state.day}|event`) *
    scenario.events.reduce((sum, event) => sum + event.weight, 0);
  const event =
    scenario.events.find((candidate) => (ticket -= candidate.weight) < 0) ??
    scenario.events.at(-1)!;
  return { event, day: state.day };
}

export function quotePlan(scenario: Scenario, state: RunState, input: unknown) {
  const decision = validateDecision(scenario, input);
  const stockCostCents = scenario.products.reduce(
    (sum, product) => sum + decision.products[product.id].stock * product.unitCostCents,
    0,
  );
  const wageCents = decision.staff * scenario.staffWageCents;
  const eventCostCents = getDayContext(scenario, state).event.extraCostCents;
  return {
    stockCostCents,
    wageCents,
    rentCents: scenario.dailyRentCents,
    eventCostCents,
    totalCents: stockCostCents + wageCents + scenario.dailyRentCents + eventCostCents,
  };
}

function allocateCapacity(requested: number[], capacity: number): number[] {
  const total = requested.reduce((sum, count) => sum + count, 0);
  if (total <= capacity) return requested;
  const shares = requested.map((count) => (count * capacity) / total);
  const allocated = shares.map(Math.floor);
  let remaining = capacity - allocated.reduce((sum, count) => sum + count, 0);
  const order = shares
    .map((share, index) => ({ index, fraction: share - allocated[index] }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (const { index } of order) {
    if (remaining-- <= 0) break;
    allocated[index]++;
  }
  return allocated;
}

export function advanceDay(scenario: Scenario, state: RunState, input: unknown): RunState {
  if (state.scenarioId !== scenario.id)
    throw new Error('This run belongs to a different scenario.');
  if (state.status !== 'active')
    throw new Error('This run has already ended. Start a new challenge.');
  const decision = validateDecision(scenario, input);
  const quote = quotePlan(scenario, state, decision);
  if (quote.totalCents > state.cashCents) {
    throw new Error('This plan is over budget. Reduce supplies or staffing before opening.');
  }
  const { event } = getDayContext(scenario, state);
  const capacity = decision.staff * scenario.capacityPerStaff;
  const demands = scenario.products.map((product) => {
    const choice = decision.products[product.id];
    const priceFactor = Math.min(
      3,
      Math.max(0.1, (product.basePriceCents / choice.priceCents) ** product.elasticity),
    );
    const reputationFactor = 0.7 + state.reputation * 0.006;
    const variation =
      1 +
      (randomFrom(`${scenario.id}|${state.seed}|${state.day}|${product.id}`) * 2 - 1) *
        scenario.demandVariance;
    return Math.max(
      0,
      Math.round(
        product.baseDemand * priceFactor * reputationFactor * event.demandMultiplier * variation,
      ),
    );
  });
  const sales = allocateCapacity(
    scenario.products.map((product, index) =>
      Math.min(demands[index], decision.products[product.id].stock),
    ),
    capacity,
  );
  const products = scenario.products.map((product, index): ProductReport => ({
    id: product.id,
    name: product.name,
    priceCents: decision.products[product.id].priceCents,
    stock: decision.products[product.id].stock,
    demand: demands[index],
    sold: sales[index],
    waste: decision.products[product.id].stock - sales[index],
    revenueCents: sales[index] * decision.products[product.id].priceCents,
  }));
  const totalDemand = demands.reduce((sum, count) => sum + count, 0);
  const totalSold = sales.reduce((sum, count) => sum + count, 0);
  const satisfaction = totalDemand === 0 ? 75 : Math.round(25 + (70 * totalSold) / totalDemand);
  const reputationAfter = Math.max(
    0,
    Math.min(100, state.reputation + Math.round((satisfaction - 75) / 5)),
  );
  const revenueCents = products.reduce((sum, product) => sum + product.revenueCents, 0);
  const profitCents = revenueCents - quote.totalCents;
  const cashAfterCents = state.cashCents + profitCents;
  const report: DayReport = {
    day: state.day,
    event: { ...event },
    decision: structuredClone(decision),
    cashBeforeCents: state.cashCents,
    cashAfterCents,
    revenueCents,
    expenseCents: quote.totalCents,
    profitCents,
    stockCostCents: quote.stockCostCents,
    wageCents: quote.wageCents,
    rentCents: quote.rentCents,
    eventCostCents: quote.eventCostCents,
    wasteCostCents: products.reduce(
      (sum, product, index) => sum + product.waste * scenario.products[index].unitCostCents,
      0,
    ),
    capacity,
    totalSold,
    unserved: totalDemand - totalSold,
    satisfaction,
    reputationBefore: state.reputation,
    reputationAfter,
    products,
  };
  const next: RunState = {
    ...state,
    day: state.day + 1,
    cashCents: cashAfterCents,
    reputation: reputationAfter,
    history: [...state.history, report],
  };
  const nextMinimum =
    scenario.dailyRentCents +
    scenario.staffWageCents +
    getDayContext(scenario, next).event.extraCostCents;
  next.status =
    state.day === scenario.durationDays
      ? 'completed'
      : cashAfterCents < nextMinimum
        ? 'bankrupt'
        : 'active';
  return next;
}
