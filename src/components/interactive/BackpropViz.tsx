/* ============================================================
   BackpropViz — the chain rule, bookkept on a tiny network.
   A 2→2→1 net (tanh hidden, sigmoid output, BCE loss) drawn as
   a computation graph. Toggle between the forward view (values
   flowing right) and the backward view (gradients flowing left,
   colored by sign, sized by magnitude). Nudge the inputs, then
   take real gradient-descent steps and watch the loss fall.
   SVG, no external assets. React island.
   ============================================================ */
import { useMemo, useState, type CSSProperties } from 'react';

const sig = (x: number) => 1 / (1 + Math.exp(-x));

type Weights = { w11: number; w12: number; w21: number; w22: number; b1: number; b2: number; v1: number; v2: number; c: number };
const INIT: Weights = { w11: 0.9, w12: -0.6, w21: -0.4, w22: 0.8, b1: 0.1, b2: -0.2, v1: 1.1, v2: -0.9, c: 0.05 };

function compute(w: Weights, x1: number, x2: number, y: number) {
  // forward
  const z1 = w.w11 * x1 + w.w12 * x2 + w.b1;
  const z2 = w.w21 * x1 + w.w22 * x2 + w.b2;
  const h1 = Math.tanh(z1), h2 = Math.tanh(z2);
  const zo = w.v1 * h1 + w.v2 * h2 + w.c;
  const p = sig(zo);
  const L = -(y * Math.log(p + 1e-9) + (1 - y) * Math.log(1 - p + 1e-9));
  // backward (BCE+sigmoid: dL/dzo = p − y)
  const dzo = p - y;
  const dv1 = dzo * h1, dv2 = dzo * h2, dc = dzo;
  const dh1 = dzo * w.v1, dh2 = dzo * w.v2;
  const dz1 = dh1 * (1 - h1 * h1), dz2 = dh2 * (1 - h2 * h2);
  const dw11 = dz1 * x1, dw12 = dz1 * x2, db1 = dz1;
  const dw21 = dz2 * x1, dw22 = dz2 * x2, db2 = dz2;
  const dx1 = dz1 * w.w11 + dz2 * w.w21;
  const dx2 = dz1 * w.w12 + dz2 * w.w22;
  return { z1, z2, h1, h2, zo, p, L, dzo, dv1, dv2, dc, dh1, dh2, dz1, dz2, dw11, dw12, db1, dw21, dw22, db2, dx1, dx2 };
}

/* node positions */
const POS = {
  x1: [70, 80] as const, x2: [70, 220] as const,
  h1: [290, 80] as const, h2: [290, 220] as const,
  out: [490, 150] as const, loss: [620, 150] as const,
};
const R = 27;

const gcol = (g: number) => (g > 0 ? '#d65f3f' : '#2f7fb8'); // + pushes up loss → warm; − cools
const gw = (g: number) => Math.min(6, 1 + Math.abs(g) * 6);

