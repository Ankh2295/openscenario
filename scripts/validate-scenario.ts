import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ScenarioSchema } from '@openscenario/engine';

try {
  const path =
    process.argv[2] ??
    fileURLToPath(new URL('../packages/scenarios/src/cafe.json', import.meta.url));
  if (path !== '-' && statSync(path).size > 128_000)
    throw new Error('Scenario files must be smaller than 128 KB.');
  const text = path === '-' ? readFileSync(0, 'utf8') : readFileSync(path, 'utf8');
  if (Buffer.byteLength(text) > 128_000)
    throw new Error('Scenario input must be smaller than 128 KB.');
  const scenario = ScenarioSchema.parse(JSON.parse(text));
  console.log(
    `Valid scenario: ${scenario.id} · schema v${scenario.schemaVersion} · ${scenario.durationDays} days · ${scenario.products.length} products · ${scenario.events.length} events`,
  );
} catch (error) {
  console.error(
    `Scenario validation failed: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
}
