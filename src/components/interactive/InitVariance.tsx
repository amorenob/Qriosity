/* ============================================================
   InitVariance — why weight initialization decides whether a
   deep net can train at all. A real forward pass pushes a
   standard-normal input through 14 dense layers; we plot the
   activation std at every layer. Bad scales make it vanish or
   explode before training even begins; Xavier/He hold it ~1.
   Pure-TS forward pass (seeded), SVG plot. React island.
   ============================================================ */
import { useMemo, useState, type CSSProperties } from 'react';

const N = 64;     // layer width
const L = 14;     // depth
const PW = 560, PH = 250;

type Scheme = 'small' | 'xavier' | 'he' | 'large';
type Act = 'tanh' | 'relu';

const SCHEMES: [Scheme, string][] = [
  ['small', 'Too small'], ['xavier', 'Xavier / Glorot'], ['he', 'He / Kaiming'], ['large', 'Too large'],
];

function gaussRand(seed: number) {
  let s = seed >>> 0 || 1;
  const u = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  return () => {
    const a = Math.max(1e-9, u()), b = u();
    return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b);
  };
}

/* variance of W entries per scheme (fan-in = N) */
function varOf(scheme: Scheme): number {
  switch (scheme) {
    case 'small': return 0.2 / N;
    case 'xavier': return 1 / N;
    case 'he': return 2 / N;
    case 'large': return 6 / N;
  }
}

function forward(scheme: Scheme, act: Act): number[] {
  const g = gaussRand(20260616);
  const sd = Math.sqrt(varOf(scheme));
  let x = Array.from({ length: N }, () => g());        // input ~ N(0,1)
  const stds: number[] = [rms(x)];
  for (let l = 0; l < L; l++) {
    const y = new Array(N).fill(0);
    for (let i = 0; i < N; i++) {
      let acc = 0;
      for (let j = 0; j < N; j++) acc += g() * sd * x[j];
      y[i] = act === 'tanh' ? Math.tanh(acc) : Math.max(0, acc);
    }
    x = y;
    stds.push(rms(x));
  }
  return stds;
}

const rms = (v: number[]) => Math.sqrt(v.reduce((a, b) => a + b * b, 0) / v.length);

