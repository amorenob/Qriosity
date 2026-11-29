/* ============================================================
   PinholeProjector — perspective projection through a pinhole.
   A wireframe house (+ a background cube) is projected onto the
   image plane: u = f·X/Z, v = f·Y/Z. Sliders move the subject and
   change focal length; a dolly-zoom lock keeps the subject's
   projected size constant so only perspective changes. SVG,
   no external assets. React island.
   ============================================================ */
import { useMemo, useState, type CSSProperties } from 'react';

/* sensor viewport (px) and projection scale (px per f·X/Z unit) */
const SW = 320;
const SH = 250;
const K = 6;

type V3 = [number, number, number]; // X right, Y up, Z away from pinhole

/* wireframe house: unit half-width, walls −1..1, roof apex at 1.8, depth 2 */
function houseEdges(z: number): [V3, V3][] {
  const f = z, b = z + 2;
  const F = (x: number, y: number): V3 => [x, y, f];
  const B = (x: number, y: number): V3 => [x, y, b];
  const e: [V3, V3][] = [];
  // front + back wall rectangles
  for (const P of [F, B]) {
    e.push([P(-1, -1), P(1, -1)], [P(1, -1), P(1, 1)], [P(1, 1), P(-1, 1)], [P(-1, 1), P(-1, -1)]);
    e.push([P(-1, 1), P(0, 1.8)], [P(0, 1.8), P(1, 1)]); // gable
  }
  // connectors + roof ridge
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as [number, number][])
    e.push([F(x, y), B(x, y)]);
  e.push([F(0, 1.8), B(0, 1.8)]);
  // door (orientation cue — proves whether the image is inverted)
  e.push([F(-0.25, -1), F(-0.25, -0.2)], [F(-0.25, -0.2), F(0.25, -0.2)], [F(0.25, -0.2), F(0.25, -1)]);
  return e;
}

/* background cube: half-size 0.8, fixed 6 units behind the house, offset right */
function cubeEdges(z: number): [V3, V3][] {
  const cz = z + 6, s = 0.8, cx = 2.2, cy = -0.2;
  const P = (x: number, y: number, zz: number): V3 => [cx + x * s, cy + y * s, zz];
  const f = cz, b = cz + 2 * s;
  const e: [V3, V3][] = [];
  for (const zz of [f, b])
    e.push([P(-1, -1, zz), P(1, -1, zz)], [P(1, -1, zz), P(1, 1, zz)], [P(1, 1, zz), P(-1, 1, zz)], [P(-1, 1, zz), P(-1, -1, zz)]);
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as [number, number][])
    e.push([P(x, y, f), P(x, y, b)]);
  return e;
}

