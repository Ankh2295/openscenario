import {
  createRun,
  restoreRun,
  SeedSchema,
  serializeRun,
  type RunState,
} from '@openscenario/engine';
import { cafe } from '@openscenario/scenarios';

export const SAVE_KEY = 'openscenario:save:v1';
export const SAVE_CONFLICT_NOTICE =
  'Another tab changed the saved run. Your run is still here in memory. Export it to keep a copy. Reload before saving again.';

export class SaveConflictError extends Error {
  constructor() {
    super(SAVE_CONFLICT_NOTICE);
  }
}

export function loadInitial() {
  const requested = new URLSearchParams(location.search).get('seed');
  const seedResult = requested === null ? null : SeedSchema.safeParse(requested);
  const seed = seedResult?.success ? seedResult.data : 'morning-brew';
  let notice =
    seedResult && !seedResult.success
      ? 'That challenge seed was invalid. A fresh café is ready.'
      : '';
  let stored: RunState | null = null;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
    if (raw) stored = restoreRun(cafe, JSON.parse(raw));
  } catch (error) {
    if (error instanceof DOMException) {
      notice = 'Progress cannot be saved in this browser. You can still play and export a backup.';
    } else {
      console.warn('Saved OpenScenario run could not be restored.', error);
      notice =
        'Your saved run could not be restored. A fresh café is ready; the old save is unchanged until you play.';
    }
  }
  if (stored && (requested === null || (seedResult?.success && stored.seed === seed))) {
    return { run: stored, notice, saved: true, raw };
  }
  if (stored)
    notice =
      'This challenge is different from your saved run. Playing its first day will replace that save.';
  return { run: createRun(cafe, seed), notice, saved: false, raw };
}

export async function writeSave(run: RunState, expected: string | null) {
  if (!navigator.locks) {
    throw new DOMException(
      'This browser cannot coordinate saves across tabs.',
      'NotSupportedError',
    );
  }
  const raw = JSON.stringify(serializeRun(cafe, run));
  return navigator.locks.request(SAVE_KEY, () => {
    const current = localStorage.getItem(SAVE_KEY);
    if (current !== expected && current !== raw) throw new SaveConflictError();
    localStorage.setItem(SAVE_KEY, raw);
    return raw;
  });
}

export function challengeLink(seed: string) {
  const url = new URL(location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('seed', seed);
  return url.href;
}

export function replaceSeed(seed: string) {
  history.replaceState(null, '', challengeLink(seed));
}
