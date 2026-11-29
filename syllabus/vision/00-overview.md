# VisionLab — Content & Interactive Compendium

> **Now the Vision shelf of the library.** These files (formerly `todo/`) map onto five books: `01` → *Seeing in Numbers*; `02` + `03` + `07` → *Deep Learning for Vision*; `05` + `06` → *Geometry, 3D & Motion*; `04` + `08` + `09` → *Vision in Practice*; plus the new [*Optics & Cameras*](../optics-cameras.md). See [`../README.md`](../README.md). Widget specs here become figure specs. Follow `docs/handbook/` for how to build them.

The master plan for what VisionLab covers and **where an interactive widget earns its place**. This is the editorial backbone of the site: a textbook-grade syllabus drawn from the canonical CV literature, annotated with the explorable demos that make each idea click.

> "Interactive-by-default" is the whole pitch. A topic only gets a widget when *manipulating* it teaches something a static figure cannot. Everything else is prose + code + math.

## How to read these files

Each topic is a checkbox. Topics that warrant a visual carry an annotation:

- 🎬 **Interactive** — a hands-on widget; the reader changes inputs and sees the effect.
- 📊 **Chart** — data-driven (leaderboards, scatter, curves) generated from data files.
- 🧭 **Navigable diagram** — clickable graph/architecture; inspect nodes for shapes/params.
- 🎞️ **Animation/stepper** — play through a process (forward/backward pass, an algorithm's iterations).

Status tags: ✅ built · 🔨 in progress · (untagged = proposed).

Each interactive note states: **what it shows · what the reader manipulates · the "aha".**

## Progress — live now

**Foundations — 10 / 10 chapters shipped:**

- ✅ **What is a digital image** → `/foundations/digital-images` — `PixelInspector`, `ChannelSplitter`
- ✅ **Image formation & sensing** → `/foundations/image-formation` — `PinholeProjector`, `BayerDemosaic`
- ✅ **Sampling, quantization & resampling** → `/foundations/sampling-and-resampling` — `AliasingDemo`, `InterpolationCompare`
- ✅ **Point operations & histograms** → `/foundations/point-operations` — `HistogramLab`
- ✅ **Linear filtering & convolution** → `/foundations/convolution-and-correlation` — `ConvDemo`
- ✅ **Nonlinear & morphological filtering** → `/foundations/morphological-filtering` — `BilateralVsGaussian`, `MorphologyLab`
- ✅ **Frequency domain** → `/foundations/frequency-domain` — `FourierExplorer`
- ✅ **Edges, lines & corners** → `/foundations/edges-lines-corners` — `CannyPipeline`
- ✅ **Classic features & matching** → `/foundations/classic-features-matching` — `MatchAndRansac`
- ✅ **Math toolkit** → `/foundations/math-toolkit` — `SvdImage`

**Deep Learning — 10 / 10 chapters shipped:**

- ✅ **From neurons to networks** → `/deep-learning/neurons-to-networks` — `NeuronPlayground`, `MlpClassifier`, `FcVsConv`
- ✅ **Activation functions** → `/deep-learning/activation-functions` — `ActivationExplorer`, `GradientFlowMeter`, `SoftmaxBars`
- ✅ **Convolutional building blocks** → `/deep-learning/conv-building-blocks` — `PoolingDemo`, `SeparableConvCost`, `ReceptiveFieldCalc`
- ✅ **Backpropagation** → `/deep-learning/backpropagation` — `BackpropViz`
- ✅ **Optimization & training** → `/deep-learning/optimization-and-training` — `GradientDescent`, `LrSchedulePlot`
- ✅ **Loss functions** → `/deep-learning/loss-functions` — `FocalVsCE`, `RegressionLoss`, `IoULossExplorer`
- ✅ **Normalization** → `/deep-learning/normalization` — `NormAxes`
- ✅ **Regularization & generalization** → `/deep-learning/regularization` — `BiasVarianceFit`, `DropoutMask`
- ✅ **Data augmentation** → `/deep-learning/data-augmentation` — `AugmentationDemo`, `MixupCutmix`
- ✅ **Training dynamics & transfer** → `/deep-learning/training-dynamics-transfer` — `InitVariance`, `FineTuneStrategy`

Built interactives so far: `ConvDemo`, `ParetoMini`, `PixelInspector`, `ChannelSplitter`, `AliasingDemo`, `InterpolationCompare`, `FourierExplorer`, `PinholeProjector`, `BayerDemosaic`, `HistogramLab`, `BilateralVsGaussian`, `MorphologyLab`, `CannyPipeline`, `MatchAndRansac`, `SvdImage`, `NeuronPlayground`, `MlpClassifier`, `FcVsConv`, `ActivationExplorer`, `GradientFlowMeter`, `SoftmaxBars`, `PoolingDemo`, `SeparableConvCost`, `ReceptiveFieldCalc`, `BackpropViz`, `GradientDescent`, `LrSchedulePlot`, `FocalVsCE`, `RegressionLoss`, `IoULossExplorer`, `NormAxes`, `BiasVarianceFit`, `DropoutMask`, `AugmentationDemo`, `MixupCutmix`, `InitVariance`, `FineTuneStrategy`. Everything else in these files is still proposed (look for the `✅ built` tag on individual widgets).

## Topic files (this folder)

| # | File | Maps to pillar |
|---|------|----------------|
| 01 | [Foundations](01-foundations.md) | A — Foundations |
| 02 | [Deep Learning for Vision](02-deep-learning.md) | B — Deep Learning |
| 03 | [Architectures](03-architectures.md) | C — Architectures |
| 04 | [Tasks & Benchmarks](04-tasks-benchmarks.md) | D — Tasks |
| 05 | [Geometry & 3D Vision](05-geometry-3d.md) | *new* — extends taxonomy |
| 06 | [Motion & Video](06-motion-video.md) | *new* — extends taxonomy |
| 07 | [Generative Vision](07-generative-vision.md) | *new* — extends taxonomy |
| 08 | [Deployment & Optimization](08-deployment-optimization.md) | E — Deployment |
| 09 | [Hardware](09-hardware.md) | F — Hardware |

Files 05–07 cover material that's central to every renowned CV curriculum (Hartley & Zisserman's multi-view geometry, optical-flow/tracking, and the generative-models wave) but isn't in the original six-pillar skeleton. They're proposed as either new pillars or chapters folded into Architectures/Tasks — decide during IA review.

