/* ============================================================
   AliasingDemo — sample a high-frequency radial chirp pattern
   below / above Nyquist and watch moiré artifacts appear; toggle
   a pre-filter (blur) to anti-alias. Canvas, no external assets.
   React island.
   ============================================================ */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

const SIZE = 300;            // on-screen px of each canvas
const SRC = 600;             // continuous-signal resolution (super-sampled "truth")

/* Continuous signal: a radial chirp — frequency rises toward the edges.
   Returns 0..1 brightness at normalized coords (x,y) in [-1,1].          */
function signal(x: number, y: number): number {
  const r = Math.hypot(x, y);
  // phase grows quadratically with radius -> spatial frequency rises outward
  const phase = 2 * Math.PI * 26 * r * r;
  return 0.5 + 0.5 * Math.cos(phase);
}

export default function AliasingDemo() {
  const truthRef = useRef<HTMLCanvasElement | null>(null);
  const sampRef = useRef<HTMLCanvasElement | null>(null);
  // sampling grid: NxN samples reconstructed (nearest) back up to SIZE
  const [rate, setRate] = useState(40);          // samples per side
  const [prefilter, setPrefilter] = useState(false);

  // the highest frequency present in the chirp (cycles across the half-width)
  const sourceFreq = 52;                          // ~ peak cycles edge-to-center*2
  const nyquist = rate / 2;                       // max representable freq
  const aliased = nyquist < sourceFreq;

  // render the "continuous" reference once
  useEffect(() => {
    const cv = truthRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(SRC, SRC);
    for (let py = 0; py < SRC; py++) {
      for (let px = 0; px < SRC; px++) {
        const x = (px / (SRC - 1)) * 2 - 1;
        const y = (py / (SRC - 1)) * 2 - 1;
        const v = Math.round(signal(x, y) * 255);
        const i = (py * SRC + px) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, []);

  // (re)compute the sampled image whenever rate / prefilter change
  useEffect(() => {
    const cv = sampRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const N = rate;
    const small = ctx.createImageData(N, N);
    // For each sample point, either point-sample the signal (aliasing) or
    // average a neighborhood (box pre-filter ≈ anti-aliasing) before sampling.
    const half = prefilter ? 1 / N : 0;      // averaging radius in normalized units
    const SS = prefilter ? 4 : 1;            // sub-samples per axis for the average
    for (let sy = 0; sy < N; sy++) {
      for (let sx = 0; sx < N; sx++) {
        const cx = (sx + 0.5) / N * 2 - 1;
        const cy = (sy + 0.5) / N * 2 - 1;
        let acc = 0, n = 0;
        for (let jy = 0; jy < SS; jy++) {
          for (let jx = 0; jx < SS; jx++) {
            const ox = SS === 1 ? 0 : (jx / (SS - 1) - 0.5) * 2 * half;
            const oy = SS === 1 ? 0 : (jy / (SS - 1) - 0.5) * 2 * half;
            acc += signal(cx + ox, cy + oy);
            n++;
          }
        }
        const v = Math.round((acc / n) * 255);
        const i = (sy * N + sx) * 4;
        small.data[i] = small.data[i + 1] = small.data[i + 2] = v;
        small.data[i + 3] = 255;
      }
    }
    // draw the NxN samples blown up to SIZE with nearest-neighbor (blocky pixels)
    const tmp = document.createElement('canvas');
    tmp.width = N; tmp.height = N;
    tmp.getContext('2d')?.putImageData(small, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.drawImage(tmp, 0, 0, N, N, 0, 0, SIZE, SIZE);
  }, [rate, prefilter]);

  const verdict = useMemo(() => {
    if (!aliased) return { txt: 'Above Nyquist — pattern faithfully captured.', ok: true };
    if (prefilter) return { txt: 'Under-sampled, but the pre-filter removed the detail it cannot represent — no false rings.', ok: true };
    return { txt: 'Under-sampled — moiré rings appear that are NOT in the original.', ok: false };
  }, [aliased, prefilter]);

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Aliasing &amp; the Nyquist limit</div>
        </div>
        <button
          style={{ ...s.toggle, ...(prefilter ? s.toggleOn : {}) }}
          onClick={() => setPrefilter((p) => !p)}
        >
          {prefilter ? '✓ Pre-filter on' : 'Pre-filter off'}
        </button>
      </div>

      <div style={s.stage}>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Continuous signal<span style={s.shape}>radial chirp</span></figcaption>
          <canvas ref={truthRef} width={SRC} height={SRC} style={s.canvas} />
        </figure>
        <div style={s.arrow}>→ sample →</div>
        <figure style={s.fig}>
          <figcaption style={s.cap}>
            Sampled<span style={s.shape}>{rate}×{rate}</span>
          </figcaption>
          <canvas ref={sampRef} width={SIZE} height={SIZE} style={{ ...s.canvas, imageRendering: 'pixelated' }} />
        </figure>
      </div>

      <div style={s.controls}>
        <div style={s.sliderWrap}>
          <div style={s.sliderTop}>
            <span style={s.ctrlLabel}>Sampling rate</span>
            <span style={s.sliderVal}>{rate} samples / side</span>
          </div>
          <input
            type="range" min={12} max={120} step={1} value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            style={s.range}
          />
        </div>
      </div>

      <div style={s.nyq}>
        <div style={s.nyqRow}>
          <span style={s.nyqLabel}>Signal frequency</span>
          <span style={s.nyqMono}>f<sub>max</sub> ≈ {sourceFreq} cyc</span>
        </div>
        <div style={s.nyqRow}>
          <span style={s.nyqLabel}>Nyquist limit</span>
          <span style={s.nyqMono}>f<sub>s</sub>/2 = {nyquist.toFixed(0)} cyc</span>
        </div>
        <div style={{ ...s.verdict, color: verdict.ok ? 'var(--live)' : '#b4451f', background: verdict.ok ? 'var(--live-wash)' : '#fcebe3' }}>
          {verdict.ok ? '✓ ' : '⚠ '}{verdict.txt}
        </div>
      </div>

      <div style={s.hint}>
        To capture a signal exactly you must sample at <b>more than twice</b> its
        highest frequency (f<sub>s</sub> &gt; 2·f<sub>max</sub>). Below that, high
        frequencies fold down and masquerade as low ones — the moiré rings here, the
        wagon-wheel effect in film. A blur <i>before</i> sampling discards the detail
        you cannot keep, so it can't lie.
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  root: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '22px 24px 18px', boxShadow: 'var(--shadow)' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, gap: 16, flexWrap: 'wrap' },
  live: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--live)', whiteSpace: 'nowrap' },
  dot: { width: 7, height: 7, borderRadius: 99, background: 'var(--live)', animation: 'vl-pulse 1.8s infinite' },
  title: { fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, marginTop: 7, letterSpacing: '-.01em' },
  toggle: { fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 600, padding: '8px 16px', borderRadius: 99, border: '1px solid var(--line)', background: 'var(--paper)', color: 'var(--ink)', cursor: 'pointer', transition: 'all .15s', whiteSpace: 'nowrap' },
  toggleOn: { background: 'var(--accent)', color: '#fff', borderColor: 'var(--accent)' },

  stage: { display: 'flex', gap: 18, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', padding: '4px 0 8px' },
  fig: { margin: 0, display: 'flex', flexDirection: 'column', gap: 9, alignItems: 'center' },
  cap: { fontSize: 11.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-soft)', display: 'flex', alignItems: 'baseline', gap: 8 },
  shape: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
  canvas: { width: SIZE, height: SIZE, borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block', background: '#000' },
  arrow: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink-faint)', letterSpacing: '.04em' },

  controls: { display: 'flex', gap: 28, flexWrap: 'wrap', margin: '14px 0 16px' },
  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 240 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },

  nyq: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '13px 16px', display: 'flex', flexDirection: 'column', gap: 8 },
  nyqRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  nyqLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  nyqMono: { fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 600, color: 'var(--ink)' },
  verdict: { marginTop: 4, padding: '9px 12px', borderRadius: 'var(--rad)', fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 600, lineHeight: 1.45 },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
