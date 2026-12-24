/** A character made of paper pieces that dances to the beat, sings and plays an instrument. */
import * as THREE from 'three';
import { createMaterial, createPaper, showSprite, type Paper } from '../ps1/materials.ts';
import type { CharacterSprites, Sprite } from '../sprites.ts';
import { HIP_HEIGHT, type CharacterRig } from './characters.ts';
import { bounceAt, easeInOut, swayAt } from '../motion.ts';
import { createEyes } from './eyes.ts';

export type Mood = 'neutral' | 'happy' | 'sad';

export interface Costume {
  readonly sprites: CharacterSprites;
  /** Replaces the microphone. */
  readonly instrument?: Sprite;
  /** Held with both hands in front of the body, instead of like a guitar. */
  readonly isAccordion?: boolean;
  readonly sunglasses?: Sprite;
  readonly bangsHead?: boolean;
}

const PIXELS_PER_UNIT = 64;
const JERK_SECONDS = 0.24;
const SPIN_SECONDS = 0.45;
const LONG_AGO = -9;
/** Share of a spin after which the paper is seen from its edge, a good moment to change clothes. */
const EDGE_ON = 0.33;

/** The hands are this much below the shoulders, in pixels. */
const ACCORDION_DROP = 38;

/** Depth offsets keep the pieces in the right order without visible gaps. */
const DEPTH = { freeArm: -0.03, legs: 0, body: 0.03, head: 0.06, instrument: 0.09, micArm: 0.12 };

export class Puppet {
  readonly object = new THREE.Group();
  private costume: Costume;
  private nextCostume: Costume | null = null;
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
  private readonly body: Paper;
  private readonly eyes: THREE.Group;
  private readonly accessories: Paper[] = [];
  private mouthClosesAt = LONG_AGO;
  private lastJerkAt = LONG_AGO;
  private lastSpinAt = LONG_AGO;
  /** Alternates, so that the character jerks left and right. */
  private leansLeft = false;

  constructor(costume: Costume, rig: CharacterRig, shadow: Sprite) {
    const { sprites } = costume;
    this.costume = costume;
    this.rig = rig;
    const { hipX, body, neck, shoulder } = rig.joints;
    const [shoulderX, shoulderY] = shoulder;

    this.leftLeg = attach(this.figure, sprites.leg, -hipX, HIP_HEIGHT, DEPTH.legs);
    this.rightLeg = attach(this.figure, sprites.leg, hipX, HIP_HEIGHT, DEPTH.legs);
    this.figure.add(this.torso);
    this.freeArm = attach(this.torso, sprites.arm, shoulderX, shoulderY, DEPTH.freeArm);
    this.body = attach(this.torso, sprites.body, 0, body, DEPTH.body);
    this.head = attach(this.torso, sprites.headClosed, 0, neck, DEPTH.head);
    this.micArm = attach(this.torso, sprites.micArm, -shoulderX, shoulderY, DEPTH.micArm);

    this.eyes = createEyes({
      distance: rig.eyeDistance,
      height: rig.eyeHeight,
      pixelsPerUnit: PIXELS_PER_UNIT,
    });
    this.head.add(this.eyes);

    this.object.add(this.figure, createShadow(shadow));
    this.object.position.set(...rig.position);
  }

  /** Changes clothes at once. */
  wear(costume: Costume) {
    this.costume = costume;
    this.nextCostume = null;
    const { sprites, instrument, isAccordion, sunglasses } = costume;
    showSprite(this.leftLeg, sprites.leg);
    showSprite(this.rightLeg, sprites.leg);
    showSprite(this.body, sprites.body);
    showSprite(this.freeArm, sprites.arm);
    showSprite(this.micArm, instrument ? sprites.arm : sprites.micArm);
    // The hand on the neck of an instrument has to be in front of the body.
    this.freeArm.position.z = instrument ? DEPTH.micArm : DEPTH.freeArm;

    for (const accessory of this.accessories.splice(0)) accessory.removeFromParent();
    if (instrument) {
      const [x, y] = isAccordion
        ? [0, this.rig.joints.shoulder[1] - ACCORDION_DROP]
        : this.rig.playing.place;
      this.accessories.push(attach(this.torso, instrument, x, y, DEPTH.instrument));
    }
    if (sunglasses) {
      this.accessories.push(attach(this.head, sunglasses, 0, this.rig.eyeHeight, 0.01));
    }
  }

