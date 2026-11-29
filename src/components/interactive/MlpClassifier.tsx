/* ============================================================
   MlpClassifier — a TensorFlow-Playground-style 2D classifier.
   A real MLP (2 → hidden layers → 1, trained in-browser with
   full-batch gradient descent on BCE) learns a selectable toy
   dataset; the decision boundary renders live as a probability
   heatmap. Manipulate depth, width, activation and learning
   rate. Canvas + SVG, no external assets. React island.
   ============================================================ */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

const W = 300, H = 300;     // boundary canvas px
const GRID = 75;            // heatmap resolution per axis
const RANGE = 3;            // data coords span [-RANGE, RANGE]

type Dataset = 'blobs' | 'circle' | 'xor' | 'spiral';
type Act = 'tanh' | 'relu';

const DATASETS: [Dataset, string][] = [
  ['blobs', 'Blobs'],
  ['circle', 'Circle'],
  ['xor', 'XOR'],
  ['spiral', 'Spiral'],
];

function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

type Pt = { x: number; y: number; label: 0 | 1 };

function makeData(kind: Dataset): Pt[] {
  const rnd = rand(kind.length * 1000 + 7);
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2);
  const pts: Pt[] = [];
  if (kind === 'blobs') {
    for (let i = 0; i < 50; i++) pts.push({ x: -1.2 + gauss() * 0.8, y: -1.0 + gauss() * 0.8, label: 0 });
    for (let i = 0; i < 50; i++) pts.push({ x: 1.2 + gauss() * 0.8, y: 1.0 + gauss() * 0.8, label: 1 });
  } else if (kind === 'circle') {
    for (let i = 0; i < 50; i++) {
      const a = rnd() * Math.PI * 2, r = rnd() * 0.9;
      pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, label: 1 });
    }
    for (let i = 0; i < 50; i++) {
      const a = rnd() * Math.PI * 2, r = 1.6 + rnd() * 0.8;
      pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, label: 0 });
    }
  } else if (kind === 'xor') {
    for (let i = 0; i < 100; i++) {
      const x = (rnd() * 2 - 1) * 2.4, y = (rnd() * 2 - 1) * 2.4;
      if (Math.abs(x) < 0.25 || Math.abs(y) < 0.25) continue;
      pts.push({ x: x + gauss() * 0.1, y: y + gauss() * 0.1, label: x * y > 0 ? 1 : 0 });
    }
  } else {
    for (let arm = 0; arm < 2; arm++)
      for (let i = 0; i < 50; i++) {
        const t = (i / 50) * 2.4 * Math.PI + arm * Math.PI;
        const r = 0.25 + (i / 50) * 2.2;
        pts.push({ x: Math.cos(t) * r + gauss() * 0.12, y: Math.sin(t) * r + gauss() * 0.12, label: arm as 0 | 1 });
      }
  }
  return pts.map((p) => ({ ...p, x: Math.max(-RANGE, Math.min(RANGE, p.x)), y: Math.max(-RANGE, Math.min(RANGE, p.y)) }));
}

/* ——— the network: plain arrays, full-batch GD on BCE ——— */
type Net = { Ws: number[][][]; bs: number[][] }; // Ws[l][out][in]

function initNet(layers: number, units: number, seed: number): Net {
  const rnd = rand(seed);
  const sizes = [2, ...Array(layers).fill(units), 1];
  const Ws: number[][][] = [], bs: number[][] = [];
  for (let l = 0; l < sizes.length - 1; l++) {
    const fanIn = sizes[l];
    const scale = Math.sqrt(2 / fanIn);
    Ws.push(Array.from({ length: sizes[l + 1] }, () =>
      Array.from({ length: fanIn }, () => (rnd() * 2 - 1) * scale)));
    bs.push(Array.from({ length: sizes[l + 1] }, () => 0));
  }
  return { Ws, bs };
}

const actF = (a: Act, z: number) => (a === 'tanh' ? Math.tanh(z) : Math.max(0, z));
const actG = (a: Act, z: number, h: number) => (a === 'tanh' ? 1 - h * h : z > 0 ? 1 : 0);
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

