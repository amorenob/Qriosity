/* ============================================================
   ReceptiveFieldCalc — receptive-field arithmetic, stacked live.
   Build a layer stack from presets (3×3 conv, stride-2 conv,
   2×2 pool, dilated conv); the receptive field of one output
   unit highlights on a 1D input strip, with the r/j table
   computed layer by layer. SVG, no external assets. React island.
   ============================================================ */
import { useMemo, useState, type CSSProperties } from 'react';

type Layer = { name: string; k: number; s: number; d: number };

const PRESETS: Layer[] = [
  { name: 'conv 3×3', k: 3, s: 1, d: 1 },
  { name: 'conv 3×3 /2', k: 3, s: 2, d: 1 },
  { name: 'pool 2×2 /2', k: 2, s: 2, d: 1 },
  { name: 'conv 3×3 d2', k: 3, s: 1, d: 2 },
  { name: 'conv 5×5', k: 5, s: 1, d: 1 },
];

const INPUT_W = 61;     // input strip cells (odd, so there's a center)
const CELL = 9;         // px per input cell
const STRIP_W = INPUT_W * CELL;

/* classic RF recurrence: r ← r + (k−1)·d·j ; j ← j·s */
function rfTable(stack: Layer[]) {
  const rows: { layer: Layer; r: number; j: number }[] = [];
  let r = 1, j = 1;
  for (const layer of stack) {
    r = r + (layer.k - 1) * layer.d * j;
    j = j * layer.s;
    rows.push({ layer, r, j });
  }
  return rows;
}

