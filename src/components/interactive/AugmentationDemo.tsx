/* ============================================================
   AugmentationDemo — one photo, infinite variations.
   A procedurally drawn scene runs through a toggleable
   Albumentations-style pipeline (flip · crop · rotate ·
   brightness/contrast/color jitter · blur · noise). Every
   reshuffle resamples the random params, so the network never
   sees the same pixels twice. Canvas, no external assets.
   React island.
   ============================================================ */
import { useEffect, useRef, useState, type CSSProperties } from 'react';

const SZ = 176;

function rand(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

/* a small recognizable landscape so geometric transforms read clearly */
function drawScene(ctx: CanvasRenderingContext2D) {
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, SZ);
  sky.addColorStop(0, '#bcd6ee');
  sky.addColorStop(1, '#e7eef3');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SZ, SZ);
  // sun
  ctx.fillStyle = '#f4c95d';
  ctx.beginPath(); ctx.arc(SZ * 0.78, SZ * 0.24, SZ * 0.1, 0, Math.PI * 2); ctx.fill();
  // far hill
  ctx.fillStyle = '#8fbf8a';
  ctx.beginPath();
  ctx.moveTo(0, SZ * 0.7);
  ctx.quadraticCurveTo(SZ * 0.35, SZ * 0.52, SZ * 0.7, SZ * 0.68);
  ctx.quadraticCurveTo(SZ * 0.88, SZ * 0.76, SZ, SZ * 0.66);
  ctx.lineTo(SZ, SZ); ctx.lineTo(0, SZ); ctx.closePath(); ctx.fill();
  // ground
  ctx.fillStyle = '#6ba368';
  ctx.fillRect(0, SZ * 0.74, SZ, SZ * 0.26);
  // house body
  ctx.fillStyle = '#d98b6f';
  ctx.fillRect(SZ * 0.16, SZ * 0.56, SZ * 0.26, SZ * 0.2);
  // roof
  ctx.fillStyle = '#8a4b3a';
  ctx.beginPath();
  ctx.moveTo(SZ * 0.13, SZ * 0.56);
  ctx.lineTo(SZ * 0.29, SZ * 0.43);
  ctx.lineTo(SZ * 0.45, SZ * 0.56);
  ctx.closePath(); ctx.fill();
  // door
  ctx.fillStyle = '#5a3326';
  ctx.fillRect(SZ * 0.26, SZ * 0.66, SZ * 0.06, SZ * 0.1);
  // tree
  ctx.fillStyle = '#6a4a32';
  ctx.fillRect(SZ * 0.62, SZ * 0.58, SZ * 0.03, SZ * 0.16);
  ctx.fillStyle = '#4f8f4a';
  ctx.beginPath(); ctx.arc(SZ * 0.635, SZ * 0.55, SZ * 0.08, 0, Math.PI * 2); ctx.fill();
}

type Aug = 'flip' | 'crop' | 'rotate' | 'color' | 'blur' | 'noise';
const AUGS: [Aug, string][] = [
  ['flip', 'H-flip'], ['crop', 'Crop + resize'], ['rotate', 'Rotate'],
  ['color', 'Bright / contrast / color'], ['blur', 'Blur'], ['noise', 'Noise'],
];

/* separable box blur over RGBA in place */
function boxBlur(d: Uint8ClampedArray, w: number, h: number, r: number) {
  if (r < 1) return;
  const tmp = new Uint8ClampedArray(d.length);
  const pass = (src: Uint8ClampedArray, dst: Uint8ClampedArray, horiz: boolean) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let cr = 0, cg = 0, cb = 0, n = 0;
      for (let k = -r; k <= r; k++) {
        const xx = horiz ? Math.min(w - 1, Math.max(0, x + k)) : x;
        const yy = horiz ? y : Math.min(h - 1, Math.max(0, y + k));
        const i = (yy * w + xx) * 4;
        cr += src[i]; cg += src[i + 1]; cb += src[i + 2]; n++;
      }
      const o = (y * w + x) * 4;
      dst[o] = cr / n; dst[o + 1] = cg / n; dst[o + 2] = cb / n; dst[o + 3] = 255;
    }
  };
  pass(d, tmp, true); pass(tmp, d, false);
}

