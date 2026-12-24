/** A pair of eyes that can be seen only when the lights are out. */
import * as THREE from 'three';
import { createMaterial, createTexture } from '../ps1/materials.ts';

const EYE_WIDTH = 7;
const EYE_HEIGHT = 9;

/** Measures are in pixels of the image that has the eyes; height is counted from its pivot. */
export interface EyePlace {
  readonly distance: number;
  readonly height: number;
  readonly pixelsPerUnit: number;
}

export function createEyes({ distance, height, pixelsPerUnit }: EyePlace): THREE.Group {
  const eyes = new THREE.Group();
  const geometry = new THREE.PlaneGeometry(EYE_WIDTH / pixelsPerUnit, EYE_HEIGHT / pixelsPerUnit);
  const material = createMaterial(createEyeTexture(), { glows: true });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(geometry, material);
    eye.position.set((side * distance) / 2 / pixelsPerUnit, height / pixelsPerUnit, 0.02);
    eyes.add(eye);
  }
  eyes.visible = false;
  return eyes;
}

function createEyeTexture(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = EYE_WIDTH;
  canvas.height = EYE_HEIGHT;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#e8f6ff';
  context.fillRect(1, 0, EYE_WIDTH - 2, EYE_HEIGHT);
  context.fillRect(0, 2, EYE_WIDTH, EYE_HEIGHT - 4);
  context.fillStyle = '#101020';
  context.fillRect(3, 3, 2, 4);
  return createTexture(canvas);
}
