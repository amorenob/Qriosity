import { useMemo, useState } from 'react';
import {
  useSpreadStep,
  Stage2D,
  Segmented,
  Readout,
  FollowPill,
  readTokens,
} from '@kit';
import { ACTIVATIONS, type ActivationKey } from '../../lib/dl/activations';

const W = 540;
const H = 250;
const XR = 6;
const YMIN = -1.6;
const YMAX = 2.2;

const toPx = (x: number, y: number): [number, number] => [
  ((x + XR) / (2 * XR)) * W,
  H - ((y - YMIN) / (YMAX - YMIN)) * H,
];

interface ActState extends Record<string, unknown> {
  key: ActivationKey;
}

const DEFAULTS: ActState = { key: 'relu' };

export default function ActivationFigure({ spreadId = 'activations' }: { spreadId?: string }) {
  const { state, setState, following, refollow } = useSpreadStep<ActState>(spreadId, DEFAULTS);
  const [hoverX, setHoverX] = useState<number>(1.2);
  const tokens = readTokens();
  const spec = ACTIVATIONS[state.key] ?? ACTIVATIONS.relu;

  const { fPath, dPath, satRegions } = useMemo(() => {
    const N = 240;
    const fPts: string[] = [];
    const dPts: string[] = [];
    const sat: [number, number][] = [];
    let satStart: number | null = null;
    for (let i = 0; i <= N; i++) {
      const x = (i / N) * 2 * XR - XR;
      const [fx, fy] = toPx(x, Math.max(YMIN, Math.min(YMAX, spec.f(x))));
      const [, dy] = toPx(x, Math.max(YMIN, Math.min(YMAX, spec.df(x))));
      fPts.push(`${fx},${fy}`);
      dPts.push(`${fx},${dy}`);
      const isSat = Math.abs(spec.df(x)) < 0.05;
      if (isSat && satStart === null) satStart = x;
      if (!isSat && satStart !== null) {
        sat.push([satStart, x]);
        satStart = null;
      }
    }
    if (satStart !== null) sat.push([satStart, XR]);
    return { fPath: `M${fPts.join(' L')}`, dPath: `M${dPts.join(' L')}`, satRegions: sat };
  }, [spec]);

  const probe = { x: hoverX, f: spec.f(hoverX), d: spec.df(hoverX) };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <Segmented
        label="Activation"
        value={state.key}
        onChange={(v) => setState({ key: v })}
        options={(Object.keys(ACTIVATIONS) as ActivationKey[]).map((k) => ({
          value: k,
          label: ACTIVATIONS[k].name,
        }))}
      />

      <div
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * 2 * XR - XR;
          setHoverX(Math.max(-XR, Math.min(XR, x)));
        }}
        style={{ cursor: 'crosshair' }}
      >
        <Stage2D viewBox={`0 0 ${W} ${H}`} ariaLabel={`${spec.name} curve and derivative`}>
          <rect x={0.5} y={0.5} width={W - 1} height={H - 1} rx={10} fill="var(--paper)" stroke={tokens.line} />
          {satRegions.map(([x0, x1], i) => (
            <rect
              key={i}
              x={toPx(x0, 0)[0]}
              y={1}
              width={toPx(x1, 0)[0] - toPx(x0, 0)[0]}
              height={H - 2}
              fill="#d65f3f"
              opacity={0.08}
            />
          ))}
          <line x1={toPx(0, 0)[0]} y1={0} x2={toPx(0, 0)[0]} y2={H} stroke={tokens.lineSoft} />
          <line x1={0} y1={toPx(0, 0)[1]} x2={W} y2={toPx(0, 0)[1]} stroke={tokens.lineSoft} />
          <line x1={0} y1={toPx(0, 1)[1]} x2={W} y2={toPx(0, 1)[1]} stroke={tokens.lineSoft} strokeDasharray="3 5" />
          <text x={8} y={toPx(0, 1)[1] - 4} style={{ fontFamily: 'var(--mono)', fontSize: 10, fill: tokens.inkFaint }}>
            y = 1
          </text>
          <path d={dPath} fill="none" stroke="#d65f3f" strokeWidth={2} strokeDasharray="5 4" />
          <path d={fPath} fill="none" stroke={tokens.accent} strokeWidth={2.6} />
          <line
            x1={toPx(probe.x, 0)[0]}
            y1={0}
            x2={toPx(probe.x, 0)[0]}
            y2={H}
            stroke={tokens.ink}
            opacity={0.25}
          />
          <circle
            cx={toPx(probe.x, Math.max(YMIN, Math.min(YMAX, probe.f)))[0]}
            cy={toPx(probe.x, Math.max(YMIN, Math.min(YMAX, probe.f)))[1]}
            r={4.5}
            fill={tokens.accent}
          />
          <circle
            cx={toPx(probe.x, Math.max(YMIN, Math.min(YMAX, probe.d)))[0]}
            cy={toPx(probe.x, Math.max(YMIN, Math.min(YMAX, probe.d)))[1]}
            r={4.5}
            fill="#d65f3f"
          />
        </Stage2D>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            ['x', probe.x.toFixed(2)],
            ['f(x)', probe.f.toFixed(3)],
            ["f′(x)", probe.d.toFixed(3)],
            ['Range', spec.range],
          ]}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>

      <p style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: 13.5, lineHeight: 1.5, color: 'var(--ink-soft)' }}>
        <span style={{ color: tokens.accent, fontWeight: 600 }}>Solid</span>: f(x) ·{' '}
        <span style={{ color: '#d65f3f', fontWeight: 600 }}>Dashed</span>: f′(x) · Shaded: |f′| &lt; 0.05. {spec.note}
      </p>
    </div>
  );
}
