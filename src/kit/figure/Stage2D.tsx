import { useEffect, useRef, type ReactNode } from 'react';

export interface Stage2DProps {
  /** SVG viewBox ("minX minY width height"). Required in SVG mode. */
  viewBox?: string;
  /** Default 'svg'. Use 'canvas' for pixel images, fields, or >2k elements. */
  mode?: 'svg' | 'canvas';
  /** Logical CSS width / height for canvas mode (DPR-scaled automatically). */
  width?: number;
  height?: number;
  /** Draw subtle technical grid in SVG mode (--line-soft minor, --line major every 5). */
  grid?: boolean;
  /** Spacing between minor grid lines in viewBox units. */
  gridStep?: number;
  /** Number of minor cells per major grid line (default 5 per 02-visual-style.md §3). */
  gridMajor?: number;
  /** Accessible label for the SVG/Canvas graphic. */
  ariaLabel?: string;
  /** Redraw callback in canvas mode; called only when `drawDeps` change (no idle rAF). */
  onDraw?: (ctx: CanvasRenderingContext2D, width: number, height: number) => void;
  drawDeps?: unknown[];
  /** Optional readout chip placed top-right of the stage by default. */
  readout?: ReactNode;
  /** Optional extra overlay inside the stage (still clipped to plate). */
  overlay?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** Optional ref to the inner SVG element. */
  svgRef?: React.RefObject<SVGSVGElement>;
}

function parseViewBox(vb: string): [number, number, number, number] {
  const parts = vb.trim().split(/[\s,]+/).map(Number);
  if (parts.length === 4 && parts.every(Number.isFinite)) {
    return [parts[0], parts[1], parts[2], parts[3]];
  }
  return [0, 0, 400, 260];
}

export function Stage2D({
  viewBox = '0 0 400 260',
  mode = 'svg',
  width = 400,
  height = 260,
  grid = false,
  gridStep,
  gridMajor = 5,
  ariaLabel,
  onDraw,
  drawDeps = [],
  readout,
  overlay,
  children,
  className = '',
  svgRef,
}: Stage2DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (mode !== 'canvas' || !onDraw) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    onDraw(ctx, width, height);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, width, height, ...drawDeps]);

  let gridLines: ReactNode = null;
  if (mode === 'svg' && grid) {
    const [minX, minY, w, h] = parseViewBox(viewBox);
    const step = gridStep ?? Math.pow(10, Math.floor(Math.log10(Math.max(w, h) / 12)));
    const safeStep = step > 0 ? step : 1;
    const startX = Math.ceil(minX / safeStep) * safeStep;
    const startY = Math.ceil(minY / safeStep) * safeStep;
    const endX = minX + w;
    const endY = minY + h;
    const lines: ReactNode[] = [];

    for (let x = startX, i = 0; x <= endX + safeStep * 0.001 && i < 200; x += safeStep, i++) {
      const idx = Math.round(x / safeStep);
      const isMajor = idx % gridMajor === 0;
      lines.push(
        <line
          key={`gx-${idx}`}
          x1={x}
          y1={minY}
          x2={x}
          y2={endY}
          stroke={isMajor ? 'var(--line)' : 'var(--line-soft)'}
          strokeWidth={1}
        />,
      );
    }
    for (let y = startY, i = 0; y <= endY + safeStep * 0.001 && i < 200; y += safeStep, i++) {
      const idx = Math.round(y / safeStep);
      const isMajor = idx % gridMajor === 0;
      lines.push(
        <line
          key={`gy-${idx}`}
          x1={minX}
          y1={y}
          x2={endX}
          y2={y}
          stroke={isMajor ? 'var(--line)' : 'var(--line-soft)'}
          strokeWidth={1}
        />,
      );
    }
    gridLines = <g aria-hidden="true">{lines}</g>;
  }

  return (
    <div className={`kit-stage ${className}`.trim()}>
      {mode === 'svg' ? (
        <svg
          ref={svgRef}
          className="kit-stage-svg"
          viewBox={viewBox}
          role={ariaLabel ? 'img' : undefined}
          aria-label={ariaLabel}
          preserveAspectRatio="xMidYMid meet"
        >
          {gridLines}
          {children}
        </svg>
      ) : (
        <canvas
          ref={canvasRef}
          className="kit-stage-canvas"
          style={{ width: '100%', aspectRatio: `${width} / ${height}` }}
          role={ariaLabel ? 'img' : undefined}
          aria-label={ariaLabel}
        />
      )}
      {readout && <div className="kit-stage-readout-slot">{readout}</div>}
      {overlay}
    </div>
  );
}