export default function PinholeProjector() {
  const [z, setZ] = useState(8);          // subject distance (scene units)
  const [fRaw, setFRaw] = useState(40);   // focal length ("mm")
  const [lock, setLock] = useState<null | number>(null); // dolly-zoom: locked f/Z ratio
  const [inverted, setInverted] = useState(false);       // true sensor view

  const f = lock !== null ? lock * z : fRaw;

  /* project a 3D point through the pinhole onto the (virtual) image plane */
  const proj = ([X, Y, Z]: V3): [number, number] => {
    const sgn = inverted ? -1 : 1;
    return [SW / 2 + sgn * f * (X / Z) * K, SH / 2 - sgn * f * (Y / Z) * K];
  };

  const houseLines = useMemo(() => houseEdges(z).map(([a, b]) => [...proj(a), ...proj(b)]),
    [z, f, inverted]); // eslint-disable-line react-hooks/exhaustive-deps
  const cubeLines = useMemo(() => cubeEdges(z).map(([a, b]) => [...proj(a), ...proj(b)]),
    [z, f, inverted]); // eslint-disable-line react-hooks/exhaustive-deps

  const projHeight = (f * 2.8) / z * K; // projected apex-to-floor height in px

  /* top-view minimap geometry */
  const mmW = 620, camX = 70, pxPerUnit = 24;

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>The pinhole camera</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            style={{ ...s.toggle, ...(lock !== null ? s.toggleOn : {}) }}
            onClick={() => setLock((l) => (l === null ? f / z : null))}
            title="Move the subject while focal length compensates to keep its size constant"
          >
            {lock !== null ? '✓ Dolly zoom' : 'Dolly zoom'}
          </button>
          <button style={{ ...s.toggle, ...(inverted ? s.toggleOn : {}) }} onClick={() => setInverted((v) => !v)}>
            {inverted ? '✓ Sensor view' : 'Sensor view'}
          </button>
        </div>
      </div>

      <div style={s.stage}>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Image plane<span style={s.shape}>{inverted ? 'inverted, as the sensor sees it' : 'shown upright'}</span></figcaption>
          <svg width={SW} height={SH} style={s.svg}>
            <rect x={0.5} y={0.5} width={SW - 1} height={SH - 1} rx={8} fill="#0c0c10" />
            <g clipPath="url(#ph-clip)">
              {cubeLines.map(([x1, y1, x2, y2], i) => (
                <line key={'c' + i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#8b8b9e" strokeWidth={1.2} />
              ))}
              {houseLines.map(([x1, y1, x2, y2], i) => (
                <line key={'h' + i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#a5b4fc" strokeWidth={1.6} />
              ))}
            </g>
            <defs><clipPath id="ph-clip"><rect x={1} y={1} width={SW - 2} height={SH - 2} rx={8} /></clipPath></defs>
            {/* crosshair = optical axis */}
            <line x1={SW / 2 - 7} y1={SH / 2} x2={SW / 2 + 7} y2={SH / 2} stroke="#3f3f50" />
            <line x1={SW / 2} y1={SH / 2 - 7} x2={SW / 2} y2={SH / 2 + 7} stroke="#3f3f50" />
          </svg>
        </figure>

        <div style={s.readouts}>
          <div style={s.roRow}><span style={s.roLabel}>projection</span><span style={s.roMono}>u = f·X/Z</span></div>
          <div style={s.roRow}><span style={s.roLabel}>focal length f</span><span style={s.roMono}>{f.toFixed(0)} mm</span></div>
          <div style={s.roRow}><span style={s.roLabel}>subject distance Z</span><span style={s.roMono}>{z.toFixed(1)} m</span></div>
          <div style={s.roRow}><span style={s.roLabel}>subject height on sensor</span><span style={s.roMono}>{projHeight.toFixed(0)} px</span></div>
          <div style={s.roNote}>
            {lock !== null
              ? 'Dolly zoom: f compensates Z, so the house stays the same size — but watch the background cube swell and shrink. That residual change is perspective.'
              : 'Halve the distance or double the focal length: the house grows the same amount. Size on the sensor only knows the ratio f/Z.'}
          </div>
        </div>
      </div>

      {/* top view of the optical layout */}
      <svg width="100%" viewBox={`0 0 ${mmW} 72`} style={s.minimap} preserveAspectRatio="xMinYMid meet">
        <line x1={10} y1={36} x2={mmW - 10} y2={36} stroke="var(--line)" strokeDasharray="3 4" />
        {/* image plane behind the pinhole */}
        <line x1={camX - f * 0.35} y1={14} x2={camX - f * 0.35} y2={58} stroke="var(--accent)" strokeWidth={3} />
        <text x={camX - f * 0.35} y={10} textAnchor="middle" style={s.mmText}>plane</text>
        {/* pinhole */}
        <circle cx={camX} cy={36} r={4.5} fill="var(--ink)" />
        <text x={camX} y={68} textAnchor="middle" style={s.mmText}>pinhole</text>
        {/* subject + background object */}
        <rect x={camX + z * pxPerUnit - 7} y={24} width={14} height={24} fill="#a5b4fc" rx={2} />
        <text x={camX + z * pxPerUnit} y={16} textAnchor="middle" style={s.mmText}>house · Z={z.toFixed(1)}</text>
        <rect x={camX + (z + 6) * pxPerUnit - 6} y={28} width={12} height={16} fill="#8b8b9e" rx={2} />
        <text x={camX + (z + 6) * pxPerUnit} y={62} textAnchor="middle" style={s.mmText}>cube</text>
      </svg>

      <div style={s.controls}>
        <div style={s.sliderWrap}>
          <div style={s.sliderTop}>
            <span style={s.ctrlLabel}>Focal length{lock !== null ? ' (locked to Z)' : ''}</span>
            <span style={s.sliderVal}>{f.toFixed(0)} mm</span>
          </div>
          <input
            type="range" min={18} max={120} step={1} value={Math.min(120, Math.max(18, f))}
            disabled={lock !== null}
            onChange={(e) => setFRaw(Number(e.target.value))}
            style={{ ...s.range, opacity: lock !== null ? 0.4 : 1 }}
          />
        </div>
        <div style={s.sliderWrap}>
          <div style={s.sliderTop}>
            <span style={s.ctrlLabel}>Subject distance</span>
            <span style={s.sliderVal}>{z.toFixed(1)} m</span>
          </div>
          <input
            type="range" min={4} max={20} step={0.1} value={z}
            onChange={(e) => setZ(Number(e.target.value))}
            style={s.range}
          />
        </div>
      </div>

      <div style={s.hint}>
        A pinhole maps the 3D point (X, Y, Z) to the 2D point (f·X/Z, f·Y/Z): depth is
        divided away. Long lenses (big <i>f</i>, big <i>Z</i>) flatten the scene;
        short lenses up close exaggerate it. Toggle <b>Dolly zoom</b> and drag the
        distance slider to separate the two effects — the Hitchcock <i>Vertigo</i> shot.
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

  stage: { display: 'flex', gap: 22, alignItems: 'flex-start', justifyContent: 'center', flexWrap: 'wrap', padding: '4px 0 8px' },
  fig: { margin: 0, display: 'flex', flexDirection: 'column', gap: 9, alignItems: 'center' },
  cap: { fontSize: 11.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-soft)', display: 'flex', alignItems: 'baseline', gap: 8 },
  shape: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
  svg: { borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block' },

  readouts: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '13px 16px', display: 'flex', flexDirection: 'column', gap: 8, minWidth: 240, maxWidth: 300, alignSelf: 'stretch' },
  roRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  roLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  roMono: { fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 600, color: 'var(--ink)' },
  roNote: { marginTop: 4, padding: '9px 12px', borderRadius: 'var(--rad)', background: 'var(--accent-wash)', fontSize: 12.5, lineHeight: 1.5, color: 'var(--ink-soft)' },

  minimap: { display: 'block', margin: '10px 0 4px', background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)' },
  mmText: { fontFamily: 'var(--mono)', fontSize: 9.5, fill: 'var(--ink-faint)' },

  controls: { display: 'flex', gap: 28, flexWrap: 'wrap', margin: '14px 0 12px' },
  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 220 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 10, lineHeight: 1.6 },
};
