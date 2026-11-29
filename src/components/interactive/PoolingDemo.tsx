/* ============================================================
   PoolingDemo — max vs average pooling, cell by cell.
   A 6×6 feature map pools through a 2×2 stride-2 window into
   3×3; hover an output cell to see exactly which inputs it
   summarizes. A "shift input" toggle nudges the map one pixel
   to show (partial) translation invariance. SVG, no external
   assets. React island.
   ============================================================ */
import { useMemo, useState, type CSSProperties } from 'react';

const N = 6, K = 2, S = 2;
const OUT = (N - K) / S + 1; // 3
const CELL = 40, PAD = 12;

function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

/* a feature map with one strong activation blob + mild noise */
function baseMap(): number[][] {
  const rnd = rand(8);
  const m = Array.from({ length: N }, () => Array.from({ length: N }, () => Math.round(rnd() * 3)));
  m[1][1] = 8; m[1][2] = 6; m[2][1] = 5; m[2][2] = 9;  // the "detected feature"
  m[4][4] = 7;
  return m;
}

function pool(m: number[][], mode: 'max' | 'avg'): number[][] {
  return Array.from({ length: OUT }, (_, oy) =>
    Array.from({ length: OUT }, (_, ox) => {
      const vals: number[] = [];
      for (let dy = 0; dy < K; dy++)
        for (let dx = 0; dx < K; dx++) vals.push(m[oy * S + dy][ox * S + dx]);
      return mode === 'max'
        ? Math.max(...vals)
        : Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
    }));
}

/* shift the map one column right (wrap with zeros) */
function shift(m: number[][]): number[][] {
  return m.map((row) => [0, ...row.slice(0, N - 1)]);
}

const heat = (v: number) => {
  const t = Math.min(1, v / 9);
  return `rgba(79, 70, 229, ${0.06 + t * 0.8})`;
};