  /** Changes clothes the next time the character turns around, so that nobody notices. */
  wearOnNextSpin(costume: Costume) {
    this.nextCostume = costume;
  }

  setEyesGlowing(areGlowing: boolean) {
    this.eyes.visible = areGlowing;
  }

  openMouth(seconds: number, duration: number) {
    this.mouthClosesAt = seconds + duration;
  }

  /** The whole body moves to a note or a syllable. */
  jerk(seconds: number) {
    this.lastJerkAt = seconds;
    this.leansLeft = !this.leansLeft;
  }

  /** Turns around once like a sheet of paper. */
  spin(seconds: number) {
    this.lastSpinAt = seconds;
  }

  update(seconds: number, beat: number, isSinging: boolean, mood: Mood) {
    const spinProgress = (seconds - this.lastSpinAt) / SPIN_SECONDS;
    if (this.nextCostume && spinProgress > EDGE_ON && spinProgress < 1) this.wear(this.nextCostume);
    const { sprites, instrument, bangsHead } = this.costume;

    const sway = swayAt(beat);
    const bounce = bounceAt(beat);
    /** 1 when a jerk starts, fades to 0. */
    const accent = Math.max(0, 1 - (seconds - this.lastJerkAt) / JERK_SECONDS);
    showSprite(this.head, seconds < this.mouthClosesAt ? sprites.headOpen : sprites.headClosed);

    const stretch = 1 - 0.05 * (1 - bounce) + accent * 0.1;
    this.figure.scale.set(this.rig.scale * (2 - stretch), this.rig.scale * stretch, 1);
    // Headbangers keep their feet on the ground, because the notes come fast.
    const jumpHeight = bangsHead ? 0.06 : 0.28;
    this.figure.position.y = accent > 0 ? Math.sin(accent * Math.PI) * jumpHeight : 0;
    this.figure.rotation.y = easeInOut(spinProgress) * Math.PI * 2;

    this.torso.rotation.z = sway * 0.05 + accent * (this.leansLeft ? 0.1 : -0.1);
    this.torso.position.y = bounce * 0.03;
    const headShake = mood === 'sad' ? Math.sin(seconds * 22) * 0.1 : 0;
    const headTilt = bangsHead ? 0.3 * (1 - 2 * bounce) : -sway * 0.09;
    this.head.rotation.z = headShake + headTilt;

    this.leftLeg.rotation.z = -Math.max(0, sway) * 0.35 - accent * 0.3;
    this.rightLeg.rotation.z = Math.max(0, -sway) * 0.35 + accent * 0.3;
    if (this.costume.isAccordion) {
      this.playAccordion(beat, accent);
      return;
    }
    if (instrument) {
      this.playInstrument(beat, accent);
      return;
    }
    this.micArm.rotation.z = isSinging
      ? this.rig.singingArmAngle + Math.sin(beat * Math.PI * 2) * 0.05
      : 0.35 + sway * 0.25;
    this.freeArm.rotation.z =
      mood === 'happy' ? 2.6 + Math.sin(seconds * 16) * 0.3 : 0.45 + bounce * 0.35 + accent * 1.5;
  }

  private playAccordion(beat: number, accent: number) {
    const [accordion] = this.accessories;
    const pull = swayAt(beat) * 0.5 + 0.5 + accent * 0.3;
    accordion.scale.x = 0.9 + pull * 0.2;
    accordion.rotation.z = swayAt(beat / 2) * 0.05;
    this.micArm.rotation.z = -0.05 + pull * 0.2;
    this.freeArm.rotation.z = 0.05 - pull * 0.2;
  }

  private playInstrument(beat: number, accent: number) {
    const { strummingArmAngle, neckArmAngle } = this.rig.playing;
    const strum = Math.sin(beat * Math.PI * 4) * 0.12 + accent * 0.4;
    this.micArm.rotation.z = strummingArmAngle + strum * Math.sign(strummingArmAngle);
    this.freeArm.rotation.z = neckArmAngle + Math.sin(beat * Math.PI) * 0.06;
  }
}

function attach(parent: THREE.Object3D, sprite: Sprite, x: number, y: number, z: number): Paper {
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
