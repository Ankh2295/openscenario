import { useEffect, useRef, useState } from 'react';
import {
  advanceDay,
  createRun,
  restoreRun,
  serializeRun,
  type DayReport,
  type Decision,
  type RunState,
} from '@openscenario/engine';
import { cafe } from '@openscenario/scenarios';
import {
  loadInitial,
  replaceSeed,
  SAVE_CONFLICT_NOTICE,
  SAVE_KEY,
  SaveConflictError,
  writeSave,
} from './persistence';

export function useCafe() {
  const [initial] = useState(loadInitial);
  const [run, setRun] = useState(initial.run);
  const [notice, setNotice] = useState(initial.notice);
  const [saved, setSaved] = useState(initial.saved);
  const [error, setError] = useState('');
  const [report, setReport] = useState<DayReport | null>(null);
  const [revision, setRevision] = useState(0);
  const storedRevision = useRef(initial.raw);
  const saveQueue = useRef(Promise.resolve());

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (
        (event.key === SAVE_KEY || event.key === null) &&
        event.newValue !== storedRevision.current
      ) {
        setSaved(false);
        setNotice(SAVE_CONFLICT_NOTICE);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const persist = (next: RunState) => {
    setSaved(false);
    saveQueue.current = saveQueue.current.then(async () => {
      try {
        storedRevision.current = await writeSave(next, storedRevision.current);
        setSaved(true);
        setNotice('');
      } catch (error) {
        console.warn('OpenScenario progress could not be saved.', error);
        setSaved(false);
        setNotice(
          error instanceof SaveConflictError
            ? error.message
            : 'Progress cannot be saved in this browser. Export a backup before leaving this page.',
        );
      }
    });
  };
  const openDay = (decision: Decision) => {
    try {
      const next = advanceDay(cafe, run, decision);
      setRun(next);
      setReport(next.history.at(-1)!);
      setError('');
      persist(next);
    } catch (error) {
      console.error('The daily plan could not be completed.', error);
      setError(error instanceof Error ? error.message : 'The plan could not be completed.');
    }
  };
  const restart = (seed: string) => {
    const next = createRun(cafe, seed);
    setRun(next);
    setReport(null);
    setError('');
    setRevision((value) => value + 1);
    replaceSeed(seed);
    persist(next);
  };
  const importRun = async (file: File) => {
    try {
      if (file.size > 100_000) throw new Error('Save files must be smaller than 100 KB.');
      const next = restoreRun(cafe, JSON.parse(await file.text()));
      setRun(next);
      setReport(null);
      setError('');
      setRevision((value) => value + 1);
      replaceSeed(next.seed);
      persist(next);
    } catch (error) {
      console.warn('OpenScenario import failed.', error);
      setError(
        `Could not import this run. ${error instanceof SyntaxError ? 'The file is not valid JSON.' : 'Use a valid version 1 café save exported by this app.'}`,
      );
    }
  };
  const exportRun = () => {
    const blob = new Blob([JSON.stringify(serializeRun(cafe, run), null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `openscenario-${run.seed}-day-${Math.min(run.day, cafe.durationDays)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };
  return {
    run,
    report,
    saved,
    notice,
    error,
    revision,
    openDay,
    restart,
    importRun,
    exportRun,
    closeReport: () => setReport(null),
    setNotice,
  };
}
