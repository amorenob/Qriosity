/* ============================================================
   ChannelSplitter — the same synthetic scene, decomposed into its
   R / G / B planes. Toggle each plane on/off and watch the
   recombination; view each plane tinted or as grayscale intensity.
   React island.
   Aha: "yellow = R+G; the red channel of foliage is nearly black."
   ============================================================ */
import { useState, useMemo, useRef, useEffect, type CSSProperties } from 'react';

const GW = 64;
const GH = 48;

type RGB = [number, number, number];

/* —— identical synthetic scene to PixelInspector, kept self-contained —— */
function renderScene(): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(GW * GH * 3);
  const sunX = 46, sunY = 14, sunR = 6.5;
  const horizon = Math.round(GH * 0.62);
  const put = (x: number, y: number, [r, g, b]: RGB) => {
    const i = (y * GW + x) * 3;
    buf[i] = r; buf[i + 1] = g; buf[i + 2] = b;
  };
  for (let y = 0; y < GH; y++) {
    for (let x = 0; x < GW; x++) {
      let col: RGB;
      if (y < horizon) {
        const t = y / horizon;
        col = [Math.round(96 + t * 110), Math.round(146 + t * 90), Math.round(206 + t * 40)];
        const glow = Math.max(0, 1 - (horizon - y) / 10);
        col = [Math.min(255, col[0] + glow * 50), Math.min(255, col[1] + glow * 30), col[2]];
      } else {
        const wave = Math.sin((x / GW) * Math.PI * 2.2) * 3;
        const band = y > horizon + 11 + wave ? 1 : 0;
        col = band ? [58, 122, 60] : [96, 162, 82];
      }
      const d = Math.hypot(x - sunX, y - sunY);
      if (d < sunR) {
        col = [255, 232, 150];
      } else if (d < sunR + 4 && y < horizon) {
        const h = 1 - (d - sunR) / 4;
        col = [Math.min(255, col[0] + h * 120), Math.min(255, col[1] + h * 90), Math.min(255, col[2] + h * 20)];
      }
      put(x, y, col);
    }
  }
  return buf;
}

type Mode = 'tint' | 'gray';
const CH_INFO: { key: 'r' | 'g' | 'b'; idx: number; label: string; tint: RGB; hex: string }[] = [
  { key: 'r', idx: 0, label: 'Red', tint: [255, 0, 0], hex: '#d23b3b' },
  { key: 'g', idx: 1, label: 'Green', tint: [0, 255, 0], hex: '#2f9e44' },
  { key: 'b', idx: 2, label: 'Blue', tint: [0, 0, 255], hex: '#3b6fd2' },
];

const SCALE = 8;
const CW = GW * SCALE;
const CH = GH * SCALE;

/* paint a buffer (native res) scaled up onto a canvas, smoothing off */
function paint(cv: HTMLCanvasElement | null, fill: (i: number) => RGB) {
  if (!cv) return;
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const img = ctx.createImageData(GW, GH);
  for (let p = 0; p < GW * GH; p++) {
    const [r, g, b] = fill(p);
    img.data[p * 4] = r; img.data[p * 4 + 1] = g; img.data[p * 4 + 2] = b; img.data[p * 4 + 3] = 255;
  }
  const off = document.createElement('canvas');
  off.width = GW; off.height = GH;
  off.getContext('2d')?.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, CW, CH);
  ctx.drawImage(off, 0, 0, CW, CH);
}

