/* ============================================================
   GradientDescent — race two optimizers across a loss surface.
   Pick a 2D surface (bowl, ravine, saddle, multi-minima) and two
   optimizers (SGD, momentum, RMSProp, Adam); click the map to
   set a start point and watch the trajectories descend with a
   shared learning rate. All math is real. Canvas, no external
   assets. React island.
   ============================================================ */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

const SZ = 320;            // canvas px
const RANGE = 2;           // coords in [−RANGE, RANGE]
const MAX_STEPS = 600;

type SurfKey = 'bowl' | 'ravine' | 'saddle' | 'multi';
type OptKey = 'sgd' | 'momentum' | 'rmsprop' | 'adam';

const SURFACES: Record<SurfKey, { name: string; f: (x: number, y: number) => number; g: (x: number, y: number) => [number, number]; start: [number, number] }> = {
  bowl: {
    name: 'Bowl',
    f: (x, y) => x * x + y * y,
    g: (x, y) => [2 * x, 2 * y],
    start: [-1.6, 1.3],
  },
  ravine: {
    name: 'Ravine',
    f: (x, y) => 0.5 * x * x + 12 * y * y,
    g: (x, y) => [x, 24 * y],
    start: [-1.8, 0.9],
  },
  saddle: {
    name: 'Saddle',
    f: (x, y) => x * x - y * y + 0.5 * y * y * y * y,
    g: (x, y) => [2 * x, -2 * y + 2 * y * y * y],
    start: [-1.7, 0.04],
  },
  multi: {
    name: 'Multi-minima',
    f: (x, y) => 0.6 * (x * x + y * y) + 1.1 * Math.sin(2.6 * x) * Math.sin(2.6 * y) + 1.2,
    g: (x, y) => [
      1.2 * x + 1.1 * 2.6 * Math.cos(2.6 * x) * Math.sin(2.6 * y),
      1.2 * y + 1.1 * 2.6 * Math.sin(2.6 * x) * Math.cos(2.6 * y),
    ],
    start: [-1.7, 1.5],
  },
};

const OPTS: Record<OptKey, { name: string; color: string }> = {
  sgd: { name: 'SGD', color: '#d65f3f' },
  momentum: { name: 'Momentum', color: '#b48608' },
  rmsprop: { name: 'RMSProp', color: '#2f7fb8' },
  adam: { name: 'Adam', color: '#2f9e6e' },
};

type OptState = { x: number; y: number; vx: number; vy: number; cx: number; cy: number; mx: number; my: number; t: number; path: [number, number][]; done: string | null };

const newState = (sx: number, sy: number): OptState =>
  ({ x: sx, y: sy, vx: 0, vy: 0, cx: 0, cy: 0, mx: 0, my: 0, t: 0, path: [[sx, sy]], done: null });

function stepOpt(o: OptState, kind: OptKey, g: (x: number, y: number) => [number, number], lr: number) {
  if (o.done) return;
  const [gx, gy] = g(o.x, o.y);
  if (kind === 'sgd') {
    o.x -= lr * gx; o.y -= lr * gy;
  } else if (kind === 'momentum') {
    o.vx = 0.9 * o.vx - lr * gx; o.vy = 0.9 * o.vy - lr * gy;
    o.x += o.vx; o.y += o.vy;
  } else if (kind === 'rmsprop') {
    o.cx = 0.99 * o.cx + 0.01 * gx * gx; o.cy = 0.99 * o.cy + 0.01 * gy * gy;
    o.x -= (lr * gx) / (Math.sqrt(o.cx) + 1e-8); o.y -= (lr * gy) / (Math.sqrt(o.cy) + 1e-8);
  } else {
    o.t += 1;
    o.mx = 0.9 * o.mx + 0.1 * gx; o.my = 0.9 * o.my + 0.1 * gy;
    o.cx = 0.999 * o.cx + 0.001 * gx * gx; o.cy = 0.999 * o.cy + 0.001 * gy * gy;
    const mxh = o.mx / (1 - Math.pow(0.9, o.t)), myh = o.my / (1 - Math.pow(0.9, o.t));
    const cxh = o.cx / (1 - Math.pow(0.999, o.t)), cyh = o.cy / (1 - Math.pow(0.999, o.t));
    o.x -= (lr * mxh) / (Math.sqrt(cxh) + 1e-8); o.y -= (lr * myh) / (Math.sqrt(cyh) + 1e-8);
  }
  o.path.push([o.x, o.y]);
  if (Math.hypot(gx, gy) < 1e-3) o.done = 'converged';
  if (Math.abs(o.x) > 8 || Math.abs(o.y) > 8 || !Number.isFinite(o.x)) o.done = 'diverged';
  if (o.path.length >= MAX_STEPS) o.done = 'max steps';
}

