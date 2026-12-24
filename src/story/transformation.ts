/**
 * The scenes between the chapters of the show, where everything changes: what the characters look
 * like, the music and the way the game is played. Times are in seconds from the start of the scene.
 */
import type { Look } from './looks.ts';

export interface Transformation {
  readonly name: 'blackMetal' | 'midsummer';
  /** What the previous chapter looked like. Null keeps everything as it is. */
  readonly startLook: Look | null;
  /** Changes on the way, in order. The last one happens in a flash when the music begins. */
  readonly changes: readonly { readonly at: number; readonly look: Look }[];
  readonly musicAt: number;
  readonly beatsPerSecond: number;
  readonly logoAt: number;
  /** From here on a tap leads to the next song. */
  readonly finaleAt: number;
  /** 0 is normal light and 1 is complete darkness. */
  darknessAt(time: number): number;
  /** How much the ground shakes, from 0 to 1. */
  shakeAt(time: number): number;
  /** The way of the golden star from the top of the tree (0) to the sky (1), where it is the sun. */
  starFlightAt(time: number): number;
}

const FLASH_SECONDS = 0.6;

/** A single white flash that fades from 1 to 0. Never repeated, for photosensitive players. */
export function flashAt({ musicAt }: Transformation, time: number): number {
  const progress = (time - musicAt) / FLASH_SECONDS;
  return progress >= 0 && progress < 1 ? 1 - progress : 0;
}