/* forward pass returning every layer's pre/post activations */
function forward(net: Net, act: Act, x: number, y: number) {
  const zs: number[][] = [], hs: number[][] = [[x, y]];
  const L = net.Ws.length;
  for (let l = 0; l < L; l++) {
    const inp = hs[l];
    const z = net.Ws[l].map((row, j) => row.reduce((acc, w, i) => acc + w * inp[i], net.bs[l][j]));
    zs.push(z);
    hs.push(l === L - 1 ? [sigmoid(z[0])] : z.map((v) => actF(act, v)));
  }
  return { zs, hs, out: hs[L][0] };
}

/* one full-batch GD step; mutates net in place, returns mean loss */
function trainStep(net: Net, act: Act, data: Pt[], lr: number): number {
  const L = net.Ws.length;
  const gW = net.Ws.map((m) => m.map((r) => r.map(() => 0)));
  const gB = net.bs.map((v) => v.map(() => 0));
  let loss = 0;
  for (const p of data) {
    const { zs, hs, out } = forward(net, act, p.x, p.y);
    loss += -(p.label * Math.log(out + 1e-9) + (1 - p.label) * Math.log(1 - out + 1e-9));
    // delta at output (BCE + sigmoid): out − y
    let delta = [out - p.label];
    for (let l = L - 1; l >= 0; l--) {
      const inp = hs[l];
      for (let j = 0; j < delta.length; j++) {
        gB[l][j] += delta[j];
        for (let i = 0; i < inp.length; i++) gW[l][j][i] += delta[j] * inp[i];
      }
      if (l > 0) {
        const newDelta = new Array(inp.length).fill(0);
        for (let i = 0; i < inp.length; i++) {
          let acc = 0;
          for (let j = 0; j < delta.length; j++) acc += net.Ws[l][j][i] * delta[j];
          newDelta[i] = acc * actG(act, zs[l - 1][i], hs[l][i]);
        }
        delta = newDelta;
      }
    }
  }
  const n = data.length;
  for (let l = 0; l < L; l++) {
    for (let j = 0; j < net.Ws[l].length; j++) {
      net.bs[l][j] -= (lr / n) * gB[l][j];
      for (let i = 0; i < net.Ws[l][j].length; i++) net.Ws[l][j][i] -= (lr / n) * gW[l][j][i];
    }
  }
  return loss / n;
}

const C0: [number, number, number] = [214, 95, 63];   // class 0
const C1: [number, number, number] = [47, 127, 184];  // class 1