const toPx = (x: number, y: number): [number, number] =>
  [((x + RANGE) / (2 * RANGE)) * SZ, ((RANGE - y) / (2 * RANGE)) * SZ];
const fromPx = (px: number, py: number): [number, number] =>
  [(px / SZ) * 2 * RANGE - RANGE, RANGE - (py / SZ) * 2 * RANGE];

export default function GradientDescent() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heatRef = useRef<HTMLCanvasElement | null>(null);   // offscreen heatmap
  const [surf, setSurf] = useState<SurfKey>('ravine');
  const [optA, setOptA] = useState<OptKey>('sgd');
  const [optB, setOptB] = useState<OptKey>('adam');
  const [lr, setLr] = useState(0.04);
  const [running, setRunning] = useState(false);
  const [, force] = useState(0);

  const S = SURFACES[surf];
  const stateA = useRef<OptState>(newState(...S.start));
  const stateB = useRef<OptState>(newState(...S.start));
  const startRef = useRef<[number, number]>(S.start);

  /* heatmap for the current surface, cached offscreen */
  const heatmap = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const cv = document.createElement('canvas');
    cv.width = SZ; cv.height = SZ;
    const ctx = cv.getContext('2d');
    if (!ctx) return null;
    let mn = Infinity, mx = -Infinity;
    const vals = new Float64Array(SZ * SZ);
    for (let py = 0; py < SZ; py++)
      for (let px = 0; px < SZ; px++) {
        const [x, y] = fromPx(px + 0.5, py + 0.5);
        const v = S.f(x, y);
        vals[py * SZ + px] = v;
        if (v < mn) mn = v; if (v > mx) mx = v;
      }
    const img = ctx.createImageData(SZ, SZ);
    for (let i = 0; i < vals.length; i++) {
      const t = Math.pow((vals[i] - mn) / (mx - mn + 1e-12), 0.5);
      // paper → indigo ramp, with faint contour bands
      const band = Math.abs(((vals[i] - mn) / (mx - mn) * 14) % 1 - 0.5) < 0.06 ? 0.88 : 1;
      img.data[i * 4] = Math.round((247 - t * 150) * band);
      img.data[i * 4 + 1] = Math.round((245 - t * 160) * band);
      img.data[i * 4 + 2] = Math.round((240 - t * 90) * band);
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }, [S]);

  const reset = (sx?: number, sy?: number) => {
    const [x0, y0] = sx === undefined ? startRef.current : [sx!, sy!] as [number, number];
    startRef.current = [x0, y0];
    stateA.current = newState(x0, y0);
    stateB.current = newState(x0, y0);
    force((n) => n + 1);
  };

  /* reset when surface changes */
  useEffect(() => { startRef.current = S.start; reset(); setRunning(false); /* eslint-disable-line */ }, [surf]); // eslint-disable-line react-hooks/exhaustive-deps

  /* draw loop */
  const draw = () => {
    const cv = canvasRef.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    if (heatmap) ctx.drawImage(heatmap, 0, 0);
    else { ctx.fillStyle = '#eee'; ctx.fillRect(0, 0, SZ, SZ); }
    for (const [st, kind] of [[stateA.current, optA], [stateB.current, optB]] as [OptState, OptKey][]) {
      ctx.strokeStyle = OPTS[kind].color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      st.path.forEach(([x, y], i) => {
        const [px, py] = toPx(x, y);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      const [hx, hy] = toPx(st.x, st.y);
      ctx.beginPath(); ctx.arc(hx, hy, 5, 0, Math.PI * 2);
      ctx.fillStyle = OPTS[kind].color; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
    }
    // start marker
    const [sx, sy] = toPx(...startRef.current);
    ctx.beginPath(); ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(28,25,23,.7)'; ctx.fill();
  };

  useEffect(() => { draw(); /* eslint-disable-line */ }); // redraw every render

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const tick = () => {
      for (let k = 0; k < 4; k++) {
        stepOpt(stateA.current, optA, S.g, lr);
        stepOpt(stateB.current, optB, S.g, lr);
      }
      force((n) => n + 1);
      if (stateA.current.done && stateB.current.done) { setRunning(false); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, optA, optB, lr, S]);

  const racer = (label: string, kind: OptKey, set: (k: OptKey) => void, st: OptState) => (
    <div style={s.racer}>
      <div style={s.racerHead}>
        <span style={{ ...s.racerDot, background: OPTS[kind].color }} />
        <span style={s.ctrlLabel}>{label}</span>
      </div>
      <div style={s.seg}>
        {(Object.keys(OPTS) as OptKey[]).map((k) => (
          <button key={k} style={{ ...s.segBtn, padding: '5px 9px', ...(kind === k ? { ...s.segBtnOn, color: OPTS[k].color } : {}) }}
            onClick={() => { set(k); reset(); setRunning(false); }}>
            {OPTS[k].name}
          </button>
        ))}
      </div>
      <div style={s.racerStats}>
        <span>loss {S.f(st.x, st.y).toFixed(3)}</span>
        <span>{st.path.length - 1} steps</span>
        <span style={{ color: st.done === 'diverged' ? '#b4451f' : st.done === 'converged' ? 'var(--live)' : 'var(--ink-faint)' }}>
          {st.done ?? 'running…'}
        </span>
      </div>
    </div>
  );

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Optimizer race</div>
        </div>
        <div style={s.seg}>
          {(Object.keys(SURFACES) as SurfKey[]).map((k) => (
            <button key={k} style={{ ...s.segBtn, ...(surf === k ? s.segBtnOn : {}) }}
              onClick={() => { setSurf(k); }}>
              {SURFACES[k].name}
            </button>
          ))}
        </div>
      </div>

      <div style={s.stage}>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Loss surface<span style={s.shape}>click to set the start point</span></figcaption>
          <canvas ref={canvasRef} width={SZ} height={SZ} style={s.canvas}
            onClick={(e) => {
              const r = (e.target as HTMLCanvasElement).getBoundingClientRect();
              const [x, y] = fromPx(((e.clientX - r.left) / r.width) * SZ, ((e.clientY - r.top) / r.height) * SZ);
              reset(x, y); setRunning(false);
            }} />
        </figure>

        <div style={s.side}>
          {racer('Racer A', optA, setOptA, stateA.current)}
          {racer('Racer B', optB, setOptB, stateB.current)}

          <div style={s.sliderWrap}>
            <div style={s.sliderTop}>
              <span style={s.ctrlLabel}>Learning rate (shared)</span>
              <span style={s.sliderVal}>{lr.toFixed(3)}</span>
            </div>
            <input type="range" min={-3} max={-0.5} step={0.02} value={Math.log10(lr)}
              onChange={(e) => { setLr(Math.pow(10, Number(e.target.value))); }} style={s.range} />
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button style={{ ...s.toggle, ...s.cta, flex: 1 }} onClick={() => { if (stateA.current.done && stateB.current.done) reset(); setRunning((r) => !r); }}>
              {running ? '⏸ Pause' : '▶ Race'}
            </button>
            <button style={s.toggle} onClick={() => { reset(); setRunning(false); }}>↺ Reset</button>
          </div>
        </div>
      </div>

      <div style={s.hint}>
        Each surface is a failure mode. The <b>ravine</b> (steep one way, shallow the
        other) makes SGD zigzag — momentum averages the zigzags away, and adaptive
        methods (RMSProp, Adam) rescale each axis by its own gradient history. On the{' '}
        <b>saddle</b>, plain SGD slows to a crawl where the gradient vanishes; Adam's
        normalized step walks through. On <b>multi-minima</b>, try several start
        points: where you land depends on where you began — and momentum sometimes
        rolls straight over a small basin into a better one. Push the learning rate
        up until someone diverges; notice who survives longest.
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
  seg: { display: 'inline-flex', gap: 3, background: 'var(--paper-2)', padding: 4, borderRadius: 10, alignSelf: 'center', flexWrap: 'wrap' },
  segBtn: { fontFamily: 'var(--sans)', fontSize: 12, fontWeight: 600, padding: '6px 11px', borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .14s', whiteSpace: 'nowrap' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)' },
  toggle: { fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 600, padding: '9px 16px', borderRadius: 99, border: '1px solid var(--line)', background: 'var(--paper)', color: 'var(--ink)', cursor: 'pointer', transition: 'all .15s', whiteSpace: 'nowrap' },
  cta: { background: 'var(--live)', color: '#fff', borderColor: 'var(--live)' },

  stage: { display: 'flex', gap: 22, alignItems: 'flex-start', justifyContent: 'center', flexWrap: 'wrap', padding: '4px 0 8px' },
  fig: { margin: 0, display: 'flex', flexDirection: 'column', gap: 9, alignItems: 'center' },
  cap: { fontSize: 11.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-soft)', display: 'flex', alignItems: 'baseline', gap: 8 },
  shape: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
  canvas: { width: SZ, height: SZ, borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block', cursor: 'crosshair' },

  side: { display: 'flex', flexDirection: 'column', gap: 13, minWidth: 260, maxWidth: 330, flex: 1 },
  racer: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 },
  racerHead: { display: 'flex', alignItems: 'center', gap: 8 },
  racerDot: { width: 10, height: 10, borderRadius: 99 },
  racerStats: { display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-soft)', gap: 8, flexWrap: 'wrap' },

  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 6 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
