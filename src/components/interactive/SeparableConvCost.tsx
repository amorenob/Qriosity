/* ============================================================
   SeparableConvCost — MobileNet's trick, tallied live.
   Compare a standard k×k convolution against depthwise +
   pointwise (separable) on the same tensor: parameter and MAC
   counts update as you drag channels / kernel / resolution.
   Plain divs + bars, no external assets. React island.
   ============================================================ */
import { useMemo, useState, type CSSProperties } from 'react';

function fmt(n: number): string {
  if (n >= 1e9) return (n / 1e9).toFixed(2) + ' B';
  if (n >= 1e6) return (n / 1e6).toFixed(2) + ' M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + ' k';
  return String(Math.round(n));
}

export default function SeparableConvCost() {
  const [cin, setCin] = useState(128);
  const [cout, setCout] = useState(128);
  const [k, setK] = useState(3);
  const [hw, setHw] = useState(56);

  const std = useMemo(() => ({
    params: k * k * cin * cout,
    macs: k * k * cin * cout * hw * hw,
  }), [cin, cout, k, hw]);

  const sep = useMemo(() => ({
    dwParams: k * k * cin,
    pwParams: cin * cout,
    dwMacs: k * k * cin * hw * hw,
    pwMacs: cin * cout * hw * hw,
  }), [cin, cout, k, hw]);

  const sepParams = sep.dwParams + sep.pwParams;
  const sepMacs = sep.dwMacs + sep.pwMacs;
  const ratio = std.macs / sepMacs;
  const theoretical = 1 / (1 / cout + 1 / (k * k));

  const bar = (val: number, max: number, color: string) => (
    <div style={s.barTrack}>
      <div style={{ ...s.bar, width: `${Math.max(1, (val / max) * 100)}%`, background: color }} />
    </div>
  );

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Standard vs depthwise-separable</div>
        </div>
        <span style={s.eq}>k²·C_in·C_out &nbsp;vs&nbsp; k²·C_in + C_in·C_out</span>
      </div>

      <div style={s.controls}>
        {([
          ['Channels in', cin, 16, 512, 16, setCin],
          ['Channels out', cout, 16, 512, 16, setCout],
          ['Kernel k', k, 3, 7, 2, setK],
          ['Resolution H=W', hw, 14, 224, 14, setHw],
        ] as [string, number, number, number, number, (n: number) => void][]).map(([label, val, min, max, step, set]) => (
          <div key={label} style={s.sliderWrap}>
            <div style={s.sliderTop}>
              <span style={s.ctrlLabel}>{label}</span>
              <span style={s.sliderVal}>{val}</span>
            </div>
            <input type="range" min={min} max={max} step={step} value={val}
              onChange={(e) => set(Number(e.target.value))} style={s.range} />
          </div>
        ))}
      </div>

      {/* the two pipelines */}
      <div style={s.pipes}>
        <div style={s.pipe}>
          <div style={s.pipeHead}>Standard convolution</div>
          <div style={s.pipeDesc}>
            every output channel mixes <b>all {cin} input channels</b> across the full {k}×{k} window — space and channels entangled in one big kernel
          </div>
          <div style={s.row}><span style={s.rowLabel}>params</span>{bar(std.params, std.params, '#d65f3f')}<span style={s.rowVal}>{fmt(std.params)}</span></div>
          <div style={s.row}><span style={s.rowLabel}>MACs</span>{bar(std.macs, std.macs, '#d65f3f')}<span style={s.rowVal}>{fmt(std.macs)}</span></div>
        </div>

        <div style={s.pipe}>
          <div style={s.pipeHead}>Depthwise → pointwise</div>
          <div style={s.pipeDesc}>
            step 1: one {k}×{k} filter <b>per channel</b> (space only) · step 2: a 1×1 conv mixes channels (channels only)
          </div>
          <div style={s.row}><span style={s.rowLabel}>params</span>{bar(sepParams, std.params, 'var(--live)')}<span style={s.rowVal}>{fmt(sepParams)}</span></div>
          <div style={s.row}><span style={s.rowLabel}>MACs</span>{bar(sepMacs, std.macs, 'var(--live)')}<span style={s.rowVal}>{fmt(sepMacs)}</span></div>
          <div style={s.split}>
            <span>depthwise: {fmt(sep.dwMacs)} MACs</span>
            <span>pointwise: {fmt(sep.pwMacs)} MACs</span>
          </div>
        </div>
      </div>

      <div style={s.verdict}>
        Separable is <b>{ratio.toFixed(1)}× cheaper</b> here
        <span style={s.verdictSub}> (theory: 1 / (1/C_out + 1/k²) = {theoretical.toFixed(1)}×)</span>
        — note the 1×1 pointwise step now dominates the cost: channel mixing, not spatial filtering, is where the compute lives.
      </div>

      <div style={s.hint}>
        A standard conv does two jobs at once — look around in space, and mix
        channels. MobileNet's bet: do them <b>separately</b>, each at its natural
        cost. With k=3 the saving approaches ~9× when C_out is large, which is the
        difference between a model that runs on a phone and one that doesn't. The
        price is expressiveness per layer; MobileNets compensate with more layers,
        and follow-ups (grouped convs, shuffle ops) tune the same trade.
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

  controls: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 18, marginBottom: 18 },
  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 6 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },

  pipes: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 14 },
  pipe: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 9 },
  pipeHead: { fontSize: 12, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--ink)' },
  pipeDesc: { fontFamily: 'var(--serif)', fontSize: 13.5, lineHeight: 1.5, color: 'var(--ink-soft)', minHeight: 60 },
  row: { display: 'grid', gridTemplateColumns: '52px 1fr 76px', alignItems: 'center', gap: 10 },
  rowLabel: { fontSize: 11.5, fontWeight: 600, color: 'var(--ink-faint)' },
  rowVal: { fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 600, color: 'var(--ink)', textAlign: 'right' },
  barTrack: { height: 13, background: 'var(--paper-2)', borderRadius: 99, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 99, transition: 'width .15s' },
  split: { display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--ink-faint)', borderTop: '1px solid var(--line-soft)', paddingTop: 8 },

  verdict: { marginTop: 14, padding: '12px 15px', borderRadius: 'var(--rad)', background: 'var(--live-wash)', fontFamily: 'var(--serif)', fontSize: 15, lineHeight: 1.55, color: 'var(--ink)' },
  verdictSub: { fontSize: 13, color: 'var(--ink-faint)' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
