# 02 — Deep Learning for Vision

> Pillar B. From a single neuron to the training dynamics that make modern vision work. Source canon: Goodfellow et al. *Deep Learning*, d2l.ai, CS231n, Prince (ch. 5–9). This is the pillar where interactivity matters most — optimization and backprop are notoriously hard to grasp from equations alone.

## Ch. 1 — From neurons to networks  ✅ shipped

> Live at `/deep-learning/neurons-to-networks`. Built widgets: `NeuronPlayground`, `MlpClassifier`, `FcVsConv`.

- [x] **The artificial neuron** — weighted sum + bias + nonlinearity; the perceptron.
  - 🎬 `NeuronPlayground` **✅ built** — drag two weights + bias; the decision line moves over 2D points; a Train button runs real logistic-regression GD. **Aha:** a neuron is a line (hyperplane).
- [x] **MLPs & the universal approximation theorem** — stacking neurons; depth vs width.
  - 🎬 `MlpClassifier` **✅ built** — a TensorFlow-Playground-style 2D classifier with a real MLP trained in-browser (full-batch GD + backprop); blobs/circle/XOR/spiral datasets, 1–4 layers × 2–8 units, tanh/ReLU, LR slider, live boundary heatmap + loss sparkline. **Aha:** more capacity → more flexible boundary (and overfitting).
- [x] **Why convolutions?** — parameter sharing, locality, translation equivariance vs a fully-connected layer.
  - 🎬 `FcVsConv` **✅ built** — hover an output cell: FC lights every input (private weights), conv lights its 3×3 window (9 shared color-coded weights); resolution slider tallies params live. **Aha:** convolutions are a massive, structured prior.

## Ch. 2 — Activation functions  ✅ shipped

> Live at `/deep-learning/activation-functions`. Built widgets: `ActivationExplorer`, `GradientFlowMeter`, `SoftmaxBars`.

- [x] **Sigmoid, tanh, ReLU, Leaky/PReLU, ELU, GELU, SiLU/Swish** — shapes, ranges, gradients.
  - 🎬 `ActivationExplorer` **✅ built** — plot each function *and its derivative* with saturating regions shaded; hover to probe f and f′. **Aha:** sigmoid/tanh gradients vanish; ReLU's is 0 or 1.
- [x] **Dying ReLU, vanishing/exploding gradients** — failure modes traced to activations.
  - 🎞️ `GradientFlowMeter` **✅ built** — real per-layer backprop through a 4–24-layer MLP; mean |gradient| per layer on a log scale, sigmoid vs tanh vs ReLU. **Aha:** sigmoids choke deep gradients.
- [x] **Softmax** — turning logits into a probability distribution; temperature.
  - 🎬 `SoftmaxBars` **✅ built** — slide 4 logits + temperature; probability bars + entropy meter. **Aha:** temperature controls confidence.

## Ch. 3 — Convolutional building blocks  ✅ shipped

> Live at `/deep-learning/conv-building-blocks`. Built widgets: `PoolingDemo`, `SeparableConvCost`, `ReceptiveFieldCalc`.

- [x] **Convolution as a layer** — channels in/out, stride, padding, dilation, groups. *(covered in the article; `ConvDemo` multi-channel mode still proposed)*
  - 🎬 `ConvDemo` ✅ (also lives in Foundations) — extend with a multi-channel mode showing C_in→C_out.
- [x] **Pooling** — max, average, global average pooling; stride vs pooling for downsampling.
  - 🎬 `PoolingDemo` **✅ built** — 6×6 → 3×3 with hover-linked windows, max/avg toggle, and a shift-input toggle that counts changed outputs. **Aha:** pooling = downsample + invariance.
