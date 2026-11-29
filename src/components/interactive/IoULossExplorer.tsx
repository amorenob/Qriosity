/* ============================================================
   IoULossExplorer — IoU, GIoU and DIoU on two draggable boxes.
   Drag the predicted box over (or away from) the ground truth;
   all three overlap measures update live, exposing plain IoU's
   zero-gradient dead zone when boxes don't overlap. SVG, no
   external assets. React island.
   ============================================================ */
import { useMemo, useRef, useState, type CSSProperties } from 'react';

const W = 560, H = 300;

type Box = { x: number; y: number; w: number; h: number }; // top-left + size, px

const GT: Box = { x: 150, y: 90, w: 150, h: 110 };

function metrics(a: Box, b: Box) {
  const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const inter = ix * iy;
  const union = a.w * a.h + b.w * b.h - inter;
  const iou = inter / union;
  // enclosing box
  const cx1 = Math.min(a.x, b.x), cy1 = Math.min(a.y, b.y);
  const cx2 = Math.max(a.x + a.w, b.x + b.w), cy2 = Math.max(a.y + a.h, b.y + b.h);
  const cArea = (cx2 - cx1) * (cy2 - cy1);
  const giou = iou - (cArea - union) / cArea;
  // center distance / diagonal
  const dx = (a.x + a.w / 2) - (b.x + b.w / 2);
  const dy = (a.y + a.h / 2) - (b.y + b.h / 2);
  const diag2 = (cx2 - cx1) ** 2 + (cy2 - cy1) ** 2;
  const diou = iou - (dx * dx + dy * dy) / diag2;
  return { iou, giou, diou, enclose: { x: cx1, y: cy1, w: cx2 - cx1, h: cy2 - cy1 } };
}

const METERS: [keyof ReturnType<typeof metrics> & ('iou' | 'giou' | 'diou'), string, string][] = [
  ['iou', 'IoU', '#d65f3f'],
  ['giou', 'GIoU', '#2f7fb8'],
  ['diou', 'DIoU', '#2f9e6e'],
];

