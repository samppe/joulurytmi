/**
 * Loads the images in assets/ and names the pivot of each one.
 *
 * Edit the PNG files freely. If the size of an image changes, or the joint in it moves, update its
 * pivot here: it is the pixel (from the top left corner) around which the piece turns.
 */
import type * as THREE from 'three';
import santaLeg from '../assets/santa/leg.png';
import santaArm from '../assets/santa/arm.png';
import santaArmMic from '../assets/santa/arm-mic.png';
import santaBody from '../assets/santa/body.png';
import santaHeadClosed from '../assets/santa/head-closed.png';
import santaHeadOpen from '../assets/santa/head-open.png';
import elfLeg from '../assets/elf/leg.png';
import elfArm from '../assets/elf/arm.png';
import elfArmMic from '../assets/elf/arm-mic.png';
import elfBody from '../assets/elf/body.png';
import elfHeadClosed from '../assets/elf/head-closed.png';
import elfHeadOpen from '../assets/elf/head-open.png';
import treeSmile from '../assets/tree/tree-smile.png';
import treeSing from '../assets/tree/tree-sing.png';
import treeBlink from '../assets/tree/tree-blink.png';
import ornament from '../assets/tree/ornament.png';
import star from '../assets/tree/star.png';
import smallTree from '../assets/scenery/small-tree.png';
import cabin from '../assets/scenery/cabin.png';
import snowmanClosed from '../assets/scenery/snowman-closed.png';
import snowmanOpen from '../assets/scenery/snowman-open.png';
import giftYellow from '../assets/scenery/gift-yellow.png';
import giftRed from '../assets/scenery/gift-red.png';
import giftPurple from '../assets/scenery/gift-purple.png';
import rug from '../assets/scenery/rug.png';
import snow from '../assets/scenery/snow.png';
import shadow from '../assets/scenery/shadow.png';
import { createTexture } from './ps1/materials.ts';

export interface Sprite {
  readonly image: HTMLImageElement;
  readonly texture: THREE.Texture;
  readonly width: number;
  readonly height: number;
  readonly pivot: Readonly<{ x: number; y: number }>;
}

type SpriteSource = [dataUrl: string, pivotX: number, pivotY: number];

const LEG_HIP = [17, 6] as const;
const ARM_SHOULDER = [18, 10] as const;

const SANTA = {
  leg: [santaLeg, ...LEG_HIP],
  arm: [santaArm, ...ARM_SHOULDER],
  micArm: [santaArmMic, ...ARM_SHOULDER],
  body: [santaBody, 52, 84],
  headClosed: [santaHeadClosed, 52, 100],
  headOpen: [santaHeadOpen, 52, 100],
} satisfies Record<string, SpriteSource>;

const ELF = {
  leg: [elfLeg, ...LEG_HIP],
  arm: [elfArm, ...ARM_SHOULDER],
  micArm: [elfArmMic, ...ARM_SHOULDER],
  body: [elfBody, 38, 56],
  headClosed: [elfHeadClosed, 50, 114],
  headOpen: [elfHeadOpen, 50, 114],
} satisfies Record<string, SpriteSource>;

/** The ornament and the star are pale because the game tints them. */
const TREE = {
  smile: [treeSmile, 88, 238],
  sing: [treeSing, 88, 238],
  blink: [treeBlink, 88, 238],
  ornament: [ornament, 11, 13],
  star: [star, 26, 27],
} satisfies Record<string, SpriteSource>;

const SCENERY = {
  smallTree: [smallTree, 40, 106],
  cabin: [cabin, 84, 126],
  snowmanClosed: [snowmanClosed, 42, 122],
  snowmanOpen: [snowmanOpen, 42, 122],
  giftYellow: [giftYellow, 24, 45],
  giftRed: [giftRed, 24, 45],
  giftPurple: [giftPurple, 24, 45],
  rug: [rug, 0, 0],
  snow: [snow, 0, 0],
  shadow: [shadow, 0, 0],
} satisfies Record<string, SpriteSource>;

/**
 * Where the ornaments hang, in pixels of the tree image, in the order they are earned.
 * The characters cover the edges of the tree, so the places are near the middle.
 */
export const ORNAMENT_PLACES: readonly (readonly [number, number])[] = [
  [67, 190],
  [109, 190],
  [81, 193],
  [95, 193],
  [58, 147],
  [118, 147],
  [62, 124],
  [114, 124],
  [79, 122],
  [97, 122],
  [70, 100],
  [106, 100],
  [88, 98],
  [78, 78],
  [98, 78],
  [88, 57],
];
/** The top of the tree, where the star stands. */
export const STAR_PLACE = [88, 8] as const;

export type Sprites = Awaited<ReturnType<typeof loadSprites>>;
export type CharacterSprites = Sprites['santa'];

export async function loadSprites() {
  const [santa, elf, tree, scenery] = await Promise.all([
    loadGroup(SANTA),
    loadGroup(ELF),
    loadGroup(TREE),
    loadGroup(SCENERY),
  ]);
  return { santa, elf, tree, scenery };
}

async function loadGroup<Name extends string>(sources: Record<Name, SpriteSource>) {
  const names = Object.keys(sources) as Name[];
  const sprites = await Promise.all(names.map((name) => loadSprite(sources[name])));
  return Object.fromEntries(names.map((name, i) => [name, sprites[i]])) as Record<Name, Sprite>;
}

async function loadSprite([dataUrl, x, y]: SpriteSource): Promise<Sprite> {
  const image = await loadImage(dataUrl);
  const { naturalWidth: width, naturalHeight: height } = image;
  return { image, texture: createTexture(image), width, height, pivot: { x, y } };
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('An image could not be read'));
    image.src = url;
  });
}
