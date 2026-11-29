/* ============================================================
   PixelInspector — draw a tiny synthetic scene (sky, sun, hills)
   to an offscreen buffer at ~64×48, paint it scaled-up onto a
   canvas, and on hover reveal a loupe that magnifies the raw pixel
   grid with numeric RGB / grayscale values. React island.
   Aha: "a picture is literally a grid of numbers."
   ============================================================ */
import { useState, useRef, useMemo, useEffect, type CSSProperties, type MouseEvent } from 'react';

const GW = 64; // grid width (low-res)
const GH = 48; // grid height

type RGB = [number, number, number];

/* —— synthetic scene, deterministic, no assets —— */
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
        // sky: vertical gradient from deep to pale blue
        const t = y / horizon;
        col = [
          Math.round(96 + t * 110),
          Math.round(146 + t * 90),
          Math.round(206 + t * 40),
        ];
        // warm glow near the horizon
        const glow = Math.max(0, 1 - (horizon - y) / 10);
        col = [
          Math.min(255, col[0] + glow * 50),
          Math.min(255, col[1] + glow * 30),
          col[2],
        ];
      } else {
        // rolling hills: two bands of green, a soft wave
        const wave = Math.sin((x / GW) * Math.PI * 2.2) * 3;
        const band = y > horizon + 11 + wave ? 1 : 0;
        col = band ? [58, 122, 60] : [96, 162, 82];
      }
      // the sun: a bright warm disc with a halo
      const d = Math.hypot(x - sunX, y - sunY);
      if (d < sunR) {
        col = [255, 232, 150];
      } else if (d < sunR + 4 && y < horizon) {
        const h = 1 - (d - sunR) / 4;
        col = [
          Math.min(255, col[0] + h * 120),
          Math.min(255, col[1] + h * 90),
          Math.min(255, col[2] + h * 20),
        ];
      }
      put(x, y, col);
    }
  }
  return buf;
}

function toGray([r, g, b]: RGB): number {
  // Rec. 601 luma weights
  return Math.round(0.299 * r + 0.587 * g + 0.114 * b);
}

interface Loupe { gx: number; gy: number; px: number; py: number; }

