/* ============================================================
   DropoutMask — dropout as an ensemble of thinned networks.
   A small MLP diagram where each resample mutes hidden units
   with probability p; edges through dead units fade. Counts the
   live subnetwork and the size of the implicit ensemble. SVG,
   no external assets. React island.
   ============================================================ */
import { useMemo, useState, type CSSProperties } from 'react';

const LAYERS = [4, 8, 8, 3]; // input, hidden, hidden, output
const W = 560, H = 280, RX = 90;

function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

const xOf = (l: number) => RX + (l / (LAYERS.length - 1)) * (W - 2 * RX);
const yOf = (l: number, i: number) => {
  const n = LAYERS[l];
  return 30 + ((i + 0.5) / n) * (H - 60);
};

export default function DropoutMask() {
  const [p, setP] = useState(0.5);
  const [seed, setSeed] = useState(1);
  const [training, setTraining] = useState(true);

  /* mask: true = alive. Only hidden layers are masked. */
  const mask = useMemo(() => {
    const rnd = rand(seed * 7919 + Math.round(p * 100));
    return LAYERS.map((n, l) =>
      Array.from({ length: n }, () => (training && l > 0 && l < LAYERS.length - 1 ? rnd() >= p : true)));
  }, [seed, p, training]);

  const hiddenTotal = LAYERS.slice(1, -1).reduce((a, b) => a + b, 0);
  const alive = mask.slice(1, -1).flat().filter(Boolean).length;
  const ensembleBits = hiddenTotal;

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Dropout</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={s.seg}>
            {([true, false] as const).map((t) => (
              <button key={String(t)} style={{ ...s.segBtn, ...(training === t ? s.segBtnOn : {}) }}
                onClick={() => setTraining(t)}>
                {t ? 'Training' : 'Inference'}
              </button>
            ))}
          </div>
          <button style={{ ...s.toggle, ...s.cta, opacity: training ? 1 : 0.45 }}
            disabled={!training}
            onClick={() => setSeed((x) => x + 1)}>⟳ Resample mask</button>
        </div>
      </div>

      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: 'block' }}>
        <rect x={0.5} y={0.5} width={W - 1} height={H - 1} rx={10} fill="var(--paper)" stroke="var(--line)" />
        {/* edges */}
        {LAYERS.slice(0, -1).map((n, l) =>
          Array.from({ length: n }, (_, i) =>
            Array.from({ length: LAYERS[l + 1] }, (_, j) => {
              const aliveEdge = mask[l][i] && mask[l + 1][j];
              return (
                <line key={`${l}-${i}-${j}`}
                  x1={xOf(l)} y1={yOf(l, i)} x2={xOf(l + 1)} y2={yOf(l + 1, j)}
                  stroke={aliveEdge ? 'var(--ink-faint)' : 'var(--line-soft)'}
                  strokeWidth={aliveEdge ? 1 : 0.6}
                  opacity={aliveEdge ? 0.55 : 0.25} />
              );
            })))}
        {/* nodes */}
        {LAYERS.map((n, l) =>
          Array.from({ length: n }, (_, i) => {
            const aliveNode = mask[l][i];
            const isHidden = l > 0 && l < LAYERS.length - 1;
            return (
              <g key={`${l}-${i}`}>
                <circle cx={xOf(l)} cy={yOf(l, i)} r={11}
                  fill={aliveNode ? (isHidden ? 'var(--accent)' : 'var(--paper-2)') : 'var(--paper-2)'}
                  opacity={aliveNode ? (isHidden ? 0.85 : 1) : 0.55}
                  stroke={aliveNode ? 'var(--line)' : '#d65f3f'}
                  strokeWidth={aliveNode ? 1 : 1.6} />
                {!aliveNode && (
                  <text x={xOf(l)} y={yOf(l, i) + 4} textAnchor="middle" style={s.xMark}>×</text>
                )}
              </g>
            );
          }))}
        {/* layer captions */}
        {['input', 'hidden (masked)', 'hidden (masked)', 'output'].map((t, l) => (
          <text key={t + l} x={xOf(l)} y={H - 8} textAnchor="middle" style={s.axLabel}>{t}</text>
        ))}
        {!training && (
          <text x={W / 2} y={22} textAnchor="middle" style={{ ...s.axLabel, fontSize: 11, fill: 'var(--live)' }}>
            inference: every unit on, activations scaled by (1−p) — the ensemble average, in one pass
          </text>
        )}
      </svg>

      <div style={s.controls}>
        <div style={{ ...s.sliderWrap, flex: 1 }}>
          <div style={s.sliderTop}>
            <span style={s.ctrlLabel}>Drop probability p</span>
            <span style={s.sliderVal}>{p.toFixed(2)}</span>
          </div>
          <input type="range" min={0} max={0.8} step={0.05} value={p}
            onChange={(e) => setP(Number(e.target.value))} style={s.range} />
        </div>
      </div>

      <div style={s.statBox}>
        <div style={s.statRow}>
          <span style={s.statLabel}>Hidden units alive this step</span>
          <span style={s.statMono}>{training ? `${alive} / ${hiddenTotal}` : `${hiddenTotal} / ${hiddenTotal} (all)`}</span>
        </div>
        <div style={s.statRow}>
          <span style={s.statLabel}>Distinct thinned subnetworks being averaged</span>
          <span style={s.statMono}>2^{ensembleBits} = {Math.pow(2, ensembleBits)}</span>
        </div>
      </div>

      <div style={s.hint}>
        Each training step, every hidden unit flips a coin and sits out with
        probability p — hit <b>Resample</b> a few times: a different network trains
        each step, and no unit can rely on a specific partner existing
        (co-adaptation breaks). Over a run you've trained an implicit <b>ensemble of
        2^n thinned networks</b> with shared weights; switch to <b>Inference</b> and
        the whole ensemble is approximated in one pass by keeping everyone and
        scaling down. Classic CNNs used p = 0.5 before their FC heads; modern
        conv backbones mostly replace it with BatchNorm's noise + stochastic depth,
        while transformer heads still keep small dropout.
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
  seg: { display: 'inline-flex', gap: 4, background: 'var(--paper-2)', padding: 4, borderRadius: 10 },
  segBtn: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, padding: '7px 13px', borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .14s' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)' },
  toggle: { fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 600, padding: '8px 16px', borderRadius: 99, border: '1px solid var(--line)', cursor: 'pointer', transition: 'all .15s', whiteSpace: 'nowrap' },
  cta: { background: 'var(--live)', color: '#fff', borderColor: 'var(--live)' },

  xMark: { fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 700, fill: '#d65f3f' },
  axLabel: { fontFamily: 'var(--mono)', fontSize: 9.5, fill: 'var(--ink-faint)' },

  controls: { display: 'flex', gap: 28, flexWrap: 'wrap', margin: '12px 0 12px' },
  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 6 },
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
