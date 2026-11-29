/* ============================================================
   ConvDemo — functional convolution explorer.
   Click/hover-to-inspect, real MAC math. React island.
   Ported 1:1 from the design prototype (cvexps/project/convdemo.jsx).
   ============================================================ */
import { useState, useMemo, useEffect, type CSSProperties } from 'react';

interface Kernel {
  label: string;
  m: number[][];
  signed: boolean;
  note: string;
}

const KERNELS: Record<string, Kernel> = {
  'sobel-x':  { label: 'Sobel X',     m: [[1,0,-1],[2,0,-2],[1,0,-1]],            signed: true,  note: 'horizontal gradient' },
  'sobel-y':  { label: 'Sobel Y',     m: [[1,2,1],[0,0,0],[-1,-2,-1]],            signed: true,  note: 'vertical gradient' },
  'laplace':  { label: 'Edge (Laplacian)', m: [[0,1,0],[1,-4,1],[0,1,0]],          signed: true,  note: 'second derivative' },
  'sharpen':  { label: 'Sharpen',     m: [[0,-1,0],[-1,5,-1],[0,-1,0]],           signed: true,  note: 'boost center' },
  'gauss':    { label: 'Gaussian blur', m: [[1/16,2/16,1/16],[2/16,4/16,2/16],[1/16,2/16,1/16]], signed: false, note: 'smooth' },
  'identity': { label: 'Identity',    m: [[0,0,0],[0,1,0],[0,0,0]],               signed: false, note: 'pass-through' },
};

interface ImageDef {
  label: string;
  data: number[][];
}

/* 9×9 sample "images", values 0..1 */
function makeImages(): Record<string, ImageDef> {
  const N = 9;
  const blank = () => Array.from({ length: N }, () => Array(N).fill(0));
  // diagonal edge
  const edge = blank();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) edge[r][c] = c >= r ? 0.92 : 0.08;
  // circle / blob
  const circle = blank();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const d = Math.hypot(r - 4, c - 4);
    circle[r][c] = d < 2.4 ? 0.9 : d < 3.4 ? 0.5 : 0.08;
  }
  // a stroke-y "7"
  const glyph = blank();
  ([[1,1],[1,2],[1,3],[1,4],[1,5],[1,6],[1,7],[2,6],[3,5],[4,5],[5,4],[6,4],[7,3]] as [number, number][]).forEach(([r, c]) => glyph[r][c] = 0.92);
  // gradient ramp
  const ramp = blank();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) ramp[r][c] = c / (N - 1);
  return {
    edge: { label: 'Edge', data: edge },
    circle: { label: 'Blob', data: circle },
    glyph: { label: 'Glyph “7”', data: glyph },
    ramp: { label: 'Ramp', data: ramp },
  };
}
const IMAGES = makeImages();

