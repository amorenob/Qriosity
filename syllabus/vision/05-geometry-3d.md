# 05 — Geometry & 3D Vision

> *Proposed pillar / chapter set — not in the original six.* This is half of any classical CV course and absent from the current skeleton. Source canon: Hartley & Zisserman *Multiple View Geometry*, Szeliski ch. 11–14, Forsyth & Ponce. Geometry is the most visual subject in all of CV — nearly every concept demands an interactive.

## Ch. 1 — Camera models

- [ ] **Pinhole model, intrinsics (K), extrinsics (R,t)** — the full projection pipeline world→pixels.
  - 🎬 `CameraProjector` — move a 3D point cloud; tweak focal length, principal point, pose; watch the 2D projection. **Aha:** every pixel is a ray.
- [ ] **Lens distortion** — radial/tangential, calibration (checkerboards).
  - 🎬 `DistortionWarp` — slide distortion coefficients; straight lines bow; undistort to fix. **Aha:** real lenses bend lines.
- [ ] **Coordinate frames & homogeneous coordinates** — why the extra dimension.

## Ch. 2 — Two-view geometry

- [ ] **Epipolar geometry, the fundamental & essential matrices.**
  - 🎬 `EpipolarExplorer` — drag a point in the left image; its epipolar line appears in the right. **Aha:** matching is a 1D search, not 2D.
- [ ] **The 8-point algorithm; RANSAC for F estimation.**
- [ ] **Triangulation** — recovering a 3D point from two rays.
  - 🎬 `Triangulate` — two cameras + two image points; show the rays intersecting (and the error when they don't). **Aha:** depth from disparity.
- [ ] **Homographies** — planar scenes & pure rotation.
  - 🎬 `HomographyWarp` — drag 4 correspondences; re-project a plane (panorama/marker). **Aha:** 4 points fully define a planar warp.

## Ch. 3 — Stereo

- [ ] **Rectification & the disparity–depth relation.**
  - 🎬 `DisparityDepth` — slide disparity; show inverse-proportional depth + the reconstructed point. **Aha:** near = big disparity.
- [ ] **Block matching, cost volumes, semi-global matching.**
  - 🎞️ `StereoCostVolume` — slide disparity; show matching cost along a scanline; the min is the match.
- [ ] **Deep stereo** — PSMNet, RAFT-Stereo (cost-volume networks).

## Ch. 4 — Multi-view & Structure from Motion

- [ ] **Bundle adjustment** — joint optimization of structure + cameras.
  - 🎞️ `BundleAdjust` — perturb camera poses; watch reprojection error and the optimizer pulling them back. **Aha:** SfM minimizes reprojection error globally.
- [ ] **Incremental vs global SfM (COLMAP); feature tracks.**
- [ ] **Multi-view stereo (MVS)** — dense reconstruction from many views.

## Ch. 5 — SLAM & visual odometry

- [ ] **Visual odometry; ORB-SLAM; the front-end/back-end split.**
  - 🎞️ `SlamMap` — drive a camera through a scene; build a map; close a loop and watch drift correct. **Aha:** loop closure fixes accumulated error.
- [ ] **Visual-inertial SLAM; dense vs sparse maps; relocalization.**

## Ch. 6 — Point clouds & 3D deep learning

- [ ] **Representations** — point clouds, voxels, meshes, SDFs, occupancy.
  - 🎬 `RepresentationToggle` — show the same object as points/voxels/mesh/SDF. **Aha:** tradeoffs in memory vs detail.
- [ ] **PointNet/PointNet++, sparse convs (MinkowskiNet), 3D detection (VoteNet, CenterPoint).**
- [ ] **LiDAR & depth-sensor processing; registration (ICP).**
  - 🎞️ `ICPAlign` — two misaligned clouds; step ICP iterations snapping them together.

## Ch. 7 — Neural rendering

- [ ] **NeRF** — volumetric radiance fields from posed images.
  - 🎞️ `NerfRays` — show rays sampled through a volume; accumulate color/density to render a pixel. **Aha:** rendering = integrating along a ray.
- [ ] **3D Gaussian Splatting** — explicit, real-time radiance fields.
  - 🎬 `GaussianSplat` — orbit a splat scene; toggle individual Gaussians. **Aha:** the scene is a cloud of fuzzy blobs.
- [ ] **Differentiable rendering; SDF/DeepSDF; mesh extraction (marching cubes).**

## Ch. 8 — Applications

- [ ] **AR/VR, 6-DoF pose estimation, photogrammetry, robotics & autonomous driving perception, BEV (bird's-eye-view) maps.**
  - 🎬 `BEVProjection` — project multi-camera detections into a top-down BEV grid. **Aha:** how cars fuse cameras into one map.
