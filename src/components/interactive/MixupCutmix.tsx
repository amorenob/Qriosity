/* ============================================================
   MixupCutmix — soft labels from mixed pixels.
   Two labelled synthetic images are combined either by Mixup
   (per-pixel convex blend) or CutMix (paste a rectangular patch
   of B onto A). The label is mixed by exactly the same amount —
   λ for Mixup, patch-area fraction for CutMix. Canvas + SVG bars.
   React island.
   ============================================================ */
import { useEffect, useRef, useState, type CSSProperties } from 'react';

const SZ = 168;
const A = { name: 'cat', hue: 28 };   // warm
const B = { name: 'dog', hue: 210 };  // cool

function paint(ctx: CanvasRenderingContext2D, hue: number, kind: 'A' | 'B') {
  // a soft radial field + a couple of marks, tinted by hue, so the two
  // sources are visually distinct without external assets.
  const g = ctx.createRadialGradient(SZ / 2, SZ * 0.42, 8, SZ / 2, SZ / 2, SZ * 0.75);
  g.addColorStop(0, `hsl(${hue} 62% 78%)`);
  g.addColorStop(1, `hsl(${hue} 45% 52%)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, SZ, SZ);
  ctx.fillStyle = `hsl(${hue} 55% 32%)`;
  if (kind === 'A') { // pointy ears + eyes -> "cat"
    ctx.beginPath();
    ctx.moveTo(SZ * 0.3, SZ * 0.34); ctx.lineTo(SZ * 0.4, SZ * 0.16); ctx.lineTo(SZ * 0.5, SZ * 0.34);
    ctx.moveTo(SZ * 0.5, SZ * 0.34); ctx.lineTo(SZ * 0.6, SZ * 0.16); ctx.lineTo(SZ * 0.7, SZ * 0.34);
    ctx.fill();
  } else { // floppy ears -> "dog"
    ctx.beginPath(); ctx.ellipse(SZ * 0.28, SZ * 0.42, SZ * 0.09, SZ * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(SZ * 0.72, SZ * 0.42, SZ * 0.09, SZ * 0.18, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(SZ * 0.42, SZ * 0.5, 5, 0, Math.PI * 2); ctx.arc(SZ * 0.58, SZ * 0.5, 5, 0, Math.PI * 2); ctx.fill();
}

export default function MixupCutmix() {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'mixup' | 'cutmix'>('mixup');
  const [t, setT] = useState(0.4); // mixing amount toward B

  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext('2d')!;

    const ca = document.createElement('canvas'); ca.width = ca.height = SZ;
    const cb = document.createElement('canvas'); cb.width = cb.height = SZ;
    paint(ca.getContext('2d')!, A.hue, 'A');
    paint(cb.getContext('2d')!, B.hue, 'B');

    if (mode === 'mixup') {
      ctx.globalAlpha = 1; ctx.drawImage(ca, 0, 0);
      ctx.globalAlpha = t; ctx.drawImage(cb, 0, 0);
      ctx.globalAlpha = 1;
    } else {
      // patch of B with area fraction t, centered randomly-but-stably
      ctx.drawImage(ca, 0, 0);
      const side = Math.sqrt(t) * SZ;
      const px = (SZ - side) * 0.62, py = (SZ - side) * 0.5;
      ctx.drawImage(cb, px, py, side, side, px, py, side, side);
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2;
      ctx.strokeRect(px, py, side, side);
    }
  }, [mode, t]);

  // for cutmix the effective label ratio is exactly the patch area = t
  const lamB = t; // weight on class B
  const lamA = 1 - t;

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Mixup &amp; CutMix</div>
        </div>
        <div style={s.seg}>
          {(['mixup', 'cutmix'] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} style={{ ...s.segBtn, ...(mode === m ? s.segBtnOn : {}) }}>
              {m === 'mixup' ? 'Mixup' : 'CutMix'}
            </button>
          ))}
        </div>
      </div>

      <div style={s.stage}>
        <figure style={s.figSm}>
          <figcaption style={s.cap}>Image A<span style={s.shape}>{A.name}</span></figcaption>
          <canvas ref={miniRef(A.hue, 'A')} width={SZ} height={SZ} style={s.canvasSm} />
        </figure>
        <span style={s.plus}>{mode === 'mixup' ? '⊕' : '▣'}</span>
        <figure style={s.figSm}>
          <figcaption style={s.cap}>Image B<span style={s.shape}>{B.name}</span></figcaption>
          <canvas ref={miniRef(B.hue, 'B')} width={SZ} height={SZ} style={s.canvasSm} />
        </figure>
        <span style={s.arrow}>=</span>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Mixed sample<span style={s.shape}>fed to the net</span></figcaption>
          <canvas ref={ref} width={SZ} height={SZ} style={s.canvas} />
        </figure>
      </div>

      <div style={s.labelBox}>
        <div style={s.labelHead}>Target label (soft)</div>
        <div style={s.bars}>
          <div style={s.barRow}>
            <span style={s.barName}>{A.name}</span>
            <div style={s.track}><div style={{ ...s.fill, width: `${lamA * 100}%`, background: `hsl(${A.hue} 55% 50%)` }} /></div>
            <span style={s.barVal}>{lamA.toFixed(2)}</span>
          </div>
          <div style={s.barRow}>
            <span style={s.barName}>{B.name}</span>
            <div style={s.track}><div style={{ ...s.fill, width: `${lamB * 100}%`, background: `hsl(${B.hue} 55% 50%)` }} /></div>
            <span style={s.barVal}>{lamB.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div style={s.controls}>
        <div style={{ ...s.sliderWrap, flex: 1 }}>
          <div style={s.sliderTop}>
            <span style={s.ctrlLabel}>{mode === 'mixup' ? 'Mixing λ (blend toward B)' : 'Patch area fraction'}</span>
            <span style={s.sliderVal}>{mode === 'mixup' ? `λ = ${t.toFixed(2)}` : `${(t * 100).toFixed(0)}% of pixels`}</span>
          </div>
          <input type="range" min={0} max={1} step={0.02} value={t} onChange={(e) => setT(Number(e.target.value))} style={s.range} />
        </div>
      </div>

      <div style={s.hint}>
        {mode === 'mixup'
          ? <>Mixup blends two images <em>and their labels</em> by the same λ: a pixel-wise convex combination paired with a soft target like <b>0.6 cat / 0.4 dog</b>. The network can no longer answer with a hard one-hot — it must predict calibrated probabilities, which smooths the decision boundary and curbs overconfidence.</>
          : <>CutMix pastes a rectangular patch of B onto A; the label is mixed by exactly the <b>patch's area fraction</b>. Unlike Mixup it keeps locally coherent textures (no ghosting), and it doubles as strong regional dropout — the classic trick behind many detection/classification recipes (and Mosaic in YOLO stitches four images the same way).</>}
        {' '}Either way the lesson is the same: <b>mixed pixels ⇒ mixed (soft) labels</b>, in lock-step.
      </div>
    </div>
  );
}

/* tiny per-source preview canvas, painted on mount via a callback ref */
function miniRef(hue: number, kind: 'A' | 'B') {
  return (c: HTMLCanvasElement | null) => { if (c) paint(c.getContext('2d')!, hue, kind); };
}

const s: Record<string, CSSProperties> = {
  root: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '22px 24px 18px', boxShadow: 'var(--shadow)' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, gap: 16, flexWrap: 'wrap' },
  live: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--live)', whiteSpace: 'nowrap' },
  dot: { width: 7, height: 7, borderRadius: 99, background: 'var(--live)', animation: 'vl-pulse 1.8s infinite' },
  title: { fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, marginTop: 7, letterSpacing: '-.01em' },
  seg: { display: 'inline-flex', gap: 4, background: 'var(--paper-2)', padding: 4, borderRadius: 10, alignSelf: 'center' },
  segBtn: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, padding: '7px 14px', borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .14s' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)' },

  stage: { display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', padding: '4px 0 12px' },
  fig: { margin: 0, display: 'flex', flexDirection: 'column', gap: 9, alignItems: 'center' },
  figSm: { margin: 0, display: 'flex', flexDirection: 'column', gap: 9, alignItems: 'center' },
  cap: { fontSize: 11, fontWeight: 600, letterSpacing: '.07em', textTransform: 'uppercase', color: 'var(--ink-soft)', display: 'flex', alignItems: 'baseline', gap: 7 },
  shape: { fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--ink-faint)', fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
  canvas: { width: SZ, height: SZ, borderRadius: 10, display: 'block', outline: '2px solid var(--accent)' },
  canvasSm: { width: SZ * 0.66, height: SZ * 0.66, borderRadius: 8, display: 'block', outline: '1px solid var(--line)' },
  plus: { fontSize: 20, color: 'var(--ink-faint)', fontWeight: 600 },
  arrow: { fontSize: 22, color: 'var(--ink-faint)' },

  labelBox: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '12px 14px', margin: '2px 0 14px' },
  labelHead: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)', marginBottom: 10 },
  bars: { display: 'flex', flexDirection: 'column', gap: 8 },
  barRow: { display: 'flex', alignItems: 'center', gap: 10 },
  barName: { fontFamily: 'var(--mono)', fontSize: 12, width: 34, color: 'var(--ink)' },
  track: { flex: 1, height: 10, background: 'var(--paper-2)', borderRadius: 99, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 99, transition: 'width .12s' },
  barVal: { fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 600, color: 'var(--ink-soft)', width: 30, textAlign: 'right' },

  controls: { display: 'flex', gap: 28, flexWrap: 'wrap', margin: '2px 0 4px' },
  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 6 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 6 },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
