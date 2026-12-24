/** Frames the stage on any screen shape and leans towards the character who is singing. */
import * as THREE from 'three';
import { sharedUniforms } from '../ps1/shaders.ts';
import { bounceAt } from '../motion.ts';
import type { Singer } from './Stage.ts';

const FIELD_OF_VIEW = 40;
const HALF_VIEW = Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
/** The camera backs up until at least this much of the stage fits in the picture. */
const HALF_WIDTH_TO_SHOW = 2.2;
const HALF_HEIGHT_TO_SHOW = 3.7;
/** Height of the picture's center as a share of its height; leaves room for the lyrics below. */
const CENTER_HEIGHT = 0.22;
const FOLLOW_SPEED = 4;

export class CameraRig {
  readonly camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 80);
  private distance = 10;
  private lean = 0;
  private zoom = 1;

  resize(width: number, height: number) {
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.distance = Math.max(
      HALF_WIDTH_TO_SHOW / (HALF_VIEW * aspect),
      HALF_HEIGHT_TO_SHOW / HALF_VIEW,
    );
    sharedUniforms.uFogRange.value.set(this.distance + 4, this.distance + 26);
  }

  update(seconds: number, deltaSeconds: number, beat: number, singer: Singer | null) {
    const idleDrift = Math.sin(seconds * 0.4) * 0.35;
    const targetLean = singer === 'santa' ? -0.3 : singer === 'elf' ? 0.3 : idleDrift;
    const targetZoom = singer ? 0.96 : 1;
    const follow = 1 - Math.exp(-deltaSeconds * FOLLOW_SPEED);
    this.lean += (targetLean - this.lean) * follow;
    this.zoom += (targetZoom - this.zoom) * follow;

    const centerY = this.distance * HALF_VIEW * 2 * CENTER_HEIGHT;
    const z = this.distance * this.zoom - bounceAt(beat) * 0.05;
    this.camera.position.set(this.lean * 2.2, centerY + 1.3, z);
    this.camera.lookAt(this.lean * 0.5, centerY, 0);
  }
}
