/** A character made of paper pieces that dances to the beat and sings into a microphone. */
import * as THREE from 'three';
import { createMaterial, createPaper, showSprite, type Paper } from '../ps1/materials.ts';
import type { CharacterSprites, Sprite } from '../sprites.ts';
import { HIP_HEIGHT, type CharacterRig } from './characters.ts';
import { bounceAt, easeInOut, swayAt } from '../motion.ts';

export type Mood = 'neutral' | 'happy' | 'sad';

const PIXELS_PER_UNIT = 64;
const SYLLABLE_MOTION_SECONDS = 0.24;
const MOUTH_OPEN_SECONDS = 0.2;
const SPIN_SECONDS = 0.45;
const LONG_AGO = -9;

/** Depth offsets keep the pieces in the right order without visible gaps. */
const DEPTH = { freeArm: -0.03, legs: 0, body: 0.03, head: 0.06, micArm: 0.1 };

export class Puppet {
  readonly object = new THREE.Group();
  private readonly sprites: CharacterSprites;
  private readonly rig: CharacterRig;
  /** Everything except the shadow, which stays on the ground. */
  private readonly figure = new THREE.Group();
  /** Everything above the legs. */
  private readonly torso = new THREE.Group();
  private readonly leftLeg: Paper;
  private readonly rightLeg: Paper;
  private readonly head: Paper;
  private readonly freeArm: Paper;
  private readonly micArm: Paper;
  private lastSyllableAt = LONG_AGO;
  private lastSpinAt = LONG_AGO;
  /** Alternates on every syllable, so that the character jerks left and right. */
  private leansLeft = false;

  constructor(sprites: CharacterSprites, rig: CharacterRig, shadow: Sprite) {
    this.sprites = sprites;
    this.rig = rig;
    const { hipX, body, neck, shoulder } = rig.joints;
    const [shoulderX, shoulderY] = shoulder;

    this.leftLeg = attach(this.figure, sprites.leg, -hipX, HIP_HEIGHT, DEPTH.legs);
    this.rightLeg = attach(this.figure, sprites.leg, hipX, HIP_HEIGHT, DEPTH.legs);
    this.figure.add(this.torso);
    this.freeArm = attach(this.torso, sprites.arm, shoulderX, shoulderY, DEPTH.freeArm);
    attach(this.torso, sprites.body, 0, body, DEPTH.body);
    this.head = attach(this.torso, sprites.headClosed, 0, neck, DEPTH.head);
    this.micArm = attach(this.torso, sprites.micArm, -shoulderX, shoulderY, DEPTH.micArm);

    this.object.add(this.figure, createShadow(shadow));
    this.object.position.set(...rig.position);
  }

  sing(seconds: number) {
    this.lastSyllableAt = seconds;
    this.leansLeft = !this.leansLeft;
  }

  /** Turns around once like a sheet of paper. */
  spin(seconds: number) {
    this.lastSpinAt = seconds;
  }

  update(seconds: number, beat: number, isSinging: boolean, mood: Mood) {
    const sway = swayAt(beat);
    const bounce = bounceAt(beat);
    const sinceSyllable = seconds - this.lastSyllableAt;
    /** 1 when a syllable starts, fades to 0. */
    const accent = Math.max(0, 1 - sinceSyllable / SYLLABLE_MOTION_SECONDS);

    const isMouthOpen = sinceSyllable < MOUTH_OPEN_SECONDS;
    showSprite(this.head, isMouthOpen ? this.sprites.headOpen : this.sprites.headClosed);

    const stretch = 1 - 0.05 * (1 - bounce) + accent * 0.1;
    this.figure.scale.set(this.rig.scale * (2 - stretch), this.rig.scale * stretch, 1);
    this.figure.position.y = accent > 0 ? Math.sin(accent * Math.PI) * 0.28 : 0;
    this.figure.rotation.y = easeInOut((seconds - this.lastSpinAt) / SPIN_SECONDS) * Math.PI * 2;

    this.torso.rotation.z = sway * 0.05 + accent * (this.leansLeft ? 0.1 : -0.1);
    this.torso.position.y = bounce * 0.03;
    const headShake = mood === 'sad' ? Math.sin(seconds * 22) * 0.1 : 0;
    this.head.rotation.z = headShake - sway * 0.09;

    this.leftLeg.rotation.z = -Math.max(0, sway) * 0.35 - accent * 0.3;
    this.rightLeg.rotation.z = Math.max(0, -sway) * 0.35 + accent * 0.3;
    this.micArm.rotation.z = isSinging
      ? this.rig.singingArmAngle + Math.sin(beat * Math.PI * 2) * 0.05
      : 0.35 + sway * 0.25;
    this.freeArm.rotation.z =
      mood === 'happy' ? 2.6 + Math.sin(seconds * 16) * 0.3 : 0.45 + bounce * 0.35 + accent * 1.5;
  }
}

function attach(parent: THREE.Group, sprite: Sprite, x: number, y: number, z: number): Paper {
  const piece = createPaper(sprite, PIXELS_PER_UNIT);
  piece.position.set(x / PIXELS_PER_UNIT, y / PIXELS_PER_UNIT, z);
  parent.add(piece);
  return piece;
}

function createShadow(sprite: Sprite): THREE.Mesh {
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1), createMaterial(sprite.texture));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;
  return shadow;
}
