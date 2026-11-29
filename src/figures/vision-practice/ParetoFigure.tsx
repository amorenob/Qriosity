import { useMemo, useState } from 'react';
import { Stage2D, Readout, readTokens } from '@kit';
import { PARETO } from '../../data/pareto';
import { computeParetoFrontier } from '../../lib/vision/pareto';

const W = 540;
const H = 280;
const P = { l: 48, r: 22, t: 18, b: 42 };
const XMIN = 0;
const XMAX = 340;
const YMIN = 38;
const YMAX = 55;

const sx = (v: number) => P.l + ((v - XMIN) / (XMAX - XMIN)) * (W - P.l - P.r);
const sy = (v: number) => H - P.b - ((v - YMIN) / (YMAX - YMIN)) * (H - P.t - P.b);

export default function ParetoFigure() {
  const tokens = readTokens();
  const frontier = useMemo(() => computeParetoFrontier(PARETO), []);
  const frontierNames = useMemo(() => new Set(frontier.map((d) => d.model)), [frontier]);
  const [selected, setSelected] = useState<string>('YOLOv26-m');

  const active = PARETO.find((d) => d.model === selected) ?? PARETO[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <Stage2D viewBox={`0 0 ${W} ${H}`} ariaLabel="COCO mask mAP versus RTX 4090 FPS Pareto frontier">
        <rect x={0.5} y={0.5} width={W - 1} height={H - 1} rx={10} fill="var(--paper)" stroke={tokens.line} />
        {[40, 45, 50, 55].map((y) => (
          <g key={y}>
            <line x1={P.l} x2={W - P.r} y1={sy(y)} y2={sy(y)} stroke={tokens.lineSoft} />
            <text x={P.l - 8} y={sy(y) + 4} textAnchor="end" fontSize="10" fill={tokens.inkFaint} fontFamily="var(--mono)">
              {y}
            </text>
          </g>
        ))}
        {[0, 100, 200, 300].map((x) => (
          <text key={x} x={sx(x)} y={H - P.b + 16} textAnchor="middle" fontSize="10" fill={tokens.inkFaint} fontFamily="var(--mono)">
            {x}
          </text>
        ))}

        <text x={W / 2 + 10} y={H - 6} textAnchor="middle" fontSize="10.5" fill={tokens.inkSoft} fontWeight="600" letterSpacing=".06em">
          FPS (RTX 4090, fp16) →
        </text>
        <text
          x={14}
          y={H / 2}
          textAnchor="middle"
          fontSize="10.5"
          fill={tokens.inkSoft}
          fontWeight="600"
          letterSpacing=".06em"
          transform={`rotate(-90 14 ${H / 2})`}
        >
          mask mAP →
        </text>

        <polyline
          points={frontier.map((d) => `${sx(d.fps)},${sy(d.map)}`).join(' ')}
          fill="none"
          stroke={tokens.accent}
          strokeWidth="1.6"
          strokeDasharray="3 3"
          opacity="0.65"
        />

        {PARETO.map((d) => {
          const isFront = frontierNames.has(d.model);
          const on = selected === d.model;
          return (
            <g
              key={d.model}
              onMouseEnter={() => setSelected(d.model)}
              onClick={() => setSelected(d.model)}
              style={{ cursor: 'pointer' }}
            >
              <circle
                cx={sx(d.fps)}
                cy={sy(d.map)}
                r={on ? 7 : isFront ? 5 : 4}
                fill={isFront ? tokens.accent : 'var(--card)'}
                stroke={isFront ? tokens.accent : tokens.inkFaint}
                strokeWidth="1.6"
              />
              {(isFront || on) && (
                <text
                  x={sx(d.fps) + 9}
                  y={sy(d.map) + 3.5}
                  fontSize="10.5"
                  fill={on ? tokens.ink : tokens.inkSoft}
                  fontWeight={on ? 700 : 500}
                  fontFamily="var(--mono)"
                >
                  {d.model}
                </text>
              )}
            </g>
          );
        })}
      </Stage2D>

      <Readout
        items={[
          ['Model', active.model],
          ['mAP', active.map.toFixed(1)],
          ['Speed', `${active.fps} FPS`],
          ['Params', `${active.params.toFixed(1)}M`],
        ]}
        verdict={
          frontierNames.has(active.model)
            ? { label: 'Pareto frontier', kind: 'good' }
            : { label: 'Dominated', kind: 'neutral' }
        }
      />
    </div>
  );
}
