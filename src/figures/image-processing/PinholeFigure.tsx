import { useMemo, useState } from 'react';
import {
  ControlsRow,
  DragHandle,
  FollowPill,
  Readout,
  Slider,
  Stage2D,
  Toggle,
  useDepth,
  useSpreadStep,
  useTween,
} from '@kit';
import {
  backgroundCubeEdges,
  dollyFocalLengthMm,
  fieldOfViewDeg,
  houseEdges,
  projectedHeightMm,
  projectPointPx,
} from '@lib/optics/pinhole';

export interface PinholeState {
  f: number;
  z: number;
  dollyRatio: number | null;
  inverted: boolean;
  [key: string]: unknown;
}

const INITIAL: PinholeState = {
  f: 40,
  z: 8,
  dollyRatio: null,
  inverted: false,
};

// Stage coordinate constants (SVG viewBox 0 0 560 360)
const FRAME_X = 76;
const FRAME_Y = 18;
const FRAME_W = 408;
const FRAME_H = 224;
const FRAME_CX = FRAME_X + FRAME_W / 2;
const FRAME_CY = FRAME_Y + FRAME_H / 2;
const PX_PER_MM = 5.4;

// Optical bench strip (y = 264..346)
const BENCH_Y = 308;
const PINHOLE_X = 112;
const PX_PER_M = 16.5;
const MIN_Z = 4;
const MAX_Z = 20;

