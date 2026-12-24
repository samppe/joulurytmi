/** Settings and shader code shared by everything that is drawn in the PlayStation 1 style. */
import * as THREE from 'three';

// Colors are used exactly as written, like on the original hardware.
THREE.ColorManagement.enabled = false;

/** These objects are referenced by every material, so changing a value updates them all. */
export const sharedUniforms = {
  uResolution: { value: new THREE.Vector2(240, 480) },
  uTime: { value: 0 },
  uFogColor: { value: new THREE.Color('#2c3c7c') },
  /** Distances where the fog begins and where it covers everything. */
  uFogRange: { value: new THREE.Vector2(16, 42) },
};

/** Reduces colors to 15 bits and hides the steps with a 4x4 Bayer dither pattern. */
export const DITHER_GLSL = `
  float bayer2(vec2 pixel) {
    pixel = floor(pixel);
    return fract(pixel.x / 2. + pixel.y * pixel.y * .75);
  }
  float bayer4(vec2 pixel) {
    return bayer2(.5 * pixel) * .25 + bayer2(pixel);
  }
  vec3 reduceColors(vec3 color) {
    return floor(clamp(color, 0., 1.) * 31. + bayer4(gl_FragCoord.xy)) / 31.;
  }`;

/** Moves vertices to whole pixels, which makes slow movement jitter. */
export const SNAP_GLSL = `
  uniform vec2 uResolution;
  vec4 snapToPixels(vec4 position) {
    vec2 halfResolution = uResolution * .5;
    vec2 pixel = floor(position.xy / position.w * halfResolution + .5);
    position.xy = pixel / halfResolution * position.w;
    return position;
  }`;
