import { useMemo, useRef } from 'react';
import {
  useSpreadStep,
  Stage2D,
  Readout,
  FollowPill,
  readTokens,
} from '@kit';
import {
  makeRegressionInliers,
  fitLinearRegression,
  type RegressionLossKind,
} from '../../lib/dl/losses';

const W = 540;
const H = 280;
const XR = 2.2;
const YR = 2.2;
const HUBER_D = 0.4;

const toPx = (x: number, y: number): [number, number] => [
  ((x + XR) / (2 * XR)) * W,
  H - ((y + YR) / (2 * YR)) * H,
];
const fromPx = (px: number, py: number): [number, number] => [
  (px / W) * 2 * XR - XR,
  ((H - py) / H) * 2 * YR - YR,
];

const FITS: { kind: RegressionLossKind; name: string; color: string; dash?: string }[] = [
  { kind: 'l2', name: 'L2 (MSE)', color: '#d65f3f' },
  { kind: 'l1', name: 'L1 (MAE)', color: '#2f7fb8', dash: '7 4' },
  { kind: 'huber', name: `Huber (δ=${HUBER_D})`, color: '#2f9e6e', dash: '2 4' },
];

interface RegState extends Record<string, unknown> {
  ox: number;
  oy: number;
}

const DEFAULTS: RegState = { ox: 1.5, oy: -1.8 };

export default function RegressionLossFigure({ spreadId = 'reg-loss' }: { spreadId?: string }) {
  const { state, setState, following, refollow } = useSpreadStep<RegState>(spreadId, DEFAULTS);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragging = useRef(false);
  const tokens = readTokens();

  const base = useMemo(() => makeRegressionInliers(77), []);
  const points = useMemo<[number, number][]>(() => [...base, [state.ox, state.oy]], [base, state.ox, state.oy]);
  const fits = useMemo(
    () => FITS.map((f) => ({ ...f, ...fitLinearRegression(points, f.kind, HUBER_D) })),
    [points],
  );

  const onMove = (e: React.PointerEvent) => {
    if (!dragging.current || !svgRef.current) return;
    const r = svgRef.current.getBoundingClientRect();
    const [x, y] = fromPx(((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H);
    setState({
      ox: Math.max(-XR + 0.1, Math.min(XR - 0.1, x)),
      oy: Math.max(-YR + 0.1, Math.min(YR - 0.1, y)),
    });
  };

  const [px, py] = toPx(state.ox, state.oy);

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', gap: 10, touchAction: 'none' }}
      onPointerMove={onMove}
      onPointerUp={() => {
        dragging.current = false;
      }}
      onPointerLeave={() => {
        dragging.current = false;
      }}
    >
      <Stage2D svgRef={svgRef} viewBox={`0 0 ${W} ${H}`} ariaLabel="L2, L1, and Huber linear regression fits with draggable outlier">
        <rect x={0.5} y={0.5} width={W - 1} height={H - 1} rx={10} fill="var(--paper)" stroke={tokens.line} />
        <line x1={toPx(0, 0)[0]} y1={0} x2={toPx(0, 0)[0]} y2={H} stroke={tokens.lineSoft} />
        <line x1={0} y1={toPx(0, 0)[1]} x2={W} y2={toPx(0, 0)[1]} stroke={tokens.lineSoft} />

        {fits.map((f) => {
          const [x1, y1] = toPx(-XR, f.a * -XR + f.b);
          const [x2, y2] = toPx(XR, f.a * XR + f.b);
          return (
            <line
              key={f.kind}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={f.color}
              strokeWidth={2.4}
              strokeDasharray={f.dash}
            />
          );
        })}

        {base.map(([x, y], i) => {
          const [ix, iy] = toPx(x, y);
          return <circle key={i} cx={ix} cy={iy} r={4} fill={tokens.ink} opacity={0.55} />;
        })}

        <g
          style={{ cursor: 'grab' }}
          onPointerDown={(e) => {
            dragging.current = true;
            (e.target as Element).setPointerCapture?.(e.pointerId);
          }}
        >
          <circle cx={px} cy={py} r={14} fill={tokens.accent} opacity={0.16} />
          <circle cx={px} cy={py} r={6.5} fill={tokens.accent} stroke="#fff" strokeWidth={2} />
          <text
            x={px}
            y={py - 15}
            textAnchor="middle"
            style={{ fontFamily: 'var(--sans)', fontSize: 10, fontWeight: 700, fill: tokens.accentInk }}
          >
            drag outlier
          </text>
        </g>
      </Stage2D>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={fits.map((f) => [
            f.name,
            `${f.a.toFixed(2)}x ${f.b >= 0 ? '+' : '−'} ${Math.abs(f.b).toFixed(2)}`,
          ])}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
