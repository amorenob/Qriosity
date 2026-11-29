/* ============================================================
   MorphologyLab — erosion / dilation / opening / closing on a
   binary image. A noisy blob (specks outside, holes inside) is
   processed with a selectable structuring element; pixels the
   operation REMOVED are tinted red, pixels it ADDED green, so
   each operator's personality is visible at a glance. Canvas,
   no external assets. React island.
   ============================================================ */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

const N = 56;       // grid resolution
const VIEW = 252;   // on-screen px per panel

type Op = 'original' | 'erode' | 'dilate' | 'open' | 'close';
type SE = 'cross3' | 'square3' | 'square5';

const OPS: [Op, string][] = [
  ['original', 'Original'],
  ['erode', 'Erode'],
  ['dilate', 'Dilate'],
  ['open', 'Open'],
  ['close', 'Close'],
];

const SES: [SE, string][] = [
  ['cross3', '3×3 cross'],
  ['square3', '3×3 square'],
  ['square5', '5×5 square'],
];

/* structuring element offsets */
function seOffsets(se: SE): [number, number][] {
  const out: [number, number][] = [];
  const r = se === 'square5' ? 2 : 1;
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      if (se === 'cross3' && dx !== 0 && dy !== 0) continue;
      out.push([dx, dy]);
    }
  return out;
}

function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

/* binary scene: two overlapping discs + a bar, with pepper holes inside
   and salt specks outside — classic opening/closing bait */
function baseShape(): Uint8Array {
  const img = new Uint8Array(N * N);
  const inside = (x: number, y: number) =>
    Math.hypot(x - 22, y - 26) < 12 ||
    Math.hypot(x - 35, y - 32) < 10 ||
    (x >= 18 && x <= 44 && y >= 38 && y <= 42);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      if (inside(x, y)) img[y * N + x] = 1;
  const rnd = rand(13);
  // specks (noise outside the shape)
  for (let k = 0; k < 26; k++) {
    const x = 2 + Math.floor(rnd() * (N - 4)), y = 2 + Math.floor(rnd() * (N - 4));
    if (!inside(x, y)) {
      img[y * N + x] = 1;
      if (rnd() > 0.5) img[y * N + x + 1] = 1;
    }
  }
  // holes (dropouts inside the shape)
  for (let k = 0; k < 22; k++) {
    const x = 2 + Math.floor(rnd() * (N - 4)), y = 2 + Math.floor(rnd() * (N - 4));
    if (inside(x, y)) {
      img[y * N + x] = 0;
      if (rnd() > 0.4) img[y * N + Math.min(N - 1, x + 1)] = 0;
      if (rnd() > 0.6) img[Math.min(N - 1, y + 1) * N + x] = 0;
    }
  }
  return img;
}

function erode(img: Uint8Array, off: [number, number][]): Uint8Array {
  const out = new Uint8Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let v = 1;
      for (const [dx, dy] of off) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N || !img[ny * N + nx]) { v = 0; break; }
      }
      out[y * N + x] = v;
    }
  return out;
}

function dilate(img: Uint8Array, off: [number, number][]): Uint8Array {
  const out = new Uint8Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let v = 0;
      for (const [dx, dy] of off) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < N && ny < N && img[ny * N + nx]) { v = 1; break; }
      }
      out[y * N + x] = v;
    }
  return out;
}

function applyOp(img: Uint8Array, op: Op, off: [number, number][]): Uint8Array {
  switch (op) {
    case 'erode': return erode(img, off);
    case 'dilate': return dilate(img, off);
    case 'open': return dilate(erode(img, off), off);
    case 'close': return erode(dilate(img, off), off);
    default: return img;
  }
}

const DESCRIPTIONS: Record<Op, string> = {
  original: 'A binary mask fresh out of thresholding: the shape we want, plus stray specks and internal holes.',
  erode: 'Keep a pixel only if the whole structuring element fits inside the shape — everything shrinks, specks vanish, holes grow.',
  dilate: 'Turn on every pixel the structuring element can reach from the shape — everything grows, holes shrink, specks bloat.',
  open: 'Erode then dilate: specks that vanished never come back, but the surviving shape regrows to its old size.',
  close: 'Dilate then erode: holes that filled stay filled, while the outside boundary returns to (almost) where it was.',
};

