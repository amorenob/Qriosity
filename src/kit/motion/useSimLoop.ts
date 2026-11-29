import { useEffect, useRef } from 'react';

export interface SimLoopOptions {
  /** Loop runs only while true (combine with `useVisible(ref)` and `!settled`). */
  running: boolean;
  /** Maximum dt in seconds passed to `step` (caps jumps after tab switch). Default 0.05s. */
  maxDt?: number;
}

/**
 * Controlled requestAnimationFrame loop for physics sims and explicit periodic playback.
 * Stops immediately when `running` becomes false or when `step(dt)` returns `false` (settled).
 */
export function useSimLoop(
  step: (dt: number) => boolean | void,
  opts: SimLoopOptions,
): void {
  const { running, maxDt = 0.05 } = opts;
  const stepRef = useRef(step);
  stepRef.current = step;

  useEffect(() => {
    if (!running || typeof requestAnimationFrame === 'undefined') return;
    let rafId = 0;
    let last = performance.now();
    let active = true;

    const frame = (now: number) => {
      if (!active) return;
      const dt = Math.min(maxDt, Math.max(0, (now - last) / 1000));
      last = now;
      const keepGoing = stepRef.current(dt);
      if (keepGoing === false) {
        active = false;
        return;
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
    };
  }, [running, maxDt]);
}