export default function BackpropViz() {
  const [w, setW] = useState<Weights>(INIT);
  const [x1, setX1] = useState(1.0);
  const [x2, setX2] = useState(-0.5);
  const [y, setY] = useState<0 | 1>(1);
  const [view, setView] = useState<'forward' | 'backward'>('forward');
  const [steps, setSteps] = useState(0);

  const v = useMemo(() => compute(w, x1, x2, y), [w, x1, x2, y]);

  const step = () => {
    const lr = 0.8;
    setW((cw) => {
      const g = compute(cw, x1, x2, y);
      return {
        w11: cw.w11 - lr * g.dw11, w12: cw.w12 - lr * g.dw12, b1: cw.b1 - lr * g.db1,
        w21: cw.w21 - lr * g.dw21, w22: cw.w22 - lr * g.dw22, b2: cw.b2 - lr * g.db2,
        v1: cw.v1 - lr * g.dv1, v2: cw.v2 - lr * g.dv2, c: cw.c - lr * g.dc,
      };
    });
    setSteps((s) => s + 1);
  };

  const reset = () => { setW(INIT); setSteps(0); };

  const fwd = view === 'forward';

  /* edges: [from, to, weightVal, gradVal, label-offset-y] */
  const edges: [readonly [number, number], readonly [number, number], number, number, number][] = [
    [POS.x1, POS.h1, w.w11, v.dw11, -8],
    [POS.x1, POS.h2, w.w21, v.dw21, 18],
    [POS.x2, POS.h1, w.w12, v.dw12, -18],
    [POS.x2, POS.h2, w.w22, v.dw22, 8],
    [POS.h1, POS.out, w.v1, v.dv1, -8],
    [POS.h2, POS.out, w.v2, v.dv2, 8],
    [POS.out, POS.loss, NaN, v.dzo, -8],
  ];

  const node = (pos: readonly [number, number], title: string, valStr: string, gradStr: string, fill: string) => (
    <g>
      <circle cx={pos[0]} cy={pos[1]} r={R} fill={fill} stroke="var(--line)" strokeWidth={1.5} />
      <text x={pos[0]} y={pos[1] - 5} textAnchor="middle" style={s.nodeTitle}>{title}</text>
      <text x={pos[0]} y={pos[1] + 10} textAnchor="middle" style={{ ...s.nodeVal, fill: fwd ? 'var(--ink)' : 'var(--accent-ink)' }}>
        {fwd ? valStr : gradStr}
      </text>
    </g>
  );

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Backprop on a computation graph</div>
        </div>
        <div style={s.seg}>
          {(['forward', 'backward'] as const).map((m) => (
            <button key={m} style={{ ...s.segBtn, ...(view === m ? s.segBtnOn : {}) }} onClick={() => setView(m)}>
              {m === 'forward' ? '→ Forward values' : '← Backward gradients'}
            </button>
          ))}
        </div>
      </div>

      <svg width="100%" viewBox="0 0 700 300" style={{ display: 'block' }}>
        <rect x={0.5} y={0.5} width={699} height={299} rx={10} fill="var(--paper)" stroke="var(--line)" />
        {/* edges */}
        {edges.map(([a, b, wv, gv, off], i) => {
          const midX = (a[0] + b[0]) / 2, midY = (a[1] + b[1]) / 2 + off;
          return (
            <g key={i}>
              <line x1={a[0] + R} y1={a[1]} x2={b[0] - R} y2={b[1]}
                stroke={fwd ? 'var(--ink-faint)' : gcol(gv)}
                strokeWidth={fwd ? 1.6 : gw(gv)}
                markerEnd={undefined}
                opacity={0.85} />
              <rect x={midX - 30} y={midY - 9} width={60} height={16} rx={4} fill="var(--card)" stroke="var(--line-soft)" />
              <text x={midX} y={midY + 3} textAnchor="middle" style={{ ...s.edgeLabel, fill: fwd ? 'var(--ink)' : gcol(gv) }}>
                {fwd
                  ? (Number.isNaN(wv) ? 'BCE' : `w ${wv.toFixed(2)}`)
                  : `∂ ${gv.toFixed(2)}`}
              </text>
            </g>
          );
        })}
        {/* nodes */}
        {node(POS.x1, 'x₁', x1.toFixed(2), v.dx1.toFixed(2), 'var(--paper-2)')}
        {node(POS.x2, 'x₂', x2.toFixed(2), v.dx2.toFixed(2), 'var(--paper-2)')}
        {node(POS.h1, 'h₁ tanh', v.h1.toFixed(2), v.dh1.toFixed(2), '#eef0e9')}
        {node(POS.h2, 'h₂ tanh', v.h2.toFixed(2), v.dh2.toFixed(2), '#eef0e9')}
        {node(POS.out, 'ŷ σ', v.p.toFixed(2), v.dzo.toFixed(2), '#e8eaf6')}
        {node(POS.loss, 'L', v.L.toFixed(3), '1.00', '#fcebe3')}
        {/* flow direction cue */}
        <text x={350} y={285} textAnchor="middle" style={s.flowCue}>
          {fwd ? 'values flow left → right' : 'gradients flow right → left (warm = increases L, cool = decreases L; thickness = magnitude)'}
        </text>
      </svg>

      <div style={s.controls}>
        <div style={s.sliderWrap}>
          <div style={s.sliderTop}><span style={s.ctrlLabel}>Input x₁</span><span style={s.sliderVal}>{x1.toFixed(2)}</span></div>
          <input type="range" min={-2} max={2} step={0.05} value={x1} onChange={(e) => setX1(Number(e.target.value))} style={s.range} />
        </div>
        <div style={s.sliderWrap}>
          <div style={s.sliderTop}><span style={s.ctrlLabel}>Input x₂</span><span style={s.sliderVal}>{x2.toFixed(2)}</span></div>
          <input type="range" min={-2} max={2} step={0.05} value={x2} onChange={(e) => setX2(Number(e.target.value))} style={s.range} />
        </div>
        <div style={s.btnCol}>
          <div style={s.seg}>
            {([0, 1] as const).map((t) => (
              <button key={t} style={{ ...s.segBtn, padding: '5px 12px', ...(y === t ? s.segBtnOn : {}) }} onClick={() => setY(t)}>
                target y={t}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button style={{ ...s.toggle, ...s.cta }} onClick={step}>▼ GD step</button>
            <button style={s.toggle} onClick={reset}>↺ Reset</button>
          </div>
        </div>
      </div>

      <div style={s.statBox}>
        <div style={s.statRow}><span style={s.statLabel}>Prediction ŷ → target y</span><span style={s.statMono}>{v.p.toFixed(3)} → {y}</span></div>
        <div style={s.statRow}><span style={s.statLabel}>Loss (BCE)</span><span style={{ ...s.statMono, color: v.L < 0.1 ? 'var(--live)' : 'var(--ink)' }}>{v.L.toFixed(4)}</span></div>
        <div style={s.statRow}><span style={s.statLabel}>GD steps taken</span><span style={s.statMono}>{steps}</span></div>
      </div>

      <div style={s.hint}>
        Switch to <b>Backward gradients</b>: every number is a chain-rule product of
        the factors to its right — e.g. ∂L/∂w₁₁ = (ŷ−y) · v₁ · (1−h₁²) · x₁, each
        factor read straight off the graph. Click <b>GD step</b> a few times: weights
        move opposite their gradients, the loss falls, and the backward picture fades
        toward zero — converged means <i>nothing left to blame</i>. Flip the target
        and watch every gradient instantly change sign. Autodiff frameworks do exactly
        this bookkeeping, just over graphs with millions of nodes.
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
  segBtn: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, padding: '7px 13px', borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .14s', whiteSpace: 'nowrap' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)' },
  toggle: { fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 600, padding: '8px 16px', borderRadius: 99, border: '1px solid var(--line)', background: 'var(--paper)', color: 'var(--ink)', cursor: 'pointer', transition: 'all .15s', whiteSpace: 'nowrap' },
  cta: { background: 'var(--live)', color: '#fff', borderColor: 'var(--live)' },

  nodeTitle: { fontFamily: 'var(--sans)', fontSize: 10, fontWeight: 700, fill: 'var(--ink-soft)' },
  nodeVal: { fontFamily: 'var(--mono)', fontSize: 11.5, fontWeight: 700 },
  edgeLabel: { fontFamily: 'var(--mono)', fontSize: 10, fontWeight: 700 },
  flowCue: { fontFamily: 'var(--sans)', fontSize: 10.5, fill: 'var(--ink-faint)', fontStyle: 'italic' },

  controls: { display: 'flex', gap: 22, flexWrap: 'wrap', margin: '14px 0 12px', alignItems: 'flex-end' },
  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 6, flex: 1, minWidth: 160 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },
  btnCol: { display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' },

  statBox: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '11px 14px', display: 'flex', flexDirection: 'column', gap: 6 },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  statLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  statMono: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
