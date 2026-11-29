import type { ReactNode } from 'react';

export interface PlotSeries {
  id: string;
  points: [number, number][];
  stroke?: string;
  strokeWidth?: number;
  dashed?: boolean;
  label?: string;
}

export interface PlotKitProps {
  width?: number;
  height?: number;
  xDomain: [number, number];
  yDomain: [number, number];
  xLabel?: string;
  yLabel?: string;
  xTicks?: number[];
  yTicks?: number[];
  series: PlotSeries[];
  ariaLabel?: string;
  children?: ReactNode;
}

/**
 * Technical-plate 2D SVG plot helper (axes, ticks, grid, curves).
 * Purely declarative; uses kit CSS custom properties.
 */
export function PlotKit({
  width = 420,
  height = 240,
  xDomain,
  yDomain,
  xLabel,
  yLabel,
  xTicks,
  yTicks,
  series,
  ariaLabel,
  children,
}: PlotKitProps) {
  const pad = { top: 18, right: 18, bottom: 36, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const mapX = (x: number) =>
    pad.left + ((x - xDomain[0]) / (xDomain[1] - xDomain[0] || 1)) * plotW;
  const mapY = (y: number) =>
    pad.top + plotH - ((y - yDomain[0]) / (yDomain[1] - yDomain[0] || 1)) * plotH;

  const defaultTicks = ([lo, hi]: [number, number], count = 4) => {
    const out: number[] = [];
    for (let i = 0; i <= count; i++) {
      out.push(lo + ((hi - lo) * i) / count);
    }
    return out;
  };

  const xt = xTicks ?? defaultTicks(xDomain, 4);
  const yt = yTicks ?? defaultTicks(yDomain, 4);

  const fmt = (n: number) => (Math.abs(n) >= 100 ? n.toFixed(0) : Number(n.toFixed(2)).toString());

  return (
    <svg
      className="kit-stage-svg"
      viewBox={`0 0 ${width} ${height}`}
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
    >
      {/* Grid */}
      <g aria-hidden="true">
        {xt.map((x, i) => (
          <line
            key={`gx-${i}`}
            x1={mapX(x)}
            y1={pad.top}
            x2={mapX(x)}
            y2={pad.top + plotH}
            stroke="var(--line-soft)"
            strokeWidth={1}
          />
        ))}
        {yt.map((y, i) => (
          <line
            key={`gy-${i}`}
            x1={pad.left}
            y1={mapY(y)}
            x2={pad.left + plotW}
            y2={mapY(y)}
            stroke="var(--line-soft)"
            strokeWidth={1}
          />
        ))}
      </g>

      {/* Axes */}
      <line
        x1={pad.left}
        y1={pad.top + plotH}
        x2={pad.left + plotW}
        y2={pad.top + plotH}
        stroke="var(--ink-soft)"
        strokeWidth={1}
      />
      <line
        x1={pad.left}
        y1={pad.top}
        x2={pad.left}
        y2={pad.top + plotH}
        stroke="var(--ink-soft)"
        strokeWidth={1}
      />

      {/* Tick labels */}
      {xt.map((x, i) => (
        <text
          key={`tx-${i}`}
          x={mapX(x)}
          y={pad.top + plotH + 15}
          textAnchor="middle"
          style={{ fontFamily: 'var(--mono)', fontSize: 10.5, fill: 'var(--ink-faint)' }}
        >
          {fmt(x)}
        </text>
      ))}
      {yt.map((y, i) => (
        <text
          key={`ty-${i}`}
          x={pad.left - 7}
          y={mapY(y) + 3.5}
          textAnchor="end"
          style={{ fontFamily: 'var(--mono)', fontSize: 10.5, fill: 'var(--ink-faint)' }}
        >
          {fmt(y)}
        </text>
      ))}

      {xLabel && (
        <text
          x={pad.left + plotW / 2}
          y={height - 4}
          textAnchor="middle"
          style={{ fontFamily: 'var(--sans)', fontSize: 11, fontWeight: 500, fill: 'var(--ink-soft)' }}
        >
          {xLabel}
        </text>
      )}
      {yLabel && (
        <text
          x={13}
          y={pad.top + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 13 ${pad.top + plotH / 2})`}
          style={{ fontFamily: 'var(--sans)', fontSize: 11, fontWeight: 500, fill: 'var(--ink-soft)' }}
        >
          {yLabel}
        </text>
      )}

      {/* Curves */}
      {series.map((s) => {
        if (s.points.length === 0) return null;
        const d = s.points
          .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${mapX(x).toFixed(2)},${mapY(y).toFixed(2)}`)
          .join(' ');
        return (
          <path
            key={s.id}
            d={d}
            fill="none"
            stroke={s.stroke ?? 'var(--accent)'}
            strokeWidth={s.strokeWidth ?? 1.75}
            strokeDasharray={s.dashed ? '4 3' : undefined}
          />
        );
      })}

      {children}
    </svg>
  );
}