function lerpGray(v: number) {
  // 0 -> dark ink, 1 -> paper
  const lo = [26, 27, 34], hi = [250, 249, 246];
  const c = [0, 1, 2].map((i) => Math.round(lo[i] + (hi[i] - lo[i]) * v));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function signedColor(v: number, max: number) {
  // diverging: negative -> rose, 0 -> paper, positive -> teal
  const t = Math.max(-1, Math.min(1, v / (max || 1)));
  if (t >= 0) { const a = t; return `rgb(${Math.round(255 - a*242)},${Math.round(255 - a*111)},${Math.round(255 - a*123)})`; }
  const a = -t; return `rgb(${Math.round(255 - a*65)},${Math.round(255 - a*123)},${Math.round(255 - a*210)})`;
}

interface Hover { or: number; oc: number; }

export default function ConvDemo() {
  const [imgKey, setImgKey] = useState('glyph');
  const [kerKey, setKerKey] = useState('sobel-x');
  const [stride, setStride] = useState(1);
  const [pad, setPad] = useState(1);
  const [dil, setDil] = useState(1);
  const [hover, setHover] = useState<Hover | null>(null);
  const [playing, setPlaying] = useState(false);

  const img = IMAGES[imgKey].data;
  const ker = KERNELS[kerKey];
  const N = img.length;
  const K = 3;
  const dK = (K - 1) * dil + 1;                       // dilated kernel extent
  const outN = Math.floor((N + 2 * pad - dK) / stride) + 1;

  // compute output map
  const { out, omax, oabs } = useMemo(() => {
    const out: number[][] = [];
    let omin = Infinity, omax = -Infinity, oabs = 0;
    for (let or = 0; or < outN; or++) {
      const row: number[] = [];
      for (let oc = 0; oc < outN; oc++) {
        let s = 0;
        for (let ki = 0; ki < K; ki++) for (let kj = 0; kj < K; kj++) {
          const ir = or * stride - pad + ki * dil;
          const ic = oc * stride - pad + kj * dil;
          const px = (ir >= 0 && ir < N && ic >= 0 && ic < N) ? img[ir][ic] : 0;
          s += px * ker.m[ki][kj];
        }
        row.push(s); omin = Math.min(omin, s); omax = Math.max(omax, s); oabs = Math.max(oabs, Math.abs(s));
      }
      out.push(row);
    }
    return { out, omin, omax, oabs };
  }, [imgKey, kerKey, stride, pad, dil, outN]);

  // animation
  useEffect(() => {
    if (!playing) return;
    let i = 0; const total = outN * outN;
    setHover({ or: 0, oc: 0 });
    const t = setInterval(() => {
      i++;
      if (i >= total) { setPlaying(false); return; }
      setHover({ or: Math.floor(i / outN), oc: i % outN });
    }, 230);
    return () => clearInterval(t);
  }, [playing, outN]);

  // which input cells are in the receptive field of hovered output
  const rf = useMemo(() => {
    if (!hover) return null;
    const cells: { ir: number; ic: number; inside: boolean; px: number; w: number }[] = [];
    let sum = 0;
    for (let ki = 0; ki < K; ki++) for (let kj = 0; kj < K; kj++) {
      const ir = hover.or * stride - pad + ki * dil;
      const ic = hover.oc * stride - pad + kj * dil;
      const inside = ir >= 0 && ir < N && ic >= 0 && ic < N;
      const px = inside ? img[ir][ic] : 0;
      const w = ker.m[ki][kj];
      sum += px * w;
      cells.push({ ir, ic, inside, px, w });
    }
    return { cells, sum };
  }, [hover, imgKey, kerKey, stride, pad, dil]);

  const inRF = (r: number, c: number) => !!rf && rf.cells.some((x) => x.inside && x.ir === r && x.ic === c);

  const cell = 30, gap = 3;
  const wrap = N * cell + (N - 1) * gap;
  const owrap = outN * cell + (outN - 1) * gap;

  const fmt = (w: number) => (Number.isInteger(w) ? String(w) : w.toFixed(2).replace('0.', '.'));

  return (
    <div style={cd.root} className="sans">
      <div style={cd.head}>
        <div>
          <div style={cd.live}><span style={cd.dot} />Live demo</div>
          <div style={cd.title}>Convolution playground</div>
        </div>
        <button style={{ ...cd.play, ...(playing ? cd.playOn : {}) }} onClick={() => setPlaying((p) => !p)}>
          {playing ? '◼ Stop' : '▶ Scan'}
        </button>
      </div>

      {/* controls */}
      <div style={cd.controls}>
        <Seg label="Image" value={imgKey} onChange={setImgKey}
          opts={Object.keys(IMAGES).map((k) => [k, IMAGES[k].label])} />
        <Seg label="Kernel" value={kerKey} onChange={setKerKey}
          opts={Object.keys(KERNELS).map((k) => [k, KERNELS[k].label])} wrap />
      </div>
      <div style={cd.sliders}>
        <Step label="Stride"   value={stride} set={setStride} min={1} max={3} />
        <Step label="Padding"  value={pad}    set={setPad}    min={0} max={2} />
        <Step label="Dilation" value={dil}    set={setDil}    min={1} max={2} />
      </div>

      {/* stage */}
      <div style={cd.stage}>
        {/* INPUT */}
        <div style={cd.col}>
          <div style={cd.colLabel}>Input&nbsp;<span style={cd.shape}>{N}×{N}</span></div>
          <div style={{ ...cd.grid, gridTemplateColumns: `repeat(${N}, ${cell}px)`, width: wrap, position: 'relative' }}>
            {img.map((row, r) => row.map((v, c) => {
              const active = inRF(r, c);
              return <div key={r + '-' + c} title={v.toFixed(2)}
                style={{ width: cell, height: cell, background: lerpGray(v),
                  borderRadius: 3, outline: active ? '2px solid var(--accent)' : '1px solid rgba(0,0,0,.06)',
                  outlineOffset: -1, boxShadow: active ? '0 0 0 3px var(--accent-wash)' : 'none',
                  transition: 'box-shadow .12s, outline-color .12s', zIndex: active ? 2 : 1 }} />;
            }))}
          </div>
        </div>

        {/* KERNEL */}
        <div style={cd.col}>
          <div style={cd.colLabel}>Kernel&nbsp;<span style={cd.shape}>3×3</span></div>
          <div style={cd.kernel}>
            {ker.m.map((row, i) => row.map((w, j) => (
              <div key={i + '-' + j} style={{ ...cd.kcell,
                background: ker.signed ? signedColor(w, 5) : lerpGray(1 - w * 2),
                color: Math.abs(w) > 2.5 && ker.signed ? '#fff' : 'var(--ink)' }}>
                {fmt(w)}
              </div>
            )))}
          </div>
          <div style={cd.kerNote}>{ker.note}{ker.signed ? '' : ' · normalized'}</div>
          <div style={cd.op}>⊛</div>
        </div>

        {/* OUTPUT */}
        <div style={cd.col}>
          <div style={cd.colLabel}>Feature map&nbsp;<span style={cd.shape}>{outN}×{outN}</span></div>
          <div style={{ ...cd.grid, gridTemplateColumns: `repeat(${outN}, ${cell}px)`, width: owrap }}>
            {out.map((row, or) => row.map((v, oc) => {
              const active = !!hover && hover.or === or && hover.oc === oc;
              const disp = ker.signed ? signedColor(v, oabs) : lerpGray(omax ? v / omax : 0);
              return <div key={or + '-' + oc}
                onMouseEnter={() => { if (!playing) setHover({ or, oc }); }}
                style={{ width: cell, height: cell, background: disp, borderRadius: 3,
                  cursor: 'pointer', outline: active ? '2px solid var(--ink)' : '1px solid rgba(0,0,0,.06)',
                  boxShadow: active ? '0 0 0 3px rgba(27,27,34,.12)' : 'none', zIndex: active ? 2 : 1,
                  transition: 'box-shadow .12s' }} />;
            }))}
          </div>
        </div>
      </div>

      {/* readout */}
      <div style={cd.readout}>
        {rf && hover ? (
          <>
            <div style={cd.macLabel}>
              output[{hover.or},{hover.oc}] = Σ (kernel · input)
            </div>
            <div style={cd.macRow}>
              {rf.cells.map((x, i) => (
                <span key={i} style={{ ...cd.term, opacity: x.w === 0 ? .35 : 1 }}>
                  <b>{fmt(x.w)}</b>
                  <span style={cd.times}>×</span>
                  <span style={{ color: x.inside ? 'var(--ink)' : 'var(--ink-faint)' }}>{x.px.toFixed(2)}</span>
                  {i < 8 && <span style={cd.plus}>+</span>}
                </span>
              ))}
              <span style={cd.equals}>=</span>
              <span style={cd.result}>{rf.sum.toFixed(2)}</span>
            </div>
            <div style={cd.hint}>Hover the feature map — outlined input cells are the <b>receptive field</b>. Greyed terms fall on zero-padding.</div>
          </>
        ) : (
          <div style={cd.hint}>Hover any cell in the feature map to see the multiply-accumulate that produced it.</div>
        )}
      </div>
    </div>
  );
}

/* — small controls — */
function Seg({ label, value, onChange, opts, wrap }: {
  label: string; value: string; onChange: (v: string) => void; opts: [string, string][]; wrap?: boolean;
}) {
  return (
    <div style={cd.segWrap}>
      <span style={cd.ctrlLabel}>{label}</span>
      <div style={{ ...cd.seg, flexWrap: wrap ? 'wrap' : 'nowrap' }}>
        {opts.map(([k, l]) => (
          <button key={k} onClick={() => onChange(k)}
            style={{ ...cd.segBtn, ...(value === k ? cd.segBtnOn : {}) }}>{l}</button>
        ))}
      </div>
    </div>
  );
}
function Step({ label, value, set, min, max }: {
  label: string; value: number; set: (fn: (v: number) => number) => void; min: number; max: number;
}) {
  return (
    <div style={cd.stepWrap}>
      <span style={cd.ctrlLabel}>{label}</span>
      <div style={cd.stepper}>
        <button style={cd.stepBtn} onClick={() => set((v) => Math.max(min, v - 1))} disabled={value <= min}>−</button>
        <span style={cd.stepVal}>{value}</span>
        <button style={cd.stepBtn} onClick={() => set((v) => Math.min(max, v + 1))} disabled={value >= max}>+</button>
      </div>
    </div>
  );
}

const cd: Record<string, CSSProperties> = {
  root: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '22px 24px 18px', boxShadow: 'var(--shadow)' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22 },
  live: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--live)', whiteSpace: 'nowrap' },
  dot: { width: 7, height: 7, borderRadius: 99, background: 'var(--live)', boxShadow: '0 0 0 0 rgba(13,148,136,.5)', animation: 'vl-pulse 1.8s infinite' },
  title: { fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, marginTop: 7, letterSpacing: '-.01em' },
  play: { fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 600, padding: '8px 16px', borderRadius: 99, border: '1px solid var(--line)', background: 'var(--paper)', color: 'var(--ink)', cursor: 'pointer', transition: 'all .15s' },
  playOn: { background: 'var(--accent)', color: '#fff', borderColor: 'var(--accent)' },
  controls: { display: 'flex', gap: 28, flexWrap: 'wrap', marginBottom: 14 },
  sliders: { display: 'flex', gap: 28, flexWrap: 'wrap', marginBottom: 22, paddingBottom: 18, borderBottom: '1px solid var(--line-soft)' },
  segWrap: { display: 'flex', flexDirection: 'column', gap: 7 },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  seg: { display: 'flex', gap: 4, background: 'var(--paper-2)', padding: 4, borderRadius: 8, maxWidth: 420 },
  segBtn: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 500, padding: '6px 11px', borderRadius: 5, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all .12s' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)', fontWeight: 600 },
  stepWrap: { display: 'flex', flexDirection: 'column', gap: 7 },
  stepper: { display: 'flex', alignItems: 'center', gap: 2, background: 'var(--paper-2)', borderRadius: 8, padding: 3 },
  stepBtn: { width: 30, height: 30, borderRadius: 6, border: 'none', background: 'var(--card)', color: 'var(--ink)', fontSize: 17, cursor: 'pointer', boxShadow: 'var(--shadow-sm)', fontFamily: 'var(--sans)', lineHeight: 1 },
  stepVal: { fontFamily: 'var(--mono)', fontSize: 14, fontWeight: 600, width: 30, textAlign: 'center' },
  stage: { display: 'flex', gap: 26, alignItems: 'flex-start', flexWrap: 'wrap', justifyContent: 'center', padding: '6px 0 4px' },
  col: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, position: 'relative' },
  colLabel: { fontSize: 11.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-soft)' },
  shape: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
  grid: { display: 'grid', gap: 3 },
  kernel: { display: 'grid', gridTemplateColumns: 'repeat(3, 38px)', gridAutoRows: 38, gap: 4, marginTop: 6 },
  kcell: { display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 5, fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, border: '1px solid rgba(0,0,0,.06)' },
  kerNote: { fontSize: 11.5, color: 'var(--ink-faint)', fontStyle: 'italic', fontFamily: 'var(--serif)' },
  op: { position: 'absolute', right: -24, top: '46%', fontSize: 20, color: 'var(--ink-faint)' },
  readout: { marginTop: 18, background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '14px 16px', minHeight: 70 },
  macLabel: { fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-soft)', marginBottom: 9 },
  macRow: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2, fontFamily: 'var(--mono)', fontSize: 13 },
  term: { display: 'inline-flex', alignItems: 'center', gap: 2 },
  times: { color: 'var(--ink-faint)', margin: '0 1px' },
  plus: { color: 'var(--ink-faint)', margin: '0 6px' },
  equals: { margin: '0 8px', color: 'var(--ink-faint)' },
  result: { fontWeight: 700, color: 'var(--accent-ink)', fontSize: 14, background: 'var(--accent-wash)', padding: '2px 8px', borderRadius: 5 },
  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 8, lineHeight: 1.5 },
};
