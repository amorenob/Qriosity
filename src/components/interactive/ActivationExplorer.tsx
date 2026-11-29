/* ============================================================
   ActivationExplorer — activation functions AND their gradients.
   Pick a function; its curve and derivative plot together, with
   the saturating (|f′| < .05) regions shaded. Hover to probe
   exact values. SVG, no external assets. React island.
   ============================================================ */
import { useMemo, useState, type CSSProperties } from 'react';

const W = 560, H = 260;
const XR = 6;              // x ∈ [−XR, XR]
const YMIN = -1.6, YMAX = 2.2;

type ActKey = 'sigmoid' | 'tanh' | 'relu' | 'leaky' | 'elu' | 'gelu' | 'silu';

const PHI = (x: number) => 0.5 * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x ** 3))); // GELU's tanh approx of Φ
const sig = (x: number) => 1 / (1 + Math.exp(-x));

const ACTS: Record<ActKey, {
  name: string; f: (x: number) => number; df: (x: number) => number;
  range: string; zeroCentered: string; note: string;
}> = {
  sigmoid: {
    name: 'Sigmoid', f: sig, df: (x) => sig(x) * (1 - sig(x)),
    range: '(0, 1)', zeroCentered: 'no',
    note: 'Saturates on both sides — gradient peaks at a measly 0.25 and dies beyond |x| ≈ 4. Banished to output layers.',
  },
  tanh: {
    name: 'tanh', f: Math.tanh, df: (x) => 1 - Math.tanh(x) ** 2,
    range: '(−1, 1)', zeroCentered: 'yes',
    note: 'Zero-centered sigmoid cousin; gradient peaks at 1 but still saturates both sides. The pre-ReLU default.',
  },
  relu: {
    name: 'ReLU', f: (x) => Math.max(0, x), df: (x) => (x > 0 ? 1 : 0),
    range: '[0, ∞)', zeroCentered: 'no',
    note: 'Gradient is exactly 1 or exactly 0 — no shrinking through depth, but negative inputs are stone dead.',
  },
  leaky: {
    name: 'Leaky ReLU', f: (x) => (x > 0 ? x : 0.1 * x), df: (x) => (x > 0 ? 1 : 0.1),
    range: '(−∞, ∞)', zeroCentered: '~',
    note: 'A 0.1 slope keeps dead neurons on life support — the gradient never fully vanishes. (α here: 0.1.)',
  },
  elu: {
    name: 'ELU', f: (x) => (x > 0 ? x : Math.exp(x) - 1), df: (x) => (x > 0 ? 1 : Math.exp(x)),
    range: '(−1, ∞)', zeroCentered: '~',
    note: 'Smooth negative tail saturating at −1; pushes mean activations toward zero, at the cost of an exp().',
  },
  gelu: {
    name: 'GELU', f: (x) => x * PHI(x), df: (x) => PHI(x) + x * Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI),
    range: '≈(−0.17, ∞)', zeroCentered: '~',
    note: 'x weighted by P(X ≤ x) — a smooth, probabilistic ReLU with a dip below zero. Transformers\' default.',
  },
  silu: {
    name: 'SiLU / Swish', f: (x) => x * sig(x), df: (x) => sig(x) + x * sig(x) * (1 - sig(x)),
    range: '≈(−0.28, ∞)', zeroCentered: '~',
    note: 'x·σ(x): self-gated, smooth, non-monotonic near −1.3. Found by architecture search; ships in YOLO & EfficientNet.',
  },
};

const toPx = (x: number, y: number): [number, number] => [
  ((x + XR) / (2 * XR)) * W,
  H - ((y - YMIN) / (YMAX - YMIN)) * H,
];

