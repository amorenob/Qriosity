import { useState } from 'react';
import {
  ControlsRow,
  DragHandle,
  FollowPill,
  Readout,
  Slider,
  Stage2D,
  useDepth,
  useSpreadStep,
  useTween,
} from '@kit';
import {
  apertureDiameterMm,
  circleOfConfusionMm,
  depthOfFieldMm,
  imageDistanceMm,
  relativeLightCollected,
} from '@lib/optics/thinLens';

export interface ThinLensState {
  fNumber: number;
  focusM: number;
  pointM: number;
  [key: string]: unknown;
}

const INITIAL: ThinLensState = {
  fNumber: 2.0,
  focusM: 3.0,
  pointM: 3.0,
};

const FOCAL_MM = 50;
const MAX_COC_MM = 0.03;

// Diagram geometry (viewBox 0 0 560 310)
const AXIS_Y = 165;
const LENS_X = 278;
const OBJ_MIN_M = 1.0;
const OBJ_MAX_M = 10.0;

/** Map object distance (1..10 m) to SVG x left of the lens (250..42). */
function objMetersToX(m: number): number {
  const norm = (m - OBJ_MIN_M) / (OBJ_MAX_M - OBJ_MIN_M);
  return 244 - norm * 198;
}

function xToObjMeters(x: number): number {
  const norm = (244 - x) / 198;
  const raw = OBJ_MIN_M + norm * (OBJ_MAX_M - OBJ_MIN_M);
  return Math.min(OBJ_MAX_M, Math.max(OBJ_MIN_M, Math.round(raw * 20) / 20));
}

/** Exaggerated visual image-plane coordinate (keeps 50..53mm differences plainly legible). */
function imgMmToX(ziMm: number): number {
  // zi ranges from ~50.25mm (at 10m) to ~52.63mm (at 1m)
  const offset = (ziMm - 50) * 44;
  return LENS_X + 76 + offset;
}