export default function MorphologyLab() {
  const beforeRef = useRef<HTMLCanvasElement | null>(null);
  const afterRef = useRef<HTMLCanvasElement | null>(null);
  const [op, setOp] = useState<Op>('open');
  const [se, setSe] = useState<SE>('square3');

  const base = useMemo(baseShape, []);
  const off = useMemo(() => seOffsets(se), [se]);
  const result = useMemo(() => applyOp(base, op, off), [base, op, off]);

  const counts = useMemo(() => {
    let removed = 0, added = 0;
    for (let i = 0; i < base.length; i++) {
      if (base[i] && !result[i]) removed++;
      if (!base[i] && result[i]) added++;
    }
    return { removed, added };
  }, [base, result]);

  /* draw helper: result in ink; diffs tinted (removed = red, added = green) */
  const draw = (cv: HTMLCanvasElement | null, img: Uint8Array, diffAgainst?: Uint8Array) => {
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    const data = ctx.createImageData(N, N);
    for (let i = 0; i < img.length; i++) {
      let r = 244, g = 242, b = 235;            // paper
      if (img[i]) { r = 41; g = 37; b = 36; }   // ink
      if (diffAgainst) {
        if (diffAgainst[i] && !img[i]) { r = 225; g = 109; b = 74; }   // removed
        if (!diffAgainst[i] && img[i]) { r = 64; g = 145; b = 108; }   // added
      }
      data.data[i * 4] = r; data.data[i * 4 + 1] = g; data.data[i * 4 + 2] = b;
      data.data[i * 4 + 3] = 255;
    }
    const tmp = document.createElement('canvas');
    tmp.width = N; tmp.height = N;
    tmp.getContext('2d')?.putImageData(data, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, VIEW, VIEW);
    ctx.drawImage(tmp, 0, 0, N, N, 0, 0, VIEW, VIEW);
  };

  useEffect(() => { draw(beforeRef.current, base); }, [base]);
  useEffect(() => { draw(afterRef.current, result, base); }, [result, base]);

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Morphology lab</div>
        </div>
        <div style={s.seg}>
          {SES.map(([k, l]) => (
            <button key={k} style={{ ...s.segBtn, ...(se === k ? s.segBtnOn : {}) }} onClick={() => setSe(k)}>{l}</button>
          ))}
        </div>
      </div>

      <div style={s.opRow}>
        {OPS.map(([k, l]) => (
          <button key={k} style={{ ...s.opBtn, ...(op === k ? s.opBtnOn : {}) }} onClick={() => setOp(k)}>{l}</button>
        ))}
      </div>

      <div style={s.stage}>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Input mask<span style={s.shape}>{N}×{N} binary</span></figcaption>
          <canvas ref={beforeRef} width={VIEW} height={VIEW} style={s.canvas} />
        </figure>
        <div style={s.arrow}>→ {op === 'original' ? 'identity' : op} →</div>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Result<span style={s.shape}>{se.replace('3', ' 3×3').replace('5', ' 5×5').split(' ')[1] || ''} {se.startsWith('cross') ? 'cross' : 'square'}</span></figcaption>
          <canvas ref={afterRef} width={VIEW} height={VIEW} style={s.canvas} />
        </figure>
      </div>

      <div style={s.stats}>
        <div style={s.statRow}>
          <span style={s.statLabel}>What this operation did</span>
          <span style={s.statMono}>
            <span style={{ color: '#e16d4a' }}>−{counts.removed} px removed</span>
            &nbsp;·&nbsp;
            <span style={{ color: '#40916c' }}>+{counts.added} px added</span>
          </span>
        </div>
        <div style={{ ...s.verdict }}>{DESCRIPTIONS[op]}</div>
      </div>

      <div style={s.hint}>
        Erosion and dilation are min/max filters with a shaped window (the{' '}
        <b>structuring element</b>). Alone, each distorts the shape's size. Composed,
        they become selective: <b>opening</b> (erode→dilate) deletes anything smaller
        than the structuring element — try it on the specks — while <b>closing</b>{' '}
        (dilate→erode) fills anything thinner than it. Switch to the 5×5 square and
        watch the bar under the blobs survive or perish.
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  root: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '22px 24px 18px', boxShadow: 'var(--shadow)' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14, gap: 16, flexWrap: 'wrap' },
  live: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--live)', whiteSpace: 'nowrap' },
  dot: { width: 7, height: 7, borderRadius: 99, background: 'var(--live)', animation: 'vl-pulse 1.8s infinite' },
  title: { fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, marginTop: 7, letterSpacing: '-.01em' },
  seg: { display: 'inline-flex', gap: 4, background: 'var(--paper-2)', padding: 4, borderRadius: 10, alignSelf: 'center' },
  segBtn: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, padding: '7px 13px', borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .14s' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)' },

  opRow: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 },
  opBtn: { fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 600, padding: '8px 18px', borderRadius: 99, border: '1px solid var(--line)', background: 'var(--paper)', color: 'var(--ink)', cursor: 'pointer', transition: 'all .15s' },
  opBtnOn: { background: 'var(--accent)', color: '#fff', borderColor: 'var(--accent)' },

  stage: { display: 'flex', gap: 18, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', padding: '4px 0 8px' },
  fig: { margin: 0, display: 'flex', flexDirection: 'column', gap: 9, alignItems: 'center' },
  cap: { fontSize: 11.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-soft)', display: 'flex', alignItems: 'baseline', gap: 8 },
  shape: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
  canvas: { width: VIEW, height: VIEW, borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block', imageRendering: 'pixelated' },
  arrow: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink-faint)', letterSpacing: '.04em' },

  stats: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '13px 16px', display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' },
  statLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  statMono: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600 },
  verdict: { padding: '9px 12px', borderRadius: 'var(--rad)', fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 500, lineHeight: 1.45, background: 'var(--accent-wash)', color: 'var(--ink)' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