export default function PixelInspector() {
  const [zoom, setZoom] = useState(6); // loupe magnification (cells across radius)
  const [gray, setGray] = useState(false);
  const [loupe, setLoupe] = useState<Loupe | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const buf = useMemo(() => renderScene(), []);

  const SCALE = 8; // display scale of the main canvas
  const CW = GW * SCALE; // 512
  const CH = GH * SCALE; // 384

  const sample = (gx: number, gy: number): RGB => {
    const i = (gy * GW + gx) * 3;
    const rgb: RGB = [buf[i], buf[i + 1], buf[i + 2]];
    if (!gray) return rgb;
    const v = toGray(rgb);
    return [v, v, v];
  };

  // paint the main canvas (scaled, nearest-neighbour) whenever scene/gray changes
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(GW, GH);
    for (let p = 0; p < GW * GH; p++) {
      const rgb = sample(p % GW, Math.floor(p / GW));
      img.data[p * 4] = rgb[0];
      img.data[p * 4 + 1] = rgb[1];
      img.data[p * 4 + 2] = rgb[2];
      img.data[p * 4 + 3] = 255;
    }
    // draw at native res to an offscreen, then scale up with smoothing off
    const off = document.createElement('canvas');
    off.width = GW; off.height = GH;
    off.getContext('2d')?.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, CW, CH);
    ctx.drawImage(off, 0, 0, CW, CH);
  }, [gray, buf]);

  const onMove = (e: MouseEvent<HTMLCanvasElement>) => {
    const cv = canvasRef.current;
    if (!cv) return;
    const rect = cv.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * CW;
    const py = ((e.clientY - rect.top) / rect.height) * CH;
    const gx = Math.max(0, Math.min(GW - 1, Math.floor(px / SCALE)));
    const gy = Math.max(0, Math.min(GH - 1, Math.floor(py / SCALE)));
    setLoupe({ gx, gy, px: e.clientX - rect.left, py: e.clientY - rect.top });
  };

  // the cells visible in the loupe (a (2*zoom+1)² window around the hover)
  const view = useMemo(() => {
    if (!loupe) return null;
    const half = zoom;
    const x0 = Math.max(0, Math.min(GW - (2 * half + 1), loupe.gx - half));
    const y0 = Math.max(0, Math.min(GH - (2 * half + 1), loupe.gy - half));
    const n = 2 * half + 1;
    const cells: { x: number; y: number; rgb: RGB }[] = [];
    for (let dy = 0; dy < n; dy++)
      for (let dx = 0; dx < n; dx++) {
        const x = x0 + dx, y = y0 + dy;
        cells.push({ x, y, rgb: sample(x, y) });
      }
    return { x0, y0, n, cells };
  }, [loupe, zoom, gray]);

  const hovered = loupe ? sample(loupe.gx, loupe.gy) : null;
  const LOUPE_PX = 252; // loupe panel size
  const showNums = view ? view.n <= 9 : false; // only print numbers when cells are big enough

  return (
    <div style={pi.root} className="sans">
      <div style={pi.head}>
        <div>
          <div style={pi.live}><span style={pi.dot} />Live demo</div>
          <div style={pi.title}>Pixel inspector</div>
        </div>
        <div style={pi.controls}>
          <div style={pi.ctrlGroup}>
            <span style={pi.ctrlLabel}>Loupe zoom</span>
            <div style={pi.stepper}>
              <button style={pi.stepBtn} onClick={() => setZoom((z) => Math.max(2, z - 1))} disabled={zoom <= 2}>−</button>
              <span style={pi.stepVal}>{2 * zoom + 1}px</span>
              <button style={pi.stepBtn} onClick={() => setZoom((z) => Math.min(9, z + 1))} disabled={zoom >= 9}>+</button>
            </div>
          </div>
          <div style={pi.ctrlGroup}>
            <span style={pi.ctrlLabel}>Color</span>
            <div style={pi.seg}>
              <button style={{ ...pi.segBtn, ...(!gray ? pi.segBtnOn : {}) }} onClick={() => setGray(false)}>RGB</button>
              <button style={{ ...pi.segBtn, ...(gray ? pi.segBtnOn : {}) }} onClick={() => setGray(true)}>Grayscale</button>
            </div>
          </div>
        </div>
      </div>

      <div style={pi.stage}>
        <div style={pi.canvasWrap}>
          <canvas
            ref={canvasRef}
            width={CW}
            height={CH}
            style={pi.canvas}
            onMouseMove={onMove}
            onMouseLeave={() => setLoupe(null)}
          />
          {loupe && (
            <>
              {/* highlight ring on the hovered cell */}
              <div
                style={{
                  ...pi.cursorBox,
                  left: `${(loupe.gx / GW) * 100}%`,
                  top: `${(loupe.gy / GH) * 100}%`,
                  width: `${(1 / GW) * 100}%`,
                  height: `${(1 / GH) * 100}%`,
                }}
              />
              {/* the loupe panel */}
              <div
                style={{
                  ...pi.loupe,
                  width: LOUPE_PX,
                  height: LOUPE_PX,
                  left: Math.min(loupe.px + 18, CW - LOUPE_PX - 4),
                  top: Math.min(loupe.py + 18, CH - LOUPE_PX - 4),
                }}
              >
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: `repeat(${view!.n}, 1fr)`,
                    width: '100%',
                    height: '100%',
                  }}
                >
                  {view!.cells.map(({ x, y, rgb }) => {
                    const isCenter = x === loupe.gx && y === loupe.gy;
                    const lum = toGray(rgb);
                    return (
                      <div
                        key={x + '-' + y}
                        style={{
                          background: `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`,
                          outline: isCenter ? '2px solid var(--accent)' : '0.5px solid rgba(0,0,0,.12)',
                          outlineOffset: -1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontFamily: 'var(--mono)',
                          fontSize: view!.n <= 7 ? 8.5 : 7,
                          lineHeight: 1.05,
                          textAlign: 'center',
                          color: lum > 140 ? 'rgba(0,0,0,.62)' : 'rgba(255,255,255,.82)',
                          zIndex: isCenter ? 2 : 1,
                          position: 'relative',
                        }}
                      >
                        {showNums && (gray
                          ? rgb[0]
                          : <span>{rgb[0]}<br />{rgb[1]}<br />{rgb[2]}</span>)}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* readout */}
        <div style={pi.readout}>
          {hovered ? (
            <>
              <div style={pi.roLabel}>
                pixel [{loupe!.gx}, {loupe!.gy}]
                <span style={pi.roShape}>of {GW}×{GH}</span>
              </div>
              <div style={pi.swatchRow}>
                <span style={{ ...pi.swatch, background: `rgb(${hovered[0]},${hovered[1]},${hovered[2]})` }} />
                {gray ? (
                  <span style={pi.chanList}>
                    <Chan label="value" v={hovered[0]} tint="#1b1b22" />
                  </span>
                ) : (
                  <span style={pi.chanList}>
                    <Chan label="R" v={hovered[0]} tint="#d23b3b" />
                    <Chan label="G" v={hovered[1]} tint="#2f9e44" />
                    <Chan label="B" v={hovered[2]} tint="#3b6fd2" />
                  </span>
                )}
              </div>
              {!gray && (
                <div style={pi.formula}>
                  gray = 0.299·<b style={{ color: '#d23b3b' }}>{hovered[0]}</b>
                  {' '}+ 0.587·<b style={{ color: '#2f9e44' }}>{hovered[1]}</b>
                  {' '}+ 0.114·<b style={{ color: '#3b6fd2' }}>{hovered[2]}</b>
                  {' '}= <b>{toGray(hovered)}</b>
                </div>
              )}
              <div style={pi.hint}>
                Every cell in the loupe is one number per channel, 0–255. That's all an image is.
              </div>
            </>
          ) : (
            <div style={pi.hint}>
              Hover the scene. The loupe magnifies the underlying grid and prints each pixel's raw
              RGB values — a picture is literally a spreadsheet of numbers.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Chan({ label, v, tint }: { label: string; v: number; tint: string }) {
  return (
    <span style={pi.chan}>
      <span style={{ ...pi.chanDot, background: tint }} />
      <span style={pi.chanLabel}>{label}</span>
      <span style={pi.chanVal}>{v}</span>
    </span>
  );
}

const pi: Record<string, CSSProperties> = {
  root: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '22px 24px 18px', boxShadow: 'var(--shadow)' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 18, flexWrap: 'wrap', marginBottom: 20 },
  live: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--live)' },
  dot: { width: 7, height: 7, borderRadius: 99, background: 'var(--live)', animation: 'vl-pulse 1.8s infinite' },
  title: { fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, marginTop: 7, letterSpacing: '-.01em' },
  controls: { display: 'flex', gap: 22, flexWrap: 'wrap', alignItems: 'flex-end' },
  ctrlGroup: { display: 'flex', flexDirection: 'column', gap: 7 },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  stepper: { display: 'flex', alignItems: 'center', gap: 2, background: 'var(--paper-2)', borderRadius: 8, padding: 3 },
  stepBtn: { width: 30, height: 30, borderRadius: 6, border: 'none', background: 'var(--card)', color: 'var(--ink)', fontSize: 17, cursor: 'pointer', boxShadow: 'var(--shadow-sm)', fontFamily: 'var(--sans)', lineHeight: 1 },
  stepVal: { fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 600, width: 44, textAlign: 'center' },
  seg: { display: 'flex', gap: 4, background: 'var(--paper-2)', padding: 4, borderRadius: 8 },
  segBtn: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 500, padding: '6px 12px', borderRadius: 5, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .12s' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)', fontWeight: 600 },

  stage: { display: 'flex', gap: 22, alignItems: 'stretch', flexWrap: 'wrap' },
  canvasWrap: { position: 'relative', flex: '1 1 360px', minWidth: 280, lineHeight: 0 },
  canvas: { width: '100%', height: 'auto', display: 'block', borderRadius: 'var(--rad)', border: '1px solid var(--line)', cursor: 'crosshair', imageRendering: 'pixelated' },
  cursorBox: { position: 'absolute', border: '1.5px solid var(--accent)', boxShadow: '0 0 0 1px rgba(255,255,255,.7)', pointerEvents: 'none', borderRadius: 1 },
  loupe: { position: 'absolute', background: 'var(--card)', borderRadius: 'var(--rad)', border: '2px solid var(--ink)', boxShadow: 'var(--shadow-lg)', overflow: 'hidden', pointerEvents: 'none', padding: 2 },

  readout: { flex: '1 1 240px', minWidth: 220, background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 },
  roLabel: { fontFamily: 'var(--mono)', fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 600 },
  roShape: { color: 'var(--ink-faint)', fontWeight: 400, marginLeft: 8 },
  swatchRow: { display: 'flex', alignItems: 'center', gap: 14 },
  swatch: { width: 44, height: 44, borderRadius: 'var(--rad)', border: '1px solid rgba(0,0,0,.12)', flexShrink: 0 },
  chanList: { display: 'flex', flexDirection: 'column', gap: 4 },
  chan: { display: 'flex', alignItems: 'center', gap: 7, fontFamily: 'var(--mono)', fontSize: 13 },
  chanDot: { width: 9, height: 9, borderRadius: 99, flexShrink: 0 },
  chanLabel: { width: 38, color: 'var(--ink-faint)', fontFamily: 'var(--sans)', fontSize: 11.5, fontWeight: 600, letterSpacing: '.04em' },
  chanVal: { fontWeight: 600, color: 'var(--ink)' },
  formula: { fontFamily: 'var(--mono)', fontSize: 11.5, lineHeight: 1.5, color: 'var(--ink-soft)', background: 'var(--card)', border: '1px solid var(--line-soft)', borderRadius: 5, padding: '8px 10px' },
  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', lineHeight: 1.5, marginTop: 'auto' },
};
