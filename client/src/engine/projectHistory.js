import { useCallback, useEffect, useReducer, useRef } from 'react';

const LIMIT = 100;
const MERGE_MS = 600;

/**
 * Undo and redo for everything that changes the project. Edits are immutable, so a step is
 * only a reference to the old project. Quick changes in a row (typing, sliders) become one step.
 */
export function useProjectHistory(project, setProject) {
  const ref = useRef({ past: [], future: [], last: null, at: 0, ignore: false });
  const [, refresh] = useReducer((n) => n + 1, 0);

  useEffect(() => {
    const h = ref.current;
    if (h.last === project) return;
    const now = performance.now();
    if (h.ignore || !h.last || !project) {
      h.ignore = false;
    } else {
      if (now - h.at > MERGE_MS || h.past.length === 0) {
        h.past = [...h.past.slice(1 - LIMIT), h.last];
      }
      h.future = [];
      h.at = now;
    }
    h.last = project;
    refresh();
  }, [project]);

  /** The next change starts its own step. */
  const mark = useCallback(() => {
    ref.current.at = -Infinity;
  }, []);

  /** The next change (a save) is not a step. */
  const ignoreNext = useCallback(() => {
    ref.current.ignore = true;
  }, []);

  /** Another project is being opened. */
  const reset = useCallback(() => {
    ref.current = { past: [], future: [], last: null, at: -Infinity, ignore: false };
  }, []);

  const go = useCallback(
    (from, to) => {
      const h = ref.current;
      const target = h[from][h[from].length - 1];
      if (!target || !h.last) return false;
      h[from] = h[from].slice(0, -1);
      h[to] = [...h[to], h.last];
      h.at = -Infinity;
      // A project saved in the meantime keeps its id, or the next save would make a second copy
      h.last = { ...target, id: h.last.id };
      setProject(h.last);
      refresh();
      return true;
    },
    [setProject]
  );

  const undo = useCallback(() => go('past', 'future'), [go]);
  const redo = useCallback(() => go('future', 'past'), [go]);

  return {
    undo,
    redo,
    mark,
    ignoreNext,
    reset,
    canUndo: ref.current.past.length > 0,
    canRedo: ref.current.future.length > 0,
  };
}
