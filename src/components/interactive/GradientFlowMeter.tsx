/* ============================================================
   GradientFlowMeter — how gradients survive (or die through)
   depth. A real randomly-initialized MLP runs forward on a small
   batch and backpropagates; the mean |gradient| per layer plots
   on a log scale, sigmoid vs tanh vs ReLU, with adjustable depth.
   SVG, no external assets. React island.
   ============================================================ */
import { useMemo, useState, type CSSProperties } from 'react';

const WIDTH = 16;     // units per layer
const BATCH = 24;     // probe inputs

type Act = 'sigmoid' | 'tanh' | 'relu';
const ACTS: [Act, string, string][] = [
  ['sigmoid', 'Sigmoid', '#d65f3f'],
  ['tanh', 'tanh', '#b48608'],
  ['relu', 'ReLU', '#2f9e6e'],
];

function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

const sig = (x: number) => 1 / (1 + Math.exp(-x));
const f = (a: Act, x: number) => (a === 'sigmoid' ? sig(x) : a === 'tanh' ? Math.tanh(x) : Math.max(0, x));
const df = (a: Act, x: number) => (a === 'sigmoid' ? sig(x) * (1 - sig(x)) : a === 'tanh' ? 1 - Math.tanh(x) ** 2 : x > 0 ? 1 : 0);

/* mean |∂L/∂h| per layer for a depth-L net with Xavier init.
   Loss = MSE against random targets; weights identical across
   activations (same seed) so only the nonlinearity differs. */
function gradientProfile(act: Act, depth: number, seed: number): number[] {
  const rnd = rand(seed);
  // weights: depth layers of WIDTH×WIDTH, Xavier-uniform
  const lim = Math.sqrt(6 / (WIDTH + WIDTH));
  const Ws: number[][][] = Array.from({ length: depth }, () =>
    Array.from({ length: WIDTH }, () => Array.from({ length: WIDTH }, () => (rnd() * 2 - 1) * lim)));
  const meanAbs = new Array(depth + 1).fill(0);
  const rndB = rand(seed + 999);
  for (let b = 0; b < BATCH; b++) {
    // forward
    const hs: number[][] = [Array.from({ length: WIDTH }, () => rndB() * 2 - 1)];
    const zs: number[][] = [];
    for (let l = 0; l < depth; l++) {
      const z = Ws[l].map((row) => row.reduce((acc, w, i) => acc + w * hs[l][i], 0));
      zs.push(z);
      hs.push(z.map((v) => f(act, v)));
    }
    // backward from MSE vs random target
    let delta = hs[depth].map((h) => h - (rndB() * 2 - 1));
    for (let l = depth - 1; l >= 0; l--) {
      // through the activation
      delta = delta.map((d, j) => d * df(act, zs[l][j]));
      meanAbs[l + 1] += delta.reduce((acc, d) => acc + Math.abs(d), 0) / WIDTH;
      // through the weights
      const nd = new Array(WIDTH).fill(0);
      for (let i = 0; i < WIDTH; i++)
        for (let j = 0; j < WIDTH; j++) nd[i] += Ws[l][j][i] * delta[j];
      delta = nd;
    }
    meanAbs[0] += delta.reduce((acc, d) => acc + Math.abs(d), 0) / WIDTH;
  }
  return meanAbs.map((v) => v / BATCH);
}

const PW = 560, PH = 230;
const LOG_MIN = -8, LOG_MAX = 1; // 10^x plot range

