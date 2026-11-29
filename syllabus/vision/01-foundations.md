# 01 — Foundations

> Pillar A. The solid base before deep learning: how images come to exist as numbers, and the classical operations that extract structure from them. Source canon: Gonzalez & Woods, Szeliski (ch. 2–4, 7), Forsyth & Ponce.

The interactive payoff here is enormous — almost every concept is a function of pixels you can *see* respond.

## Ch. 1 — What is a digital image  ✅ shipped

> Live at `/foundations/digital-images`. Built widgets: `PixelInspector`, `ChannelSplitter`. Other widgets in this chapter remain proposed.

- [x] **Pixels, the grid, and intensity** — an image as a 2D function I(x,y) sampled into a grid of numbers.
  - 🎬 `PixelInspector` **✅ built** — hover a synthetic scene; a loupe magnifies to the raw grid and shows each pixel's value. **Manipulate:** zoom level, grayscale/RGB toggle. **Aha:** "a picture is literally a spreadsheet of numbers."
- [x] **Channels & color models** — RGB vs grayscale; how three planes stack into a color image.
  - 🎬 `ChannelSplitter` **✅ built** — split the scene into R/G/B planes (tinted or grayscale); toggle each on/off and recombine. **Manipulate:** which channels are active, render mode. **Aha:** "yellow = R+G; the 'red' channel of a forest is nearly black."
- [x] **Bit depth & dynamic range** — 8-bit vs 16-bit, clipping, HDR. *(covered in the article; `BitDepthCrusher` widget still proposed)*
  - 🎬 `BitDepthCrusher` — slide bits-per-channel from 8→1 and watch banding appear. **Aha:** quantization is destructive.
- [x] **Color spaces** — RGB, HSV, YCbCr, CIELab; why each exists (perception, compression, segmentation). *(covered in the article; `ColorSpaceTour` widget still proposed)*
  - 🎬 `ColorSpaceTour` — pick a pixel; show it as a point inside the RGB cube, the HSV cylinder, and the Lab solid simultaneously. **Aha:** "the same color, three coordinate systems."
- [x] **Alpha, indexed color, color palettes, gamma & sRGB** — encoding details that bite in practice. *(gamma/sRGB covered in the article; `GammaCurve` widget still proposed)*
  - 🎬 `GammaCurve` — slide gamma; show the transfer curve and its effect on a gradient + photo.

## Ch. 2 — Image formation & sensing  ✅ shipped

> Live at `/foundations/image-formation`. Built widgets: `PinholeProjector`, `BayerDemosaic`. Other widgets in this chapter remain proposed.

- [x] **The pinhole camera & perspective projection** — how 3D becomes 2D (forward ref to Geometry).
  - 🎬 `PinholeProjector` **✅ built** — wireframe house + background cube projected via u=f·X/Z; vary focal length & distance, dolly-zoom lock, sensor (inverted) view. **Aha:** focal length = zoom + perspective distortion.
- [x] **Lenses, aperture, depth of field, exposure** — the photographic controls. *(covered in the article; `ApertureDoF` widget still proposed)*
  - 🎬 `ApertureDoF` — slide aperture/focus distance; foreground/background blur responds. **Aha:** the f-number ↔ blur relationship.
- [x] **Sensors: CCD/CMOS, Bayer mosaic & demosaicing** — how a sensor fakes color.
  - 🎬 `BayerDemosaic` **✅ built** — synthetic scene → RGGB mosaic → demosaiced (nearest vs bilinear), with reconstruction-error readout. **Aha:** 2/3 of color is *guessed*.
- [x] **Noise models** — shot noise, read noise, Gaussian vs Poisson. *(covered in the article; noise sliders live in `BilateralVsGaussian` in Ch. 6; a dedicated `NoiseLab` still proposed)*
  - 🎬 `NoiseLab` — add Gaussian/Poisson/salt-pepper noise at a chosen σ; preview. Pairs with the denoising filters below.

## Ch. 3 — Sampling, quantization & resampling  ✅ shipped

> Live at `/foundations/sampling-and-resampling`. Built widgets: `AliasingDemo`, `InterpolationCompare`. Other widgets in this chapter remain proposed.

- [x] **Sampling & the Nyquist limit; aliasing** — why under-sampling lies.
  - 🎬 `AliasingDemo` **✅ built** — sample a radial-chirp pattern below Nyquist; watch moiré appear; toggle a pre-filter to fix it; live Nyquist verdict. **Aha:** under-sampling invents patterns that aren't there.