export default function IoULossExplorer() {
  const [pred, setPred] = useState<Box>({ x: 330, y: 150, w: 130, h: 100 });
  const dragging = useRef<null | [number, number]>(null); // pointer offset in the box
  const svgRef = useRef<SVGSVGElement | null>(null);

  const m = useMemo(() => metrics(pred, GT), [pred]);
  const disjoint = m.iou === 0;

  const onMove = (e: React.PointerEvent) => {
    if (!dragging.current || !svgRef.current) return;
    const r = svgRef.current.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W - dragging.current[0];
    const py = ((e.clientY - r.top) / r.height) * H - dragging.current[1];
    setPred((p) => ({ ...p, x: Math.max(4, Math.min(W - p.w - 4, px)), y: Math.max(4, Math.min(H - p.h - 4, py)) }));
  };

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>IoU · GIoU · DIoU</div>
        </div>
        <span style={{ ...s.eq, ...(disjoint ? { background: '#fcebe3', color: '#b4451f' } : {}) }}>
          {disjoint ? '⚠ boxes disjoint — plain IoU is stuck at 0' : '✓ boxes overlap'}
        </span>
      </div>

      <svg ref={svgRef} width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', touchAction: 'none' }}
        onPointerMove={onMove}
        onPointerUp={() => { dragging.current = null; }}
        onPointerLeave={() => { dragging.current = null; }}>
        <rect x={0.5} y={0.5} width={W - 1} height={H - 1} rx={10} fill="var(--paper)" stroke="var(--line)" />
        {/* enclosing box (GIoU's C) */}
        <rect x={m.enclose.x} y={m.enclose.y} width={m.enclose.w} height={m.enclose.h}
          fill="none" stroke="var(--ink-faint)" strokeDasharray="4 4" strokeWidth={1} />
        {/* center-to-center line (DIoU's d) */}
        <line x1={GT.x + GT.w / 2} y1={GT.y + GT.h / 2} x2={pred.x + pred.w / 2} y2={pred.y + pred.h / 2}
          stroke="#2f9e6e" strokeWidth={1.4} strokeDasharray="2 3" />
        {/* ground truth */}
        <rect x={GT.x} y={GT.y} width={GT.w} height={GT.h} fill="#0d9488" opacity={0.16} />
        <rect x={GT.x} y={GT.y} width={GT.w} height={GT.h} fill="none" stroke="#0d9488" strokeWidth={2.4} />
        <text x={GT.x + 8} y={GT.y + 17} style={{ ...s.boxLabel, fill: '#0d7a70' }}>ground truth</text>
        {/* prediction (draggable) */}
        <g style={{ cursor: 'grab' }}
          onPointerDown={(e) => {
            const r = svgRef.current!.getBoundingClientRect();
            dragging.current = [((e.clientX - r.left) / r.width) * W - pred.x, ((e.clientY - r.top) / r.height) * H - pred.y];
            (e.target as Element).setPointerCapture?.(e.pointerId);
          }}>
          <rect x={pred.x} y={pred.y} width={pred.w} height={pred.h} fill="var(--accent)" opacity={0.16} />
          <rect x={pred.x} y={pred.y} width={pred.w} height={pred.h} fill="none" stroke="var(--accent)" strokeWidth={2.4} />
          <text x={pred.x + 8} y={pred.y + 17} style={{ ...s.boxLabel, fill: 'var(--accent-ink)' }}>prediction — drag</text>
        </g>
      </svg>

      <div style={s.meters}>
        {METERS.map(([k, name, color]) => {
          const v = m[k] as number;
          return (
            <div key={k} style={s.meter}>
              <div style={s.meterTop}>
                <span style={{ ...s.meterName, color }}>{name}</span>
                <span style={s.meterVal}>{v.toFixed(3)}</span>
              </div>
              <div style={s.meterTrack}>
                {/* range −1..1, zero at center */}
                <div style={{ ...s.meterZero }} />
                <div style={{
                  ...s.meterBar,
                  background: color,
                  left: v >= 0 ? '50%' : `${50 + v * 50}%`,
                  width: `${Math.abs(v) * 50}%`,
                }} />
              </div>
            </div>
          );
        })}
      </div>

      <div style={s.hint}>
        Slide the prediction completely off the target: <b>IoU</b> flatlines at 0 —
        every disjoint position scores identically, so its gradient is zero and a
        detector gets no signal about <i>which way</i> to move. <b>GIoU</b> subtracts
        the wasted area of the dashed enclosing box, so it keeps falling as boxes
        drift apart; <b>DIoU</b> penalizes the (dotted) center distance directly,
        giving the steepest, most direct pull back. This is why detection losses
        moved from L1-on-coordinates to IoU-family losses: optimize the metric you'll
        be judged by, but patch its dead zones first.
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
  eq: { fontFamily: 'var(--mono)', fontSize: 11.5, fontWeight: 600, color: 'var(--live)', background: 'var(--live-wash)', padding: '6px 12px', borderRadius: 99, alignSelf: 'center' },

  boxLabel: { fontFamily: 'var(--sans)', fontSize: 10.5, fontWeight: 700 },

  meters: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14, marginTop: 12 },
  meter: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 7 },
  meterTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  meterName: { fontSize: 12, fontWeight: 700, letterSpacing: '.04em' },
  meterVal: { fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 700, color: 'var(--ink)' },
  meterTrack: { position: 'relative', height: 12, background: 'var(--paper-2)', borderRadius: 99, overflow: 'hidden' },
  meterZero: { position: 'absolute', left: '50%', top: 0, width: 1.5, height: '100%', background: 'var(--line)' },
  meterBar: { position: 'absolute', top: 0, height: '100%', transition: 'all .08s' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
