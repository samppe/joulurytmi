/** How the paper pieces of each character are joined together. */

export interface CharacterRig {
  /** Joints in image pixels, measured from the point between the feet, y upwards. */
  readonly joints: {
    /** Half of the distance between the legs. */
    readonly hipX: number;
    readonly body: number;
    readonly neck: number;
    /** The free arm; the microphone arm is mirrored to the other side. */
    readonly shoulder: readonly [number, number];
  };
  /** Angle that brings the microphone to the mouth, in radians. */
  readonly singingArmAngle: number;
  /** How a guitar or a bass is held: its place like the joints, and the angles of the arms. */
  readonly playing: {
    readonly place: readonly [number, number];
    readonly strummingArmAngle: number;
    readonly neckArmAngle: number;
  };
  /** Middle of the sunglasses, in image pixels above the neck. */
  readonly eyeHeight: number;
  readonly eyeDistance: number;
  readonly scale: number;
  readonly position: readonly [number, number, number];
}

export const HIP_HEIGHT = 35;

export const SANTA_RIG: CharacterRig = {
  joints: { hipX: 17, body: 30, neck: 98, shoulder: [-38, 96] },
  singingArmAngle: -1.95,
  playing: { place: [12, 62], strummingArmAngle: -0.85, neckArmAngle: -1.25 },
  eyeHeight: 43,
  eyeDistance: 20,
  scale: 0.78,
  position: [-1.02, 0, 0.3],
};

export const ELF_RIG: CharacterRig = {
  joints: { hipX: 11, body: 34, neck: 78, shoulder: [24, 76] },
  singingArmAngle: 2.05,
  playing: { place: [-3, 50], strummingArmAngle: 0.75, neckArmAngle: 1.25 },
  eyeHeight: 29,
  eyeDistance: 22,
  scale: 0.74,
  position: [1.08, 0, 0.45],
};
