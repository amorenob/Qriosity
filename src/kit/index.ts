/* Client-safe React / TS exports for figure islands (`import { ... } from '@kit'`).
   For Astro/MDX layout & prose components, import from '@kit/astro'. */

export {
  useSpreadStep,
  type SpreadStepRecord,
  type SpreadStepResult,
  type StateChangeSource,
} from './spread/useSpreadStep';
export { useDepth, type DepthLevel } from './useDepth';

export { Stage2D, type Stage2DProps } from './figure/Stage2D';
export { PlotKit, type PlotKitProps, type PlotSeries } from './figure/PlotKit';
export { Slider, type SliderProps } from './figure/Slider';
export { Knob, type KnobProps } from './figure/Knob';
export { Toggle, type ToggleProps } from './figure/Toggle';
export { Segmented, type SegmentedProps, type SegmentedOption } from './figure/Segmented';
export { DragHandle, type DragHandleProps } from './figure/DragHandle';
export { Readout, type ReadoutProps, type ReadoutItem, type ReadoutVerdict } from './figure/Readout';
export { PlayPause, type PlayPauseProps } from './figure/PlayPause';
export { FollowPill, type FollowPillProps } from './figure/FollowPill';
export { ControlsRow, type ControlsRowProps } from './figure/ControlsRow';

export { Predict, type PredictProps } from './prose/Predict';

export {
  DURATION,
  EASING_BEZIER,
  EASING_CSS,
  SPRING,
  cubicBezier,
  evalEasing,
  tokens,
  readTokens,
  useReducedMotion,
  useVisible,
  useTween,
  useSimLoop,
  type DurationToken,
  type EasingToken,
  type PaletteTokens,
  type TweenOptions,
  type SimLoopOptions,
} from './motion';
