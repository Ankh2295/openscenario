import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

function validate(args: string[], input?: string) {
  return spawnSync(
    process.execPath,
    ['node_modules/tsx/dist/cli.mjs', 'scripts/validate-scenario.ts', ...args],
    { encoding: 'utf8', input },
  );
}

describe('contributor scenario CLI', () => {
  it('accepts both shipped scenarios from real files', () => {
    for (const path of [
      'packages/scenarios/src/cafe.json',
      'packages/scenarios/examples/flower-stall.json',
    ]) {
      const result = validate([path]);
      expect(result.status).toBe(0);
      expect(result.stdout).toContain('Valid scenario:');
    }
  });
  it('rejects invalid stdin with a nonzero exit code and an actionable error', () => {
    const result = validate(['-'], '{"schemaVersion":99}');
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Scenario validation failed');
    expect(result.stderr).toContain('schemaVersion');
  });
});
