import { useState, type KeyboardEvent, type PointerEvent } from 'react';

export interface DragHandleProps {
  /** Position in SVG user coordinates. */
  x: number;
  y: number;
  /** Accessible label for screen readers. */
  label: string;
  /** Axis constraint or free 2D drag. */
  axis?: 'x' | 'y' | 'both';
  /** Current value readout for aria-valuenow (optional). */
  valueNow?: number;
  valueMin?: number;
  valueMax?: number;
  valueText?: string;
  /** Keyboard arrow nudge distance in SVG user units (Shift multiplies ×10). */
  step?: number;
  /** Visual radius in SVG user units (default 10 per 02-visual-style.md §3). */
  radius?: number;
  onDrag: (next: { x: number; y: number }) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
}

/**
 * Touchable SVG handle (docs/handbook/02-visual-style.md §3):
 * - 10px radius circle, --live 2px stroke, --card fill
 * - Hover/focus: --live-wash 18px halo and grab/grabbing cursor
 * - Minimum hit target >= 44px diameter (radius 22)
 * - 1:1 pointer tracking in SVG user coordinates + keyboard Arrow / Shift+Arrow
 */
export function DragHandle({
  x,
  y,
  label,
  axis = 'both',
  valueNow,
  valueMin,
  valueMax,
  valueText,
  step = 1,
  radius = 10,
  onDrag,
  onDragStart,
  onDragEnd,
}: DragHandleProps) {
  const [dragging, setDragging] = useState(false);

  const clientToSvg = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x, y };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const mapped = pt.matrixTransform(ctm.inverse());
    return {
      x: axis === 'y' ? x : mapped.x,
      y: axis === 'x' ? y : mapped.y,
    };
  };

  const handlePointerDown = (e: PointerEvent<SVGGElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    onDragStart?.();
    const svg = e.currentTarget.ownerSVGElement;
    if (svg) onDrag(clientToSvg(svg, e.clientX, e.clientY));
  };

  const handlePointerMove = (e: PointerEvent<SVGGElement>) => {
    if (!dragging) return;
    const svg = e.currentTarget.ownerSVGElement;
    if (svg) onDrag(clientToSvg(svg, e.clientX, e.clientY));
  };

  const handlePointerUp = (e: PointerEvent<SVGGElement>) => {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
    onDragEnd?.();
  };

  const handleKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    const delta = e.shiftKey ? step * 10 : step;
    let dx = 0;
    let dy = 0;
    if (e.key === 'ArrowRight') dx = delta;
    else if (e.key === 'ArrowLeft') dx = -delta;
    else if (e.key === 'ArrowUp') dy = -delta;
    else if (e.key === 'ArrowDown') dy = delta;
    else return;

    e.preventDefault();
    onDragStart?.();
    onDrag({
      x: axis === 'y' ? x : x + dx,
      y: axis === 'x' ? y : y + dy,
    });
    onDragEnd?.();
  };

  const haloR = radius * 1.8;
  const hitR = Math.max(22, radius * 2.2);

  return (
    <g
      className="kit-handle"
      data-dragging={dragging ? 'true' : 'false'}
      transform={`translate(${x}, ${y})`}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuenow={valueNow}
      aria-valuemin={valueMin}
      aria-valuemax={valueMax}
      aria-valuetext={valueText}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
    >
      {/* Generous invisible hit target (>= 44x44 touch target) */}
      <circle r={hitR} fill="transparent" />
      {/* Hover/focus wash halo */}
      <circle className="kit-handle-halo" r={haloR} />
      {/* Core handle circle */}
      <circle r={radius} fill="var(--card)" stroke="var(--live)" strokeWidth={2} />
      {/* Center grip dot */}
      <circle r={Math.max(2, radius * 0.25)} fill="var(--live)" />
    </g>
  );
}
