/** Frames the stage on any screen shape and leans towards the character who is singing. */
import * as THREE from 'three';
import { sharedUniforms } from '../ps1/shaders.ts';
import { bounceAt } from '../motion.ts';
import type { Singer } from './Stage.ts';

const FIELD_OF_VIEW = 40;
const HALF_VIEW = Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
/** The camera backs up until at least this much of the stage fits in the picture. */
const HALF_WIDTH_TO_SHOW = { singers: 2.2, band: 2.75 };
const HALF_HEIGHT_TO_SHOW = 3.7;
/** Height of the picture's center as a share of its height; leaves room for the lyrics below. */
const CENTER_HEIGHT = { lyrics: 0.22, buttons: 0.07 };
const FOLLOW_SPEED = 4;
const SHAKE_DISTANCE = 0.16;

export class CameraRig {
  readonly camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 80);
  /** Backs up to make room for the drums beside Santa. */
  showsBand = false;
  /** Turns down to show more snow in front of the band. */
  leavesRoomForButtons = false;
  /** From 0 to 1. */
  shake = 0;
  private centerHeight = CENTER_HEIGHT.lyrics;
  private aspect = 1;
  private halfWidth = HALF_WIDTH_TO_SHOW.singers;
  private lean = 0;
  private zoom = 1;
  private seconds = 0;

  resize(width: number, height: number) {
    this.aspect = width / height;
    this.camera.aspect = this.aspect;
    this.camera.updateProjectionMatrix();
    // The game may be paused, when nothing calls update.
    this.placeCamera(0);
  }

  update(seconds: number, deltaSeconds: number, beat: number, singer: Singer | null) {
    this.seconds = seconds;
    const idleDrift = Math.sin(seconds * 0.4) * 0.35;
    const targetLean = singer === 'santa' ? -0.3 : singer === 'elf' ? 0.3 : idleDrift;
    const targetZoom = singer ? 0.96 : 1;
    const follow = 1 - Math.exp(-deltaSeconds * FOLLOW_SPEED);
    this.lean += (targetLean - this.lean) * follow;
    this.zoom += (targetZoom - this.zoom) * follow;

    const targetHalfWidth = HALF_WIDTH_TO_SHOW[this.showsBand ? 'band' : 'singers'];
    this.halfWidth += (targetHalfWidth - this.halfWidth) * follow;
    const targetHeight = CENTER_HEIGHT[this.leavesRoomForButtons ? 'buttons' : 'lyrics'];
    this.centerHeight += (targetHeight - this.centerHeight) * follow;
    this.placeCamera(bounceAt(beat) * 0.05);
  }

  /** A place in the world that is seen at the given share of the picture's width and height. */
  placeInPicture(x: number, y: number, distance: number): THREE.Vector3 {
    this.camera.updateMatrixWorld();
    const direction = new THREE.Vector3(x * 2 - 1, y * 2 - 1, 0.5)
      .unproject(this.camera)
      .sub(this.camera.position)
      .normalize();
    return direction.multiplyScalar(distance).add(this.camera.position);
  }

  private placeCamera(bounce: number) {
    const distance = Math.max(
      this.halfWidth / (HALF_VIEW * this.aspect),
      HALF_HEIGHT_TO_SHOW / HALF_VIEW,
    );
    sharedUniforms.uFogRange.value.set(distance + 4, distance + 26);

    const centerY = distance * HALF_VIEW * 2 * this.centerHeight;
    const z = distance * this.zoom - bounce;
    const shakeX = Math.sin(this.seconds * 71) * SHAKE_DISTANCE * this.shake;
    const shakeY = Math.sin(this.seconds * 97) * SHAKE_DISTANCE * this.shake;
    this.camera.position.set(this.lean * 2.2 + shakeX, centerY + 1.3 + shakeY, z);
    this.camera.lookAt(this.lean * 0.5 + shakeX, centerY + shakeY, 0);
  }
}
