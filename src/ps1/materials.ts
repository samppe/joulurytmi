import * as THREE from 'three';
import type { Sprite } from '../sprites.ts';
import { DITHER_GLSL, SNAP_GLSL, sharedUniforms } from './shaders.ts';

export interface MaterialOptions {
  /** Multiplies the colors of the texture. */
  color?: string;
  repeat?: [number, number];
  /** Darkens the surface away from the middle of the stage. */
  spotlight?: boolean;
  /** Stays visible in the dark. */
  glows?: boolean;
}

export type Ps1Material = ReturnType<typeof createMaterial>;
export type Paper = THREE.Mesh<THREE.PlaneGeometry, Ps1Material>;

const VERTEX_SHADER = `${SNAP_GLSL}
  uniform vec2 uRepeat, uFogRange;
  uniform float uSpotlight;
  varying vec3 vAffineUv;
  varying float vLight, vFog;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.);
    vec4 view = viewMatrix * world;
    gl_Position = snapToPixels(projectionMatrix * view);

    // Multiplying by w here and dividing by it per pixel cancels the perspective correction,
    // which gives the warping textures of the PlayStation.
    vAffineUv = vec3(uv * uRepeat * gl_Position.w, gl_Position.w);

    float distanceFromStage = length(world.xz);
    vLight = mix(1., mix(1.05, .5, smoothstep(1.5, 9., distanceFromStage)), uSpotlight);
    vFog = smoothstep(uFogRange.x, uFogRange.y, -view.z);
  }`;

const FRAGMENT_SHADER = `${DITHER_GLSL}
  uniform sampler2D uTexture;
  uniform vec3 uColor, uFogColor;
  uniform float uDarkness, uGlow;
  varying vec3 vAffineUv;
  varying float vLight, vFog;

  void main() {
    vec4 texel = texture2D(uTexture, vAffineUv.xy / vAffineUv.z);
    // Transparency is a pattern of holes instead of blending.
    if (texel.a <= bayer4(gl_FragCoord.xy) + .03) discard;
    vec3 color = mix(texel.rgb * uColor * vLight, uFogColor, vFog);
    color *= 1. - uDarkness * (1. - uGlow) * .94;
    gl_FragColor = vec4(reduceColors(color), 1.);
  }`;

export function createMaterial(texture: THREE.Texture, options: MaterialOptions = {}) {
  const { color = '#fff', repeat = [1, 1], spotlight = false, glows = false } = options;
  const uniforms = {
    ...sharedUniforms,
    uTexture: { value: texture },
    uColor: { value: new THREE.Color(color) },
    uRepeat: { value: new THREE.Vector2(...repeat) },
    uSpotlight: { value: spotlight ? 1 : 0 },
    uGlow: { value: glows ? 1 : 0 },
  };
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
  });
  return material as typeof material & { uniforms: typeof uniforms };
}

/** Sharp pixels, no smoothing. */
export function createTexture(image: HTMLImageElement | HTMLCanvasElement): THREE.Texture {
  const texture = new THREE.Texture(image);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

/** A flat paper cutout that is positioned and rotated around the pivot of its sprite. */
export function createPaper(
  sprite: Sprite,
  pixelsPerUnit: number,
  options?: MaterialOptions,
): Paper {
  const { width, height, pivot } = sprite;
  const geometry = new THREE.PlaneGeometry(width / pixelsPerUnit, height / pixelsPerUnit);
  geometry.translate(
    (width / 2 - pivot.x) / pixelsPerUnit,
    (pivot.y - height / 2) / pixelsPerUnit,
    0,
  );
  return new THREE.Mesh(geometry, createMaterial(sprite.texture, options));
}

export function showSprite(paper: THREE.Mesh<THREE.BufferGeometry, Ps1Material>, sprite: Sprite) {
  paper.material.uniforms.uTexture.value = sprite.texture;
}
