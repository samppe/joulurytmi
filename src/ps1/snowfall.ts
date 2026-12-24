import * as THREE from 'three';
import { SNAP_GLSL, sharedUniforms } from './shaders.ts';

const CALM_FLAKE_COUNT = 170;
const STORM_FLAKE_COUNT = 650;

export function createSnowfall(): THREE.Points {
  const positions = new Float32Array(STORM_FLAKE_COUNT * 3);
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = Math.random() * 16 - 8;
    positions[i + 1] = Math.random() * 10;
    positions[i + 2] = Math.random() * 14 - 9;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const material = new THREE.ShaderMaterial({
    uniforms: sharedUniforms,
    vertexShader: `${SNAP_GLSL}
      uniform float uSnowTime, uWind, uSnow;
      varying float vStretch;
      void main() {
        vec3 flake = position;
        float speed = (.6 + fract(flake.x * 7.) * .6) * (1. + uWind);
        flake.y = mod(flake.y - uSnowTime * speed, 10.);
        flake.x += sin(uSnowTime + flake.z * 3.) * .3;
        flake.x = mod(flake.x + 8. - uSnowTime * uWind * (5. + speed * 3.), 16.) - 8.;
        vec4 view = modelViewMatrix * vec4(flake, 1.);
        gl_Position = snapToPixels(projectionMatrix * view);
        // The wind stretches the flakes sideways.
        vStretch = 1. + floor(uWind * 3.);
        gl_PointSize = (view.z > -11. ? 3. : view.z > -15. ? 2. : 1.) * vStretch;

        float flakeCount = mix(${CALM_FLAKE_COUNT}., ${STORM_FLAKE_COUNT}., uWind) * uSnow;
        if (float(gl_VertexID) >= flakeCount) gl_Position = vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: `
      varying float vStretch;
      void main() {
        if (abs(gl_PointCoord.y - .5) > .5 / vStretch) discard;
        gl_FragColor = vec4(.94, .97, 1., 1.);
      }`,
  });
  const snowfall = new THREE.Points(geometry, material);
  snowfall.frustumCulled = false;
  return snowfall;
}