- [x] **1×1 convolutions** — channel mixing & bottlenecks. *(covered in the article + SeparableConvCost's pointwise stage)*
- [x] **Depthwise-separable & grouped convolutions** — MobileNet's efficiency trick.
  - 🎬 `SeparableConvCost` **✅ built** — standard vs depthwise+pointwise with live params/MACs tally over C_in/C_out/k/resolution. **Aha:** ~8–9× cheaper.
- [x] **Transposed & dilated convolutions** — upsampling and enlarging receptive fields. *(covered in the article — checkerboard artifacts included; `TransposedConv` widget still proposed)*
  - 🎬 `TransposedConv` — show fractional-stride upsampling building a larger map; visualize checkerboard artifacts. **Aha:** "deconv" is convolution with inserted zeros.
- [x] **Receptive field arithmetic** — how it grows with depth/stride/dilation.
  - 🎬 `ReceptiveFieldCalc` **✅ built** — append conv/pool/dilated layers; r and j computed per layer, RF highlighted on an input strip. **Aha:** deep stacks see wide.

## Ch. 4 — Backpropagation  ✅ shipped

> Live at `/deep-learning/backpropagation`. Built widget: `BackpropViz`.

- [x] **The chain rule on a computation graph** — forward values, backward gradients.
  - 🎞️ `BackpropViz` **✅ built** — a real 2→2→1 net as a graph; forward/backward view toggle (gradients colored by sign, sized by magnitude); inputs/target manipulable; live GD steps drop the loss. **Aha:** backprop is just the chain rule, bookkept.
- [x] **Automatic differentiation** — reverse-mode autodiff; what a framework actually does. *(covered in the article — forward vs reverse mode, VJPs)*
- [x] **Gradient checking & common bugs** — numerical vs analytic gradients. *(covered in the article)*

## Ch. 5 — Optimization & training  ✅ shipped

> Live at `/deep-learning/optimization-and-training`. Built widgets: `GradientDescent`, `LrSchedulePlot`.

- [x] **Loss landscapes & gradient descent** — batch/stochastic/mini-batch.
  - 🎬 `GradientDescent` **✅ built** — four 2D surfaces (bowl, ravine, saddle, multi-minima); race two optimizers side-by-side; click-to-set start point, shared LR slider, converge/diverge verdicts. **Aha:** LR too high diverges; ravines need momentum.
- [x] **Optimizers** — SGD, momentum, RMSProp, Adam (real update rules in the race). *(Nesterov/AdaGrad/AdamW/Lion covered in the article)*
- [x] **Learning-rate schedules** — step, cosine, warmup, one-cycle.
  - 🎬 `LrSchedulePlot` **✅ built** — pick a schedule; LR vs step with warmup shading + adjustable warmup fraction. **Aha:** warmup + cosine is the modern default.
- [x] **Batch size, gradient accumulation, mixed precision** — practical scaling knobs. *(covered in the article)*

## Ch. 6 — Loss functions (per task)  ✅ shipped

> Live at `/deep-learning/loss-functions`. Built widgets: `FocalVsCE`, `RegressionLoss`, `IoULossExplorer`.

- [x] **Classification** — cross-entropy, label smoothing, focal loss.
  - 🎬 `FocalVsCE` **✅ built** — slide the focal γ; loss vs predicted probability with hover probe + easy-region shading. **Aha:** focal down-weights easy examples.
- [x] **Regression** — L1, L2/MSE, smooth-L1/Huber.
  - 🎬 `RegressionLoss` **✅ built** — drag an outlier; three real GD line-fits (L2/L1/Huber) refit live. **Aha:** L2 chases outliers, L1/Huber resist.
- [x] **Detection/segmentation** — IoU/GIoU/DIoU/CIoU, Dice, Tversky. *(Dice/Tversky covered in the article)*
  - 🎬 `IoULossExplorer` **✅ built** — drag the predicted box; IoU/GIoU/DIoU meters + enclosing box & center-distance overlays. **Aha:** plain IoU has zero gradient when disjoint.
- [x] **Metric/contrastive** — triplet, contrastive, InfoNCE (bridge to self-supervised). *(covered in the article; `EmbeddingPull` widget still proposed)*
  - 🎬 `EmbeddingPull` — show anchor/positive/negative in 2D; animate the triplet loss pulling/pushing. **Aha:** representation learning = geometry.

## Ch. 7 — Normalization  ✅ shipped

> Live at `/deep-learning/normalization`. Built widget: `NormAxes`.

- [x] **Batch, Layer, Instance, Group normalization** — what statistics each uses.
  - 🎬 `NormAxes` **✅ built** — a 4D tensor (N,C,H,W) cartoon with click-to-anchor; highlights which values each norm pools, with value counts + batch-dependence flag. **Aha:** the only difference is *which dimensions you pool*.
- [x] **Why BN helps; train/eval mode; the small-batch problem** — running stats, pitfalls. *(covered in the article, incl. Santurkar et al. and norm-free nets in the Deep dive)*

## Ch. 8 — Regularization & generalization  ✅ shipped

> Live at `/deep-learning/regularization`. Built widgets: `BiasVarianceFit`, `DropoutMask`.

- [x] **Overfitting vs underfitting; the bias–variance tradeoff.**
  - 🎬 `BiasVarianceFit` **✅ built** — real least-squares polynomial fits (degree 0–9) to noisy points; fit plot + train/val RMSE U-curve with sweet-spot verdict. **Aha:** the classic U-curve.
- [x] **Weight decay, dropout, stochastic depth, early stopping.**
  - 🎬 `DropoutMask` **✅ built** — MLP diagram with resampleable Bernoulli masks, train/inference modes, live subnetwork + 2^n ensemble counts. **Aha:** an implicit ensemble.
- [x] **Double descent & the modern overparameterized regime** — when bigger keeps helping. *(covered in the article's Deep dive — Belkin, Nakkiran, Zhang et al.)*

## Ch. 9 — Data augmentation  ✅ shipped

> Live at `/deep-learning/data-augmentation`. Built widgets: `AugmentationDemo`, `MixupCutmix`.

- [x] **Geometric & photometric** — flips, crops, rotation, color jitter, blur, noise.
  - 🎬 `AugmentationDemo` **✅ built** — a synthetic scene through a toggleable Albumentations-style pipeline (flip · crop+resize · rotate · brightness/contrast/color · blur · noise); Resample reseeds the random params live. **Aha:** the model never sees the same image twice.
- [x] **Regional & mixing** — Cutout, Mixup, CutMix, Mosaic (YOLO), RandAugment, AutoAugment. *(RandAugment/AutoAugment/Mosaic covered in the article)*
  - 🎬 `MixupCutmix` **✅ built** — Mixup (pixel blend) vs CutMix (patch paste) with a mixing slider and soft-label bars that track λ / patch area. **Aha:** soft labels from mixed pixels.
- [x] **Test-time augmentation.** *(covered in the article — center crop + flip averaging)*

## Ch. 10 — Training dynamics & transfer  ✅ shipped

> Live at `/deep-learning/training-dynamics-transfer`. Built widgets: `InitVariance`, `FineTuneStrategy`.

- [x] **Initialization** — Xavier/Glorot, He/Kaiming; why scale matters.
  - 🎬 `InitVariance` **✅ built** — a real forward pass pushes a standard-normal vector through 14 dense layers; plots per-layer activation std (log scale) for too-small / Xavier / He / too-large × tanh/ReLU. **Aha:** bad init kills deep nets before training starts.
- [x] **Transfer learning & fine-tuning** — feature extraction vs full fine-tune, LR per layer, freezing.
  - 🎬 `FineTuneStrategy` **✅ built** — a clickable ResNet-shaped backbone; freeze/thaw any block (or pick a preset), with a dataset-size slider that recommends a strategy and a live trainable-param budget. **Aha:** small data → freeze more.
- [x] **Self-supervised pretraining** — contrastive (SimCLR, MoCo), masked image modeling (MAE, BEiT), DINO. *(covered in the article; `MaeMasking` widget still proposed)*
  - 🎬 `MaeMasking` — mask 75% of patches; show the reconstruction target. **Aha:** vision can learn from images with no labels.
- [x] **Curriculum, distillation, semi-/weakly-supervised learning** — label-efficient regimes. *(covered in the article)*
- [x] **Reproducibility** — seeds, determinism, logging, the experiment mindset (bridge to Tasks). *(covered in the article)*