## Source canon

Coverage is benchmarked against the field's standard texts so nothing core is missing:

- Szeliski — *Computer Vision: Algorithms and Applications* (2nd ed.)
- Gonzalez & Woods — *Digital Image Processing*
- Forsyth & Ponce — *Computer Vision: A Modern Approach*
- Prince — *Computer Vision: Models, Learning, and Inference*
- Hartley & Zisserman — *Multiple View Geometry in Computer Vision*
- Goodfellow, Bengio & Courville — *Deep Learning*
- Zhang et al. — *Dive into Deep Learning (d2l.ai)*
- Stanford **CS231n**, Michigan **EECS 498/598 Deep Learning for CV**

## Consolidated interactive inventory

The signature widgets, deduplicated across files and priority-ordered. Reusable engines are noted so we build each rendering primitive once.

**Tier 1 — foundational concept widgets (build first)**
- `ConvDemo` ✅ — slide a kernel, adjust stride/pad/dilation, watch the feature map + receptive field (Foundations / Deep Learning).
- `KernelPlayground` — paint a 3×3 kernel, apply to a real photo live (Foundations).
- `GradientDescent` ✅ — pick a loss surface + optimizer, watch the ball descend; SGD vs momentum vs Adam (Deep Learning).
- `BackpropViz` ✅ — tiny net; forward lights up, backward shows gradients flowing (Deep Learning).
- `ActivationExplorer` ✅ — plot activations + their derivatives; see dead ReLUs / vanishing tanh (Deep Learning).
- `ArchGraph` 🧭 — navigable backbone diagram; click a layer for tensor shape, params, FLOPs (Architectures).

**Tier 2 — perception & geometry**
- `EpipolarExplorer` — drag a point, watch its epipolar line in the other view (Geometry).
- `HomographyWarp` — drag 4 corners, re-project a plane live (Geometry).
- `OpticalFlowField` — scrub two frames, visualize the flow field + color wheel (Motion).
- `IoUExplorer`, `NMSDemo`, `AnchorVisualizer`, `PrecisionRecallCurve` (Tasks).

**Tier 3 — benchmarks, generative, systems**
- `ParetoScatter` ✅ (as `ParetoMini`) — accuracy vs latency frontier (Tasks/Hardware).
- `Leaderboard`, `HardwareMatrix`, `ModelCompare` 📊 (Tasks/Hardware).
- `DiffusionDenoiser` 🎞️ — step a noise schedule from noise → image (Generative).
- `QuantizationStudio` — slide bit-width, watch weight histograms + accuracy/size tradeoff (Deployment).
- `RooflineChart` 📊 — plot a kernel's arithmetic intensity vs the hardware roofline (Hardware).

**Shared rendering engines** (build once, reuse):
- `TensorGrid` — the colored cell-grid used by ConvDemo, pooling, attention maps.
- `SurfacePlot` — 2D/3D loss & function surfaces (gradient descent, activations, losses).
- `GraphCanvas` — pan/zoom/inspect node-graph for all `ArchGraph` diagrams (React Flow).
- `PlotKit` — axes/curves/scatter primitives behind every 📊 chart.