export default function InitVariance() {
  const [scheme, setScheme] = useState<Scheme>('xavier');
  const [act, setAct] = useState<Act>('tanh');

  const stds = useMemo(() => forward(scheme, act), [scheme, act]);
  const last = stds[stds.length - 1];

  // log scale on y, clamp to a visible window
  const lo = -3, hi = 1.2; // log10 std from 1e-3 to ~16
  const clampLog = (v: number) => Math.max(lo, Math.min(hi, Math.log10(Math.max(1e-6, v))));
  const px = (l: number) => 40 + (l / L) * (PW - 64);
  const py = (v: number) => PH - 30 - ((clampLog(v) - lo) / (hi - lo)) * (PH - 50);

  const path = 'M' + stds.map((v, l) => `${px(l)},${py(v)}`).join(' L');
  const oneY = py(1);
  const bandTop = py(3), bandBot = py(0.3);

  const verdict =
    last < 0.06 ? ['Signal has vanished — deep layers see almost zero, so their gradients will too. The net can\'t learn.', '#b4451f']
      : last > 6 ? ['Activations have exploded — gradients will blow up and training diverges (NaNs).', '#b4451f']
        : last >= 0.3 && last <= 3 ? ['Healthy — variance is preserved across all 14 layers, so gradients flow. This net is trainable.', 'var(--live)']
          : ['Drifting — variance is sliding away from 1; deeper still and it would break.', '#b48608'];

  const tip = (() => {
    if (scheme === 'xavier' && act === 'relu') return 'Xavier assumes a symmetric activation; ReLU zeroes half the signal, so variance still halves each layer → use He for ReLU.';
    if (scheme === 'he' && act === 'tanh') return 'He doubles the variance to compensate for ReLU\'s dropped half; with tanh that\'s slightly too hot → use Xavier for tanh/sigmoid.';
    if (scheme === 'he' && act === 'relu') return 'He init is designed for exactly this: Var(W)=2/n cancels ReLU\'s halving, holding variance at ~1.';
    if (scheme === 'xavier' && act === 'tanh') return 'Xavier init is designed for exactly this: Var(W)=1/n holds variance at ~1 through symmetric activations.';
    return '';
  })();

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Does the signal survive depth?</div>
        </div>
        <div style={s.seg}>
          {(['tanh', 'relu'] as const).map((a) => (
            <button key={a} onClick={() => setAct(a)} style={{ ...s.segBtn, ...(act === a ? s.segBtnOn : {}) }}>
              {a === 'tanh' ? 'tanh' : 'ReLU'}
            </button>
          ))}
        </div>
      </div>

      <svg width="100%" viewBox={`0 0 ${PW} ${PH}`} style={{ display: 'block' }}>
        <rect x={0.5} y={0.5} width={PW - 1} height={PH - 1} rx={10} fill="var(--paper)" stroke="var(--line)" />
        {/* healthy band */}
        <rect x={40} y={bandTop} width={PW - 64} height={bandBot - bandTop} fill="var(--live)" opacity={0.08} />
        {/* std = 1 reference */}
        <line x1={40} y1={oneY} x2={PW - 24} y2={oneY} stroke="var(--live)" strokeWidth={1} strokeDasharray="4 4" opacity={0.6} />
        <text x={PW - 26} y={oneY - 5} textAnchor="end" style={{ ...s.axLabel, fill: 'var(--live)' }}>std = 1 (ideal)</text>
        {/* y gridlines at powers of 10 */}
        {[1, 0.1, 0.01, 10].map((v) => (
          <g key={v}>
            <line x1={40} y1={py(v)} x2={PW - 24} y2={py(v)} stroke="var(--line-soft)" strokeWidth={0.6} />
            <text x={34} y={py(v) + 3} textAnchor="end" style={s.axLabel}>{v}</text>
          </g>
        ))}
        {/* activation std curve */}
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth={2.4} />
        {stds.map((v, l) => (
          <circle key={l} cx={px(l)} cy={py(v)} r={3} fill="var(--accent)" />
        ))}
        {/* x labels */}
        <text x={px(0)} y={PH - 10} textAnchor="middle" style={s.axLabel}>in</text>
        <text x={px(L)} y={PH - 10} textAnchor="middle" style={s.axLabel}>layer {L}</text>
        <text x={PW / 2} y={PH - 10} textAnchor="middle" style={s.axLabel}>depth →</text>
      </svg>

      <div style={s.schemeRow}>
        {SCHEMES.map(([k, label]) => (
          <button key={k} onClick={() => setScheme(k)} style={{ ...s.schemeBtn, ...(scheme === k ? s.schemeBtnOn : {}) }}>
            <span style={s.schemeName}>{label}</span>
            <span style={s.schemeVar}>Var(W) = {k === 'small' ? '0.2/n' : k === 'xavier' ? '1/n' : k === 'he' ? '2/n' : '6/n'}</span>
          </button>
        ))}
      </div>

      <div style={{ ...s.verdict, color: verdict[1] as string, background: 'var(--paper-2)' }}>{verdict[0]}</div>

      <div style={s.statBox}>
        <div style={s.statRow}>
          <span style={s.statLabel}>Activation std after {L} layers</span>
          <span style={s.statMono}>{last < 0.001 ? last.toExponential(1) : last.toFixed(3)}</span>
        </div>
        <div style={s.statRow}>
          <span style={s.statLabel}>Per-layer multiplier (geometric)</span>
          <span style={s.statMono}>×{Math.pow(last / stds[0], 1 / L).toFixed(3)}</span>
        </div>
      </div>

      {tip && <div style={s.matchTip}><span style={s.matchDot} />{tip}</div>}

      <div style={s.hint}>
        Before a single gradient step, the <em>scale</em> of the random weights already
        decides the network's fate. Too small and each layer shrinks the signal a little —
        compounded over depth it vanishes to zero (and so do the gradients). Too large and
        it explodes. <b>Xavier/Glorot</b> (Var = 1/n) and <b>He/Kaiming</b> (Var = 2/n, the
        factor of 2 paying for ReLU's dropped half) are the two scales that keep variance
        ≈ 1 all the way down — which is exactly why training deep nets stopped requiring
        black magic. Try the mismatched pairs (He+tanh, Xavier+ReLU) to see the activation
        and the init fight each other.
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
  segBtn: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, padding: '7px 14px', borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .14s' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)' },

  axLabel: { fontFamily: 'var(--mono)', fontSize: 9.5, fill: 'var(--ink-faint)' },

  schemeRow: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8, margin: '14px 0 12px' },
  schemeBtn: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, fontFamily: 'var(--sans)', padding: '9px 12px', borderRadius: 9, border: '1px solid var(--line)', background: 'var(--paper-2)', cursor: 'pointer', transition: 'all .14s' },
  schemeBtnOn: { background: 'var(--card)', borderColor: 'var(--accent)', boxShadow: 'var(--shadow-sm)' },
  schemeName: { fontSize: 13, fontWeight: 600, color: 'var(--ink)' },
  schemeVar: { fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--ink-faint)' },

  verdict: { fontFamily: 'var(--serif)', fontSize: 14.5, fontWeight: 500, lineHeight: 1.5, padding: '11px 14px', borderRadius: 'var(--rad)', margin: '0 0 12px' },

  statBox: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '11px 14px', display: 'flex', flexDirection: 'column', gap: 6 },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  statLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  statMono: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' },

  matchTip: { display: 'flex', gap: 9, alignItems: 'flex-start', marginTop: 12, padding: '10px 13px', background: 'var(--accent-wash)', borderRadius: 'var(--rad)', fontSize: 12.5, lineHeight: 1.5, color: 'var(--ink-soft)' },
  matchDot: { width: 8, height: 8, borderRadius: 99, background: 'var(--accent)', marginTop: 4, flexShrink: 0 },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
