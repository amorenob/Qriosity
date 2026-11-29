/* ============================================================
   NormAxes — Batch / Layer / Instance / Group normalization
   differ ONLY in which axes of the (N, C, H, W) tensor they pool
   statistics over. A tensor cartoon (samples × channels, each
   tile an H×W mini-map) highlights exactly which values join the
   clicked tile's mean/variance. SVG, no external assets.
   React island.
   ============================================================ */
import { useMemo, useState, type CSSProperties } from 'react';

const N = 4, C = 6, HW = 3;        // batch, channels, spatial side of each tile
const GROUPS = 2;                   // for GroupNorm: C/GROUPS channels per group
const CELL = 9, TILE = HW * CELL;   // px
const GAPX = 26, GAPY = 10, PADL = 64, PADT = 40;

type Norm = 'batch' | 'layer' | 'instance' | 'group';

const NORMS: Record<Norm, { name: string; axes: string; note: string }> = {
  batch: {
    name: 'BatchNorm', axes: '(N, H, W) — per channel',
    note: 'One μ/σ per channel, pooled across the whole batch and all positions. Powerful — but the statistics depend on who else is in the batch, which breaks at batch size 1–2 and forces the train/eval running-stats split.',
  },
  layer: {
    name: 'LayerNorm', axes: '(C, H, W) — per sample',
    note: 'Each sample normalizes over all its own channels and positions; no cross-sample dependence at all. Batch-size-proof and sequence-friendly — the transformer default.',
  },
  instance: {
    name: 'InstanceNorm', axes: '(H, W) — per sample, per channel',
    note: 'Each feature map normalizes alone, erasing per-image contrast and style statistics — which is exactly why style transfer uses it.',
  },
  group: {
    name: 'GroupNorm', axes: `(C/${GROUPS}, H, W) — per sample, per group`,
    note: `Channels split into ${GROUPS} groups (here ${C / GROUPS} each); each group normalizes within one sample. LayerNorm↔InstanceNorm interpolation — batch-independent, detection/segmentation's small-batch workhorse.`,
  },
};

/* deterministic per-cell shade, for tensor texture */
function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}
const SHADES: number[] = (() => {
  const rnd = rand(11);
  return Array.from({ length: N * C * HW * HW }, () => 0.25 + rnd() * 0.6);
})();

function pooled(norm: Norm, anchor: [number, number], n: number, c: number): boolean {
  const [an, ac] = anchor;
  if (norm === 'batch') return c === ac;
  if (norm === 'layer') return n === an;
  if (norm === 'instance') return n === an && c === ac;
  const gsize = C / GROUPS;
  return n === an && Math.floor(c / gsize) === Math.floor(ac / gsize);
}

