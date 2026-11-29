import { useMemo } from 'react';
import {
  useSpreadStep,
  Stage2D,
  Readout,
  FollowPill,
  readTokens,
} from '@kit';
import { RF_PRESETS, computeRfTable } from '../../lib/dl/convBlocks';

const INPUT_W = 61;
const CELL = 9;
const STRIP_W = INPUT_W * CELL;

interface RfState extends Record<string, unknown> {
  presetIndices: number[];
}

const DEFAULTS: RfState = { presetIndices: [0, 1, 0, 1, 0] };

export default function ReceptiveFieldFigure({ spreadId = 'rf' }: { spreadId?: string }) {
  const { state, setState, following, refollow } = useSpreadStep<RfState>(spreadId, DEFAULTS);
  const tokens = readTokens();

  const stack = useMemo(
    () => state.presetIndices.map((idx) => RF_PRESETS[idx] ?? RF_PRESETS[0]),
    [state.presetIndices],
  );
  const rows = useMemo(() => computeRfTable(stack), [stack]);
  const finalR = rows.length ? rows[rows.length - 1].r : 1;
  const finalJ = rows.length ? rows[rows.length - 1].j : 1;
  const center = (INPUT_W - 1) / 2;
  const half = Math.min(center, Math.floor(finalR / 2));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        {RF_PRESETS.map((p, idx) => (
          <button
            key={p.name}
            type="button"
            className="kit-icon-btn"
            style={{ fontFamily: 'var(--mono)', fontSize: 11 }}
            onClick={() => {
              if (state.presetIndices.length < 9) {
                setState({ presetIndices: [...state.presetIndices, idx] });
              }
            }}
          >
            + {p.name}
          </button>
        ))}
        <button
          type="button"
          className="kit-icon-btn"
          style={{ fontFamily: 'var(--mono)', fontSize: 11, color: '#b4451f' }}
          onClick={() => setState({ presetIndices: state.presetIndices.slice(0, -1) })}
        >
          − pop
        </button>
        <button
          type="button"
          className="kit-icon-btn"
          style={{ fontFamily: 'var(--mono)', fontSize: 11 }}
          onClick={() => setState({ presetIndices: [0] })}
        >
          reset
        </button>
      </div>

      <div
        style={{
          background: 'var(--paper)',
          border: '1px solid var(--line-soft)',
          borderRadius: 'var(--rad)',
          padding: '8px 12px',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: 'var(--mono)',
          fontSize: 11.5,
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '22px 1fr 28px 28px 28px 48px 44px',
            gap: 4,
            paddingBottom: 5,
            borderBottom: '1px solid var(--line)',
            fontFamily: 'var(--sans)',
            fontSize: 10,
            fontWeight: 700,
            textTransform: 'uppercase',
            color: tokens.inkFaint,
          }}
        >
          <span>#</span>
          <span>layer</span>
          <span>k</span>
          <span>s</span>
          <span>d</span>
          <span style={{ textAlign: 'right' }}>RF</span>
          <span style={{ textAlign: 'right' }}>jump</span>
        </div>
        {rows.map(({ layer, r, j }, i) => (
          <div
            key={i}
            style={{
              display: 'grid',
              gridTemplateColumns: '22px 1fr 28px 28px 28px 48px 44px',
              gap: 4,
              padding: '4px 0',
              borderBottom: '1px solid var(--line-soft)',
              color: tokens.ink,
            }}
          >
            <span style={{ color: tokens.inkFaint }}>{i + 1}</span>
            <span style={{ fontWeight: 600 }}>{layer.name}</span>
            <span>{layer.k}</span>
            <span>{layer.s}</span>
            <span>{layer.d}</span>
            <span style={{ textAlign: 'right', fontWeight: 700, color: tokens.accentInk }}>{r}</span>
            <span style={{ textAlign: 'right' }}>{j}</span>
          </div>
        ))}
      </div>

      <Stage2D viewBox={`0 0 ${STRIP_W} ${CELL * 2.8}`} ariaLabel="1D input strip with receptive field highlighted">
        {Array.from({ length: INPUT_W }, (_, i) => {
          const inRf = Math.abs(i - center) <= half;
          return (
            <rect
              key={i}
              x={i * CELL + 0.5}
              y={CELL * 0.9}
              width={CELL - 1}
              height={CELL}
              rx={1.5}
              fill={i === center ? tokens.ink : inRf ? tokens.accent : 'var(--paper-2)'}
              opacity={i === center ? 1 : inRf ? 0.58 : 1}
            />
          );
        })}
        <text
          x={center * CELL + CELL / 2}
          y={CELL * 0.55}
          textAnchor="middle"
          style={{ fontFamily: 'var(--mono)', fontSize: 8, fill: tokens.inkFaint }}
        >
          center ({finalR} px RF)
        </text>
      </Stage2D>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            ['Receptive field', `${finalR} × ${finalR} px`],
            ['Output stride', `${finalJ}×`],
            ['Layers', stack.length],
          ]}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