export default function ChannelSplitter() {
  const [mode, setMode] = useState<Mode>('tint');
  const [active, setActive] = useState({ r: true, g: true, b: true });
  const buf = useMemo(() => renderScene(), []);

  const mainRef = useRef<HTMLCanvasElement | null>(null);
  const planeRefs = {
    r: useRef<HTMLCanvasElement | null>(null),
    g: useRef<HTMLCanvasElement | null>(null),
    b: useRef<HTMLCanvasElement | null>(null),
  };

  // recombined output: only the enabled channels contribute
  useEffect(() => {
    paint(mainRef.current, (p) => {
      const i = p * 3;
      return [
        active.r ? buf[i] : 0,
        active.g ? buf[i + 1] : 0,
        active.b ? buf[i + 2] : 0,
      ];
    });
  }, [active, buf]);

  // each plane, rendered tinted or as grayscale intensity
  useEffect(() => {
    for (const { key, idx, tint } of CH_INFO) {
      paint(planeRefs[key].current, (p) => {
        const v = buf[p * 3 + idx];
        if (mode === 'gray') return [v, v, v];
        const f = v / 255;
        return [Math.round(tint[0] * f), Math.round(tint[1] * f), Math.round(tint[2] * f)];
      });
    }
  }, [mode, buf]);

  const toggle = (k: 'r' | 'g' | 'b') => setActive((a) => ({ ...a, [k]: !a[k] }));

  return (
    <div style={cs.root} className="sans">
      <div style={cs.head}>
        <div>
          <div style={cs.live}><span style={cs.dot} />Live demo</div>
          <div style={cs.title}>Channel splitter</div>
        </div>
        <div style={cs.ctrlGroup}>
          <span style={cs.ctrlLabel}>Show planes as</span>
          <div style={cs.seg}>
            <button style={{ ...cs.segBtn, ...(mode === 'tint' ? cs.segBtnOn : {}) }} onClick={() => setMode('tint')}>Tinted</button>
            <button style={{ ...cs.segBtn, ...(mode === 'gray' ? cs.segBtnOn : {}) }} onClick={() => setMode('gray')}>Grayscale</button>
          </div>
        </div>
      </div>

      <div style={cs.stage}>
        {/* the three planes */}
        <div style={cs.planes}>
          {CH_INFO.map(({ key, label, hex }) => (
            <button
              key={key}
              onClick={() => toggle(key)}
              style={{ ...cs.plane, ...(active[key] ? {} : cs.planeOff), borderColor: active[key] ? hex : 'var(--line)' }}
            >
              <canvas ref={planeRefs[key]} width={CW} height={CH} style={cs.planeCanvas} />
              <span style={cs.planeBar}>
                <span style={cs.planeChk}>
                  <span style={{ ...cs.chkBox, background: active[key] ? hex : 'transparent', borderColor: active[key] ? hex : 'var(--line)' }}>
                    {active[key] ? '✓' : ''}
                  </span>
                  {label}
                </span>
                <span style={cs.planeState}>{active[key] ? 'on' : 'off'}</span>
              </span>
            </button>
          ))}
        </div>

        <div style={cs.op}>=</div>

        {/* recombination */}
        <div style={cs.outWrap}>
          <canvas ref={mainRef} width={CW} height={CH} style={cs.outCanvas} />
          <div style={cs.outLabel}>
            Recombined
            <span style={cs.outActive}>
              {(['r', 'g', 'b'] as const).filter((k) => active[k]).map((k) => k.toUpperCase()).join(' + ') || 'nothing'}
            </span>
          </div>
        </div>
      </div>

      <div style={cs.readout}>
        Drop the <b style={{ color: '#d23b3b' }}>red</b> plane and the sun fades while the sky barely
        moves. Look at the foliage in the <b style={{ color: '#d23b3b' }}>red</b> plane — nearly
        black, because green leaves reflect little red. The sun and the warm horizon glow are bright
        in <b style={{ color: '#d23b3b' }}>R</b> and <b style={{ color: '#2f9e44' }}>G</b> but dark
        in <b style={{ color: '#3b6fd2' }}>B</b>: that's how <b>yellow = R + G</b>.
      </div>
    </div>
  );
}

const cs: Record<string, CSSProperties> = {
  root: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '22px 24px 18px', boxShadow: 'var(--shadow)' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 18, flexWrap: 'wrap', marginBottom: 20 },
  live: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--live)' },
  dot: { width: 7, height: 7, borderRadius: 99, background: 'var(--live)', animation: 'vl-pulse 1.8s infinite' },
  title: { fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, marginTop: 7, letterSpacing: '-.01em' },
  ctrlGroup: { display: 'flex', flexDirection: 'column', gap: 7 },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  seg: { display: 'flex', gap: 4, background: 'var(--paper-2)', padding: 4, borderRadius: 8 },
  segBtn: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 500, padding: '6px 12px', borderRadius: 5, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .12s' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)', fontWeight: 600 },

  stage: { display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', padding: '4px 0 6px' },
  planes: { display: 'flex', flexDirection: 'column', gap: 12 },
  plane: { padding: 0, border: '2px solid', borderRadius: 'var(--rad)', overflow: 'hidden', cursor: 'pointer', background: 'var(--card)', transition: 'opacity .15s, border-color .15s', width: 200, display: 'block' },
  planeOff: { opacity: 0.4 },
  planeCanvas: { width: '100%', height: 'auto', display: 'block', imageRendering: 'pixelated' },
  planeBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 9px', borderTop: '1px solid var(--line-soft)', background: 'var(--paper)' },
  planeChk: { display: 'flex', alignItems: 'center', gap: 7, fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' },
  chkBox: { width: 15, height: 15, borderRadius: 4, border: '1.5px solid', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#fff', lineHeight: 1 },
  planeState: { fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--ink-faint)', textTransform: 'uppercase', letterSpacing: '.06em' },
  op: { fontFamily: 'var(--serif)', fontSize: 30, color: 'var(--ink-faint)', padding: '0 2px' },

  outWrap: { display: 'flex', flexDirection: 'column', gap: 9, alignItems: 'center' },
  outCanvas: { width: 320, maxWidth: '100%', height: 'auto', display: 'block', borderRadius: 'var(--rad)', border: '1px solid var(--line)', background: '#000', imageRendering: 'pixelated' },
  outLabel: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, fontSize: 11.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-soft)' },
  outActive: { fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--accent-ink)', fontWeight: 600, letterSpacing: '.02em', textTransform: 'none' },

  readout: { marginTop: 14, background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '13px 16px', fontFamily: 'var(--serif)', fontSize: 14, lineHeight: 1.6, color: 'var(--ink-soft)' },
};