export default function PinholeFigure({
  spread,
  initial,
}: {
  spread?: string;
  initial?: Partial<PinholeState>;
}) {
  const { state, setState, following, refollow, activeStep, source } =
    useSpreadStep<PinholeState>(spread, { ...INITIAL, ...initial });
  const [dragging, setDragging] = useState(false);
  const depth = useDepth();

  const effectiveF =
    state.dollyRatio !== null
      ? dollyFocalLengthMm(state.dollyRatio, state.z)
      : state.f;

  // Tween smoothly on step transitions; track 1:1 immediately during dragging or slider input
  const t = useTween(
    { f: effectiveF, z: state.z },
    { dur: 'dur-3', ease: 'inout', immediate: dragging || source === 'user' },
  );

  const houseSegs = useMemo(
    () =>
      houseEdges(t.z).map(([a, b]) => [
        projectPointPx(a, t.f, PX_PER_MM, FRAME_CX, FRAME_CY, state.inverted),
        projectPointPx(b, t.f, PX_PER_MM, FRAME_CX, FRAME_CY, state.inverted),
      ]),
    [t.z, t.f, state.inverted],
  );

  const cubeSegs = useMemo(
    () =>
      backgroundCubeEdges(t.z).map(([a, b]) => [
        projectPointPx(a, t.f, PX_PER_MM, FRAME_CX, FRAME_CY, state.inverted),
        projectPointPx(b, t.f, PX_PER_MM, FRAME_CX, FRAME_CY, state.inverted),
      ]),
    [t.z, t.f, state.inverted],
  );

  const sensorH = projectedHeightMm(2.8, t.f, t.z);
  const vFov = fieldOfViewDeg(t.f, 24);
  const ratio = t.f / t.z;

  // Optical bench coordinates
  const planeX = PINHOLE_X - Math.min(82, t.f * 0.62);
  const houseX = PINHOLE_X + t.z * PX_PER_M;
  const cubeX = PINHOLE_X + (t.z + 6) * PX_PER_M;

  // Chief rays from top & bottom of house on bench through pinhole onto image plane
  const rayTopSlope = -22 / (houseX - PINHOLE_X);
  const rayBotSlope = 18 / (houseX - PINHOLE_X);
  const planeTopY = BENCH_Y + rayTopSlope * (planeX - PINHOLE_X);
  const planeBotY = BENCH_Y + rayBotSlope * (planeX - PINHOLE_X);

  const clampZ = (rawZ: number) =>
    Math.min(MAX_Z, Math.max(MIN_Z, Math.round(rawZ * 10) / 10));

  return (
    <div
      className="kit-figure-island"
      role="group"
      aria-label={`Pinhole projection: focal length ${t.f.toFixed(0)} mm, subject distance ${t.z.toFixed(1)} m, projected house height ${sensorH.toFixed(1)} mm`}
    >
      <Stage2D
        viewBox="0 0 560 360"
        grid
        gridStep={28}
        readout={
          <Readout
            flashKey={activeStep}
            items={[
              ['f', t.f.toFixed(0), 'mm'],
              ['Z', t.z.toFixed(1), 'm'],
              ["h'", sensorH.toFixed(1), 'mm'],
              depth !== 'intuition' && ['f/Z', ratio.toFixed(2), 'mm/m'],
              depth !== 'intuition' && ['FOV', vFov.toFixed(0), '°'],
            ]}
          />
        }
      >
        <defs>
          <clipPath id={`ph-frame-${spread ?? 'solo'}`}>
            <rect x={FRAME_X + 1} y={FRAME_Y + 1} width={FRAME_W - 2} height={FRAME_H - 2} rx={6} />
          </clipPath>
        </defs>

        {/* Sensor / image plane frame */}
        <rect
          x={FRAME_X}
          y={FRAME_Y}
          width={FRAME_W}
          height={FRAME_H}
          rx={6}
          fill="var(--card)"
          stroke="var(--line)"
          strokeWidth={1}
        />

        {/* Optical axis crosshairs */}
        <line
          x1={FRAME_CX - 8}
          y1={FRAME_CY}
          x2={FRAME_CX + 8}
          y2={FRAME_CY}
          stroke="var(--ink-faint)"
          strokeWidth={1}
        />
        <line
          x1={FRAME_CX}
          y1={FRAME_CY - 8}
          x2={FRAME_CX}
          y2={FRAME_CY + 8}
          stroke="var(--ink-faint)"
          strokeWidth={1}
        />

        {/* Projected 3D geometry */}
        <g clipPath={`url(#ph-frame-${spread ?? 'solo'})`}>
          {cubeSegs.map(([[x1, y1], [x2, y2]], i) => (
            <line
              key={`c-${i}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="var(--ink-soft)"
              strokeWidth={1.15}
              strokeDasharray={i >= 4 && i < 8 ? '4 3' : undefined}
            />
          ))}
          {houseSegs.map(([[x1, y1], [x2, y2]], i) => (
            <line
              key={`h-${i}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="var(--accent)"
              strokeWidth={i >= 17 ? 1.4 : 1.75}
            />
          ))}
        </g>

        {/* Plate corner label */}
        <text x={FRAME_X + 10} y={FRAME_Y + 16} className="kit-svg-label" style={{ fontSize: 10.5, fill: 'var(--ink-soft)' }}>
          {state.inverted ? 'Physical sensor (inverted)' : 'Image plane (upright)'}
        </text>
        {state.dollyRatio !== null && (
          <text
            x={FRAME_X + 10}
            y={FRAME_Y + FRAME_H - 10}
            className="kit-svg-label"
            style={{ fontSize: 10.5, fill: 'var(--live)' }}
          >
            Dolly lock: f/Z = {state.dollyRatio.toFixed(1)} mm/m
          </text>
        )}

        {/* Divider & side-view optical bench */}
        <line x1={18} y1={258} x2={542} y2={258} stroke="var(--line)" strokeWidth={1} />
        <text x={20} y={272} className="kit-svg-label" style={{ fontSize: 10.5, fill: 'var(--ink-faint)' }}>
          Side view · drag house handle
        </text>

        {/* Optical axis */}
        <line
          x1={22}
          y1={BENCH_Y}
          x2={538}
          y2={BENCH_Y}
          stroke="var(--ink-soft)"
          strokeWidth={1}
          strokeDasharray="4 3"
        />

        {/* Crossing rays through the pinhole */}
        <line
          x1={houseX}
          y1={BENCH_Y - 22}
          x2={planeX}
          y2={planeTopY}
          stroke="var(--light)"
          strokeWidth={1.1}
          opacity={0.9}
        />
        <line
          x1={houseX}
          y1={BENCH_Y + 18}
          x2={planeX}
          y2={planeBotY}
          stroke="var(--light)"
          strokeWidth={1.1}
          opacity={0.9}
        />

        {/* Image plane behind pinhole */}
        <line
          x1={planeX}
          y1={BENCH_Y - 26}
          x2={planeX}
          y2={BENCH_Y + 26}
          stroke="var(--accent)"
          strokeWidth={2.5}
        />
        <text x={planeX} y={BENCH_Y + 40} textAnchor="middle" className="kit-svg-label" style={{ fontSize: 10.5 }}>
          sensor
        </text>

        {/* Pinhole wall + aperture */}
        <line x1={PINHOLE_X} y1={BENCH_Y - 28} x2={PINHOLE_X} y2={BENCH_Y - 4} stroke="var(--ink)" strokeWidth={2} />
        <line x1={PINHOLE_X} y1={BENCH_Y + 4} x2={PINHOLE_X} y2={BENCH_Y + 28} stroke="var(--ink)" strokeWidth={2} />
        <circle cx={PINHOLE_X} cy={BENCH_Y} r={2.5} fill="var(--ink)" />
        <text x={PINHOLE_X} y={BENCH_Y + 40} textAnchor="middle" className="kit-svg-label" style={{ fontSize: 10.5 }}>
          pinhole
        </text>

        {/* Background cube on bench */}
        <rect
          x={Math.min(522, cubeX - 6)}
          y={BENCH_Y - 12}
          width={12}
          height={24}
          rx={2}
          fill="var(--card)"
          stroke="var(--ink-soft)"
          strokeWidth={1.25}
        />
        <text
          x={Math.min(522, cubeX)}
          y={BENCH_Y + 26}
          textAnchor="middle"
          className="kit-svg-label"
          style={{ fontSize: 10, fill: 'var(--ink-soft)' }}
        >
          cube
        </text>

        {/* Subject house icon on bench */}
        <path
          d={`M ${houseX - 7} ${BENCH_Y + 18} L ${houseX - 7} ${BENCH_Y - 10} L ${houseX} ${BENCH_Y - 22} L ${houseX + 7} ${BENCH_Y - 10} L ${houseX + 7} ${BENCH_Y + 18} Z`}
          fill="var(--accent-wash)"
          stroke="var(--accent)"
          strokeWidth={1.5}
        />
        <text x={houseX} y={BENCH_Y - 29} textAnchor="middle" className="kit-svg-math" style={{ fontSize: 11.5 }}>
          Z = {t.z.toFixed(1)} m
        </text>

        {/* Draggable handle for subject distance Z */}
        <DragHandle
          x={houseX}
          y={BENCH_Y}
          axis="x"
          radius={8}
          label="Subject distance Z"
          valueNow={Number(state.z.toFixed(1))}
          valueMin={MIN_Z}
          valueMax={MAX_Z}
          valueText={`${state.z.toFixed(1)} metres`}
          step={0.5 * PX_PER_M}
          onDragStart={() => setDragging(true)}
          onDragEnd={() => setDragging(false)}
          onDrag={({ x }) => {
            const nextZ = clampZ((x - PINHOLE_X) / PX_PER_M);
            setState({ z: nextZ });
          }}
        />
      </Stage2D>

      <ControlsRow>
        <Slider
          label={state.dollyRatio !== null ? 'Focal length (locked)' : 'Focal length f'}
          unit="mm"
          min={18}
          max={120}
          step={1}
          value={Math.min(120, Math.max(18, effectiveF))}
          disabled={state.dollyRatio !== null}
          onDragStart={() => setDragging(true)}
          onDragEnd={() => setDragging(false)}
          onChange={(f) => setState({ f })}
        />
        <Slider
          label="Distance Z"
          unit="m"
          min={MIN_Z}
          max={MAX_Z}
          step={0.1}
          value={state.z}
          onDragStart={() => setDragging(true)}
          onDragEnd={() => setDragging(false)}
          onChange={(z) => setState({ z })}
        />
        <Toggle
          label="Dolly zoom"
          checked={state.dollyRatio !== null}
          title="Lock f/Z so the house keeps constant size while background perspective shifts"
          onChange={(on) => setState({ dollyRatio: on ? effectiveF / state.z : null })}
        />
        <Toggle
          label="Sensor view"
          checked={state.inverted}
          onChange={(inverted) => setState({ inverted })}
        />
        {!following && <FollowPill onClick={refollow} />}
      </ControlsRow>
    </div>
  );
}
