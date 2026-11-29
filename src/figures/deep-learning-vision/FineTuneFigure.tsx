import { useMemo } from 'react';
import {
  useSpreadStep,
  Slider,
  Readout,
  FollowPill,
  ControlsRow,
  readTokens,
} from '@kit';
import {
  RESNET50_BLOCKS,
  RESNET50_TOTAL_M,
  recommendFineTuneCut,
  trainableParamsM,
} from '../../lib/dl/trainingDynamics';

const PRESETS: [string, number][] = [
  ['Linear probe', 5],
  ['Stage 4', 4],
  ['Half + head', 3],
  ['Full fine-tune', 0],
];

const fmtM = (m: number) => (m >= 1 ? `${m.toFixed(1)}M` : `${(m * 1000).toFixed(0)}K`);

interface FtState extends Record<string, unknown> {
  cut: number;
  logN: number;
  customMask?: Record<string, boolean> | null;
}

const DEFAULTS: FtState = { cut: 4, logN: 3.3, customMask: null };

export default function FineTuneFigure({ spreadId = 'fine-tune' }: { spreadId?: string }) {
  const { state, setState, following, refollow } = useSpreadStep<FtState>(spreadId, DEFAULTS);
  const tokens = readTokens();

  const train: Record<string, boolean> = useMemo(() => {
    if (state.customMask) return state.customMask;
    return Object.fromEntries(RESNET50_BLOCKS.map((b, i) => [b.id, i >= state.cut]));
  }, [state.cut, state.customMask]);

  const n = Math.round(Math.pow(10, state.logN));
  const rec = recommendFineTuneCut(n);
  const trainM = trainableParamsM(train);
  const pct = (trainM / RESNET50_TOTAL_M) * 100;
  const frozenCount = RESNET50_BLOCKS.filter((b) => !train[b.id]).length;

  const currentCut = useMemo(() => {
    let c = RESNET50_BLOCKS.length;
    for (let i = 0; i < RESNET50_BLOCKS.length; i++) {
      if (train[RESNET50_BLOCKS[i].id]) {
        c = i;
        break;
      }
    }
    const clean = RESNET50_BLOCKS.every((b, i) => Boolean(train[b.id]) === (i >= c));
    return clean ? c : -1;
  }, [train]);

  const matchesRec = currentCut === rec.cut;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {PRESETS.map(([name, c]) => (
          <button
            key={name}
            type="button"
            className={`kit-icon-btn ${currentCut === c ? 'kit-icon-btn--active' : ''}`}
            onClick={() => setState({ cut: c, customMask: null })}
          >
            {name}
          </button>
        ))}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 7,
          padding: 10,
          background: 'var(--paper)',
          border: '1px solid var(--line-soft)',
          borderRadius: 'var(--rad)',
        }}
      >
        {RESNET50_BLOCKS.map((b) => {
          const on = Boolean(train[b.id]);
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => setState({ customMask: { ...train, [b.id]: !on } })}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
                padding: '8px 10px',
                borderRadius: 8,
                border: on ? '1.5px solid var(--accent)' : '1px solid var(--line)',
                background: on ? 'var(--accent-wash)' : 'var(--paper-2)',
                opacity: on ? 1 : 0.72,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--sans)', fontSize: 12, fontWeight: 700, color: tokens.ink }}>
                <span>{b.label}</span>
                <span>{on ? '✎' : '🔒'}</span>
              </div>
              <span style={{ fontFamily: 'var(--sans)', fontSize: 10, color: tokens.inkFaint }}>{b.sub}</span>
              <span className="mono" style={{ fontSize: 11, fontWeight: 600, color: on ? tokens.accentInk : tokens.inkFaint }}>
                {fmtM(b.paramsM)}
              </span>
            </button>
          );
        })}
      </div>

      <ControlsRow>
        <Slider
          label="Your labeled dataset size"
          value={state.logN}
          min={2}
          max={6}
          step={0.05}
          formatValue={(v) => `${Math.round(Math.pow(10, v)).toLocaleString()} imgs`}
          onChange={(v) => setState({ logN: v })}
        />
      </ControlsRow>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            ['Trainable', `${fmtM(trainM)} / ${fmtM(RESNET50_TOTAL_M)} (${pct.toFixed(0)}%)`],
            ['Frozen', `${frozenCount} / ${RESNET50_BLOCKS.length}`],
          ]}
          verdict={
            matchesRec
              ? { label: `Matches rule: ${rec.name}`, kind: 'good' }
              : { label: `Try: ${rec.name}`, kind: 'neutral' }
          }
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
