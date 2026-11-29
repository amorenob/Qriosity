/* ============================================================
   FcVsConv — why convolutions beat fully-connected layers on
   images. Hover an output cell: the FC layer lights up EVERY
   input pixel (each with its own weight), the conv layer only
   its 3×3 neighborhood (with the SAME 9 weights everywhere).
   A resolution slider tallies the parameter counts. SVG, no
   external assets. React island.
   ============================================================ */
import { useMemo, useState, type CSSProperties } from 'react';

const G = 8;          // displayed grid is G×G (a stand-in for the real image)
const CELL = 17;      // px per cell
const PAD = 10;

function fmt(n: number): string {
  if (n >= 1e9) return (n / 1e9).toFixed(1) + ' B';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + ' M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + ' k';
  return String(n);
}

/* deterministic pseudo-random for the shared-kernel color coding */
function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

const KERNEL_COLORS = (() => {
  const rnd = rand(5);
  return Array.from({ length: 9 }, () =>
    `hsl(${Math.floor(rnd() * 360)}, 55%, ${55 + Math.floor(rnd() * 12)}%)`);
})();

function Grid({
  hovered, setHovered, mode,
}: {
  hovered: [number, number] | null;
  setHovered: (h: [number, number] | null) => void;
  mode: 'fc' | 'conv';
}) {
  const size = G * CELL + PAD * 2;
  const gap = 46;
  const totalW = size * 2 + gap;

  const inputHighlight = (ix: number, iy: number): { on: boolean; color?: string } => {
    if (!hovered) return { on: false };
    const [hx, hy] = hovered;
    if (mode === 'fc') return { on: true, color: 'var(--accent)' };
    const dx = ix - hx, dy = iy - hy;
    if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1)
      return { on: true, color: KERNEL_COLORS[(dy + 1) * 3 + (dx + 1)] };
    return { on: false };
  };

  return (
    <svg width="100%" viewBox={`0 0 ${totalW} ${size + 22}`} style={{ display: 'block', maxWidth: totalW }}>
      {/* input grid */}
      <text x={size / 2} y={12} textAnchor="middle" style={gs.label}>input pixels</text>
      <g transform={`translate(0, 22)`}>
        <rect x={0.5} y={0.5} width={size - 1} height={size - 1} rx={9} fill="var(--paper)" stroke="var(--line)" />
        {Array.from({ length: G * G }, (_, k) => {
          const ix = k % G, iy = (k / G) | 0;
          const h = inputHighlight(ix, iy);
          return (
            <rect key={k}
              x={PAD + ix * CELL + 1} y={PAD + iy * CELL + 1}
              width={CELL - 2} height={CELL - 2} rx={3}
              fill={h.on ? h.color! : 'var(--paper-2)'}
              opacity={h.on ? (mode === 'fc' ? 0.55 : 0.9) : 1} />
          );
        })}
      </g>

      {/* connection fan for conv mode */}
      <text x={size + gap / 2} y={size / 2 + 22} textAnchor="middle" style={gs.arrow}>→</text>

      {/* output grid */}
      <text x={size + gap + size / 2} y={12} textAnchor="middle" style={gs.label}>output map — hover a cell</text>
      <g transform={`translate(${size + gap}, 22)`}>
        <rect x={0.5} y={0.5} width={size - 1} height={size - 1} rx={9} fill="var(--paper)" stroke="var(--line)" />
        {Array.from({ length: G * G }, (_, k) => {
          const ox = k % G, oy = (k / G) | 0;
          const isH = hovered && hovered[0] === ox && hovered[1] === oy;
          return (
            <rect key={k}
              x={PAD + ox * CELL + 1} y={PAD + oy * CELL + 1}
              width={CELL - 2} height={CELL - 2} rx={3}
              fill={isH ? 'var(--ink)' : 'var(--paper-2)'}
              onMouseEnter={() => setHovered([ox, oy])}
              onMouseLeave={() => setHovered(null)}
              style={{ cursor: 'crosshair' }} />
          );
        })}
      </g>
    </svg>
  );
}

const gs: Record<string, CSSProperties> = {
  label: { fontFamily: 'var(--mono)', fontSize: 10, fill: 'var(--ink-faint)', letterSpacing: '.08em', textTransform: 'uppercase' as const },
  arrow: { fontFamily: 'var(--sans)', fontSize: 16, fontWeight: 600, fill: 'var(--ink-faint)' },
};