- [x] **Quantization** — intensity levels, dithering. *(covered in the article)*
- [x] **Interpolation & resizing** — nearest, bilinear, bicubic, Lanczos.
  - 🎬 `InterpolationCompare` **✅ built** — upscale a tiny 12×12 image 16× with nearest / bilinear / Catmull-Rom bicubic, side-by-side. **Aha:** nearest = blocky, smooth methods interpolate between samples.
- [x] **Image pyramids** — Gaussian & Laplacian pyramids; multi-scale representation. *(covered in the article; `PyramidExplorer` widget still proposed)*
  - 🎬 `PyramidExplorer` — build a Gaussian pyramid; click a level to see resolution/blur; reconstruct from the Laplacian pyramid. **Aha:** coarse-to-fine, and lossless reconstruction.

## Ch. 4 — Point operations & histograms  ✅ shipped

> Live at `/foundations/point-operations`. Built widget: `HistogramLab` — one widget serving both the tone-curve (`ToneCurveEditor`) and equalization (`HistogramEqualizer`) roles via a live 256-entry LUT.

- [x] **Brightness/contrast, gamma, thresholding** — per-pixel transforms.
  - 🎬 `ToneCurveEditor` → shipped as **`HistogramLab` (sliders) ✅** — brightness/contrast/gamma build a LUT; image + histogram update live. *(drag-a-curve editor still proposed)*