export default function NormAxes() {
  const [norm, setNorm] = useState<Norm>('batch');
  const [anchor, setAnchor] = useState<[number, number]>([1, 2]);

  const W = PADL + N * (TILE + GAPX) + 8;
  const H = PADT + C * (TILE + GAPY) + 8;

  const count = useMemo(() => {
    let tiles = 0;
    for (let n = 0; n < N; n++) for (let c = 0; c < C; c++) if (pooled(norm, anchor, n, c)) tiles++;
    return tiles * HW * HW;
  }, [norm, anchor]);

  const gsize = C / GROUPS;

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Which axes does each norm pool?</div>
        </div>
        <div style={s.seg}>
          {(Object.keys(NORMS) as Norm[]).map((k) => (
            <button key={k} style={{ ...s.segBtn, ...(norm === k ? s.segBtnOn : {}) }} onClick={() => setNorm(k)}>
              {NORMS[k].name}
            </button>
          ))}
        </div>
      </div>

      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', maxWidth: W }}>
        {/* axis labels */}
        <text x={PADL + (N * (TILE + GAPX)) / 2} y={14} textAnchor="middle" style={s.axTitle}>N — samples in the batch →</text>
        <text x={14} y={PADT + (C * (TILE + GAPY)) / 2} textAnchor="middle" style={{ ...s.axTitle }} transform={`rotate(-90 14 ${PADT + (C * (TILE + GAPY)) / 2})`}>C — channels →</text>
        {Array.from({ length: N }, (_, n) => (
          <text key={n} x={PADL + n * (TILE + GAPX) + TILE / 2} y={PADT - 8} textAnchor="middle" style={s.axLabel}>n={n}</text>
        ))}
        {Array.from({ length: C }, (_, c) => (
          <text key={c} x={PADL - 10} y={PADT + c * (TILE + GAPY) + TILE / 2 + 3} textAnchor="end" style={s.axLabel}>
            c={c}{norm === 'group' ? (c % gsize === 0 ? ` g${Math.floor(c / gsize)}` : '') : ''}
          </text>
        ))}
        {/* group separators */}
        {norm === 'group' && Array.from({ length: GROUPS - 1 }, (_, g) => (
          <line key={g}
            x1={PADL - 44} y1={PADT + (g + 1) * gsize * (TILE + GAPY) - GAPY / 2}
            x2={W - 6} y2={PADT + (g + 1) * gsize * (TILE + GAPY) - GAPY / 2}
            stroke="var(--ink-faint)" strokeDasharray="4 4" />
        ))}
        {/* tiles */}
        {Array.from({ length: N }, (_, n) =>
          Array.from({ length: C }, (_, c) => {
            const x0 = PADL + n * (TILE + GAPX), y0 = PADT + c * (TILE + GAPY);
            const inPool = pooled(norm, anchor, n, c);
            const isAnchor = anchor[0] === n && anchor[1] === c;
            return (
              <g key={`${n}-${c}`} onClick={() => setAnchor([n, c])} style={{ cursor: 'pointer' }}>
                {Array.from({ length: HW * HW }, (_, k) => {
                  const cx = k % HW, cy = (k / HW) | 0;
                  const shade = SHADES[((n * C + c) * HW * HW) + k];
                  return (
                    <rect key={k}
                      x={x0 + cx * CELL} y={y0 + cy * CELL} width={CELL - 1} height={CELL - 1} rx={1.5}
                      fill={inPool ? `rgba(79, 70, 229, ${shade})` : `rgba(120, 113, 108, ${shade * 0.35})`} />
                  );
                })}
                <rect x={x0 - 1.5} y={y0 - 1.5} width={TILE + 2} height={TILE + 2} rx={3}
                  fill="none"
                  stroke={isAnchor ? 'var(--ink)' : inPool ? 'var(--accent)' : 'var(--line-soft)'}
                  strokeWidth={isAnchor ? 2.5 : 1} />
              </g>
            );
          }))}
      </svg>

      <div style={s.statBox}>
        <div style={s.statRow}>
          <span style={s.statLabel}>Statistics pooled over</span>
          <span style={{ ...s.statMono, color: 'var(--accent-ink)' }}>{NORMS[norm].axes}</span>
        </div>
        <div style={s.statRow}>
          <span style={s.statLabel}>Values feeding the outlined tile's μ, σ</span>
          <span style={s.statMono}>{count} numbers ({count / (HW * HW)} tiles × {HW}×{HW})</span>
        </div>
        <div style={s.statRow}>
          <span style={s.statLabel}>Depends on other samples in the batch?</span>
          <span style={{ ...s.statMono, color: norm === 'batch' ? '#b4451f' : 'var(--live)' }}>{norm === 'batch' ? 'yes — the catch' : 'no'}</span>
        </div>
        <div style={s.note}>{NORMS[norm].note}</div>
      </div>

      <div style={s.hint}>
        Every norm computes the <i>same</i> thing — ŷ = γ·(x−μ)/σ + β, with learned
        per-channel γ and β restoring lost expressiveness. The <b>only</b> difference
        is which slice of the (N, C, H, W) tensor supplies μ and σ. Click around the
        tensor and flip norms: the indigo region is that slice. Once you see the
        picture, the trade-offs are geometry — BatchNorm's region crosses samples
        (strong statistics, batch-size fragility); the other three stay inside one
        sample, in ever-smaller slices.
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

  axTitle: { fontFamily: 'var(--sans)', fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase' as const, fill: 'var(--ink-soft)' },
  axLabel: { fontFamily: 'var(--mono)', fontSize: 9.5, fill: 'var(--ink-faint)' },

  statBox: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 7, marginTop: 10 },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' },
  statLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  statMono: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' },
  note: { fontFamily: 'var(--serif)', fontSize: 14, lineHeight: 1.5, color: 'var(--ink)', paddingTop: 6, borderTop: '1px solid var(--line-soft)', marginTop: 2 },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
