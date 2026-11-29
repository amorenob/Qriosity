# 03 — Architectures

> Pillar C. The backbone library. The signature idea: **every architecture is a navigable diagram** — click a layer to read its tensor shape, params and FLOPs. Source canon: the original papers, d2l.ai, EECS 498. Keep each entry dated (architectures evolve) and backed by the model registry.

The reusable engine here is `ArchGraph` 🧭 (pan/zoom/inspect node-graph). Each network below is one `ArchGraph` instance plus prose. The cross-cutting `BuildingBlock` widget animates a single module (residual add, attention, etc.).

## Ch. 1 — Anatomy of a vision network

- [ ] **Backbone → neck → head** — the universal decomposition.
  - 🧭 `ArchGraph` overview — a generic detector graph; click any stage to see what flows through it. **Aha:** most models are this same skeleton.
- [ ] **Stem, stages, downsampling, resolution/channel schedule** — how tensors shrink in H/W and grow in C.
  - 🎬 `TensorShapeTracer` — paste/select a model; watch (N,C,H,W) transform layer-by-layer with FLOPs accumulating. **Aha:** spatial size halves as channels double.
- [ ] **Params vs FLOPs vs memory vs latency** — why they're *not* the same thing.
  - 📊 `ComplexityBars` — for a chosen model, bar-chart params/FLOPs/activations per stage. **Aha:** early layers dominate FLOPs, late layers dominate params.

## Ch. 2 — CNN backbones

- [ ] **LeNet & AlexNet** — the origins; ReLU + dropout + GPUs.
- [ ] **VGG** — the power of stacked 3×3 convs.
- [ ] **Inception / GoogLeNet** — multi-branch, 1×1 bottlenecks.
  - 🧭 inspect the Inception module branches.
- [ ] **ResNet & ResNeXt** — residual connections; training very deep nets.
  - 🎞️ `ResidualBlock` — toggle the skip connection on/off; show the gradient path with/without it. **Aha:** the skip is a gradient highway.
- [ ] **DenseNet** — feature reuse via dense connectivity.
- [ ] **EfficientNet & compound scaling** — balancing depth/width/resolution.
  - 🎬 `CompoundScaling` — slide the φ coefficient; watch depth/width/resolution scale together; plot accuracy vs FLOPs. **Aha:** scale all three, not one.
- [ ] **MobileNet (v1–v3), ShuffleNet, GhostNet** — mobile-efficient designs.
- [ ] **RegNet** — design-space / scaling-rule networks.
- [ ] **ConvNeXt** — a CNN modernized with Transformer-era tricks.
  - 🧭 side-by-side `ArchGraph` of ResNet vs ConvNeXt block to show the deltas.

## Ch. 3 — Attention & Vision Transformers

- [ ] **Self-attention from scratch** — Q/K/V, scaled dot-product, the attention matrix.
  - 🎬 `AttentionMatrix` — type/select a short token sequence (or image patches); drag a query; watch the attention weights light up over keys. **Manipulate:** the query token. **Aha:** attention = learned, content-based weighting.
- [ ] **Multi-head attention & positional encodings** — why multiple heads; sinusoidal vs learned vs RoPE.
  - 🎬 `MultiHeadView` — show each head attending to different patches of an image. **Aha:** heads specialize.
- [ ] **ViT** — patchify → linear embed → Transformer encoder → class token.
  - 🧭 `ArchGraph` of ViT; 🎬 `Patchify` — slide patch size; see the image split into the token grid + sequence length. **Aha:** an image is a sentence of patches.
- [ ] **DeiT, data efficiency & distillation tokens.**
- [ ] **Swin Transformer** — windowed + shifted attention, hierarchical features.
  - 🎞️ `ShiftedWindows` — animate the window shift between blocks. **Aha:** cross-window connections without global cost.
