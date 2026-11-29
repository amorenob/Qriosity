# 06 — Motion & Video

> *Proposed pillar / chapter set.* Time is the dimension most CV intros skip and most real systems need. Source canon: Szeliski ch. 9, Forsyth & Ponce (motion), the action-recognition & tracking literature. Motion is inherently animated — these widgets should *play*.

## Ch. 1 — Motion fundamentals

- [ ] **The brightness-constancy assumption & the aperture problem.**
  - 🎬 `ApertureProblem` — view a moving edge through a small aperture; perceived motion is ambiguous; widen it to resolve. **Aha:** local motion is under-determined.
- [ ] **Motion field vs optical flow** — true 3D motion vs apparent 2D motion.

## Ch. 2 — Optical flow

- [ ] **Lucas–Kanade (sparse) & Horn–Schunck (dense)** — local vs global, the smoothness prior.
  - 🎬 `OpticalFlowField` — scrub between two frames; show the dense flow field as arrows + the standard color wheel. **Manipulate:** the smoothness weight. **Aha:** color encodes direction, saturation encodes speed.
- [ ] **Coarse-to-fine pyramidal flow; large displacements.**
- [ ] **Deep flow** — FlowNet, PWC-Net, RAFT (recurrent all-pairs correlation).
  - 🎞️ `RaftIterations` — step RAFT's recurrent refinement; watch the flow sharpen. **Aha:** flow refined like an optimizer.
- [ ] **Metrics** — EPE (end-point error), Fl-outliers; Sintel/KITTI-flow.

## Ch. 3 — Object tracking

- [ ] **Single-object tracking** — correlation filters, Siamese trackers (SiamRPN), transformer trackers.
  - 🎬 `SiameseTrack` — pick a template box; scrub the video; show the response map peak following the object. **Aha:** tracking = template matching over time.
- [ ] **Multi-object tracking** — tracking-by-detection; SORT, DeepSORT, ByteTrack.
  - 🎞️ `MOTPipeline` — animate detect → predict (Kalman) → associate (Hungarian) → update; show an ID switch. **Aha:** the data-association problem.
- [ ] **The Kalman filter & the Hungarian algorithm** — predict + match, the tracker's two engines.
  - 🎬 `KalmanPredict` — noisy measurements; show the filter's prediction/update smoothing the trajectory. **Aha:** belief = prediction fused with measurement.
- [ ] **Metrics** — MOTA, IDF1, HOTA (cross-ref Tasks Ch. 7).

## Ch. 4 — Video classification & action recognition

- [ ] **Temporal modeling options** — frame-pooling, 2-stream (RGB + flow), 3D CNNs (C3D, I3D, SlowFast), (2+1)D.
  - 🧭 `TemporalArch` — diagram each option's space/time handling. **Aha:** where time enters the network.
- [ ] **Video Transformers** — TimeSformer, ViViT, VideoMAE; space-time attention factorizations.
  - 🎬 `SpaceTimeAttention` — toggle joint vs divided space-time attention; show the cost. **Aha:** factorizing time saves compute.
- [ ] **Datasets** — Kinetics, Something-Something, AVA; temporal vs appearance bias.

## Ch. 5 — Temporal & spatio-temporal localization

- [ ] **Temporal action detection; spatio-temporal action localization (tubes).**
- [ ] **Video object segmentation (VOS)** — DAVIS; mask propagation; SAM2 for video.
  - 🎬 `MaskPropagation` — click an object in frame 0; watch the mask track through frames. **Aha:** segment once, propagate.

## Ch. 6 — Video generation & restoration (bridge to Generative)

- [ ] **Frame interpolation & video super-resolution** — temporal consistency.
  - 🎞️ `FrameInterp` — show two frames + the synthesized in-between; toggle on/off. **Aha:** motion-aware interpolation.
- [ ] **Text-to-video & world models** — latent video diffusion (overview; cross-ref Generative).

## Ch. 7 — Systems for video

- [ ] **Streaming & real-time constraints** — frame budgets, keyframe + track, decoding bottlenecks.
- [ ] **Temporal smoothing of detections; online vs offline processing.**
  - 📊 `FrameBudget` — given a target FPS, show the per-stage time budget (decode/infer/track/render). **Aha:** the pipeline, not the model, sets FPS.
