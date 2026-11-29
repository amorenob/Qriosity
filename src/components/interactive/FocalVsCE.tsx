/* ============================================================
   FocalVsCE — focal loss vs cross-entropy, as a curve.
   Plot loss against the predicted probability of the true class;
   slide the focal γ and watch easy examples get down-weighted.
   SVG, no external assets. React island.
   ============================================================ */
import { useMemo, useState, type CSSProperties } from 'react';

const W = 560, H = 250, PADL = 42, PADB = 30, PADT = 12;
const YMAX = 5;

const ce = (p: number) => -Math.log(Math.max(p, 1e-6));
const focal = (p: number, g: number) => Math.pow(1 - p, g) * ce(p);

const toPx = (p: number, loss: number): [number, number] => [
  PADL + p * (W - PADL - 16),
  H - PADB - (Math.min(loss, YMAX) / YMAX) * (H - PADB - PADT),
];

function curve(f: (p: number) => number): string {
  const pts: string[] = [];
  for (let i = 1; i <= 240; i++) {
    const p = i / 241;
    const [x, y] = toPx(p, f(p));
    pts.push(`${x},${y}`);
  }
  return 'M' + pts.join(' L');
}

export default function FocalVsCE() {
  const [gamma, setGamma] = useState(2);
  const [probe, setProbe] = useState(0.9);

  const cePath = useMemo(() => curve(ce), []);
  const focalPath = useMemo(() => curve((p) => focal(p, gamma)), [gamma]);

  const ratio = focal(probe, gamma) / ce(probe);

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Focal loss vs cross-entropy</div>
        </div>
        <span style={s.eq}>FL = −(1−p)^γ · log p</span>
      </div>

      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', cursor: 'crosshair' }}
        onMouseMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const p = ((e.clientX - r.left) / r.width * W - PADL) / (W - PADL - 16);
          setProbe(Math.min(0.99, Math.max(0.02, p)));
        }}>
        <rect x={0.5} y={0.5} width={W - 1} height={H - 1} rx={10} fill="var(--paper)" stroke="var(--line)" />
        {[0, 1, 2, 3, 4, 5].map((v) => (
          <g key={v}>
            <line x1={PADL} y1={toPx(0, v)[1]} x2={W - 16} y2={toPx(0, v)[1]} stroke="var(--line-soft)" strokeDasharray={v === 0 ? undefined : '3 5'} />
            <text x={PADL - 6} y={toPx(0, v)[1] + 3} textAnchor="end" style={s.axLabel}>{v}</text>
          </g>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((p) => (
          <text key={p} x={toPx(p, 0)[0]} y={H - 12} textAnchor="middle" style={s.axLabel}>{p}</text>
        ))}
        <text x={(PADL + W) / 2} y={H - 2} textAnchor="middle" style={s.axLabel}>p = predicted probability of the TRUE class →</text>
        {/* easy-example region */}
        <rect x={toPx(0.6, 0)[0]} y={PADT} width={toPx(1, 0)[0] - toPx(0.6, 0)[0]} height={H - PADB - PADT} fill="var(--live)" opacity={0.06} />
        <text x={toPx(0.8, 0)[0]} y={PADT + 12} textAnchor="middle" style={{ ...s.axLabel, fill: 'var(--live)' }}>already easy</text>
        {/* curves */}
        <path d={cePath} fill="none" stroke="#d65f3f" strokeWidth={2.4} />
        <path d={focalPath} fill="none" stroke="var(--accent)" strokeWidth={2.4} />
        {/* probe */}
        <line x1={toPx(probe, 0)[0]} y1={PADT} x2={toPx(probe, 0)[0]} y2={H - PADB} stroke="var(--ink)" opacity={0.25} />
        <circle cx={toPx(probe, ce(probe))[0]} cy={toPx(probe, ce(probe))[1]} r={4.5} fill="#d65f3f" />
        <circle cx={toPx(probe, focal(probe, gamma))[0]} cy={toPx(probe, focal(probe, gamma))[1]} r={4.5} fill="var(--accent)" />
      </svg>

      <div style={s.legendRow}>
        <span style={s.legendItem}><span style={{ ...s.swatch, background: '#d65f3f' }} />cross-entropy</span>
        <span style={s.legendItem}><span style={{ ...s.swatch, background: 'var(--accent)' }} />focal (γ = {gamma.toFixed(1)})</span>
        <span style={s.probeBadge}>
          at p = {probe.toFixed(2)}: focal = {(ratio * 100).toFixed(ratio < 0.01 ? 2 : 0)}% of CE
        </span>
      </div>

      <div style={s.controls}>
        <div style={{ ...s.sliderWrap, flex: 1 }}>
          <div style={s.sliderTop}>
            <span style={s.ctrlLabel}>Focusing parameter γ</span>
            <span style={s.sliderVal}>{gamma.toFixed(1)}{gamma === 0 ? ' (= plain CE)' : ''}</span>
          </div>
          <input type="range" min={0} max={5} step={0.1} value={gamma}
            onChange={(e) => setGamma(Number(e.target.value))} style={s.range} />
        </div>
      </div>

      <div style={s.hint}>
        Cross-entropy never stops charging: even an example the model already gets
        right (p = 0.9) still pays a visible loss, and a detector sees <i>millions</i>{' '}
        of easy background boxes per image — their summed CE drowns out the few hard
        objects. Focal loss multiplies by (1−p)^γ, an "easiness discount": at γ = 2 a
        p = 0.9 example pays 1% of its CE bill, while a hard p = 0.1 example pays
        almost full price. Training attention shifts to where it's needed — the trick
        that made one-stage detectors (RetinaNet) match two-stage accuracy.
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
  eq: { fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 600, color: 'var(--accent-ink)', background: 'var(--accent-wash)', padding: '6px 12px', borderRadius: 99, alignSelf: 'center' },

  axLabel: { fontFamily: 'var(--mono)', fontSize: 9.5, fill: 'var(--ink-faint)' },

  legendRow: { display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', margin: '10px 0 12px', fontSize: 12.5, color: 'var(--ink-soft)' },
  legendItem: { display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 500 },
  swatch: { width: 14, height: 4, borderRadius: 2, display: 'inline-block' },
  probeBadge: { fontFamily: 'var(--mono)', fontSize: 11.5, fontWeight: 600, color: 'var(--accent-ink)', background: 'var(--accent-wash)', padding: '3px 10px', borderRadius: 99, marginLeft: 'auto' },

  controls: { display: 'flex', gap: 28, flexWrap: 'wrap', margin: '4px 0 4px' },
  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 6 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
