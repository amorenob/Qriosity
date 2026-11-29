/* Built-in glossary registry for build-time <Term> lookups.
   P2 will extend this with per-book glossary.yaml collections. */
import { GLOSSARY as LEGACY_GLOSSARY } from '../../data/glossary';

export const BUILTIN_GLOSSARY: Record<string, string> = {
  ...LEGACY_GLOSSARY,
  'pinhole camera':
    'The simplest camera: a dark box with a tiny opening so each scene point sends one narrow bundle of rays onto the image plane.',
  'focal length':
    'Distance from the optical center (pinhole or thin lens) to the image plane for a distant subject. Larger f narrows the field of view.',
  'perspective projection':
    'The mapping (X, Y, Z) -> (f·X/Z, f·Y/Z). Dividing by depth Z makes distant objects smaller and parallel lines converge.',
  'dolly zoom':
    'Moving the camera while changing focal length to keep f/Z constant on one subject, isolating perspective change in the background.',
  aperture:
    'The opening that admits light, specified by the f-number N = f/D. Smaller N means a wider opening, more light, and shallower depth of field.',
  'f-number':
    'The ratio N = f/D of focal length to entrance-pupil diameter. Each full stop (×√2 in N) halves the light reaching the sensor.',
  'circle of confusion':
    'The blur disc formed on the sensor when a point lies away from the plane of sharp focus. Its diameter grows with aperture diameter D.',
  'depth of field':
    'The range of scene distances whose circle of confusion stays below an acceptable sharpness threshold on the sensor.',
  'hyperfocal distance':
    'The closest focus distance for which infinity still stays acceptably sharp; everything from half that distance to infinity is in focus.',
  'bayer mosaic':
    'A checkerboard of red, green, and blue color filters over a sensor (RGGB: 50% green, 25% red, 25% blue) so each photosite measures one color.',
  demosaicing:
    'Interpolating the two missing color channels at every photosite of a raw Bayer image to reconstruct a full-color RGB pixel.',
  'shot noise':
    'Fundamental photon-counting randomness following a Poisson distribution: variance equals mean photon count λ, so SNR grows as √λ.',
  'read noise':
    'Electronic noise added by the sensor amplifier and ADC during readout, roughly Gaussian and independent of light level.',
  'thin-lens equation':
    'The paraxial relation 1/z₀ + 1/zᵢ = 1/f linking object distance z₀, image distance zᵢ, and focal length f.',
};

export function lookupTerm(
  key: string,
  extra?: Record<string, string>,
): string | undefined {
  const k = key.trim().toLowerCase();
  if (extra) {
    for (const [ek, ev] of Object.entries(extra)) {
      if (ek.toLowerCase() === k) return ev;
    }
  }
  return BUILTIN_GLOSSARY[k];
}
