/* ============================================================
   LrSchedulePlot — learning-rate schedules, plotted.
   Pick a schedule and a warmup fraction; the LR curve over
   training renders with annotations on what each phase is for.
   SVG, no external assets. React island.
   ============================================================ */
import { useMemo, useState, type CSSProperties } from 'react';

const W = 560, H = 200, PADL = 40, PADB = 26, PADT = 14;
const T = 200; // training steps to plot

type Sched = 'constant' | 'step' | 'cosine' | 'onecycle';

const SCHEDS: Record<Sched, { name: string; desc: string }> = {
  constant: {
    name: 'Constant',
    desc: 'One LR start to finish. Honest but wasteful: too hot to settle at the end, too cold to move fast at the start. The baseline everything else beats.',
  },
  step: {
    name: 'Step decay',
    desc: 'Drop ×0.1 at fixed milestones (here 50% and 75%) — the classic ResNet recipe. Each drop trades exploration for settling deeper into the current basin; the loss curve falls in matching staircase cliffs.',
  },
  cosine: {
    name: 'Warmup + cosine',
    desc: 'Ramp up linearly (large nets blow up if hit with full LR while weights are random), then glide down a half-cosine to ~zero. Smooth, hyperparameter-light — the modern default.',
  },
  onecycle: {
    name: 'One-cycle',
    desc: 'Ramp to a deliberately too-high peak, then anneal far below the start. The hot middle acts as regularization ("super-convergence"); popular for fast schedules on small budgets.',
  },
};

function lrAt(s: Sched, t: number, warmupFrac: number): number {
  const wT = Math.max(1, Math.round(T * warmupFrac));
  if (s === 'constant') return 1;
  if (s === 'step') return t < T * 0.5 ? 1 : t < T * 0.75 ? 0.1 : 0.01;
  if (s === 'cosine') {
    if (t < wT) return t / wT;
    const p = (t - wT) / (T - wT);
    return 0.5 * (1 + Math.cos(Math.PI * p));
  }
  // one-cycle: linear up to 1 over warmup phase (default 30%), anneal to 0.02
  const up = Math.max(1, Math.round(T * Math.max(0.1, warmupFrac * 3)));
  if (t < up) return 0.1 + 0.9 * (t / up);
  const p = (t - up) / (T - up);
  return 0.02 + (1 - 0.02) * 0.5 * (1 + Math.cos(Math.PI * p));
}

const toPx = (t: number, lr: number): [number, number] => [
  PADL + (t / T) * (W - PADL - 14),
  H - PADB - lr * (H - PADB - PADT),
];

export default function LrSchedulePlot() {
  const [sched, setSched] = useState<Sched>('cosine');
  const [warmup, setWarmup] = useState(0.1);

  const path = useMemo(() => {
    const pts: string[] = [];
    for (let t = 0; t <= T; t++) {
      const [x, y] = toPx(t, lrAt(sched, t, warmup));
      pts.push(`${x},${y}`);
    }
    return 'M' + pts.join(' L');
  }, [sched, warmup]);

  const warmupUsed = sched === 'cosine' || sched === 'onecycle';

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Learning-rate schedules</div>
        </div>
        <div style={s.seg}>
          {(Object.keys(SCHEDS) as Sched[]).map((k) => (
            <button key={k} style={{ ...s.segBtn, ...(sched === k ? s.segBtnOn : {}) }} onClick={() => setSched(k)}>
              {SCHEDS[k].name}
            </button>
          ))}
        </div>
      </div>

      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: 'block' }}>
        <rect x={0.5} y={0.5} width={W - 1} height={H - 1} rx={10} fill="var(--paper)" stroke="var(--line)" />
        {/* axes */}
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <line x1={PADL} y1={toPx(0, v)[1]} x2={W - 14} y2={toPx(0, v)[1]} stroke="var(--line-soft)" strokeDasharray={v === 0 ? undefined : '3 5'} />
            <text x={PADL - 6} y={toPx(0, v)[1] + 3} textAnchor="end" style={s.axLabel}>{v === 1 ? 'η₀' : v === 0.5 ? '½η₀' : '0'}</text>
          </g>
        ))}
        <text x={(PADL + W) / 2} y={H - 8} textAnchor="middle" style={s.axLabel}>training progress →</text>
        {/* warmup shading */}
        {warmupUsed && (
          <rect x={PADL} y={PADT}
            width={(Math.max(1, Math.round(T * (sched === 'onecycle' ? Math.max(0.1, warmup * 3) : warmup))) / T) * (W - PADL - 14)}
            height={H - PADB - PADT} fill="var(--live)" opacity={0.07} />
        )}
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth={2.6} />
      </svg>

      {warmupUsed && (
        <div style={s.controls}>
          <div style={{ ...s.sliderWrap, flex: 1 }}>
            <div style={s.sliderTop}>
              <span style={s.ctrlLabel}>{sched === 'onecycle' ? 'Ramp-up fraction (×3 of slider)' : 'Warmup fraction'}</span>
              <span style={s.sliderVal}>{(warmup * 100).toFixed(0)}%</span>
            </div>
            <input type="range" min={0.02} max={0.3} step={0.01} value={warmup}
              onChange={(e) => setWarmup(Number(e.target.value))} style={s.range} />
          </div>
        </div>
      )}

      <div style={s.note}>{SCHEDS[sched].desc}</div>

      <div style={s.hint}>
        The learning rate is the single most consequential hyperparameter, and
        scheduling it beats tuning a constant: hot early (cover ground, escape bad
        basins), cool late (settle into a sharp minimum without bouncing out).
        Warmup exists because Adam's variance estimates and fresh random weights both
        make the first steps treacherous at full η₀.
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
  segBtn: { fontFamily: 'var(--sans)', fontSize: 12, fontWeight: 600, padding: '6px 11px', borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .14s', whiteSpace: 'nowrap' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)' },

  axLabel: { fontFamily: 'var(--mono)', fontSize: 9.5, fill: 'var(--ink-faint)' },

  controls: { display: 'flex', gap: 28, flexWrap: 'wrap', margin: '12px 0 0' },
  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 6 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },

  note: { fontFamily: 'var(--serif)', fontSize: 14.5, lineHeight: 1.55, color: 'var(--ink)', background: 'var(--accent-wash)', borderRadius: 'var(--rad)', padding: '12px 14px', marginTop: 12 },
  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