export default function GradientFlowMeter() {
  const [depth, setDepth] = useState(12);
  const [shown, setShown] = useState<Record<Act, boolean>>({ sigmoid: true, tanh: false, relu: true });

  const profiles = useMemo(() => {
    const out: Partial<Record<Act, number[]>> = {};
    for (const [a] of ACTS) out[a] = gradientProfile(a, depth, 1234);
    return out as Record<Act, number[]>;
  }, [depth]);

  const toPx = (layer: number, v: number): [number, number] => {
    const lg = Math.max(LOG_MIN, Math.min(LOG_MAX, Math.log10(Math.max(v, 1e-12))));
    return [
      30 + (layer / depth) * (PW - 50),
      PH - 24 - ((lg - LOG_MIN) / (LOG_MAX - LOG_MIN)) * (PH - 40),
    ];
  };

  const inputGrad = (a: Act) => profiles[a][0];

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Gradient flow through depth</div>
        </div>
        <div style={s.seg}>
          {ACTS.map(([k, l, c]) => (
            <button key={k}
              style={{ ...s.segBtn, ...(shown[k] ? { ...s.segBtnOn, color: c } : {}) }}
              onClick={() => setShown((sh) => ({ ...sh, [k]: !sh[k] }))}>
              {shown[k] ? '✓ ' : ''}{l}
            </button>
          ))}
        </div>
      </div>

      <svg width="100%" viewBox={`0 0 ${PW} ${PH}`} style={{ display: 'block' }}>
        <rect x={0.5} y={0.5} width={PW - 1} height={PH - 1} rx={10} fill="var(--paper)" stroke="var(--line)" />
        {/* log gridlines */}
        {Array.from({ length: LOG_MAX - LOG_MIN + 1 }, (_, i) => LOG_MIN + i).map((lg) => {
          const y = toPx(0, Math.pow(10, lg))[1];
          return (
            <g key={lg}>
              <line x1={28} y1={y} x2={PW - 16} y2={y} stroke="var(--line-soft)" strokeDasharray={lg === 0 ? undefined : '3 5'} />
              <text x={4} y={y + 3} style={s.axLabel}>1e{lg}</text>
            </g>
          );
        })}
        {/* profiles, output layer (right) back to input (left) */}
        {ACTS.filter(([k]) => shown[k]).map(([k, , c]) => {
          const pts = profiles[k].map((v, l) => toPx(l, v));
          return (
            <g key={k}>
              <path d={'M' + pts.map(([x, y]) => `${x},${y}`).join(' L')} fill="none" stroke={c} strokeWidth={2.4} />
              {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.6} fill={c} />)}
            </g>
          );
        })}
        <text x={32} y={PH - 8} style={s.axLabel}>← input layer (gradient arrives here last)</text>
        <text x={PW - 16} y={PH - 8} textAnchor="end" style={s.axLabel}>output layer (loss) →</text>
      </svg>

      <div style={s.controls}>
        <div style={s.sliderWrap}>
          <div style={s.sliderTop}>
            <span style={s.ctrlLabel}>Network depth</span>
            <span style={s.sliderVal}>{depth} layers × {WIDTH} units</span>
          </div>
          <input type="range" min={4} max={24} step={1} value={depth}
            onChange={(e) => setDepth(Number(e.target.value))} style={s.range} />
        </div>
      </div>

      <div style={s.statBox}>
        {ACTS.filter(([k]) => shown[k]).map(([k, l, c]) => (
          <div key={k} style={s.statRow}>
            <span style={{ ...s.statLabel, color: c, fontWeight: 600 }}>{l} — gradient reaching layer 1</span>
            <span style={s.statMono}>{inputGrad(k).toExponential(1)}</span>
          </div>
        ))}
      </div>

      <div style={s.hint}>
        Same weights, same inputs, same loss — only the nonlinearity differs. Each
        sigmoid layer multiplies the gradient by f′ ≤ 0.25, so the signal decays{' '}
        <b>geometrically</b>: by layer 1 of a deep sigmoid net there's nothing left to
        learn from (note the log scale). ReLU's f′ ∈ {'{0, 1}'} passes gradients
        through unshrunk wherever units are active. This picture — not accuracy
        charts — is why ReLU unlocked depth, and why residual connections (chapter on
        architectures) go further by adding a gradient highway that skips f′ entirely.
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
  segBtnOn: { background: 'var(--card)', boxShadow: 'var(--shadow-sm)' },

  axLabel: { fontFamily: 'var(--mono)', fontSize: 9.5, fill: 'var(--ink-faint)' },

  controls: { display: 'flex', gap: 28, flexWrap: 'wrap', margin: '14px 0 12px' },
  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 240 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },

  statBox: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '11px 14px', display: 'flex', flexDirection: 'column', gap: 6 },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  statLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  statMono: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