- [ ] **Hybrid CNN-ViT, PVT, MaxViT, hierarchical designs.**
- [ ] **Attention complexity & efficient attention** — O(n²) and its fixes (linear/flash attention).
  - 📊 `AttentionCost` — plot memory/time vs sequence length for full vs efficient attention.

## Ch. 4 — Detection architectures

- [ ] **Two-stage: R-CNN → Fast → Faster R-CNN** — region proposals, RoI pooling/align.
  - 🎞️ `RoIAlign` — show a proposal box and how RoIAlign samples a fixed grid. **Aha:** align vs pool quantization.
- [ ] **Anchors vs anchor-free** — anchor boxes, FCOS/CenterNet keypoints.
  - 🎬 `AnchorVisualizer` — overlay anchor boxes of varied scale/aspect at each feature level; toggle anchor-free. **Aha:** the prior shapes the search.
- [ ] **One-stage: SSD, RetinaNet (focal loss), YOLO family (v1→v8→v11→v26)** — speed/accuracy tradeoffs.
  - 🧭 `ArchGraph` of a YOLO; 📊 link to the `ParetoScatter` (Tasks).
- [ ] **DETR & deformable DETR; RT-DETR / RF-DETR** — set prediction, the transformer detector, real-time variants.
  - 🎞️ `DetrQueries` — show object queries converging onto objects across decoder layers. **Aha:** detection as set matching, no NMS.
- [ ] **FPN / PAN / BiFPN necks** — multi-scale feature fusion.
  - 🧭 `FpnFlow` — animate top-down + bottom-up feature paths. **Aha:** small + large objects need different scales.

## Ch. 5 — Segmentation architectures

- [ ] **Semantic: FCN, U-Net, SegFormer** — encoder-decoder, skip connections.
  - 🧭 `UNetGraph` — highlight the skip connections bridging encoder↔decoder. **Aha:** skips restore spatial detail lost to downsampling.
- [ ] **DeepLab family** — atrous/dilated convs, ASPP.
  - 🎬 reuse dilated-conv demo to show ASPP's multi-rate sampling.
- [ ] **Instance: Mask R-CNN, YOLO-seg, SOLO** — masks per object.
- [ ] **Panoptic segmentation; Mask2Former (unified)** — things + stuff.
- [ ] **Promptable: SAM / SAM2** — segment anything from points/boxes.
  - 🎬 `SamPrompt` — click points/draw a box on an image; show the predicted mask update. **Aha:** interactive, prompt-driven segmentation.

## Ch. 6 — Foundation & multimodal models

- [ ] **CLIP & contrastive image-text** — shared embedding space, zero-shot classification.
  - 🎬 `ClipZeroShot` — pick an image; type candidate text labels; show the similarity scores ranking. **Aha:** classification without training on those classes.
- [ ] **DINO / DINOv2** — self-supervised features; emergent segmentation in attention maps.
  - 🎬 `DinoAttention` — overlay DINO's attention; it segments objects unsupervised. **Aha:** structure emerges for free.
- [ ] **SAM, Grounding DINO, open-vocabulary detection** — text-prompted localization.
- [ ] **Vision-language models (VLMs): LLaVA, Qwen-VL, PaliGemma** — image + text → text.
  - 🧭 `VlmPipeline` — diagram vision encoder → projector → LLM. **Aha:** a frozen vision encoder bolted to an LLM.
- [ ] **Diffusion backbones (U-Net, DiT)** — cross-reference Generative Vision.

## Ch. 7 — Building blocks (cross-cutting reference)

- [ ] **Residual & dense connections, bottlenecks** — `BuildingBlock` animations each.
- [ ] **Normalization layers** — cross-reference Deep Learning Ch. 7.
- [ ] **Squeeze-and-Excitation, CBAM & channel/spatial attention.**
  - 🎬 `SEBlock` — show channel re-weighting as a bar chart of learned gates.
- [ ] **Stochastic depth, DropPath, layer scale.**
- [ ] **Activation/conv fusion & re-parameterization (RepVGG)** — train-time vs inference-time graphs (bridge to Deployment).
