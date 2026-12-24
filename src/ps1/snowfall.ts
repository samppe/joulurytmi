import * as THREE from 'three';
import { SNAP_GLSL, sharedUniforms } from './shaders.ts';

const FLAKE_COUNT = 170;

export function createSnowfall(): THREE.Points {
  const positions = new Float32Array(FLAKE_COUNT * 3);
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
      uniform float uTime;
      void main() {
        vec3 flake = position;
        float speed = .6 + fract(flake.x * 7.) * .6;
        flake.y = mod(flake.y - uTime * speed, 10.);
        flake.x += sin(uTime + flake.z * 3.) * .3;
        vec4 view = modelViewMatrix * vec4(flake, 1.);
        gl_Position = snapToPixels(projectionMatrix * view);
        gl_PointSize = view.z > -11. ? 3. : view.z > -15. ? 2. : 1.;
      }`,
    fragmentShader: 'void main() { gl_FragColor = vec4(.94, .97, 1., 1.); }',
  });
  const snowfall = new THREE.Points(geometry, material);
  snowfall.frustumCulled = false;
  return snowfall;
}
