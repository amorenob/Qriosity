import { useRef, type KeyboardEvent, type PointerEvent } from 'react';

export interface KnobProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}

/**
 * Rotary dial control with vertical pointer drag and keyboard arrows (Shift ×10).
 */
export function Knob({ label, value, min, max, step = 1, unit = '', onChange }: KnobProps) {
  const dragRef = useRef<{ startY: number; startVal: number } | null>(null);
  const clamped = Math.min(max, Math.max(min, value));
  const norm = (clamped - min) / (max - min || 1);
  // Sweep from -135° to +135°
  const angleDeg = -135 + norm * 270;
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;
  const px = 22 + Math.cos(angleRad) * 12;
  const py = 22 + Math.sin(angleRad) * 12;

  const commit = (raw: number) => {
    const snapped = Math.round(raw / step) * step;
    onChange(Math.min(max, Math.max(min, Number(snapped.toFixed(6)))));
  };

  const onPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startY: e.clientY, startVal: clamped };
  };
  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;
    const dy = dragRef.current.startY - e.clientY;
    const range = max - min;
    commit(dragRef.current.startVal + (dy / 120) * range);
  };
  const onPointerUp = () => {
    dragRef.current = null;
  };
  const onKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    const mult = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      commit(clamped + step * mult);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      commit(clamped - step * mult);
    }
  };

  return (
    <div className="kit-knob">
      <span className="kit-ctrl-label">{label}</span>
      <svg
        width={44}
        height={44}
        viewBox="0 0 44 44"
        className="kit-knob-svg"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={clamped}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <circle cx={22} cy={22} r={17} fill="var(--card)" stroke="var(--live)" strokeWidth={1.75} />
        <line x1={22} y1={22} x2={px} y2={py} stroke="var(--live)" strokeWidth={2} strokeLinecap="round" />
        <circle cx={22} cy={22} r={2.2} fill="var(--ink)" />
      </svg>
      <span className="kit-ctrl-value">
        {clamped}
        {unit ? ` ${unit}` : ''}
      </span>
    </div>
  );
}
