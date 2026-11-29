/* ============================================================
   ParetoMini — featured mAP vs FPS scatter (hover to inspect).
   React island. Ported from home.jsx ParetoMini().
   ============================================================ */
import { useState } from 'react';
import { PARETO } from '../../data/pareto';

interface Props {
  compact?: boolean;
}

export default function ParetoMini({ compact = false }: Props) {
  const data = PARETO;
  const W = 520;
  const H = compact ? 250 : 300;
  const P = { l: 46, r: 18, t: 18, b: 40 };
  const xMin = 0, xMax = 340, yMin = 38, yMax = 55;
  const sx = (v: number) => P.l + ((v - xMin) / (xMax - xMin)) * (W - P.l - P.r);
  const sy = (v: number) => H - P.b - ((v - yMin) / (yMax - yMin)) * (H - P.t - P.b);
  const front = data.filter((d) => d.frontier).sort((a, b) => a.fps - b.fps);
  const [hi, setHi] = useState<string | null>(null);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} className="sans">
      {/* gridlines */}
      {[40, 45, 50, 55].map((y) => (
        <g key={y}>
          <line x1={P.l} x2={W - P.r} y1={sy(y)} y2={sy(y)} stroke="var(--line-soft)" />
          <text x={P.l - 8} y={sy(y) + 4} textAnchor="end" fontSize="10" fill="var(--ink-faint)" fontFamily="var(--mono)">{y}</text>
        </g>
      ))}
      {[0, 100, 200, 300].map((x) => (
        <text key={x} x={sx(x)} y={H - P.b + 16} textAnchor="middle" fontSize="10" fill="var(--ink-faint)" fontFamily="var(--mono)">{x}</text>
      ))}
      {/* axis titles */}
      <text x={W / 2 + 10} y={H - 4} textAnchor="middle" fontSize="10.5" fill="var(--ink-soft)" fontWeight="600" letterSpacing=".06em">FPS  (RTX 4090, fp16)  →</text>
      <text x={14} y={H / 2} textAnchor="middle" fontSize="10.5" fill="var(--ink-soft)" fontWeight="600" letterSpacing=".06em" transform={`rotate(-90 14 ${H / 2})`}>mask mAP →</text>
      {/* frontier line */}
      <polyline
        points={front.map((d) => `${sx(d.fps)},${sy(d.map)}`).join(' ')}
        fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="2 3" opacity=".6"
      />
      {/* points */}
      {data.map((d) => {
        const on = hi === d.model;
        return (
          <g key={d.model} onMouseEnter={() => setHi(d.model)} onMouseLeave={() => setHi(null)} style={{ cursor: 'pointer' }}>
            <circle
              cx={sx(d.fps)} cy={sy(d.map)} r={on ? 7 : d.frontier ? 5 : 4}
              fill={d.frontier ? 'var(--accent)' : 'var(--card)'}
              stroke={d.frontier ? 'var(--accent)' : 'var(--ink-faint)'} strokeWidth="1.5"
            />
            {(d.frontier || on) && (
              <text
                x={sx(d.fps) + 9} y={sy(d.map) + 3.5} fontSize="10.5"
                fill={on ? 'var(--ink)' : 'var(--ink-soft)'} fontWeight={on ? 700 : 500} fontFamily="var(--mono)"
              >{d.model}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
