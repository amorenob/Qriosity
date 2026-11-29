/* ============================================================
   2D optimization surfaces (bowl, ravine, saddle, multi-minima),
   optimizers (SGD, Momentum, RMSProp, Adam), and LR schedules.
   ============================================================ */

export type SurfaceKey = 'bowl' | 'ravine' | 'saddle' | 'multi';
export type OptimizerKey = 'sgd' | 'momentum' | 'rmsprop' | 'adam';
export type ScheduleKey = 'constant' | 'step' | 'cosine' | 'onecycle';

export const OPT_RANGE = 2;
export const OPT_MAX_STEPS = 600;

export interface SurfaceSpec {
  key: SurfaceKey;
  name: string;
  f: (x: number, y: number) => number;
  g: (x: number, y: number) => [number, number];
  start: [number, number];
}

export const SURFACES: Record<SurfaceKey, SurfaceSpec> = {
  bowl: {
    key: 'bowl',
    name: 'Bowl',
    f: (x, y) => x * x + y * y,
    g: (x, y) => [2 * x, 2 * y],
    start: [-1.6, 1.3],
  },
  ravine: {
    key: 'ravine',
    name: 'Ravine',
    f: (x, y) => 0.5 * x * x + 12 * y * y,
    g: (x, y) => [x, 24 * y],
    start: [-1.8, 0.9],
  },
  saddle: {
    key: 'saddle',
    name: 'Saddle',
    f: (x, y) => x * x - y * y + 0.5 * y * y * y * y,
    g: (x, y) => [2 * x, -2 * y + 2 * y * y * y],
    start: [-1.7, 0.04],
  },
  multi: {
    key: 'multi',
    name: 'Multi-minima',
    f: (x, y) => 0.6 * (x * x + y * y) + 1.1 * Math.sin(2.6 * x) * Math.sin(2.6 * y) + 1.2,
    g: (x, y) => [
      1.2 * x + 1.1 * 2.6 * Math.cos(2.6 * x) * Math.sin(2.6 * y),
      1.2 * y + 1.1 * 2.6 * Math.sin(2.6 * x) * Math.cos(2.6 * y),
    ],
    start: [-1.7, 1.5],
  },
};

export interface OptTracker {
  x: number;
  y: number;
  vx: number;
  vy: number;
  cx: number;
  cy: number;
  mx: number;
  my: number;
  t: number;
  path: [number, number][];
  done: 'converged' | 'diverged' | 'max steps' | null;
}

export function createOptTracker(sx: number, sy: number): OptTracker {
  return { x: sx, y: sy, vx: 0, vy: 0, cx: 0, cy: 0, mx: 0, my: 0, t: 0, path: [[sx, sy]], done: null };
}

export function stepOptimizer(
  o: OptTracker,
  kind: OptimizerKey,
  g: (x: number, y: number) => [number, number],
  lr: number,
): void {
  if (o.done) return;
  const [gx, gy] = g(o.x, o.y);
  if (kind === 'sgd') {
    o.x -= lr * gx;
    o.y -= lr * gy;
  } else if (kind === 'momentum') {
    o.vx = 0.9 * o.vx - lr * gx;
    o.vy = 0.9 * o.vy - lr * gy;
    o.x += o.vx;
    o.y += o.vy;
  } else if (kind === 'rmsprop') {
    o.cx = 0.99 * o.cx + 0.01 * gx * gx;
    o.cy = 0.99 * o.cy + 0.01 * gy * gy;
    o.x -= (lr * gx) / (Math.sqrt(o.cx) + 1e-8);
    o.y -= (lr * gy) / (Math.sqrt(o.cy) + 1e-8);
  } else {
    o.t += 1;
    o.mx = 0.9 * o.mx + 0.1 * gx;
    o.my = 0.9 * o.my + 0.1 * gy;
    o.cx = 0.999 * o.cx + 0.001 * gx * gx;
    o.cy = 0.999 * o.cy + 0.001 * gy * gy;
    const mxh = o.mx / (1 - Math.pow(0.9, o.t));
    const myh = o.my / (1 - Math.pow(0.9, o.t));
    const cxh = o.cx / (1 - Math.pow(0.999, o.t));
    const cyh = o.cy / (1 - Math.pow(0.999, o.t));
    o.x -= (lr * mxh) / (Math.sqrt(cxh) + 1e-8);
    o.y -= (lr * myh) / (Math.sqrt(cyh) + 1e-8);
  }
  o.path.push([o.x, o.y]);
  if (Math.hypot(gx, gy) < 1e-3) o.done = 'converged';
  else if (Math.abs(o.x) > 8 || Math.abs(o.y) > 8 || !Number.isFinite(o.x)) o.done = 'diverged';
  else if (o.path.length >= OPT_MAX_STEPS) o.done = 'max steps';
}

export const LR_SCHEDULES: Record<ScheduleKey, { name: string; desc: string }> = {
  constant: {
    name: 'Constant',
    desc: 'One LR start to finish. Honest but wasteful: too hot to settle at the end, too cold to move fast at the start. The baseline everything else beats.',
  },
  step: {
    name: 'Step decay',
    desc: 'Drop ×0.1 at fixed milestones (50% and 75%) — the classic ResNet recipe. Each drop trades exploration for settling deeper into the current basin.',
  },
  cosine: {
    name: 'Warmup + cosine',
    desc: 'Ramp up linearly (large nets blow up if hit with full LR while weights are random), then glide down a half-cosine to ~zero. Smooth, hyperparameter-light — the modern default.',
  },
  onecycle: {
    name: 'One-cycle',
    desc: 'Ramp to a deliberately too-high peak, then anneal far below the start. The hot middle acts as regularization ("super-convergence").',
  },
};

/** Evaluate normalized learning rate multiplier ∈ [0, 1] at step t of total T. */
export function lrScheduleAt(
  sched: ScheduleKey,
  t: number,
  totalSteps: number,
  warmupFrac: number,
): number {
  const wT = Math.max(1, Math.round(totalSteps * warmupFrac));
  if (sched === 'constant') return 1;
  if (sched === 'step') return t < totalSteps * 0.5 ? 1 : t < totalSteps * 0.75 ? 0.1 : 0.01;
  if (sched === 'cosine') {
    if (t < wT) return t / wT;
    const p = (t - wT) / (totalSteps - wT);
    return 0.5 * (1 + Math.cos(Math.PI * p));
  }
  const up = Math.max(1, Math.round(totalSteps * Math.max(0.1, warmupFrac * 3)));
  if (t < up) return 0.1 + 0.9 * (t / up);
  const p = (t - up) / (totalSteps - up);
  return 0.02 + 0.98 * 0.5 * (1 + Math.cos(Math.PI * p));
}
