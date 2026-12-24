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
  /** 1 hides everything except the snow and glowing things. */
  uDarkness: { value: 0 },
  uSkyColor: { value: new THREE.Color('#090a26') },
  /** The northern lights near the ground and high above it. */
  uAuroraLow: { value: new THREE.Color('#14bf73') },
  uAuroraHigh: { value: new THREE.Color('#7326b3') },
  uMoonRadius: { value: 13 },
  /** 0 is a crescent, 1 a full moon. */
  uMoonFullness: { value: 0 },
  /** Brightness of the stars, from 0 to 1. */
  uStars: { value: 1 },
  /** The midnight sun. A radius of zero hides it. */
  uSunRadius: { value: 0 },
  uSunHeight: { value: 0.7 },
  /** 0 is calm, 1 a snowstorm. */
  uWind: { value: 0 },
  /** Share of the snowflakes that are in the air. */
  uSnow: { value: 1 },
  /** Like uTime, but the snow can be stopped in the air. */
  uSnowTime: { value: 0 },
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
