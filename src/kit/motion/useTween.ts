import { useEffect, useRef, useState } from 'react';
import { DURATION, SPRING, evalEasing, type DurationToken, type EasingToken } from './tokens';
import { useReducedMotion } from './useReducedMotion';

export interface TweenOptions {
  /** Kit duration token (default 'dur-3' = 420ms for step transitions). */
  dur?: DurationToken;
  /** Kit easing token (default 'inout'). */
  ease?: EasingToken;
  /** Use kit spring (stiffness 170, damping 26) for snap-on-release. */
  spring?: boolean;
  /** Skip tweening and snap immediately (e.g. during 1:1 pointer dragging). */
  immediate?: boolean;
}

type NumericTarget = number | Record<string, number>;

function isRecord(v: NumericTarget): v is Record<string, number> {
  return typeof v === 'object' && v !== null;
}

function approxEqual(a: NumericTarget, b: NumericTarget, eps = 1e-4): boolean {
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) <= eps;
  }
  if (isRecord(a) && isRecord(b)) {
    const keys = Object.keys(b);
    for (const k of keys) {
      if (Math.abs((a[k] ?? 0) - b[k]) > eps) return false;
    }
    return true;
  }
  return false;
}

function cloneTarget<T extends NumericTarget>(v: T): T {
  if (typeof v === 'number') return v;
  return { ...(v as Record<string, number>) } as T;
}

/**
 * Tweens a number or record of numbers using only kit tokens (03-motion.md §2, §6).
 * - Respects `prefers-reduced-motion` (snaps immediately; no tweens over 120ms).
 * - Supports `immediate: true` for 1:1 direct dragging.
 * - Supports `spring: true` (stiffness 170, damping 26) for snap-point releases.
 * - Stops rAF immediately once settled (never idles).
 */
export function useTween<T extends NumericTarget>(
  target: T,
  opts: TweenOptions = {},
): T {
  const { dur = 'dur-3', ease = 'inout', spring = false, immediate = false } = opts;
  const reduced = useReducedMotion();

  const [current, setCurrent] = useState<T>(() => cloneTarget(target));
  const currentRef = useRef<T>(cloneTarget(target));
  const velocityRef = useRef<Record<string, number>>({});
  const rafRef = useRef<number | null>(null);

  // Build a stable dependency fingerprint for target values
  const targetKey = typeof target === 'number'
    ? String(target)
    : Object.keys(target)
        .sort()
        .map((k) => `${k}:${target[k]}`)
        .join('|');

  useEffect(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (immediate || reduced || approxEqual(currentRef.current, target)) {
      const snapped = cloneTarget(target);
      currentRef.current = snapped;
      velocityRef.current = {};
      setCurrent(snapped);
      return;
    }

    if (spring) {
      let lastTime = performance.now();
      const { stiffness, damping } = SPRING;

      const tickSpring = (now: number) => {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        if (typeof target === 'number') {
          const x = currentRef.current as number;
          const v = velocityRef.current._ ?? 0;
          const a = -stiffness * (x - target) - damping * v;
          const nextV = v + a * dt;
          const nextX = x + nextV * dt;
          velocityRef.current._ = nextV;

          if (Math.abs(nextX - target) < 1e-3 && Math.abs(nextV) < 1e-3) {
            currentRef.current = target as T;
            velocityRef.current._ = 0;
            setCurrent(target as T);
            rafRef.current = null;
            return;
          }
          currentRef.current = nextX as T;
          setCurrent(nextX as T);
        } else {
          const cur = currentRef.current as Record<string, number>;
          const next: Record<string, number> = {};
          let allSettled = true;
          for (const k of Object.keys(target)) {
            const x = cur[k] ?? target[k];
            const v = velocityRef.current[k] ?? 0;
            const a = -stiffness * (x - target[k]) - damping * v;
            const nextV = v + a * dt;
            const nextX = x + nextV * dt;
            velocityRef.current[k] = nextV;
            if (Math.abs(nextX - target[k]) < 1e-3 && Math.abs(nextV) < 1e-3) {
              next[k] = target[k];
              velocityRef.current[k] = 0;
            } else {
              next[k] = nextX;
              allSettled = false;
            }
          }
          currentRef.current = next as T;
          setCurrent(next as T);
          if (allSettled) {
            rafRef.current = null;
            return;
          }
        }
        rafRef.current = requestAnimationFrame(tickSpring);
      };

      rafRef.current = requestAnimationFrame(tickSpring);
      return () => {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      };
    }

    // Standard kit duration + cubic-bezier tween
    const durationMs = DURATION[dur];
    const startVal = cloneTarget(currentRef.current);
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const p = Math.min(1, elapsed / durationMs);
      const e = evalEasing(ease, p);

      if (typeof target === 'number') {
        const s = startVal as number;
        const val = (p >= 1 ? target : s + (target - s) * e) as T;
        currentRef.current = val;
        setCurrent(val);
      } else {
        const s = startVal as Record<string, number>;
        const next: Record<string, number> = {};
        for (const k of Object.keys(target)) {
          const from = s[k] ?? target[k];
          next[k] = p >= 1 ? target[k] : from + (target[k] - from) * e;
        }
        currentRef.current = next as T;
        setCurrent(next as T);
      }

      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetKey, dur, ease, spring, immediate, reduced]);

  return current;
}
