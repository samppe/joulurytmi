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
import santaSunglasses from '../assets/santa/sunglasses.png';
import santaBass from '../assets/santa/bass.png';
import elfGuitar from '../assets/elf/guitar.png';
import chainsSmile from '../assets/tree/chains-smile.png';
import chainsSing from '../assets/tree/chains-sing.png';
import chainsBlink from '../assets/tree/chains-blink.png';
import paintSmile from '../assets/tree/paint-smile.png';
import paintSing from '../assets/tree/paint-sing.png';
import paintBlink from '../assets/tree/paint-blink.png';
import snowmanSticksClosed from '../assets/scenery/snowman-sticks-closed.png';
import snowmanSticksOpen from '../assets/scenery/snowman-sticks-open.png';
import snowmanSpikesClosed from '../assets/scenery/snowman-spikes-closed.png';
import snowmanSpikesOpen from '../assets/scenery/snowman-spikes-open.png';
import drums from '../assets/scenery/drums.png';
import drumsCymbals from '../assets/scenery/drums-cymbals.png';
import amplifier from '../assets/scenery/amplifier.png';
import metalSantaLeg from '../assets/metal/santa-leg.png';
import metalSantaArm from '../assets/metal/santa-arm.png';
import metalSantaBody from '../assets/metal/santa-body.png';
import metalSantaHeadClosed from '../assets/metal/santa-head-closed.png';
import metalSantaHeadOpen from '../assets/metal/santa-head-open.png';
import metalSantaBass from '../assets/metal/santa-bass.png';
import metalElfLeg from '../assets/metal/elf-leg.png';
import metalElfArm from '../assets/metal/elf-arm.png';
import metalElfBody from '../assets/metal/elf-body.png';
import metalElfHeadClosed from '../assets/metal/elf-head-closed.png';
import metalElfHeadOpen from '../assets/metal/elf-head-open.png';
import metalElfGuitar from '../assets/metal/elf-guitar.png';
import metalTreeSmile from '../assets/metal/tree-smile.png';
import metalTreeSing from '../assets/metal/tree-sing.png';
import metalTreeBlink from '../assets/metal/tree-blink.png';
import metalSnowmanClosed from '../assets/metal/snowman-closed.png';
import metalSnowmanOpen from '../assets/metal/snowman-open.png';
import metalDrums from '../assets/metal/drums.png';
import metalAmplifiers from '../assets/metal/amplifiers.png';
import metalSmallTree from '../assets/metal/small-tree.png';
import metalCabin from '../assets/metal/cabin.png';
import metalRug from '../assets/metal/rug.png';
import metalSnow from '../assets/metal/snow.png';
import metalLogo from '../assets/metal/logo.png';
import summerSantaLeg from '../assets/summer/santa-leg.png';
import summerSantaArm from '../assets/summer/santa-arm.png';
import summerSantaBody from '../assets/summer/santa-body.png';
import summerSantaHeadClosed from '../assets/summer/santa-head-closed.png';
import summerSantaHeadOpen from '../assets/summer/santa-head-open.png';
import summerAccordion from '../assets/summer/accordion.png';
import summerElfLeg from '../assets/summer/elf-leg.png';
import summerElfArm from '../assets/summer/elf-arm.png';
import summerElfBody from '../assets/summer/elf-body.png';
import summerElfHeadClosed from '../assets/summer/elf-head-closed.png';
import summerElfHeadOpen from '../assets/summer/elf-head-open.png';
import summerSnowmanClosed from '../assets/summer/snowman-closed.png';
import summerSnowmanOpen from '../assets/summer/snowman-open.png';
import summerBonfireSmile from '../assets/summer/bonfire-smile.png';
import summerBonfireSing from '../assets/summer/bonfire-sing.png';
import summerBonfireBlink from '../assets/summer/bonfire-blink.png';
import summerSpruce from '../assets/summer/spruce.png';
import summerBirch from '../assets/summer/birch.png';
import summerSauna from '../assets/summer/sauna.png';
import summerFarShore from '../assets/summer/far-shore.png';
import summerGrass from '../assets/summer/grass.png';
import summerWater from '../assets/summer/water.png';
import summerFloor from '../assets/summer/floor.png';
import summerLanterns from '../assets/summer/lanterns.png';
import summerCrate from '../assets/summer/crate.png';
import summerLogo from '../assets/summer/logo.png';
import { createTexture } from './ps1/materials.ts';