export default function MlpClassifier() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dataset, setDataset] = useState<Dataset>('circle');
  const [layers, setLayers] = useState(2);
  const [units, setUnits] = useState(4);
  const [act, setAct] = useState<Act>('tanh');
  const [lr, setLr] = useState(1.5);
  const [running, setRunning] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [loss, setLoss] = useState<number | null>(null);
  const [lossHist, setLossHist] = useState<number[]>([]);
  const [seed, setSeed] = useState(1);

  const data = useMemo(() => makeData(dataset), [dataset]);
  const netRef = useRef<Net>(initNet(2, 4, 1));

  /* re-init whenever architecture / dataset / seed changes */
  useEffect(() => {
    netRef.current = initNet(layers, units, seed * 977 + layers * 31 + units * 7 + (act === 'relu' ? 5 : 0));
    setEpoch(0); setLoss(null); setLossHist([]);
    drawBoundary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layers, units, act, dataset, seed]);

  const accuracy = () => {
    let ok = 0;
    for (const p of data) if ((forward(netRef.current, act, p.x, p.y).out > 0.5 ? 1 : 0) === p.label) ok++;
    return (ok / data.length) * 100;
  };
  const [acc, setAcc] = useState(0);

  function drawBoundary() {
    const cv = canvasRef.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    const img = ctx.createImageData(GRID, GRID);
    for (let gy = 0; gy < GRID; gy++)
      for (let gx = 0; gx < GRID; gx++) {
        const x = (gx / (GRID - 1)) * 2 * RANGE - RANGE;
        const y = RANGE - (gy / (GRID - 1)) * 2 * RANGE;
        const q = forward(netRef.current, act, x, y).out;
        const i = (gy * GRID + gx) * 4;
        // blend class colors through near-white at q = 0.5
        const t = q < 0.5 ? 1 - q * 2 : (q - 0.5) * 2;
        const c = q < 0.5 ? C0 : C1;
        img.data[i] = Math.round(247 + (c[0] - 247) * t * 0.55);
        img.data[i + 1] = Math.round(245 + (c[1] - 245) * t * 0.55);
        img.data[i + 2] = Math.round(240 + (c[2] - 240) * t * 0.55);
        img.data[i + 3] = 255;
      }
    const tmp = document.createElement('canvas');
    tmp.width = GRID; tmp.height = GRID;
    tmp.getContext('2d')?.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(tmp, 0, 0, GRID, GRID, 0, 0, W, H);
    // points
    for (const p of data) {
      const px = ((p.x + RANGE) / (2 * RANGE)) * W;
      const py = H - ((p.y + RANGE) / (2 * RANGE)) * H;
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = p.label ? `rgb(${C1.join(',')})` : `rgb(${C0.join(',')})`;
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.stroke();
    }
  }

  /* training loop: 12 GD epochs per frame */
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const tick = () => {
      let l = 0;
      for (let k = 0; k < 12; k++) l = trainStep(netRef.current, act, data, lr);
      setEpoch((e) => e + 12);
      setLoss(l);
      setLossHist((h) => (h.length > 240 ? [...h.slice(1), l] : [...h, l]));
      setAcc(accuracy());
      drawBoundary();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, act, data, lr]);

  /* initial paint after hydration */
  useEffect(() => { drawBoundary(); setAcc(accuracy()); /* eslint-disable-line */ }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const params = useMemo(() => {
    const sizes = [2, ...Array(layers).fill(units), 1];
    let n = 0;
    for (let l = 0; l < sizes.length - 1; l++) n += sizes[l] * sizes[l + 1] + sizes[l + 1];
    return n;
  }, [layers, units]);

  /* loss sparkline */
  const sparkPath = useMemo(() => {
    if (lossHist.length < 2) return '';
    const max = Math.max(...lossHist, 0.7);
    return 'M' + lossHist.map((l, i) =>
      `${(i / (lossHist.length - 1)) * 180},${34 - (l / max) * 30}`).join(' L');
  }, [lossHist]);

  const counter = (label: string, val: number, set: (n: number) => void, min: number, max: number) => (
    <div style={s.counter}>
      <span style={s.ctrlLabel}>{label}</span>
      <div style={s.counterBtns}>
        <button style={s.cBtn} onClick={() => { setRunning(false); set(Math.max(min, val - 1)); }}>−</button>
        <span style={s.cVal}>{val}</span>
        <button style={s.cBtn} onClick={() => { setRunning(false); set(Math.min(max, val + 1)); }}>+</button>
      </div>
    </div>
  );

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Train an MLP in your browser</div>
        </div>
        <div style={s.seg}>
          {DATASETS.map(([k, l]) => (
            <button key={k} style={{ ...s.segBtn, ...(dataset === k ? s.segBtnOn : {}) }}
              onClick={() => { setRunning(false); setDataset(k); }}>{l}</button>
          ))}
        </div>
      </div>

      <div style={s.stage}>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Decision boundary<span style={s.shape}>σ-probability heatmap</span></figcaption>
          <canvas ref={canvasRef} width={W} height={H} style={s.canvas} />
        </figure>

        <div style={s.side}>
          <div style={s.archRow}>
            {counter('Hidden layers', layers, setLayers, 1, 4)}
            {counter('Units / layer', units, setUnits, 2, 8)}
          </div>
          <div style={s.archRow}>
            <div style={s.counter}>
              <span style={s.ctrlLabel}>Activation</span>
              <div style={s.seg}>
                {(['tanh', 'relu'] as Act[]).map((a) => (
                  <button key={a} style={{ ...s.segBtn, padding: '5px 12px', ...(act === a ? s.segBtnOn : {}) }}
                    onClick={() => { setRunning(false); setAct(a); }}>{a}</button>
                ))}
              </div>
            </div>
            <div style={{ ...s.counter, flex: 1 }}>
              <div style={s.sliderTop}>
                <span style={s.ctrlLabel}>Learning rate</span>
                <span style={s.sliderVal}>{lr.toFixed(1)}</span>
              </div>
              <input type="range" min={0.1} max={5} step={0.1} value={lr}
                onChange={(e) => setLr(Number(e.target.value))} style={s.range} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button style={{ ...s.toggle, ...s.cta, flex: 1, ...(running ? { background: 'var(--accent)', borderColor: 'var(--accent)' } : {}) }}
              onClick={() => setRunning((r) => !r)}>
              {running ? '⏸ Pause' : epoch === 0 ? '▶ Train' : '▶ Resume'}
            </button>
            <button style={s.toggle} onClick={() => { setRunning(false); setSeed((x) => x + 1); }}>↺ Reset</button>
          </div>

          <div style={s.statBox}>
            <div style={s.statRow}><span style={s.statLabel}>Network</span><span style={s.statMono}>2 → {Array(layers).fill(units).join(' → ')} → 1 ({params} params)</span></div>
            <div style={s.statRow}><span style={s.statLabel}>Epoch</span><span style={s.statMono}>{epoch}</span></div>
            <div style={s.statRow}><span style={s.statLabel}>Loss</span><span style={s.statMono}>{loss === null ? '—' : loss.toFixed(3)}</span></div>
            <div style={s.statRow}><span style={s.statLabel}>Train accuracy</span><span style={{ ...s.statMono, color: acc > 96 ? 'var(--live)' : 'var(--ink)' }}>{acc.toFixed(0)}%</span></div>
            <svg width="100%" viewBox="0 0 180 36" preserveAspectRatio="none" style={{ display: 'block', marginTop: 2 }}>
              <path d={sparkPath} fill="none" stroke="var(--live)" strokeWidth={1.6} />
            </svg>
          </div>
        </div>
      </div>

      <div style={s.hint}>
        This is a real network training in your tab — no canned animation. With{' '}
        <b>Blobs</b>, even 1 layer × 2 units wins: the problem is linear. Switch to{' '}
        <b>XOR</b> or <b>Circle</b> and a single neuron's straight line is hopeless —
        hidden units each draw their own line, and the next layer combines them into
        curves. <b>Spiral</b> needs real capacity (try 3×8) and patience. Crank the
        learning rate past ~4 to watch divergence; hit <b>Reset</b> for a new random
        init and notice the boundary lands somewhere different every time.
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
  seg: { display: 'inline-flex', gap: 4, background: 'var(--paper-2)', padding: 4, borderRadius: 10, alignSelf: 'center' },
  segBtn: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, padding: '7px 13px', borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .14s' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)' },
  toggle: { fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 600, padding: '9px 16px', borderRadius: 99, border: '1px solid var(--line)', background: 'var(--paper)', color: 'var(--ink)', cursor: 'pointer', transition: 'all .15s', whiteSpace: 'nowrap' },
  cta: { background: 'var(--live)', color: '#fff', borderColor: 'var(--live)' },

  stage: { display: 'flex', gap: 22, alignItems: 'flex-start', justifyContent: 'center', flexWrap: 'wrap', padding: '4px 0 8px' },
  fig: { margin: 0, display: 'flex', flexDirection: 'column', gap: 9, alignItems: 'center' },
  cap: { fontSize: 11.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-soft)', display: 'flex', alignItems: 'baseline', gap: 8 },
  shape: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
  canvas: { width: W, height: H, borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block', background: 'var(--paper)' },

  side: { display: 'flex', flexDirection: 'column', gap: 12, minWidth: 260, maxWidth: 330, flex: 1 },
  archRow: { display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' },
  counter: { display: 'flex', flexDirection: 'column', gap: 6 },
  counterBtns: { display: 'inline-flex', alignItems: 'center', gap: 2, background: 'var(--paper-2)', borderRadius: 9, padding: 3 },
  cBtn: { fontFamily: 'var(--sans)', fontSize: 15, fontWeight: 700, width: 28, height: 26, borderRadius: 6, border: 'none', background: 'transparent', color: 'var(--ink)', cursor: 'pointer' },
  cVal: { fontFamily: 'var(--mono)', fontSize: 13.5, fontWeight: 700, minWidth: 24, textAlign: 'center', color: 'var(--accent-ink)' },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },

  statBox: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '11px 14px', display: 'flex', flexDirection: 'column', gap: 6 },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' },
  statLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  statMono: { fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 600, color: 'var(--ink)' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