export default function ReceptiveFieldCalc() {
  const [stack, setStack] = useState<Layer[]>([PRESETS[0], PRESETS[1], PRESETS[0], PRESETS[1], PRESETS[0]]);

  const rows = useMemo(() => rfTable(stack), [stack]);
  const finalR = rows.length ? rows[rows.length - 1].r : 1;
  const finalJ = rows.length ? rows[rows.length - 1].j : 1;
  const downsample = finalJ;

  const center = (INPUT_W - 1) / 2;
  const half = Math.min(center, Math.floor(finalR / 2));

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Receptive-field calculator</div>
        </div>
        <span style={s.eq}>r ← r + (k−1)·d·j&nbsp;&nbsp;·&nbsp;&nbsp;j ← j·s</span>
      </div>

      {/* preset buttons */}
      <div style={s.presetRow}>
        <span style={s.ctrlLabel}>Append layer:</span>
        {PRESETS.map((p) => (
          <button key={p.name} style={s.preset}
            onClick={() => setStack((st) => (st.length < 10 ? [...st, p] : st))}>
            + {p.name}
          </button>
        ))}
        <button style={{ ...s.preset, color: '#b4451f' }}
          onClick={() => setStack((st) => st.slice(0, -1))}>− pop</button>
        <button style={{ ...s.preset, color: 'var(--ink-faint)' }}
          onClick={() => setStack([PRESETS[0]])}>reset</button>
      </div>

      {/* the stack, as a table */}
      <div style={s.table}>
        <div style={{ ...s.tr, ...s.trHead }}>
          <span>#</span><span>layer</span><span>k</span><span>s</span><span>d</span>
          <span style={{ textAlign: 'right' }}>RF</span><span style={{ textAlign: 'right' }}>jump</span>
        </div>
        <div style={{ ...s.tr, color: 'var(--ink-faint)' }}>
          <span>0</span><span>input pixels</span><span>—</span><span>—</span><span>—</span>
          <span style={{ textAlign: 'right' }}>1</span><span style={{ textAlign: 'right' }}>1</span>
        </div>
        {rows.map(({ layer, r, j }, i) => (
          <div key={i} style={s.tr}>
            <span>{i + 1}</span><span style={{ fontWeight: 600 }}>{layer.name}</span>
            <span>{layer.k}</span><span>{layer.s}</span><span>{layer.d}</span>
            <span style={{ textAlign: 'right', fontWeight: 700, color: 'var(--accent-ink)' }}>{r}</span>
            <span style={{ textAlign: 'right' }}>{j}</span>
          </div>
        ))}
      </div>

      {/* input strip with RF highlighted */}
      <div style={s.stripWrap}>
        <div style={s.stripLabel}>
          input row ({INPUT_W} px) — <b style={{ color: 'var(--accent-ink)' }}>shaded: what one output unit can see</b>
          {finalR > INPUT_W && <span style={{ color: '#b4451f' }}> (RF {finalR} px exceeds the strip!)</span>}
        </div>
        <svg width="100%" viewBox={`0 0 ${STRIP_W} ${CELL * 2.4}`} preserveAspectRatio="xMidYMid meet" style={{ display: 'block' }}>
          {Array.from({ length: INPUT_W }, (_, i) => {
            const inRF = Math.abs(i - center) <= half;
            return (
              <rect key={i} x={i * CELL + 0.5} y={CELL * 0.7} width={CELL - 1} height={CELL}
                rx={1.5}
                fill={i === center ? 'var(--ink)' : inRF ? 'var(--accent)' : 'var(--paper-2)'}
                opacity={i === center ? 1 : inRF ? 0.55 : 1} />
            );
          })}
          <text x={center * CELL + CELL / 2} y={CELL * 0.45} textAnchor="middle" style={s.axLabel}>center</text>
        </svg>
      </div>

      <div style={s.statBox}>
        <div style={s.statRow}><span style={s.statLabel}>Receptive field of one output unit</span><span style={{ ...s.statMono, color: 'var(--accent-ink)' }}>{finalR} × {finalR} px</span></div>
        <div style={s.statRow}><span style={s.statLabel}>Total downsampling (output stride)</span><span style={s.statMono}>{downsample}×</span></div>
        <div style={s.statRow}><span style={s.statLabel}>Layers</span><span style={s.statMono}>{stack.length}</span></div>
      </div>

      <div style={s.hint}>
        Stack plain 3×3 convs and the receptive field creeps up by 2 px per layer —
        linear, slow. Add a <b>stride-2</b> layer and every later layer's contribution
        doubles (the jump <i>j</i> compounds); add a <b>dilated</b> conv and you buy
        reach with zero extra parameters. Try building: five 3×3 convs (RF 11) vs
        conv/2 → conv/2 → three 3×3 (RF 35). This arithmetic is why backbones
        downsample early — and remember it's an upper bound: the <i>effective</i> RF
        is Gaussian-ish and much smaller (Luo et al. 2016).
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
  eq: { fontFamily: 'var(--mono)', fontSize: 11.5, fontWeight: 600, color: 'var(--accent-ink)', background: 'var(--accent-wash)', padding: '6px 12px', borderRadius: 99, alignSelf: 'center' },

  presetRow: { display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap', marginBottom: 14 },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  preset: { fontFamily: 'var(--mono)', fontSize: 11.5, fontWeight: 600, padding: '6px 11px', borderRadius: 99, border: '1px solid var(--line)', background: 'var(--paper)', color: 'var(--accent-ink)', cursor: 'pointer', transition: 'all .15s' },

  table: { display: 'flex', flexDirection: 'column', background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '8px 14px', marginBottom: 14 },
  tr: { display: 'grid', gridTemplateColumns: '28px 1fr 36px 36px 36px 64px 56px', gap: 6, fontFamily: 'var(--mono)', fontSize: 12, padding: '5px 0', borderBottom: '1px solid var(--line-soft)', color: 'var(--ink)' },
  trHead: { fontFamily: 'var(--sans)', fontSize: 10, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-faint)', borderBottom: '1px solid var(--line)' },

  stripWrap: { marginBottom: 12 },
  stripLabel: { fontSize: 12, color: 'var(--ink-soft)', marginBottom: 7 },
  axLabel: { fontFamily: 'var(--mono)', fontSize: 7.5, fill: 'var(--ink-faint)' },

  statBox: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '11px 14px', display: 'flex', flexDirection: 'column', gap: 6 },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  statLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  statMono: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