export default function ThinLensFigure({
  spread,
  initial,
}: {
  spread?: string;
  initial?: Partial<ThinLensState>;
}) {
  const { state, setState, following, refollow, activeStep, source } =
    useSpreadStep<ThinLensState>(spread, { ...INITIAL, ...initial });
  const [dragging, setDragging] = useState(false);
  const depth = useDepth();

  const t = useTween(
    { fNumber: state.fNumber, focusM: state.focusM, pointM: state.pointM },
    { dur: 'dur-3', ease: 'inout', immediate: dragging || source === 'user' },
  );

  const focusMm = t.focusM * 1000;
  const pointMm = t.pointM * 1000;

  const apertureD = apertureDiameterMm(FOCAL_MM, t.fNumber);
  const zs = imageDistanceMm(FOCAL_MM, focusMm);
  const zi = imageDistanceMm(FOCAL_MM, pointMm);
  const cocMm = circleOfConfusionMm(FOCAL_MM, t.fNumber, focusMm, pointMm);
  const dof = depthOfFieldMm(FOCAL_MM, t.fNumber, focusMm, MAX_COC_MM);
  const relLight = relativeLightCollected(t.fNumber, 2.0);
  const isSharp = cocMm <= MAX_COC_MM + 1e-4;

  // Visual dimensions derived strictly from lib outputs
  const halfOpeningPx = Math.max(7, Math.min(64, (apertureD / 36) * 62));
  const focusX = objMetersToX(t.focusM);
  const pointX = objMetersToX(t.pointM);
  const sensorX = imgMmToX(zs);
  const imageX = imgMmToX(zi);

  // Marginal rays from pointX through upper/lower aperture edges to imageX, extended to sensorX
  const slopeTop = -halfOpeningPx / (imageX - LENS_X);
  const slopeBot = halfOpeningPx / (imageX - LENS_X);
  const rayEndX = Math.max(sensorX, imageX) + 12;
  const rayEndTopY = AXIS_Y - halfOpeningPx + (AXIS_Y - (AXIS_Y - halfOpeningPx)) * ((rayEndX - LENS_X) / (imageX - LENS_X));
  const rayEndBotY = AXIS_Y + halfOpeningPx + (AXIS_Y - (AXIS_Y + halfOpeningPx)) * ((rayEndX - LENS_X) / (imageX - LENS_X));
  const sensorBlurHalf = Math.abs(slopeTop * (sensorX - imageX));
  const _unused = slopeBot;
  void _unused;

  // Magnified blur spot inset (top-right of plate): 0.03mm threshold = 9px radius
  const spotCx = 492;
  const spotCy = 165;
  const thresholdR = 11;
  const spotR = Math.min(44, Math.max(1.8, (cocMm / MAX_COC_MM) * thresholdR));

  // DoF bracket on object side
  const dofNearX = objMetersToX(Math.min(OBJ_MAX_M, Math.max(OBJ_MIN_M, dof.nearMm / 1000)));
  const dofFarX = objMetersToX(
    Number.isFinite(dof.farMm) ? Math.min(OBJ_MAX_M, dof.farMm / 1000) : OBJ_MAX_M,
  );

  const farLabel = Number.isFinite(dof.farMm) ? `${(dof.farMm / 1000).toFixed(2)} m` : '∞';

  return (
    <div
      className="kit-figure-island"
      role="group"
      aria-label={`Thin lens 50 mm at f/${t.fNumber.toFixed(1)}, focused at ${t.focusM.toFixed(1)} m, point at ${t.pointM.toFixed(1)} m, circle of confusion ${cocMm.toFixed(3)} mm (${isSharp ? 'sharp' : 'blurred'})`}
    >
      <Stage2D
        viewBox="0 0 560 310"
        grid
        gridStep={28}
        readout={
          <Readout
            flashKey={activeStep}
            items={[
              ['N', `f/${t.fNumber.toFixed(1)}`],
              ['D', apertureD.toFixed(1), 'mm'],
              ['c', cocMm.toFixed(3), 'mm'],
              depth !== 'intuition' && ['Light', `${(relLight * 100).toFixed(0)}%`],
              depth !== 'intuition' && ['DoF', `${(dof.nearMm / 1000).toFixed(2)}–${farLabel}`],
              depth === 'deep' && ['H', (dof.hyperfocalMm / 1000).toFixed(1), 'm'],
            ]}
            verdict={{
              label: isSharp ? 'sharp' : 'blurred',
              kind: isSharp ? 'good' : 'bad',
            }}
          />
        }
      >
        <defs>
          <pattern
            id={`lens-hatch-${spread ?? 'solo'}`}
            width={6}
            height={6}
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line x1={0} y1={0} x2={0} y2={6} stroke="var(--ink-faint)" strokeWidth={1} opacity={0.55} />
          </pattern>
        </defs>

        {/* Optical axis */}
        <line
          x1={24}
          y1={AXIS_Y}
          x2={428}
          y2={AXIS_Y}
          stroke="var(--ink-soft)"
          strokeWidth={1}
          strokeDasharray="4 3"
        />

        {/* Depth-of-field sharp zone band along the axis */}
        <rect
          x={Math.min(dofNearX, dofFarX)}
          y={AXIS_Y - 8}
          width={Math.max(4, Math.abs(dofNearX - dofFarX))}
          height={16}
          rx={3}
          fill="var(--sig-good-wash)"
          stroke="var(--sig-good)"
          strokeWidth={0.8}
          opacity={0.85}
        />
        <text
          x={(dofNearX + dofFarX) / 2}
          y={AXIS_Y + 26}
          textAnchor="middle"
          className="kit-svg-label"
          style={{ fontSize: 10, fill: 'var(--sig-good)' }}
        >
          sharp zone (DoF)
        </text>

        {/* Focus plane reference marker */}
        <line
          x1={focusX}
          y1={AXIS_Y - 46}
          x2={focusX}
          y2={AXIS_Y + 46}
          stroke="var(--ink-soft)"
          strokeWidth={1}
          strokeDasharray="4 3"
        />
        <text x={focusX} y={AXIS_Y - 52} textAnchor="middle" className="kit-svg-label" style={{ fontSize: 10.5, fill: 'var(--ink-soft)' }}>
          focus {t.focusM.toFixed(1)} m
        </text>

        {/* Ray cone fill */}
        <polygon
          points={`${pointX},${AXIS_Y} ${LENS_X},${AXIS_Y - halfOpeningPx} ${LENS_X},${AXIS_Y + halfOpeningPx}`}
          fill="var(--light)"
          opacity={0.13}
        />
        <polygon
          points={`${LENS_X},${AXIS_Y - halfOpeningPx} ${LENS_X},${AXIS_Y + halfOpeningPx} ${imageX},${AXIS_Y}`}
          fill="var(--light)"
          opacity={0.13}
        />

        {/* Marginal and chief light rays */}
        <line x1={pointX} y1={AXIS_Y} x2={LENS_X} y2={AXIS_Y - halfOpeningPx} stroke="var(--light)" strokeWidth={1.35} />
        <line x1={pointX} y1={AXIS_Y} x2={LENS_X} y2={AXIS_Y + halfOpeningPx} stroke="var(--light)" strokeWidth={1.35} />
        <line x1={LENS_X} y1={AXIS_Y - halfOpeningPx} x2={rayEndX} y2={rayEndTopY} stroke="var(--light)" strokeWidth={1.35} />
        <line x1={LENS_X} y1={AXIS_Y + halfOpeningPx} x2={rayEndX} y2={rayEndBotY} stroke="var(--light)" strokeWidth={1.35} />

        {/* Thin lens glass element (hatched section cut per 02-visual-style.md §3) */}
        <path
          d={`M ${LENS_X} ${AXIS_Y - 72} Q ${LENS_X + 16} ${AXIS_Y} ${LENS_X} ${AXIS_Y + 72} Q ${LENS_X - 16} ${AXIS_Y} ${LENS_X} ${AXIS_Y - 72} Z`}
          fill={`url(#lens-hatch-${spread ?? 'solo'})`}
          stroke="var(--accent)"
          strokeWidth={1.75}
        />

        {/* Aperture diaphragm blades */}
        <rect x={LENS_X - 3} y={AXIS_Y - 76} width={6} height={Math.max(4, 76 - halfOpeningPx)} fill="var(--ink)" rx={1} />
        <rect x={LENS_X - 3} y={AXIS_Y + halfOpeningPx} width={6} height={Math.max(4, 76 - halfOpeningPx)} fill="var(--ink)" rx={1} />
        <text x={LENS_X} y={AXIS_Y + 94} textAnchor="middle" className="kit-svg-label" style={{ fontSize: 10.5 }}>
          50 mm · D={apertureD.toFixed(1)} mm
        </text>

        {/* Image focus dot (where rays actually converge) */}
        <circle cx={imageX} cy={AXIS_Y} r={3} fill="var(--light)" stroke="var(--ink)" strokeWidth={1} />

        {/* Sensor plane at z_s */}
        <line
          x1={sensorX}
          y1={AXIS_Y - 58}
          x2={sensorX}
          y2={AXIS_Y + 58}
          stroke="var(--accent)"
          strokeWidth={2}
        />
        {/* Highlighted circle-of-confusion intercept on sensor */}
        <line
          x1={sensorX}
          y1={AXIS_Y - Math.min(54, sensorBlurHalf)}
          x2={sensorX}
          y2={AXIS_Y + Math.min(54, sensorBlurHalf)}
          stroke={isSharp ? 'var(--sig-good)' : 'var(--sig-bad)'}
          strokeWidth={4}
        />
        <text x={sensorX} y={AXIS_Y + 74} textAnchor="middle" className="kit-svg-label" style={{ fontSize: 10.5 }}>
          sensor
        </text>
        <text x={sensorX} y={AXIS_Y - 64} textAnchor="middle" className="kit-svg-math" style={{ fontSize: 11.5 }}>
          z_s
        </text>

        {/* Magnified spot diagram on sensor */}
        <rect x={442} y={108} width={100} height={114} rx={8} fill="var(--card)" stroke="var(--line)" strokeWidth={1} />
        <text x={spotCx} y={123} textAnchor="middle" className="kit-svg-label" style={{ fontSize: 10, fill: 'var(--ink-soft)' }}>
          Sensor spot (×350)
        </text>
        <circle
          cx={spotCx}
          cy={spotCy}
          r={spotR}
          fill={isSharp ? 'var(--sig-good-wash)' : 'var(--sig-bad-wash)'}
          stroke={isSharp ? 'var(--sig-good)' : 'var(--sig-bad)'}
          strokeWidth={1.5}
        />
        {/* Acceptable CoC reference ring (0.03 mm) */}
        <circle
          cx={spotCx}
          cy={spotCy}
          r={thresholdR}
          fill="none"
          stroke="var(--ink-soft)"
          strokeWidth={1}
          strokeDasharray="3 2"
        />
        <text x={spotCx} y={214} textAnchor="middle" className="kit-svg-label" style={{ fontSize: 9.5, fill: 'var(--ink-faint)' }}>
          dashed = 0.03 mm
        </text>

        {/* Scene point draggable handle */}
        <text x={pointX} y={AXIS_Y - 18} textAnchor="middle" className="kit-svg-math" style={{ fontSize: 12 }}>
          z_o = {t.pointM.toFixed(1)} m
        </text>
        <DragHandle
          x={pointX}
          y={AXIS_Y}
          axis="x"
          radius={9}
          label="Scene point distance"
          valueNow={Number(state.pointM.toFixed(2))}
          valueMin={OBJ_MIN_M}
          valueMax={OBJ_MAX_M}
          valueText={`${state.pointM.toFixed(2)} metres`}
          step={11}
          onDragStart={() => setDragging(true)}
          onDragEnd={() => setDragging(false)}
          onDrag={({ x }) => setState({ pointM: xToObjMeters(x) })}
        />
      </Stage2D>

      <ControlsRow>
        <Slider
          label="Aperture (f-number)"
          min={1.4}
          max={16}
          step={0.1}
          value={state.fNumber}
          formatValue={(v) => `f/${v.toFixed(1)}`}
          onDragStart={() => setDragging(true)}
          onDragEnd={() => setDragging(false)}
          onChange={(fNumber) => setState({ fNumber })}
        />
        <Slider
          label="Point distance"
          unit="m"
          min={OBJ_MIN_M}
          max={OBJ_MAX_M}
          step={0.1}
          value={state.pointM}
          onDragStart={() => setDragging(true)}
          onDragEnd={() => setDragging(false)}
          onChange={(pointM) => setState({ pointM })}
        />
        <Slider
          label="Focus distance"
          unit="m"
          min={1.5}
          max={8.0}
          step={0.1}
          value={state.focusM}
          onDragStart={() => setDragging(true)}
          onDragEnd={() => setDragging(false)}
          onChange={(focusM) => setState({ focusM })}
        />
        {!following && <FollowPill onClick={refollow} />}
      </ControlsRow>
    </div>
  );
}
