import { useMemo, useRef } from 'react';
import {
  useSpreadStep,
  Stage2D,
  Readout,
  FollowPill,
  readTokens,
} from '@kit';
import { boxIoUMetrics, type Box2D } from '../../lib/dl/losses';

const W = 540;
const H = 280;
const GT: Box2D = { x: 145, y: 82, w: 145, h: 106 };

interface IoUState extends Record<string, unknown> {
  px: number;
  py: number;
}

const DEFAULTS: IoUState = { px: 320, py: 138 };

export default function IoULossFigure({ spreadId = 'iou-loss' }: { spreadId?: string }) {
  const { state, setState, following, refollow } = useSpreadStep<IoUState>(spreadId, DEFAULTS);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragging = useRef<null | [number, number]>(null);
  const tokens = readTokens();

  const pred: Box2D = { x: state.px, y: state.py, w: 128, h: 96 };
  const m = useMemo(() => boxIoUMetrics(pred, GT), [state.px, state.py]);
  const disjoint = m.iou === 0;

  const onMove = (e: React.PointerEvent) => {
    if (!dragging.current || !svgRef.current) return;
    const r = svgRef.current.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * W - dragging.current[0];
    const ny = ((e.clientY - r.top) / r.height) * H - dragging.current[1];
    setState({
      px: Math.max(4, Math.min(W - pred.w - 4, nx)),
      py: Math.max(4, Math.min(H - pred.h - 4, ny)),
    });
  };

  const meters: [string, number, string][] = [
    ['IoU', m.iou, '#d65f3f'],
    ['GIoU', m.giou, '#2f7fb8'],
    ['DIoU', m.diou, '#2f9e6e'],
  ];

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', gap: 10, touchAction: 'none' }}
      onPointerMove={onMove}
      onPointerUp={() => {
        dragging.current = null;
      }}
      onPointerLeave={() => {
        dragging.current = null;
      }}
    >
      <Stage2D svgRef={svgRef} viewBox={`0 0 ${W} ${H}`} ariaLabel="Draggable prediction box comparing IoU, GIoU, and DIoU">
        <rect x={0.5} y={0.5} width={W - 1} height={H - 1} rx={10} fill="var(--paper)" stroke={tokens.line} />
        <rect
          x={m.enclose.x}
          y={m.enclose.y}
          width={m.enclose.w}
          height={m.enclose.h}
          fill="none"
          stroke={tokens.inkFaint}
          strokeDasharray="4 4"
          strokeWidth={1}
        />
        <line
          x1={GT.x + GT.w / 2}
          y1={GT.y + GT.h / 2}
          x2={pred.x + pred.w / 2}
          y2={pred.y + pred.h / 2}
          stroke="#2f9e6e"
          strokeWidth={1.4}
          strokeDasharray="2 3"
        />
        <rect x={GT.x} y={GT.y} width={GT.w} height={GT.h} fill="#0d9488" opacity={0.16} />
        <rect x={GT.x} y={GT.y} width={GT.w} height={GT.h} fill="none" stroke="#0d9488" strokeWidth={2.4} />
        <text x={GT.x + 8} y={GT.y + 17} style={{ fontFamily: 'var(--sans)', fontSize: 10.5, fontWeight: 700, fill: '#0d7a70' }}>
          ground truth
        </text>
        <g
          style={{ cursor: 'grab' }}
          onPointerDown={(e) => {
            if (!svgRef.current) return;
            const r = svgRef.current.getBoundingClientRect();
            dragging.current = [
              ((e.clientX - r.left) / r.width) * W - pred.x,
              ((e.clientY - r.top) / r.height) * H - pred.y,
            ];
            (e.target as Element).setPointerCapture?.(e.pointerId);
          }}
        >
          <rect x={pred.x} y={pred.y} width={pred.w} height={pred.h} fill={tokens.accent} opacity={0.16} />
          <rect x={pred.x} y={pred.y} width={pred.w} height={pred.h} fill="none" stroke={tokens.accent} strokeWidth={2.4} />
          <text x={pred.x + 8} y={pred.y + 17} style={{ fontFamily: 'var(--sans)', fontSize: 10.5, fontWeight: 700, fill: tokens.accentInk }}>
            prediction — drag
          </text>
        </g>
      </Stage2D>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
        {meters.map(([label, val, color]) => (
          <div
            key={label}
            style={{
              background: 'var(--paper)',
              border: '1px solid var(--line-soft)',
              borderRadius: 'var(--rad)',
              padding: '8px 10px',
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: 11.5 }}>
              <span style={{ color, fontWeight: 700 }}>{label}</span>
              <span style={{ fontWeight: 700 }}>{val.toFixed(3)}</span>
            </div>
            <div style={{ position: 'relative', height: 10, background: 'var(--paper-2)', borderRadius: 99, overflow: 'hidden' }}>
              <div style={{ position: 'absolute', left: '50%', top: 0, width: 1.5, height: '100%', background: tokens.line }} />
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  height: '100%',
                  background: color,
                  left: val >= 0 ? '50%' : `${50 + val * 50}%`,
                  width: `${Math.abs(val) * 50}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            ['IoU', m.iou.toFixed(3)],
            ['GIoU', m.giou.toFixed(3)],
            ['DIoU', m.diou.toFixed(3)],
          ]}
          verdict={disjoint ? { label: 'Disjoint (IoU=0)', kind: 'bad' } : { label: 'Overlapping', kind: 'good' }}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