export default function ActivationExplorer() {
  const [key, setKey] = useState<ActKey>('relu');
  const [hoverX, setHoverX] = useState<number | null>(1.2);
  const a = ACTS[key];

  const { fPath, dPath, satRegions } = useMemo(() => {
    const N = 240;
    const fPts: string[] = [], dPts: string[] = [];
    const sat: [number, number][] = [];
    let satStart: number | null = null;
    for (let i = 0; i <= N; i++) {
      const x = (i / N) * 2 * XR - XR;
      const [fx, fy] = toPx(x, Math.max(YMIN, Math.min(YMAX, a.f(x))));
      const [, dy] = toPx(x, Math.max(YMIN, Math.min(YMAX, a.df(x))));
      fPts.push(`${fx},${fy}`);
      dPts.push(`${fx},${dy}`);
      const isSat = Math.abs(a.df(x)) < 0.05;
      if (isSat && satStart === null) satStart = x;
      if (!isSat && satStart !== null) { sat.push([satStart, x]); satStart = null; }
    }
    if (satStart !== null) sat.push([satStart, XR]);
    return { fPath: 'M' + fPts.join(' L'), dPath: 'M' + dPts.join(' L'), satRegions: sat };
  }, [a]);

  const probe = hoverX === null ? null : { x: hoverX, f: a.f(hoverX), d: a.df(hoverX) };

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Activations &amp; their gradients</div>
        </div>
        <div style={s.seg}>
          {(Object.keys(ACTS) as ActKey[]).map((k) => (
            <button key={k} style={{ ...s.segBtn, ...(key === k ? s.segBtnOn : {}) }} onClick={() => setKey(k)}>
              {ACTS[k].name}
            </button>
          ))}
        </div>
      </div>

      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={s.plot}
        onMouseMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          setHoverX((((e.clientX - r.left) / r.width) * 2 * XR - XR));
        }}
        onMouseLeave={() => setHoverX(1.2)}>
        <rect x={0.5} y={0.5} width={W - 1} height={H - 1} rx={10} fill="var(--paper)" stroke="var(--line)" />
        {/* saturation shading */}
        {satRegions.map(([x0, x1], i) => (
          <rect key={i} x={toPx(x0, 0)[0]} y={1} width={toPx(x1, 0)[0] - toPx(x0, 0)[0]} height={H - 2}
            fill="#d65f3f" opacity={0.07} />
        ))}
        {/* axes + unit gridlines */}
        <line x1={toPx(0, 0)[0]} y1={0} x2={toPx(0, 0)[0]} y2={H} stroke="var(--line-soft)" />
        <line x1={0} y1={toPx(0, 0)[1]} x2={W} y2={toPx(0, 0)[1]} stroke="var(--line-soft)" />
        <line x1={0} y1={toPx(0, 1)[1]} x2={W} y2={toPx(0, 1)[1]} stroke="var(--line-soft)" strokeDasharray="3 5" />
        <text x={6} y={toPx(0, 1)[1] - 4} style={s.axLabel}>y = 1</text>
        {/* curves */}
        <path d={dPath} fill="none" stroke="#d65f3f" strokeWidth={2} strokeDasharray="5 4" />
        <path d={fPath} fill="none" stroke="var(--accent)" strokeWidth={2.6} />
        {/* probe */}
        {probe && (
          <g>
            <line x1={toPx(probe.x, 0)[0]} y1={0} x2={toPx(probe.x, 0)[0]} y2={H} stroke="var(--ink)" opacity={0.25} />
            <circle cx={toPx(probe.x, Math.max(YMIN, Math.min(YMAX, probe.f)))[0]} cy={toPx(probe.x, Math.max(YMIN, Math.min(YMAX, probe.f)))[1]} r={4.5} fill="var(--accent)" />
            <circle cx={toPx(probe.x, Math.max(YMIN, Math.min(YMAX, probe.d)))[0]} cy={toPx(probe.x, Math.max(YMIN, Math.min(YMAX, probe.d)))[1]} r={4.5} fill="#d65f3f" />
          </g>
        )}
      </svg>

      <div style={s.legendRow}>
        <span style={s.legendItem}><span style={{ ...s.swatch, background: 'var(--accent)' }} />f(x)</span>
        <span style={s.legendItem}><span style={{ ...s.swatch, background: '#d65f3f' }} />f′(x) — the gradient that flows</span>
        <span style={s.legendItem}><span style={{ ...s.swatch, background: '#d65f3f', opacity: 0.18 }} />saturated: |f′| &lt; 0.05</span>
        {probe && (
          <span style={s.probeBadge}>
            x = {probe.x.toFixed(2)} · f = {probe.f.toFixed(3)} · f′ = <b>{probe.d.toFixed(3)}</b>
          </span>
        )}
      </div>

      <div style={s.statBox}>
        <div style={s.statRow}><span style={s.statLabel}>Range</span><span style={s.statMono}>{a.range}</span></div>
        <div style={s.statRow}><span style={s.statLabel}>Zero-centered output</span><span style={s.statMono}>{a.zeroCentered}</span></div>
        <div style={s.note}>{a.note}</div>
      </div>

      <div style={s.hint}>
        During backprop every layer <b>multiplies</b> the incoming gradient by f′ at
        its operating point. Hover the shaded zones: that's where f′ ≈ 0, and any
        gradient passing through gets annihilated. Compare sigmoid (max f′ = 0.25 —
        every layer shrinks the signal at least 4×) with ReLU (f′ is 1 or 0, nothing
        in between): that single difference is most of why deep nets became trainable.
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
  seg: { display: 'inline-flex', gap: 3, background: 'var(--paper-2)', padding: 4, borderRadius: 10, alignSelf: 'center', flexWrap: 'wrap' },
  segBtn: { fontFamily: 'var(--sans)', fontSize: 12, fontWeight: 600, padding: '6px 10px', borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .14s', whiteSpace: 'nowrap' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)' },

  plot: { display: 'block', cursor: 'crosshair' },
  axLabel: { fontFamily: 'var(--mono)', fontSize: 9.5, fill: 'var(--ink-faint)' },

  legendRow: { display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', margin: '10px 0 12px', fontSize: 12.5, color: 'var(--ink-soft)' },
  legendItem: { display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 500 },
  swatch: { width: 14, height: 4, borderRadius: 2, display: 'inline-block' },
  probeBadge: { fontFamily: 'var(--mono)', fontSize: 11.5, fontWeight: 600, color: 'var(--accent-ink)', background: 'var(--accent-wash)', padding: '3px 10px', borderRadius: 99, marginLeft: 'auto' },

  statBox: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 7 },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  statLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  statMono: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' },
  note: { fontFamily: 'var(--serif)', fontSize: 14, lineHeight: 1.5, color: 'var(--ink)', paddingTop: 4, borderTop: '1px solid var(--line-soft)', marginTop: 2 },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
