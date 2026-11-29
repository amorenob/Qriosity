# Optics & Cameras — from light to pixels

> Book `optics-cameras` · shelf *Vision* · accent `#a16207` amber
> **Audience:** photographers, CV engineers, curious adults. School trigonometry; calculus at `deep`.
> **Promise:** draw the ray diagram for any simple lens, know exactly what aperture, focal length and sensor size do to an image, and follow a photon all the way to a JPEG.
> **Engines:** `RayTracer2D` (sequential tracing through spherical surfaces; paraxial and exact Snell; shared with *Seeing in Numbers* and *Geometry, 3D & Motion*), `PlotKit`, Canvas 2D for PSF/blur images.
> **Relation to other books:** *Seeing in Numbers* ch.2 is the short version; this book goes deep. Ch.10 is the camera-model chapter that *Geometry, 3D & Motion* builds on.

**Source canon**
- Hecht — *Optics* (5th ed.)
- Pedrotti, Pedrotti & Pedrotti — *Introduction to Optics* (3rd ed.)
- Smith — *Modern Optical Engineering* (4th ed.)
- Ray — *Applied Photographic Optics* (3rd ed.)
- Kingslake & Johnson — *Lens Design Fundamentals* (2nd ed.)
- Nakamura (ed.) — *Image Sensors and Signal Processing for Digital Still Cameras*
- Szeliski — *Computer Vision: Algorithms and Applications*, ch. 2
- Hartley & Zisserman — *Multiple View Geometry*, ch. 6 (camera models)

---

## Part I — Light

### Ch. 1 — What light is
- [ ] Rays, wavefronts and waves; wavelength and colour; when the ray model is enough.
  - 🎬 `RayVsWave`: a point source shown as wavefronts, with rays drawn as their normals. Narrow a slit until diffraction appears. **Aha:** rays are a very good approximation that fails at small apertures.

### Ch. 2 — Reflection & refraction
- [ ] Law of reflection; Snell's law; total internal reflection; dispersion.
  - 🎬 `SnellBench`: drag a ray's angle across an interface and change n₁/n₂, then watch the critical angle snap to TIR. **Aha:** fibre optics is just TIR.
  - 🎬 `PrismDispersion`: white light through a prism with n(λ) from the Cauchy equation. **Aha:** a lens is a prism that bends blue more than red, and that's chromatic aberration in waiting.

## Part II — Lenses

### Ch. 3 — Thin lenses ⭐ *(pilot chapter, P4)*
- [ ] Focal points; the three principal rays; the thin-lens equation 1/f = 1/s + 1/s′; magnification; real vs virtual images.
  - 🎬 ⭐ `RayDiagramBench`: an optical bench. Drag the object and the lens and change f (converging/diverging); the three principal rays and the image update live, with a real/virtual verdict. **Aha:** move the object inside f and the image flips from real to virtual. That's a magnifying glass.
- [ ] Lensmaker's equation (mechanics).

### Ch. 4 — Lens systems
- [ ] Combining lenses; principal planes; effective focal length; telephoto and retrofocus designs.
  - 🎬 `LensStack`: two or three thin lenses on the bench, showing the effective focal length and principal planes. **Aha:** a telephoto lens is shorter than its focal length, and a wide-angle SLR lens is longer than its own.

### Ch. 5 — Stops, pupils & depth of field
- [ ] Aperture stop, entrance/exit pupils, f-number, vignetting.
- [ ] Depth of field, circle of confusion, hyperfocal distance, bokeh.
  - 🎬 ⭐ `ApertureDoF`: a side view of the cones converging (top) plus a rendered scene (bottom, Canvas blur by circle of confusion). **Manipulate:** f-number, focus distance, focal length. **Aha:** blur grows with aperture diameter, not with "f-number" as a magic number. *(Moved here from the vision syllabus.)*
- [ ] Diffraction limit: the Airy disk.
  - 🎬 `AiryDisk`: stop the lens down and watch the geometric blur shrink while the Airy disk grows, until they cross at the sweet spot. **Aha:** every lens has a sharpest aperture.

### Ch. 6 — Aberrations
- [ ] Spherical, coma, astigmatism, field curvature, distortion (barrel/pincushion), chromatic.
  - 🎬 `AberrationGallery`: an exact ray trace through a real spherical singlet, toggling each aberration's view (ray fan, spot diagram, distorted grid). **Manipulate:** aperture, field angle, bending of the lens. **Aha:** a perfect lens doesn't exist, and lens design is the art of balancing aberrations.
  - 🎬 `Achromat`: add a flint element and see red and blue foci meet. **Aha:** two wrong glasses make a right lens.

## Part III — Capturing

### Ch. 7 — Exposure
- [ ] EV, shutter, aperture, ISO; reciprocity; motion blur; the exposure triangle as trade-offs.
  - 🎬 `ExposureTriangle`: a scene with motion and depth. Change any one of the three and the others re-balance for constant exposure, with blur/noise/DoF consequences shown. **Aha:** there's no free exposure, only a choice of which artifact to accept.

### Ch. 8 — Sensors
- [ ] Photosites, quantum efficiency, full-well capacity, read noise, shot noise, dynamic range; sensor size and crop factor; rolling vs global shutter.
  - 🎬 `PhotonBucket`: photons rain into wells (Poisson), showing SNR vs exposure and the clipping at full well. **Aha:** shot noise is physics, and more light is the only cure.
  - 🎬 `RollingShutter`: a spinning propeller captured row by row. **Manipulate:** readout time, rotation speed. Starts paused. **Aha:** the weird bent blades are time, laid out as space.
  - 🎬 `CropFactor`: the same lens on full-frame, APS-C and phone sensors, showing field of view and equivalent focal length/aperture. **Aha:** "equivalent" focal length is about framing, not optics.

### Ch. 9 — The camera pipeline (ISP)
- [ ] RAW → black level → demosaic → white balance → colour matrix → tone curve/gamma → denoise/sharpen → JPEG.
  - 🎞️ `IspPipeline`: step through each stage on the same RAW mosaic, toggling any stage off to see what it was doing. **Aha:** the "photo" is an interpretation, and every phone makes different choices. (Links to *Seeing in Numbers* `BayerDemosaic`.)

## Part IV — Cameras for vision

### Ch. 10 — Camera models
- [ ] Pinhole model, intrinsics K (fx, fy, cx, cy, skew), extrinsics [R|t], projection matrix P.
  - 🎬 `IntrinsicsPlayground`: a 3D scene projected through an editable K and pose, with the pixel grid showing the result. **Aha:** K is just "where is the centre and how big is a pixel".
- [ ] Lens distortion models (Brown–Conrady radial + tangential, fisheye/equidistant); calibration with a checkerboard.
  - 🎬 `DistortionModels`: sliders for k₁, k₂, p₁, p₂ on a grid, plus undistort. **Aha:** straight lines must stay straight, and that's how calibration finds k.

### Ch. 11 — Special cameras
- [ ] Fisheye and omnidirectional; telecentric lenses; time-of-flight; structured light; event cameras; lidar (overview).
  - 🎬 `TelecentricVsNormal`: move an object along the axis; with a telecentric lens its size stays constant. **Aha:** why machine-vision metrology uses strange, huge lenses.
  - 🎬 `EventCamera`: a moving edge produces sparse ± events instead of frames. **Aha:** a camera that only reports change.