export interface Sprite {
  readonly image: HTMLImageElement;
  readonly texture: THREE.Texture;
  readonly width: number;
  readonly height: number;
  readonly pivot: Readonly<{ x: number; y: number }>;
}

type SpriteSource = [dataUrl: string, pivotX: number, pivotY: number];

type Sources = Record<string, SpriteSource>;

const LEG_HIP = [17, 6] as const;
const ARM_SHOULDER = [18, 10] as const;
const SANTA_BODY = [52, 84] as const;
const SANTA_NECK = [52, 100] as const;
const ELF_BODY = [38, 56] as const;
const ELF_NECK = [50, 114] as const;
const TREE_FOOT = [88, 238] as const;
const SMALL_TREE_FOOT = [40, 106] as const;
const CABIN_FOOT = [84, 126] as const;
const SNOWMAN_FOOT = [42, 122] as const;
const GIFT_FOOT = [24, 45] as const;
const DRUMS_FOOT = [62, 87] as const;

const SOURCES = {
  santa: {
    leg: [santaLeg, ...LEG_HIP],
    arm: [santaArm, ...ARM_SHOULDER],
    micArm: [santaArmMic, ...ARM_SHOULDER],
    body: [santaBody, ...SANTA_BODY],
    headClosed: [santaHeadClosed, ...SANTA_NECK],
    headOpen: [santaHeadOpen, ...SANTA_NECK],
  },
  metalSanta: {
    leg: [metalSantaLeg, ...LEG_HIP],
    arm: [metalSantaArm, ...ARM_SHOULDER],
    micArm: [metalSantaArm, ...ARM_SHOULDER],
    body: [metalSantaBody, ...SANTA_BODY],
    headClosed: [metalSantaHeadClosed, ...SANTA_NECK],
    headOpen: [metalSantaHeadOpen, ...SANTA_NECK],
  },
  summerSanta: {
    leg: [summerSantaLeg, ...LEG_HIP],
    arm: [summerSantaArm, ...ARM_SHOULDER],
    micArm: [summerSantaArm, ...ARM_SHOULDER],
    body: [summerSantaBody, ...SANTA_BODY],
    headClosed: [summerSantaHeadClosed, ...SANTA_NECK],
    headOpen: [summerSantaHeadOpen, ...SANTA_NECK],
  },
  elf: {
    leg: [elfLeg, ...LEG_HIP],
    arm: [elfArm, ...ARM_SHOULDER],
    micArm: [elfArmMic, ...ARM_SHOULDER],
    body: [elfBody, ...ELF_BODY],
    headClosed: [elfHeadClosed, ...ELF_NECK],
    headOpen: [elfHeadOpen, ...ELF_NECK],
  },
  metalElf: {
    leg: [metalElfLeg, ...LEG_HIP],
    arm: [metalElfArm, ...ARM_SHOULDER],
    micArm: [metalElfArm, ...ARM_SHOULDER],
    body: [metalElfBody, ...ELF_BODY],
    headClosed: [metalElfHeadClosed, ...ELF_NECK],
    headOpen: [metalElfHeadOpen, ...ELF_NECK],
  },
  summerElf: {
    leg: [summerElfLeg, ...LEG_HIP],
    arm: [summerElfArm, ...ARM_SHOULDER],
    micArm: [summerElfArm, ...ARM_SHOULDER],
    body: [summerElfBody, ...ELF_BODY],
    headClosed: [summerElfHeadClosed, ...ELF_NECK],
    headOpen: [summerElfHeadOpen, ...ELF_NECK],
  },
  /** Things that the characters wear or hold. The pivot is the middle of the body or the lenses. */
  accessories: {
    sunglasses: [santaSunglasses, 31, 13],
    bass: [santaBass, 108, 46],
    metalBass: [metalSantaBass, 106, 52],
    guitar: [elfGuitar, 38, 44],
    metalGuitar: [metalElfGuitar, 40, 52],
    accordion: [summerAccordion, 52, 33],
  },
  /** The ornament and the star are pale because the game tints them. */
  tree: {
    ornament: [ornament, 11, 13],
    star: [star, 26, 27],
  },
  goldTree: {
    smile: [treeSmile, ...TREE_FOOT],
    sing: [treeSing, ...TREE_FOOT],
    blink: [treeBlink, ...TREE_FOOT],
  },
  chainsTree: {
    smile: [chainsSmile, ...TREE_FOOT],
    sing: [chainsSing, ...TREE_FOOT],
    blink: [chainsBlink, ...TREE_FOOT],
  },
  paintTree: {
    smile: [paintSmile, ...TREE_FOOT],
    sing: [paintSing, ...TREE_FOOT],
    blink: [paintBlink, ...TREE_FOOT],
  },
  metalTree: {
    smile: [metalTreeSmile, ...TREE_FOOT],
    sing: [metalTreeSing, ...TREE_FOOT],
    blink: [metalTreeBlink, ...TREE_FOOT],
  },
  bonfireTree: {
    smile: [summerBonfireSmile, ...TREE_FOOT],
    sing: [summerBonfireSing, ...TREE_FOOT],
    blink: [summerBonfireBlink, ...TREE_FOOT],
  },
  snowman: {
    christmasClosed: [snowmanClosed, ...SNOWMAN_FOOT],
    christmasOpen: [snowmanOpen, ...SNOWMAN_FOOT],
    sticksClosed: [snowmanSticksClosed, ...SNOWMAN_FOOT],
    sticksOpen: [snowmanSticksOpen, ...SNOWMAN_FOOT],
    spikesClosed: [snowmanSpikesClosed, ...SNOWMAN_FOOT],
    spikesOpen: [snowmanSpikesOpen, ...SNOWMAN_FOOT],
    metalClosed: [metalSnowmanClosed, ...SNOWMAN_FOOT],
    metalOpen: [metalSnowmanOpen, ...SNOWMAN_FOOT],
    summerClosed: [summerSnowmanClosed, ...SNOWMAN_FOOT],
    summerOpen: [summerSnowmanOpen, ...SNOWMAN_FOOT],
  },
  drums: {
    basic: [drums, ...DRUMS_FOOT],
    cymbals: [drumsCymbals, ...DRUMS_FOOT],
    full: [metalDrums, ...DRUMS_FOOT],
  },
  props: {
    giftYellow: [giftYellow, ...GIFT_FOOT],
    giftRed: [giftRed, ...GIFT_FOOT],
    giftPurple: [giftPurple, ...GIFT_FOOT],
    crate: [summerCrate, ...GIFT_FOOT],
    amplifier: [amplifier, ...GIFT_FOOT],
    amplifierWall: [metalAmplifiers, 32, 104],
    lanterns: [summerLanterns, 128, 6],
    water: [summerWater, 0, 0],
    farShore: [summerFarShore, 128, 38],
    shadow: [shadow, 0, 0],
  },
  /** Two kinds of trees grow in turns. */
  christmasLandscape: {
    smallTree: [smallTree, ...SMALL_TREE_FOOT],
    otherSmallTree: [smallTree, ...SMALL_TREE_FOOT],
    cabin: [cabin, ...CABIN_FOOT],
    floor: [rug, 0, 0],
    ground: [snow, 0, 0],
  },
  metalLandscape: {
    smallTree: [metalSmallTree, ...SMALL_TREE_FOOT],
    otherSmallTree: [metalSmallTree, ...SMALL_TREE_FOOT],
    cabin: [metalCabin, ...CABIN_FOOT],
    floor: [metalRug, 0, 0],
    ground: [metalSnow, 0, 0],
  },
  summerLandscape: {
    smallTree: [summerBirch, ...SMALL_TREE_FOOT],
    otherSmallTree: [summerSpruce, ...SMALL_TREE_FOOT],
    cabin: [summerSauna, ...CABIN_FOOT],
    floor: [summerFloor, 0, 0],
    ground: [summerGrass, 0, 0],
  },
  logos: {
    blackMetal: [metalLogo, 0, 0],
    midsummer: [summerLogo, 0, 0],
  },
} satisfies Record<string, Sources>;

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

type SpriteGroup<Group extends Sources> = { readonly [Name in keyof Group]: Sprite };
export type Sprites = {
  readonly [Group in keyof typeof SOURCES]: SpriteGroup<(typeof SOURCES)[Group]>;
};
export type CharacterSprites = Sprites['santa'];
export type TreeSprites = Sprites['goldTree'];

export async function loadSprites(): Promise<Sprites> {
  const groups = await Promise.all(
    Object.entries<Sources>(SOURCES).map(async ([name, group]) => [name, await loadGroup(group)]),
  );
  return Object.fromEntries(groups);
}

async function loadGroup(sources: Sources) {
  const sprites = await Promise.all(
    Object.entries(sources).map(async ([name, source]) => [name, await loadSprite(source)]),
  );
  return Object.fromEntries(sprites);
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