export default function FcVsConv() {
  const [mode, setMode] = useState<'fc' | 'conv'>('conv');
  const [hovered, setHovered] = useState<[number, number] | null>([3, 3]);
  const [res, setRes] = useState(64); // the "real" image resolution the math uses

  const n = res * res;
  const fcParams = n * n + n;           // every output pixel sees every input pixel
  const convParams = 9 + 1;             // one 3×3 kernel + bias, shared everywhere
  const ratio = fcParams / convParams;

  const conns = useMemo(() => {
    if (!hovered) return null;
    return mode === 'fc' ? G * G : 9;
  }, [hovered, mode]);

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Fully-connected vs convolution</div>
        </div>
        <div style={s.seg}>
          {([['fc', 'FC layer'], ['conv', '3×3 conv']] as ['fc' | 'conv', string][]).map(([k, l]) => (
            <button key={k} style={{ ...s.segBtn, ...(mode === k ? s.segBtnOn : {}) }} onClick={() => setMode(k)}>{l}</button>
          ))}
        </div>
      </div>

      <Grid hovered={hovered} setHovered={setHovered} mode={mode} />

      <div style={s.legend}>
        {mode === 'conv' ? (
          <>
            <span>Each color is one of the <b>9 shared weights</b> — the same 9 numbers are reused at every output position:</span>
            <span style={{ display: 'inline-flex', gap: 3, verticalAlign: 'middle' }}>
              {KERNEL_COLORS.map((c, i) => (
                <span key={i} style={{ width: 13, height: 13, borderRadius: 3, background: c, display: 'inline-block' }} />
              ))}
            </span>
          </>
        ) : (
          <span>Every output cell connects to <b>all {G * G} inputs</b>, each with its <b>own private weight</b> — and that's just this one output.</span>
        )}
        {conns !== null && (
          <span style={s.connBadge}>{conns} weights feed the hovered output</span>
        )}
      </div>

      <div style={s.mathBox}>
        <div style={s.sliderWrap}>
          <div style={s.sliderTop}>
            <span style={s.ctrlLabel}>Now scale it: real image resolution</span>
            <span style={s.sliderVal}>{res} × {res} px</span>
          </div>
          <input type="range" min={16} max={512} step={16} value={res}
            onChange={(e) => setRes(Number(e.target.value))} style={s.range} />
        </div>
        <div style={s.barRow}>
          <span style={s.barLabel}>FC ({res}²→{res}²)</span>
          <div style={s.barTrack}>
            <div style={{ ...s.bar, width: '100%', background: '#d65f3f' }} />
          </div>
          <span style={s.barVal}>{fmt(fcParams)} params</span>
        </div>
        <div style={s.barRow}>
          <span style={s.barLabel}>3×3 conv</span>
          <div style={s.barTrack}>
            <div style={{ ...s.bar, width: `${Math.max(0.4, (Math.log10(convParams) / Math.log10(fcParams)) * 100)}%`, background: 'var(--live)' }} />
          </div>
          <span style={s.barVal}>{fmt(convParams)} params</span>
        </div>
        <div style={s.ratio}>
          The conv layer is <b>{fmt(Math.round(ratio))}× smaller</b> — and unlike the FC
          layer, its weights don't care <i>where</i> in the image a pattern appears.
        </div>
      </div>

      <div style={s.hint}>
        A convolution is a fully-connected layer with two constraints bolted on:{' '}
        <b>locality</b> (each output only sees a small window) and{' '}
        <b>weight sharing</b> (every window reuses the same weights). Constraints
        sound like a weakness; on images they're a superpower — they encode the prior
        that a cat detector should work identically in the top-left and bottom-right
        corner, instead of having to learn it separately for every position.
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  root: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '22px 24px 18px', boxShadow: 'var(--shadow)' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, gap: 16, flexWrap: 'wrap' },
  live: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--live)', whiteSpace: 'nowrap' },
  dot: { width: 7, height: 7, borderRadius: 99, background: 'var(--live)', animation: 'vl-pulse 1.8s infinite' },
  title: { fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, marginTop: 7, letterSpacing: '-.01em' },
  seg: { display: 'inline-flex', gap: 4, background: 'var(--paper-2)', padding: 4, borderRadius: 10, alignSelf: 'center' },
  segBtn: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, padding: '7px 13px', borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .14s' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)' },

  legend: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: 12.5, color: 'var(--ink-soft)', margin: '10px 0 16px', lineHeight: 1.5 },
  connBadge: { fontFamily: 'var(--mono)', fontSize: 11.5, fontWeight: 600, color: 'var(--accent-ink)', background: 'var(--accent-wash)', padding: '3px 10px', borderRadius: 99, whiteSpace: 'nowrap' },

  mathBox: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 },
  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 7 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },

  barRow: { display: 'grid', gridTemplateColumns: '110px 1fr 110px', alignItems: 'center', gap: 10 },
  barLabel: { fontSize: 12, fontWeight: 600, color: 'var(--ink-soft)' },
  barTrack: { height: 14, background: 'var(--paper-2)', borderRadius: 99, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 99, transition: 'width .2s' },
  barVal: { fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 600, color: 'var(--ink)', textAlign: 'right' },
  ratio: { fontFamily: 'var(--serif)', fontSize: 14.5, color: 'var(--ink)', lineHeight: 1.5, paddingTop: 2 },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
