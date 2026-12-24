import * as THREE from 'three';
import { DITHER_GLSL, sharedUniforms } from './shaders.ts';

const FRAGMENT_SHADER = `${DITHER_GLSL}
  uniform vec2 uResolution;
  uniform float uTime;
  uniform vec3 uFogColor, uSkyColor, uAuroraLow, uAuroraHigh;
  uniform float uDarkness, uMoonRadius, uMoonFullness;
  varying vec2 vPosition;

  float random(vec2 seed) {
    return fract(sin(dot(seed, vec2(12.9898, 78.233))) * 43758.5453);
  }

  vec3 northernLights() {
    float wave = sin(vPosition.x * 7. + uTime * .35) * .05
               + sin(vPosition.x * 15. - uTime * .5) * .02;
    float height = vPosition.y - .68 - wave;
    float curtain = smoothstep(-.015, .01, height) * smoothstep(.24, .0, height);
    float rays = .55 + .45 * sin(vPosition.x * 46. + sin(uTime * .6) * 3.);
    vec3 color = mix(uAuroraLow, uAuroraHigh, clamp(height * 6., 0., 1.));
    return color * curtain * rays * .55;
  }

  vec3 stars() {
    float star = random(floor(gl_FragCoord.xy / 2.));
    return star > .9965 ? vec3(.75) * (.6 + .4 * sin(uTime * 2. + star * 9000.)) : vec3(0.);
  }

  bool isMoon() {
    vec2 fromCenter = gl_FragCoord.xy - uResolution * vec2(.84, .75);
    bool isInShadow = length(fromCenter - vec2(.46, .31) * uMoonRadius) < uMoonRadius * .85;
    return length(fromCenter) < uMoonRadius && (uMoonFullness > .5 || !isInShadow);
  }

  void main() {
    vec3 color = mix(uFogColor, uSkyColor, smoothstep(.3, .85, vPosition.y));
    color += northernLights() + stars();
    if (isMoon()) color = mix(vec3(1., .95, .7), vec3(.8, .9, 1.), uMoonFullness);
    color *= 1. - uDarkness * .9;
    gl_FragColor = vec4(reduceColors(color), 1.);
  }`;

/** Fills the whole screen behind everything else, regardless of the camera. */
export function createSky(): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: sharedUniforms,
    vertexShader: `
      varying vec2 vPosition;
      void main() {
        vPosition = uv;
        gl_Position = vec4(position.xy, 1., 1.);
      }`,
    fragmentShader: FRAGMENT_SHADER,
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  return sky;
}
