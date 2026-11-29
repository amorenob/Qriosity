import { useCallback, useEffect, useRef, useState } from 'react';

export interface SpreadStepRecord {
  step: string;
  state: Record<string, unknown>;
}

declare global {
  interface Window {
    __spreads?: Record<string, SpreadStepRecord>;
  }
}

export type StateChangeSource = 'init' | 'step' | 'user';

export interface SpreadStepResult<S> {
  state: S;
  /** Update figure state from a user control. Sets `following = false`. */
  setState: (patch: Partial<S> | ((prev: S) => Partial<S>)) => void;
  /** True while the figure is synced to the active step. */
  following: boolean;
  /** Re-sync figure state to the active step. */
  refollow: () => void;
  /** Currently active step id for this spread, if any. */
  activeStep: string | null;
  /** Origin of the most recent state update ('init' | 'step' | 'user'). */
  source: StateChangeSource;
}

/**
 * Connects a React figure island to its enclosing `<Spread id="...">` via the
 * lightweight DOM event bus (`window.__spreads` + `'spread:step'` CustomEvent).
 *
 * Contract (docs/handbook/04-figures.md §3):
 * - Omit `spreadId` when a figure is used standalone (Opening, Try it).
 * - Step state is a partial of S and merges over the figure's current state.
 * - Calling `setState` sets `following = false`; next step entry or `refollow()` re-syncs.
 * - Reads `window.__spreads[spreadId]` on mount to handle late hydration.
 */
export function useSpreadStep<S extends Record<string, unknown>>(
  spreadId: string | undefined,
  initialState: S,
): SpreadStepResult<S> {
  const [state, setStateRaw] = useState<S>(initialState);
  const [following, setFollowing] = useState<boolean>(true);
  const [activeStep, setActiveStep] = useState<string | null>(null);
  const [source, setSource] = useState<StateChangeSource>('init');

  const latestStepStateRef = useRef<Partial<S> | null>(null);

  useEffect(() => {
    if (!spreadId || typeof window === 'undefined') return;

    // Catch up if the spread engine already activated a step before hydration
    const existing = window.__spreads?.[spreadId];
    if (existing) {
      const patch = existing.state as Partial<S>;
      latestStepStateRef.current = patch;
      setActiveStep(existing.step);
      setSource('init');
      setStateRaw((prev) => ({ ...prev, ...patch }));
      setFollowing(true);
    }

    const onStep = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{ spread?: string; step?: string; state?: Partial<S> }>
      ).detail;
      if (!detail || detail.spread !== spreadId) return;
      const patch = detail.state ?? {};
      latestStepStateRef.current = patch;
      setActiveStep(detail.step ?? null);
      setSource('step');
      setFollowing(true);
      setStateRaw((prev) => ({ ...prev, ...patch }));
    };

    window.addEventListener('spread:step', onStep);
    return () => window.removeEventListener('spread:step', onStep);
  }, [spreadId]);

  const setState = useCallback((patch: Partial<S> | ((prev: S) => Partial<S>)) => {
    setSource('user');
    setFollowing(false);
    setStateRaw((prev) => {
      const nextPatch = typeof patch === 'function' ? patch(prev) : patch;
      return { ...prev, ...nextPatch };
    });
  }, []);

  const refollow = useCallback(() => {
    const patch = latestStepStateRef.current;
    setSource('step');
    setFollowing(true);
    if (patch) {
      setStateRaw((prev) => ({ ...prev, ...patch }));
    }
  }, []);

  return { state, setState, following, refollow, activeStep, source };
}