- [x] **Histograms & equalization** — global & adaptive (CLAHE). *(CLAHE covered in the article's Deep dive)*
  - 🎬 `HistogramEqualizer` → shipped as **`HistogramLab` (Equalize toggle) ✅** — histogram + CDF; before/after. **Aha:** spreading the histogram reveals hidden detail.
- [x] **Blending & compositing** — alpha blending, multiply/screen, Poisson blending (seamless cloning). *(covered in the article; `PoissonBlend` widget still proposed)*
  - 🎬 `PoissonBlend` — paste a patch crudely vs Poisson-blended. **Aha:** gradients matter more than pixels.

## Ch. 5 — Linear filtering & convolution  ✅ shipped

> Live at `/foundations/convolution-and-correlation`. Built widget: `ConvDemo`. The smoothing/derivative/Laplacian widgets below remain proposed.

- [x] **Correlation vs convolution** — the slide-multiply-sum operation; kernel flip.
  - 🎬 `ConvDemo` **✅ built** — slide a kernel over an image, adjust stride/padding/dilation, hover the output to see the multiply-accumulate + receptive field.
- [ ] **Smoothing filters** — box, Gaussian; separability.
  - 🎬 `SeparabilityDemo` — show a 2D Gaussian factoring into two 1D passes; count the ops saved. **Aha:** k² → 2k.
- [ ] **Derivative filters** — Sobel, Prewitt, Scharr; gradient magnitude & orientation.
  - 🎬 `KernelPlayground` — paint any 3×3 kernel (or pick a preset), apply to a real photo live; show the kernel's frequency response. **Aha:** "edge detectors are just specific number patterns."
- [ ] **Laplacian & Laplacian-of-Gaussian; unsharp masking** — second-order, sharpening.
- [x] **Boundary handling** — zero/reflect/replicate padding (surfaced in `ConvDemo`). ✅

## Ch. 6 — Nonlinear & morphological filtering  ✅ shipped

> Live at `/foundations/morphological-filtering`. Built widgets: `BilateralVsGaussian`, `MorphologyLab`.

- [x] **Median & bilateral filtering** — edge-preserving smoothing.
  - 🎬 `BilateralVsGaussian` **✅ built** — Gaussian vs median vs bilateral on the same noisy image (Gaussian / salt-pepper noise, RMSE scoreboard). **Aha:** bilateral keeps edges crisp.
- [x] **Morphology** — erosion, dilation, opening, closing. *(hit-or-miss & skeletonization covered in the article's Deep dive)*
  - 🎬 `MorphologyLab` **✅ built** — pick a structuring element; apply erode/dilate/open/close on a noisy binary shape; removed/added pixels tinted. **Aha:** opening removes specks, closing fills holes.
- [x] **Distance transforms & connected components** — labeling, watershed segmentation. *(covered in the article's Deep dive; `WatershedDemo` widget still proposed)*
  - 🎬 `WatershedDemo` — show the distance transform as a terrain; flood it to segment touching blobs.

## Ch. 7 — Frequency domain  ✅ shipped

> Live at `/foundations/frequency-domain`. Built widget: `FourierExplorer` — one widget serving both the reconstruction (`FourierBuilder`) and spectral-filtering (`SpectralFilter`) roles via a real separable 2D DFT.

- [x] **Fourier series & the 2D DFT** — images as sums of sinusoids.
  - 🎬 `FourierBuilder` → shipped as **`FourierExplorer` (Reconstruct mode) ✅** — keep the top-k coefficients via a slider and watch the image assemble + the % energy retained. **Aha:** "every image is a recipe of waves."
- [x] **Magnitude/phase; the spectrum of real images** — why phase carries structure. *(covered in the article; the dedicated `PhaseSwap` widget still proposed)*
  - 🎬 `PhaseSwap` — swap the phase of image A with the magnitude of image B; reconstruct. **Aha:** structure lives in the phase.
- [x] **Filtering in frequency** — low/high/band-pass; the convolution theorem.
  - 🎬 `SpectralFilter` → shipped as **`FourierExplorer` (Filter mode) ✅** — mask the spectrum by cutoff radius and inverse-transform. **Aha:** blurring = deleting high frequencies.
- [x] **Wavelets & the DCT** — multi-resolution analysis; JPEG's 8×8 DCT. *(DCT/JPEG covered in the article's Deep-dive; the `JpegBlocks` widget still proposed)*
  - 🎬 `JpegBlocks` — slide the JPEG quality; visualize per-block DCT coefficient quantization and the blocking artifacts. **Aha:** compression = throwing away small high-freq coefficients.

## Ch. 8 — Edges, lines & corners  ✅ shipped

> Live at `/foundations/edges-lines-corners`. Built widget: `CannyPipeline`. Hough & Harris covered in the article; their widgets remain proposed.

- [x] **Canny edge detection** — gradient, non-max suppression, hysteresis thresholding.
  - 🎬 `CannyPipeline` 🎞️ **✅ built** — step through each stage (smooth → gradient → NMS → hysteresis) with two draggable thresholds + rescued/rejected pixel counts. **Aha:** see what each stage adds.
- [x] **Hough transform** — lines & circles from edge points. *(covered in the article; `HoughVoting` widget still proposed)*
  - 🎬 `HoughVoting` — click edge points in image space; watch votes accumulate in (ρ,θ) Hough space; peaks become lines. **Aha:** the duality of point↔curve.
- [x] **Corner detection** — Harris, Shi-Tomasi; the structure tensor. *(covered in the article; `HarrisCorners` widget still proposed)*
  - 🎬 `HarrisCorners` — slide a window over a region; show the autocorrelation ellipse (flat/edge/corner). **Aha:** corners = intensity change in *both* directions.

## Ch. 9 — Classic features & matching  ✅ shipped

> Live at `/foundations/classic-features-matching`. Built widget: `MatchAndRansac`.

- [x] **Local features: SIFT, SURF, ORB, BRIEF** — detection + invariant description. *(covered in the article; `SiftKeypoints` widget still proposed)*
  - 🎬 `SiftKeypoints` — show detected keypoints with scale/orientation; zoom one to see its gradient-histogram descriptor. **Aha:** scale & rotation invariance, visualized.
- [x] **Feature matching** — nearest-neighbor, ratio test, RANSAC outlier rejection.
  - 🎬 `MatchAndRansac` **✅ built** — two views with ~⅓ planted outlier matches; toggle the ratio test; run RANSAC (real 2-point similarity fits) and watch inliers survive. **Aha:** robust estimation discards the bad matches.
- [x] **Bag-of-visual-words & image retrieval** — pre-deep-learning recognition. *(covered in the article's Deep dive)*
- [x] **Texture & filter banks** — Gabor filters, LBP, the steerable pyramid. *(covered in the article's Deep dive; `GaborBank` widget still proposed)*
  - 🎬 `GaborBank` — tune a Gabor filter's frequency/orientation; show its response on a textured image.

## Ch. 10 — Math toolkit (optional refreshers)  ✅ shipped

> Live at `/foundations/math-toolkit`. Built widget: `SvdImage` (real in-browser Jacobi SVD).

- [x] **Linear algebra for vision** — vectors, matrices, eigen/SVD, least squares.
  - 🎬 `SvdImage` **✅ built** — reconstruct an image from its top-k singular values; slide k; energy % + storage ratio + scree chart. **Aha:** SVD = compression; rank ↔ detail.
- [x] **Calculus & gradients** — partial derivatives, the Jacobian, chain rule (bridge to backprop). *(covered in the article)*
- [x] **Probability & statistics** — distributions, Bayes, MLE/MAP, Gaussians. *(covered in the article)*
- [x] **Optimization basics** — convexity, gradient descent, Lagrange multipliers (bridge to Deep Learning). *(covered in the article)*
