import { useId } from 'react';

export interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  formatValue?: (v: number) => string;
  onChange: (value: number) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  disabled = false,
  formatValue,
  onChange,
  onDragStart,
  onDragEnd,
}: SliderProps) {
  const id = useId();
  const clamped = Math.min(max, Math.max(min, value));
  const decimals = step < 1 ? Math.max(1, -Math.floor(Math.log10(step))) : 0;
  const formatted = formatValue ? formatValue(value) : value.toFixed(decimals);

  return (
    <div className="kit-slider">
      <div className="kit-slider-top">
        <label htmlFor={id} className="kit-ctrl-label">
          {label}
        </label>
        <span className="kit-ctrl-value">
          {formatted}
          {unit ? ` ${unit}` : ''}
        </span>
      </div>
      <input
        id={id}
        type="range"
        className="kit-slider-input"
        min={min}
        max={max}
        step={step}
        value={clamped}
        disabled={disabled}
        onPointerDown={onDragStart}
        onPointerUp={onDragEnd}
        onPointerCancel={onDragEnd}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
