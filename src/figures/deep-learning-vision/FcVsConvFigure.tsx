import { useState } from 'react';
import {
  useSpreadStep,
  Stage2D,
  Segmented,
  Slider,
  Readout,
  FollowPill,
  ControlsRow,
  readTokens,
} from '@kit';
import { fcVsConvParams } from '../../lib/dl/neurons';

const G = 8;
const CELL = 17;
const PAD = 10;
const SIZE = G * CELL + PAD * 2;
const GAP = 42;
const TOTAL_W = SIZE * 2 + GAP;

const KERNEL_COLORS = [
  '#e06c55', '#e09a43', '#d4b83b',
  '#7bb354', '#3ca87b', '#3a9db8',
  '#4f78d4', '#7e5ec9', '#bd5ca3',
];

function fmtCount(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)} B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)} M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)} k`;
  return String(n);
}

interface FcConvState extends Record<string, unknown> {
  mode: 'fc' | 'conv';
  res: number;
}

const DEFAULTS: FcConvState = { mode: 'conv', res: 64 };

export default function FcVsConvFigure({ spreadId = 'fc-vs-conv' }: { spreadId?: string }) {
  const { state, setState, following, refollow } = useSpreadStep<FcConvState>(spreadId, DEFAULTS);
  const [hovered, setHovered] = useState<[number, number]>([3, 3]);
  const tokens = readTokens();

  const { fcParams, convParams, ratio } = fcVsConvParams(state.res, 3);

  const inputHighlight = (ix: number, iy: number): { on: boolean; color?: string } => {
    if (state.mode === 'fc') return { on: true, color: tokens.accent };
    const dx = ix - hovered[0];
    const dy = iy - hovered[1];
    if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) {
      return { on: true, color: KERNEL_COLORS[(dy + 1) * 3 + (dx + 1)] };
    }
    return { on: false };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Segmented
        label="Layer type"
        value={state.mode}
        onChange={(v) => setState({ mode: v })}
        options={[
          { value: 'fc', label: 'Fully connected (FC)' },
          { value: 'conv', label: '3×3 Convolution' },
        ]}
      />

      <Stage2D viewBox={`0 0 ${TOTAL_W} ${SIZE + 22}`} ariaLabel="Fully connected versus 3x3 convolutional connectivity">
        <text
          x={SIZE / 2}
          y={12}
          textAnchor="middle"
          style={{ fontFamily: 'var(--mono)', fontSize: 10, fill: tokens.inkFaint, textTransform: 'uppercase' }}
        >
          input pixels
        </text>
        <g transform="translate(0, 22)">
          <rect x={0.5} y={0.5} width={SIZE - 1} height={SIZE - 1} rx={9} fill="var(--paper)" stroke={tokens.line} />
          {Array.from({ length: G * G }, (_, k) => {
            const ix = k % G;
            const iy = (k / G) | 0;
            const h = inputHighlight(ix, iy);
            return (
              <rect
                key={k}
                x={PAD + ix * CELL + 1}
                y={PAD + iy * CELL + 1}
                width={CELL - 2}
                height={CELL - 2}
                rx={3}
                fill={h.on ? h.color! : 'var(--paper-2)'}
                opacity={h.on ? (state.mode === 'fc' ? 0.52 : 0.92) : 1}
              />
            );
          })}
        </g>

        <text
          x={SIZE + GAP / 2}
          y={SIZE / 2 + 24}
          textAnchor="middle"
          style={{ fontFamily: 'var(--sans)', fontSize: 16, fontWeight: 600, fill: tokens.inkFaint }}
        >
          →
        </text>

        <text
          x={SIZE + GAP + SIZE / 2}
          y={12}
          textAnchor="middle"
          style={{ fontFamily: 'var(--mono)', fontSize: 10, fill: tokens.inkFaint, textTransform: 'uppercase' }}
        >
          output map (hover)
        </text>
        <g transform={`translate(${SIZE + GAP}, 22)`}>
          <rect x={0.5} y={0.5} width={SIZE - 1} height={SIZE - 1} rx={9} fill="var(--paper)" stroke={tokens.line} />
          {Array.from({ length: G * G }, (_, k) => {
            const ox = k % G;
            const oy = (k / G) | 0;
            const isH = hovered[0] === ox && hovered[1] === oy;
            return (
              <rect
                key={k}
                x={PAD + ox * CELL + 1}
                y={PAD + oy * CELL + 1}
                width={CELL - 2}
                height={CELL - 2}
                rx={3}
                fill={isH ? tokens.ink : 'var(--paper-2)'}
                onMouseEnter={() => setHovered([ox, oy])}
                onClick={() => setHovered([ox, oy])}
                style={{ cursor: 'crosshair' }}
              />
            );
          })}
        </g>
      </Stage2D>

      <ControlsRow>
        <Slider
          label="Real image resolution"
          value={state.res}
          min={16}
          max={512}
          step={16}
          formatValue={(v) => `${v} × ${v} px`}
          onChange={(v) => setState({ res: v })}
        />
      </ControlsRow>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            ['FC params', fmtCount(fcParams)],
            ['3×3 Conv', fmtCount(convParams)],
            ['Ratio', `${fmtCount(Math.round(ratio))}× smaller`],
          ]}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
