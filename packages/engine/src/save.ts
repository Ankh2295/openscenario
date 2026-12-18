import { z } from 'zod';
import { createRun, advanceDay, type RunState } from './engine';
import { DecisionSchema, SeedSchema, type Scenario } from './schema';

export const SaveSchema = z
  .object({
    version: z.literal(1),
    scenarioId: z.string(),
    seed: SeedSchema,
    decisions: z.array(DecisionSchema).max(90),
  })
  .strict();

export function serializeRun(scenario: Scenario, state: RunState) {
  if (state.scenarioId !== scenario.id) throw new Error('Cannot save a foreign scenario.');
  return {
    version: 1 as const,
    scenarioId: scenario.id,
    seed: state.seed,
    decisions: state.history.map((report) => structuredClone(report.decision)),
  };
}

export function restoreRun(scenario: Scenario, input: unknown): RunState {
  const save = SaveSchema.parse(input);
  if (save.scenarioId !== scenario.id)
    throw new Error('This save belongs to a different scenario.');
  return save.decisions.reduce(
    (state, decision) => advanceDay(scenario, state, decision),
    createRun(scenario, save.seed),
  );
}