export default function AugmentationDemo() {
  const baseRef = useRef<HTMLCanvasElement | null>(null);
  const outRef = useRef<HTMLCanvasElement | null>(null);
  const [on, setOn] = useState<Record<Aug, boolean>>({ flip: true, crop: true, rotate: true, color: true, blur: false, noise: true });
  const [seed, setSeed] = useState(3);
  const [count, setCount] = useState(1);

  // draw the pristine base once
  useEffect(() => {
    const c = baseRef.current; if (!c) return;
    const ctx = c.getContext('2d')!; drawScene(ctx);
  }, []);

  // re-render the augmented view
  useEffect(() => {
    const base = baseRef.current, out = outRef.current;
    if (!base || !out) return;
    const ctx = out.getContext('2d')!;
    const rnd = rand(seed * 2654435761);

    // geometric params
    const flip = on.flip && rnd() < 0.6;
    const angle = on.rotate ? (rnd() * 2 - 1) * 0.32 : 0;
    const zoom = on.crop ? 1 + rnd() * 0.5 : 1;
    const dx = on.crop ? (rnd() * 2 - 1) * SZ * 0.12 : 0;
    const dy = on.crop ? (rnd() * 2 - 1) * SZ * 0.12 : 0;

    ctx.save();
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, SZ, SZ);
    ctx.translate(SZ / 2, SZ / 2);
    ctx.rotate(angle);
    ctx.scale(flip ? -zoom : zoom, zoom);
    ctx.translate(-SZ / 2 + dx, -SZ / 2 + dy);
    ctx.drawImage(base, 0, 0);
    ctx.restore();

    // photometric + noise + blur on pixels
    const img = ctx.getImageData(0, 0, SZ, SZ);
    const d = img.data;
    if (on.color) {
      const bright = (rnd() * 2 - 1) * 38;
      const contrast = 0.78 + rnd() * 0.5;
      const cr = 0.85 + rnd() * 0.3, cg = 0.85 + rnd() * 0.3, cb = 0.85 + rnd() * 0.3;
      for (let i = 0; i < d.length; i += 4) {
        d[i] = (d[i] - 128) * contrast + 128 + bright;
        d[i + 1] = (d[i + 1] - 128) * contrast + 128 + bright;
        d[i + 2] = (d[i + 2] - 128) * contrast + 128 + bright;
        d[i] *= cr; d[i + 1] *= cg; d[i + 2] *= cb;
      }
    }
    if (on.noise) {
      const sig = 26;
      for (let i = 0; i < d.length; i += 4) {
        const n = (rnd() + rnd() + rnd() - 1.5) * sig;
        d[i] += n; d[i + 1] += n; d[i + 2] += n;
      }
    }
    if (on.blur) boxBlur(d, SZ, SZ, 2);
    ctx.putImageData(img, 0, 0);
  }, [on, seed]);

  const anyOn = (Object.values(on) as boolean[]).some(Boolean);

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>One photo, endless variations</div>
        </div>
        <button style={s.cta} onClick={() => { setSeed((x) => x + 1); setCount((c) => c + 1); }}>
          ⟳ Resample
        </button>
      </div>

      <div style={s.stage}>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Original<span style={s.shape}>label: “house”</span></figcaption>
          <canvas ref={baseRef} width={SZ} height={SZ} style={s.canvas} />
        </figure>
        <span style={s.arrow}>→</span>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Augmented<span style={s.shape}>same label</span></figcaption>
          <canvas ref={outRef} width={SZ} height={SZ} style={{ ...s.canvas, outline: anyOn ? '2px solid var(--accent)' : '2px solid var(--line)' }} />
        </figure>
      </div>

      <div style={s.augRow}>
        {AUGS.map(([k, label]) => (
          <button key={k} onClick={() => setOn((o) => ({ ...o, [k]: !o[k] }))}
            style={{ ...s.chip, ...(on[k] ? s.chipOn : {}) }}>
            <span style={{ ...s.chipDot, background: on[k] ? 'var(--accent)' : 'var(--line)' }} />{label}
          </button>
        ))}
      </div>

      <div style={s.statBox}>
        <div style={s.statRow}>
          <span style={s.statLabel}>Transforms active</span>
          <span style={s.statMono}>{(Object.values(on) as boolean[]).filter(Boolean).length} / 6</span>
        </div>
        <div style={s.statRow}>
          <span style={s.statLabel}>Distinct views drawn from this one image</span>
          <span style={s.statMono}>{count}{count > 4 ? ' … and counting' : ''}</span>
        </div>
      </div>

      <div style={s.hint}>
        The label never changes — it's still a house — but every <b>Resample</b> feeds
        the network a different arrangement of pixels. That's the whole trick of data
        augmentation: synthesize fresh, label-preserving examples on the fly so a finite
        dataset behaves like a much larger one, and the model is forced to learn the{' '}
        <b>invariances</b> (to position, scale, lighting, sensor noise) you encode here
        rather than memorizing the exact training crops. Geometric transforms (flip,
        crop, rotate) teach spatial invariance; photometric ones (brightness, contrast,
        color, blur, noise) teach robustness to capture conditions.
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
  cta: { fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 600, padding: '8px 16px', borderRadius: 99, border: '1px solid var(--live)', background: 'var(--live)', color: '#fff', cursor: 'pointer', transition: 'all .15s', whiteSpace: 'nowrap', alignSelf: 'center' },

  stage: { display: 'flex', gap: 14, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', padding: '4px 0 12px' },
  fig: { margin: 0, display: 'flex', flexDirection: 'column', gap: 9, alignItems: 'center' },
  cap: { fontSize: 11.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-soft)', display: 'flex', alignItems: 'baseline', gap: 8 },
  shape: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
  canvas: { width: SZ, height: SZ, borderRadius: 10, display: 'block', imageRendering: 'auto' },
  arrow: { fontSize: 22, color: 'var(--ink-faint)' },

  augRow: { display: 'flex', flexWrap: 'wrap', gap: 8, margin: '4px 0 14px' },
  chip: { display: 'inline-flex', alignItems: 'center', gap: 7, fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, padding: '7px 13px', borderRadius: 99, border: '1px solid var(--line)', background: 'var(--paper-2)', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .14s' },
  chipOn: { background: 'var(--card)', color: 'var(--ink)', borderColor: 'var(--accent)', boxShadow: 'var(--shadow-sm)' },
  chipDot: { width: 8, height: 8, borderRadius: 99, display: 'inline-block' },

  statBox: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '11px 14px', display: 'flex', flexDirection: 'column', gap: 6 },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  statLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  statMono: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
