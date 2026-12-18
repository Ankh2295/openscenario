import { z } from 'zod';

const cents = z.number().int().min(0).max(100_000_000);
const identifier = z.string().regex(/^[a-z][a-z0-9-]{0,47}$/);
export const SeedSchema = z
  .string()
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,47}$/, 'Use 1–48 letters, numbers, dashes, or underscores.');

const ProductSchema = z
  .object({
    id: identifier,
    name: z.string().min(1).max(50),
    unitCostCents: cents,
    basePriceCents: cents.min(1),
    minPriceCents: cents.min(1),
    maxPriceCents: cents.min(1),
    baseDemand: z.number().int().min(1).max(500),
    elasticity: z.number().min(0).max(3),
    defaultStock: z.number().int().min(0).max(500),
  })
  .strict()
  .refine(
    (product) =>
      product.minPriceCents <= product.basePriceCents &&
      product.basePriceCents <= product.maxPriceCents,
    'Base price must sit within the allowed price range.',
  );

export const ScenarioSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: identifier,
    title: z.string().min(1).max(80),
    description: z.string().min(1).max(500),
    currency: z.enum(['USD', 'EUR', 'GBP', 'INR']),
    durationDays: z.number().int().min(1).max(90),
    startingCashCents: cents.min(1),
    startingReputation: z.number().int().min(0).max(100),
    dailyRentCents: cents,
    staffWageCents: cents.min(1),
    capacityPerStaff: z.number().int().min(1).max(1000),
    defaultStaff: z.number().int().min(1).max(12),
    maxStaff: z.number().int().min(1).max(12),
    demandVariance: z.number().min(0).max(0.4),
    products: z.array(ProductSchema).min(1).max(8),
    events: z
      .array(
        z
          .object({
            id: identifier,
            title: z.string().min(1).max(80),
            description: z.string().min(1).max(300),
            icon: z.enum(['sun', 'rain', 'cloud', 'sparkles', 'tool']),
            weight: z.number().int().min(1).max(100),
            demandMultiplier: z.number().min(0.1).max(3),
            extraCostCents: cents,
          })
          .strict(),
      )
      .min(1)
      .max(30),
  })
  .strict()
  .superRefine((scenario, context) => {
    for (const key of ['products', 'events'] as const) {
      if (new Set(scenario[key].map((item) => item.id)).size !== scenario[key].length) {
        context.addIssue({ code: 'custom', path: [key], message: 'IDs must be unique.' });
      }
    }
    if (scenario.defaultStaff > scenario.maxStaff) {
      context.addIssue({
        code: 'custom',
        path: ['defaultStaff'],
        message: 'Default staffing exceeds the maximum.',
      });
    }
    const maximumFee = Math.max(...scenario.events.map((event) => event.extraCostCents));
    if (
      scenario.startingCashCents <
      scenario.dailyRentCents + scenario.staffWageCents + maximumFee
    ) {
      context.addIssue({
        code: 'custom',
        path: ['startingCashCents'],
        message: 'Starting cash must cover one minimum operating day under every event.',
      });
    }
  });

export type Scenario = z.infer<typeof ScenarioSchema>;
export const DecisionSchema = z
  .object({
    staff: z.number().int().min(1).max(12),
    products: z.record(
      identifier,
      z
        .object({
          priceCents: cents.min(1),
          stock: z.number().int().min(0).max(500),
        })
        .strict(),
    ),
  })
  .strict();
export type Decision = z.infer<typeof DecisionSchema>;

export function validateDecision(scenario: Scenario, input: unknown): Decision {
  const decision = DecisionSchema.parse(input);
  if (decision.staff > scenario.maxStaff)
    throw new Error('Staffing exceeds this scenario’s limit.');
  const ids = scenario.products.map((product) => product.id);
  if (
    Object.keys(decision.products).length !== ids.length ||
    Object.keys(decision.products).some((id) => !ids.includes(id))
  ) {
    throw new Error('The plan must include exactly the products defined by this scenario.');
  }
  for (const product of scenario.products) {
    const choice = decision.products[product.id];
    if (
      !choice ||
      choice.priceCents < product.minPriceCents ||
      choice.priceCents > product.maxPriceCents
    ) {
      throw new Error(`${product.name}: choose a price within the scenario’s limits.`);
    }
  }
  return decision;
}
