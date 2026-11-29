import { useMemo } from 'react';
import {
  useSpreadStep,
  Stage2D,
  Slider,
  Readout,
  FollowPill,
  ControlsRow,
  readTokens,
} from '@kit';
import {
  MAX_POLY_DEG,
  biasVarTruth,
  makeBiasVarianceData,
  polyfit,
  evalPoly,
  polyRmse,
} from '../../lib/dl/regularization';

const PW = 300;
const PH = 220;
const EW = 225;
const EH = 220;

interface BvState extends Record<string, unknown> {
  deg: number;
}

const DEFAULTS: BvState = { deg: 3 };

export default function BiasVarianceFigure({ spreadId = 'bias-var' }: { spreadId?: string }) {
  const { state, setState, following, refollow } = useSpreadStep<BvState>(spreadId, DEFAULTS);
  const tokens = readTokens();

  const data = useMemo(() => makeBiasVarianceData(2024, 16), []);
  const fits = useMemo(
    () => Array.from({ length: MAX_POLY_DEG + 1 }, (_, d) => polyfit(data.train, d)),
    [data],
  );
  const errs = useMemo(
    () => fits.map((c) => ({ train: polyRmse(c, data.train), val: polyRmse(c, data.val) })),
    [fits, data],
  );
  const bestD = useMemo(
    () => errs.reduce((b, e, d) => (e.val < errs[b].val ? d : b), 0),
    [errs],
  );

  const deg = Math.max(0, Math.min(MAX_POLY_DEG, Math.round(state.deg)));
  const coef = fits[deg];

  const fx = (x: number) => x * (PW - 24) + 12;
  const fy = (y: number) => PH - 14 - ((y + 0.1) / 1.2) * (PH - 28);

  const fitPath = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 150; i++) {
      const x = i / 150;
      pts.push(`${fx(x)},${fy(Math.min(1.1, Math.max(-0.1, evalPoly(coef, x))))}`);
    }
    return `M${pts.join(' L')}`;
  }, [coef]);

  const truthPath = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 150; i++) {
      const x = i / 150;
      pts.push(`${fx(x)},${fy(biasVarTruth(x))}`);
    }
    return `M${pts.join(' L')}`;
  }, []);

  const maxErr = Math.min(0.5, Math.max(...errs.map((e) => Math.max(e.train, e.val)))) * 1.1;
  const ex = (d: number) => 30 + (d / MAX_POLY_DEG) * (EW - 44);
  const ey = (e: number) => EH - 24 - (Math.min(e, maxErr) / maxErr) * (EH - 40);
  const errPath = (key: 'train' | 'val') => `M${errs.map((e, d) => `${ex(d)},${ey(e[key])}`).join(' L')}`;

  const verdict =
    deg < bestD - 1
      ? { label: 'Underfitting', kind: 'neutral' as const }
      : deg > bestD + 1
        ? { label: 'Overfitting', kind: 'bad' as const }
        : { label: 'Sweet spot', kind: 'good' as const };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1fr)', gap: 10 }}>
        <Stage2D viewBox={`0 0 ${PW} ${PH}`} ariaLabel={`Degree-${deg} polynomial fit`}>
          <rect x={0.5} y={0.5} width={PW - 1} height={PH - 1} rx={10} fill="var(--paper)" stroke={tokens.line} />
          <path d={truthPath} fill="none" stroke={tokens.line} strokeWidth={1.6} strokeDasharray="4 4" />
          <path d={fitPath} fill="none" stroke={tokens.accent} strokeWidth={2.4} />
          {data.train.map(([x, y], i) => (
            <circle key={`t-${i}`} cx={fx(x)} cy={fy(y)} r={3.5} fill={tokens.ink} opacity={0.7} />
          ))}
          {data.val.map(([x, y], i) => (
            <circle key={`v-${i}`} cx={fx(x)} cy={fy(y)} r={3.5} fill="none" stroke="#d65f3f" strokeWidth={1.8} />
          ))}
        </Stage2D>

        <Stage2D viewBox={`0 0 ${EW} ${EH}`} ariaLabel="Train vs validation RMSE U-curve">
          <rect x={0.5} y={0.5} width={EW - 1} height={EH - 1} rx={10} fill="var(--paper)" stroke={tokens.line} />
          <path d={errPath('train')} fill="none" stroke={tokens.ink} strokeWidth={2} opacity={0.65} />
          <path d={errPath('val')} fill="none" stroke="#d65f3f" strokeWidth={2.2} />
          {errs.map((e, d) => (
            <g key={d}>
              <circle cx={ex(d)} cy={ey(e.train)} r={2.4} fill={tokens.ink} opacity={0.65} />
              <circle cx={ex(d)} cy={ey(e.val)} r={2.4} fill="#d65f3f" />
            </g>
          ))}
          <line x1={ex(deg)} y1={12} x2={ex(deg)} y2={EH - 20} stroke={tokens.accent} strokeWidth={1.5} strokeDasharray="3 3" />
          {errs.map((_, d) => (
            <text key={d} x={ex(d)} y={EH - 7} textAnchor="middle" style={{ fontFamily: 'var(--mono)', fontSize: 9, fill: tokens.inkFaint }}>
              {d}
            </text>
          ))}
        </Stage2D>
      </div>

      <ControlsRow>
        <Slider
          label="Model capacity (polynomial degree)"
          value={deg}
          min={0}
          max={MAX_POLY_DEG}
          step={1}
          formatValue={(v) => `d = ${v} (best val: d=${bestD})`}
          onChange={(v) => setState({ deg: v })}
        />
      </ControlsRow>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            ['Train RMSE', errs[deg].train.toFixed(3)],
            ['Val RMSE', errs[deg].val.toFixed(3)],
          ]}
          verdict={verdict}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