export default function PoolingDemo() {
  const [mode, setMode] = useState<'max' | 'avg'>('max');
  const [shifted, setShifted] = useState(false);
  const [hover, setHover] = useState<[number, number] | null>([0, 0]);

  const input = useMemo(() => (shifted ? shift(baseMap()) : baseMap()), [shifted]);
  const output = useMemo(() => pool(input, mode), [input, mode]);
  const outputUnshifted = useMemo(() => pool(baseMap(), mode), [mode]);

  const changed = useMemo(() => {
    if (!shifted) return 0;
    let c = 0;
    for (let y = 0; y < OUT; y++)
      for (let x = 0; x < OUT; x++)
        if (output[y][x] !== outputUnshifted[y][x]) c++;
    return c;
  }, [shifted, output, outputUnshifted]);

  const inSize = N * CELL + PAD * 2;
  const outSize = OUT * CELL + PAD * 2;

  const inWindow = (ix: number, iy: number) =>
    hover !== null &&
    ix >= hover[0] * S && ix < hover[0] * S + K &&
    iy >= hover[1] * S && iy < hover[1] * S + K;

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Pooling</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={s.seg}>
            {(['max', 'avg'] as const).map((m) => (
              <button key={m} style={{ ...s.segBtn, ...(mode === m ? s.segBtnOn : {}) }} onClick={() => setMode(m)}>
                {m === 'max' ? 'Max' : 'Average'}
              </button>
            ))}
          </div>
          <button style={{ ...s.toggle, ...(shifted ? s.toggleOn : {}) }} onClick={() => setShifted((v) => !v)}>
            {shifted ? '✓ Input shifted 1px' : 'Shift input 1px'}
          </button>
        </div>
      </div>

      <div style={s.stage}>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Feature map<span style={s.shape}>{N}×{N}</span></figcaption>
          <svg width={inSize} height={inSize} style={s.svg}>
            <rect x={0.5} y={0.5} width={inSize - 1} height={inSize - 1} rx={10} fill="var(--paper)" stroke="var(--line)" />
            {input.map((row, iy) => row.map((v, ix) => (
              <g key={`${ix}-${iy}`}>
                <rect x={PAD + ix * CELL + 1} y={PAD + iy * CELL + 1} width={CELL - 2} height={CELL - 2} rx={5}
                  fill={heat(v)}
                  stroke={inWindow(ix, iy) ? 'var(--ink)' : 'transparent'} strokeWidth={2} />
                <text x={PAD + ix * CELL + CELL / 2} y={PAD + iy * CELL + CELL / 2 + 4}
                  textAnchor="middle" style={{ ...s.cellText, fill: v / 9 > 0.55 ? '#fff' : 'var(--ink)' }}>{v}</text>
              </g>
            )))}
          </svg>
        </figure>

        <div style={s.arrow}>{K}×{K} window<br />stride {S} →</div>

        <figure style={s.fig}>
          <figcaption style={s.cap}>Pooled<span style={s.shape}>{OUT}×{OUT} — hover a cell</span></figcaption>
          <svg width={outSize} height={outSize} style={s.svg}>
            <rect x={0.5} y={0.5} width={outSize - 1} height={outSize - 1} rx={10} fill="var(--paper)" stroke="var(--line)" />
            {output.map((row, oy) => row.map((v, ox) => {
              const isH = hover !== null && hover[0] === ox && hover[1] === oy;
              const diff = shifted && v !== outputUnshifted[oy][ox];
              return (
                <g key={`${ox}-${oy}`}
                  onMouseEnter={() => setHover([ox, oy])}
                  style={{ cursor: 'crosshair' }}>
                  <rect x={PAD + ox * CELL + 1} y={PAD + oy * CELL + 1} width={CELL - 2} height={CELL - 2} rx={5}
                    fill={heat(typeof v === 'number' ? v : 0)}
                    stroke={isH ? 'var(--ink)' : diff ? '#d65f3f' : 'transparent'} strokeWidth={2}
                    strokeDasharray={diff && !isH ? '4 3' : undefined} />
                  <text x={PAD + ox * CELL + CELL / 2} y={PAD + oy * CELL + CELL / 2 + 4}
                    textAnchor="middle" style={{ ...s.cellText, fill: (typeof v === 'number' ? v : 0) / 9 > 0.55 ? '#fff' : 'var(--ink)' }}>{v}</text>
                </g>
              );
            }))}
          </svg>
        </figure>
      </div>

      <div style={s.statBox}>
        <div style={s.statRow}>
          <span style={s.statLabel}>Spatial size</span>
          <span style={s.statMono}>{N}×{N} → {OUT}×{OUT} (−{Math.round((1 - OUT * OUT / (N * N)) * 100)}% positions)</span>
        </div>
        <div style={s.statRow}>
          <span style={s.statLabel}>Learned parameters</span>
          <span style={s.statMono}>0</span>
        </div>
        {shifted && (
          <div style={s.statRow}>
            <span style={s.statLabel}>Output cells changed by the 1px shift</span>
            <span style={{ ...s.statMono, color: changed <= 3 ? 'var(--live)' : '#b4451f' }}>{changed} / {OUT * OUT}</span>
          </div>
        )}
      </div>

      <div style={s.hint}>
        Pooling summarizes each window into one number: <b>max</b> asks "was the
        feature detected anywhere here?", <b>average</b> asks "how strongly overall?".
        Toggle <b>Shift input</b>: most pooled values survive a 1-pixel translation —
        that's the (partial) invariance pooling buys, and the reason the exact pixel
        position of a whisker doesn't matter by the time a cat verdict is made. Modern
        nets often swap pooling for stride-2 convs (a <i>learned</i> downsampler), but
        a global average pool still ends almost every classifier.
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  root: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '22px 24px 18px', boxShadow: 'var(--shadow)' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18, gap: 16, flexWrap: 'wrap' },
  live: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--live)', whiteSpace: 'nowrap' },
  dot: { width: 7, height: 7, borderRadius: 99, background: 'var(--live)', animation: 'vl-pulse 1.8s infinite' },
  title: { fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, marginTop: 7, letterSpacing: '-.01em' },
  seg: { display: 'inline-flex', gap: 4, background: 'var(--paper-2)', padding: 4, borderRadius: 10 },
  segBtn: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, padding: '7px 13px', borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .14s' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)' },
  toggle: { fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 600, padding: '8px 16px', borderRadius: 99, border: '1px solid var(--line)', background: 'var(--paper)', color: 'var(--ink)', cursor: 'pointer', transition: 'all .15s', whiteSpace: 'nowrap' },
  toggleOn: { background: 'var(--accent)', color: '#fff', borderColor: 'var(--accent)' },

  stage: { display: 'flex', gap: 20, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', padding: '4px 0 8px' },
  fig: { margin: 0, display: 'flex', flexDirection: 'column', gap: 9, alignItems: 'center' },
  cap: { fontSize: 11.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-soft)', display: 'flex', alignItems: 'baseline', gap: 8 },
  shape: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
  svg: { display: 'block' },
  cellText: { fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 600 },
  arrow: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink-faint)', letterSpacing: '.04em', textAlign: 'center', lineHeight: 1.5 },

  statBox: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '11px 14px', display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' },
  statLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  statMono: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
