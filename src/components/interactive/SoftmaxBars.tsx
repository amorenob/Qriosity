/* ============================================================
   SoftmaxBars — logits → probabilities, and what temperature
   does to confidence. Drag four logit sliders and a temperature
   slider; probability bars + entropy update live. SVG-free
   (plain divs), no external assets. React island.
   ============================================================ */
import { useMemo, useState, type CSSProperties } from 'react';

const CLASSES = ['cat', 'dog', 'fox', 'car'];
const COLORS = ['#4f46e5', '#0d9488', '#b45309', '#9d4150'];

export default function SoftmaxBars() {
  const [logits, setLogits] = useState<number[]>([2.0, 1.1, 0.2, -1.2]);
  const [temp, setTemp] = useState(1);

  const probs = useMemo(() => {
    const scaled = logits.map((z) => z / temp);
    const m = Math.max(...scaled);
    const exps = scaled.map((z) => Math.exp(z - m));
    const sum = exps.reduce((a, b) => a + b, 0);
    return exps.map((e) => e / sum);
  }, [logits, temp]);

  const entropy = useMemo(
    () => -probs.reduce((a, p) => a + (p > 1e-12 ? p * Math.log2(p) : 0), 0),
    [probs],
  );
  const maxEntropy = Math.log2(CLASSES.length);
  const top = probs.indexOf(Math.max(...probs));

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Softmax &amp; temperature</div>
        </div>
        <span style={s.eq}>pᵢ = e^(zᵢ/T) / Σ e^(zⱼ/T)</span>
      </div>

      <div style={s.stage}>
        {/* logit sliders */}
        <div style={s.col}>
          <div style={s.colHead}>Logits z (raw network outputs)</div>
          {CLASSES.map((c, i) => (
            <div key={c} style={s.sliderWrap}>
              <div style={s.sliderTop}>
                <span style={{ ...s.clsLabel, color: COLORS[i] }}>{c}</span>
                <span style={s.sliderVal}>{logits[i].toFixed(1)}</span>
              </div>
              <input type="range" min={-4} max={4} step={0.1} value={logits[i]}
                onChange={(e) => setLogits((ls) => ls.map((v, j) => (j === i ? Number(e.target.value) : v)))}
                style={{ ...s.range, accentColor: COLORS[i] }} />
            </div>
          ))}
        </div>

        {/* probability bars */}
        <div style={s.col}>
          <div style={s.colHead}>Probabilities (sum = 1)</div>
          {CLASSES.map((c, i) => (
            <div key={c} style={s.barRow}>
              <span style={{ ...s.clsLabel, color: COLORS[i], width: 32 }}>{c}</span>
              <div style={s.barTrack}>
                <div style={{ ...s.bar, width: `${probs[i] * 100}%`, background: COLORS[i], opacity: i === top ? 1 : 0.55 }} />
              </div>
              <span style={s.barVal}>{(probs[i] * 100).toFixed(1)}%</span>
            </div>
          ))}
          <div style={s.entropyBox}>
            <div style={s.statRow}>
              <span style={s.statLabel}>Entropy (uncertainty)</span>
              <span style={s.statMono}>{entropy.toFixed(2)} / {maxEntropy.toFixed(0)} bits</span>
            </div>
            <div style={s.barTrack}>
              <div style={{ ...s.bar, width: `${(entropy / maxEntropy) * 100}%`, background: 'var(--ink-faint)' }} />
            </div>
          </div>
        </div>
      </div>

      <div style={s.controls}>
        <div style={{ ...s.sliderWrap, flex: 1 }}>
          <div style={s.sliderTop}>
            <span style={s.ctrlLabel}>Temperature T</span>
            <span style={s.sliderVal}>{temp.toFixed(2)} {temp < 0.5 ? '· near-argmax' : temp > 3 ? '· near-uniform' : ''}</span>
          </div>
          <input type="range" min={0.1} max={6} step={0.05} value={temp}
            onChange={(e) => setTemp(Number(e.target.value))} style={s.range} />
        </div>
      </div>

      <div style={s.hint}>
        Softmax turns arbitrary scores into a probability distribution — but only{' '}
        <b>differences</b> between logits matter (add 10 to all four and nothing
        changes). Temperature divides the logits before exponentiating: T → 0
        sharpens toward a one-hot argmax; T → ∞ flattens toward uniform. That one
        knob is knowledge distillation's "soft targets", the sampling temperature in
        every generative model, and the calibration dial for overconfident
        classifiers.
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  root: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '22px 24px 18px', boxShadow: 'var(--shadow)' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18, gap: 16, flexWrap: 'wrap' },
  live: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--live)', whiteSpace: 'nowrap' },
  dot: { width: 7, height: 7, borderRadius: 99, background: 'var(--live)', animation: 'vl-pulse 1.8s infinite' },
  title: { fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, marginTop: 7, letterSpacing: '-.01em' },
  eq: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--accent-ink)', background: 'var(--accent-wash)', padding: '6px 12px', borderRadius: 99, alignSelf: 'center' },

  stage: { display: 'flex', gap: 28, flexWrap: 'wrap', padding: '4px 0 8px' },
  col: { flex: 1, minWidth: 250, display: 'flex', flexDirection: 'column', gap: 10 },
  colHead: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)', marginBottom: 2 },

  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 5 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  clsLabel: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 700 },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', cursor: 'pointer' },

  barRow: { display: 'flex', alignItems: 'center', gap: 10 },
  barTrack: { flex: 1, height: 16, background: 'var(--paper-2)', borderRadius: 99, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 99, transition: 'width .12s' },
  barVal: { fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 600, color: 'var(--ink)', width: 52, textAlign: 'right' },

  entropyBox: { marginTop: 8, background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 7 },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  statLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  statMono: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' },

  controls: { display: 'flex', gap: 28, flexWrap: 'wrap', margin: '12px 0 4px' },
  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
