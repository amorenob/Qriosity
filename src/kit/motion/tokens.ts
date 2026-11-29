/* ============================================================
   Motion & visual tokens (docs/handbook/02-visual-style.md, 03-motion.md)
   Single source of truth for JS/Canvas code and tweening helpers.
   ============================================================ */

export type DurationToken = 'dur-1' | 'dur-2' | 'dur-3' | 'dur-4';
export type EasingToken = 'out' | 'inout' | 'in';

export const DURATION: Record<DurationToken, number> = {
  'dur-1': 120,
  'dur-2': 240,
  'dur-3': 420,
  'dur-4': 700,
};

export const EASING_BEZIER: Record<EasingToken, [number, number, number, number]> = {
  out: [0.2, 0.7, 0.3, 1],
  inout: [0.6, 0, 0.3, 1],
  in: [0.5, 0, 0.9, 0.4],
};

export const EASING_CSS: Record<EasingToken, string> = {
  out: 'cubic-bezier(.2,.7,.3,1)',
  inout: 'cubic-bezier(.6,0,.3,1)',
  in: 'cubic-bezier(.5,0,.9,.4)',
};

export const SPRING = {
  stiffness: 170,
  damping: 26,
} as const;

/** Evaluate a CSS cubic-bezier(x1, y1, x2, y2) curve at progress t in [0, 1]. */
export function cubicBezier(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  t: number,
): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;

  const sampleX = (u: number) => ((1 - 3 * x2 + 3 * x1) * u + (3 * x2 - 6 * x1)) * u * u + 3 * x1 * u;
  const sampleDX = (u: number) => (3 * (1 - 3 * x2 + 3 * x1) * u + 2 * (3 * x2 - 6 * x1)) * u + 3 * x1;
  const sampleY = (u: number) => ((1 - 3 * y2 + 3 * y1) * u + (3 * y2 - 6 * y1)) * u * u + 3 * y1;

  // Newton-Raphson with bisection fallback for guaranteed convergence
  let u = t;
  for (let i = 0; i < 6; i++) {
    const err = sampleX(u) - t;
    if (Math.abs(err) < 1e-6) break;
    const dx = sampleDX(u);
    if (Math.abs(dx) < 1e-6) break;
    u -= err / dx;
  }
  if (u < 0 || u > 1 || Math.abs(sampleX(u) - t) > 1e-4) {
    let lo = 0;
    let hi = 1;
    u = t;
    for (let i = 0; i < 14; i++) {
      const x = sampleX(u);
      if (Math.abs(x - t) < 1e-6) break;
      if (x < t) lo = u;
      else hi = u;
      u = 0.5 * (lo + hi);
    }
  }
  return sampleY(u);
}

export function evalEasing(ease: EasingToken, t: number): number {
  const [x1, y1, x2, y2] = EASING_BEZIER[ease];
  return cubicBezier(x1, y1, x2, y2, t);
}

/** Static default colour/font palette mirroring src/styles/global.css (for Canvas/SSR). */
export const tokens = {
  paper: '#faf9f6',
  paper2: '#f3f1ea',
  card: '#ffffff',
  ink: '#1b1b22',
  inkSoft: '#4d4d59',
  inkFaint: '#8b8a93',
  line: '#e7e4db',
  lineSoft: '#efece4',
  accent: '#4f46e5',
  accentInk: '#3d34d4',
  accentWash: '#eeedfc',
  live: '#0d9488',
  liveWash: '#e3f4f1',
  sigPos: '#c2410c',
  sigNeg: '#1d4ed8',
  sigGood: '#15803d',
  sigBad: '#b91c1c',
  water: '#dbe7f3',
  waterStroke: '#5b7fa6',
  air: '#eef3f8',
  light: '#f59e0b',
  serif: "'Newsreader', Georgia, 'Times New Roman', serif",
  sans: "'Space Grotesk', ui-sans-serif, system-ui, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, 'SF Mono', monospace",
  duration: DURATION,
  easing: EASING_CSS,
  spring: SPRING,
} as const;

export type PaletteTokens = {
  paper: string;
  paper2: string;
  card: string;
  ink: string;
  inkSoft: string;
  inkFaint: string;
  line: string;
  lineSoft: string;
  accent: string;
  accentInk: string;
  accentWash: string;
  live: string;
  liveWash: string;
  sigPos: string;
  sigNeg: string;
  sigGood: string;
  sigBad: string;
  water: string;
  waterStroke: string;
  air: string;
  light: string;
  serif: string;
  sans: string;
  mono: string;
};

/** Read resolved CSS custom properties (respects <body data-book="..."> accent). */
export function readTokens(el?: Element | null): PaletteTokens {
  if (typeof window === 'undefined') {
    return { ...tokens };
  }
  const style = getComputedStyle(el ?? document.body);
  const get = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    paper: get('--paper', tokens.paper),
    paper2: get('--paper-2', tokens.paper2),
    card: get('--card', tokens.card),
    ink: get('--ink', tokens.ink),
    inkSoft: get('--ink-soft', tokens.inkSoft),
    inkFaint: get('--ink-faint', tokens.inkFaint),
    line: get('--line', tokens.line),
    lineSoft: get('--line-soft', tokens.lineSoft),
    accent: get('--accent', tokens.accent),
    accentInk: get('--accent-ink', tokens.accentInk),
    accentWash: get('--accent-wash', tokens.accentWash),
    live: get('--live', tokens.live),
    liveWash: get('--live-wash', tokens.liveWash),
    sigPos: get('--sig-pos', tokens.sigPos),
    sigNeg: get('--sig-neg', tokens.sigNeg),
    sigGood: get('--sig-good', tokens.sigGood),
    sigBad: get('--sig-bad', tokens.sigBad),
    water: get('--water', tokens.water),
    waterStroke: get('--water-stroke', tokens.waterStroke),
    air: get('--air', tokens.air),
    light: get('--light', tokens.light),
    serif: get('--serif', tokens.serif),
    sans: get('--sans', tokens.sans),
    mono: get('--mono', tokens.mono),
  };
}
