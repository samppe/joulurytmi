/** The snowy landscape around the characters. */
import * as THREE from 'three';
import {
  createMaterial,
  createPaper,
  showSprite,
  type Paper,
  type Ps1Material,
} from '../ps1/materials.ts';
import type { Sprite, Sprites } from '../sprites.ts';
import type { Look } from '../story/looks.ts';
import { bounceAt, swayAt } from '../motion.ts';
import { createEyes } from './eyes.ts';

/** The ground is level this far from the middle and rises gently behind it. */
const LEVEL_RADIUS = 6;
const HILL_SLOPE = 0.045;

/** Positions on the ground: [x, z]. */
const SMALL_TREES = [
  [-3.6, -4],
  [3.7, -3.4],
  [-6.2, -7],
  [-2.6, -8.5],
  [5.9, -8.5],
  [-9.5, -10],
  [9.6, -9.5],
  [1.6, -11],
  [-5.4, -13],
  [7, -14],
] as const;

/** The snowman comes closer when it gets drums, because Santa would hide them. */
const SNOWMAN = { alone: [-2.35, -1.7], drumming: [-2.3, -1.4] } as const;
const SNOWMAN_PIXELS_PER_UNIT = 62;
const SNOWMAN_EYES = { distance: 16, height: 78, pixelsPerUnit: SNOWMAN_PIXELS_PER_UNIT };
const DRUMS_PLACE = [-2.25, 0, -0.6] as const;
/** Positions of the amplifier stacks: [x, z]. */
const AMPLIFIER_WALL = [
  [2.5, -1.9],
  [3.5, -1.9],
  [-3.6, -1.9],
] as const;

type GroundMesh = THREE.Mesh<THREE.PlaneGeometry, Ps1Material>;

export class Scenery {
  readonly object = new THREE.Group();
  private readonly sprites: Sprites;
  private readonly ground: GroundMesh;
  private readonly rug: GroundMesh;
  private readonly cabin: Paper;
  private readonly gifts: Paper[];
  private readonly drums: Record<Exclude<Look['drums'], 'none'>, Paper>;
  private readonly amplifierWall: Paper[];
  private readonly snowmanEyes = createEyes(SNOWMAN_EYES);
  private snowmanLook: Look['snowman'] = 'christmas';
  private readonly smallTrees: Paper[];
  private readonly snowman: Paper;

  constructor(sprites: Sprites) {
    this.sprites = sprites;
    const { landscape, props, drums } = sprites;
    this.ground = createGround(landscape.snow);
    this.rug = createRug(landscape.rug);
    this.object.add(this.ground, this.rug);

    this.smallTrees = SMALL_TREES.map(([x, z], index) => {
      // Three different sizes.
      const pixelsPerUnit = 36 - (index % 3) * 6;
      return this.place(landscape.smallTree, pixelsPerUnit, x, hillHeight(x, z) - 0.1, z);
    });
    this.cabin = this.place(landscape.cabin, 42, 3.1, 0.05, -6.4);
    this.snowman = this.place(
      sprites.snowman.christmasClosed,
      SNOWMAN_PIXELS_PER_UNIT,
      SNOWMAN.alone[0],
      0,
      SNOWMAN.alone[1],
    );
    this.snowman.add(this.snowmanEyes);
    this.gifts = [
      this.place(props.giftYellow, 58, -1.5, 0, -0.95),
      this.place(props.giftRed, 58, 1.55, 0, -0.8),
      this.place(props.giftPurple, 58, 2.15, 0, -1.1),
    ];
    this.drums = {
      basic: this.place(drums.basic, 74, ...DRUMS_PLACE),
      cymbals: this.place(drums.cymbals, 74, ...DRUMS_PLACE),
      full: this.place(drums.full, 74, ...DRUMS_PLACE),
    };
    this.amplifierWall = AMPLIFIER_WALL.map(([x, z]) =>
      this.place(props.amplifierWall, 62, x, 0, z),
    );
  }

  wear(look: Look) {
    const { landscape, metalLandscape, props } = this.sprites;
    const { smallTree, cabin, rug, snow } = look.landscape === 'metal' ? metalLandscape : landscape;
    for (const tree of this.smallTrees) showSprite(tree, smallTree);
    showSprite(this.cabin, cabin);
    showSprite(this.rug, rug);
    showSprite(this.ground, snow);

    this.snowmanLook = look.snowman;
    const [x, z] = look.drums === 'none' ? SNOWMAN.alone : SNOWMAN.drumming;
    this.snowman.position.set(x, 0, z);
    for (const [name, drums] of Object.entries(this.drums)) drums.visible = name === look.drums;

    const hasWall = look.amplifiers === 'wall';
    for (const stack of this.amplifierWall) stack.visible = hasWall;
    const [yellowGift, redGift, purpleGift] = this.gifts;
    showSprite(purpleGift, look.amplifiers === 'none' ? props.giftPurple : props.amplifier);
    // The yellow gift would be under the drums.
    yellowGift.visible = look.drums === 'none';
    redGift.visible = !hasWall;
    purpleGift.visible = !hasWall;
  }

  setEyesGlowing(areGlowing: boolean) {
    this.snowmanEyes.visible = areGlowing;
  }

  update(beat: number) {
    this.smallTrees.forEach((tree, index) => {
      tree.rotation.z = Math.sin((beat * Math.PI) / 2 + index) * 0.05;
    });
    const bounce = bounceAt(beat);
    this.snowman.rotation.z = -swayAt(beat) * 0.08;
    this.snowman.scale.y = 0.96 + bounce * 0.06;
    const mouth = bounce > 0.75 ? 'Open' : 'Closed';
    showSprite(this.snowman, this.sprites.snowman[`${this.snowmanLook}${mouth}`]);
    for (const drums of Object.values(this.drums)) drums.scale.y = 1 + bounce * 0.04;
  }

  private place(sprite: Sprite, pixelsPerUnit: number, x: number, y: number, z: number): Paper {
    const paper = createPaper(sprite, pixelsPerUnit);
    paper.position.set(x, y, z);
    this.object.add(paper);
    return paper;
  }
}

const hillHeight = (x: number, z: number) =>
  Math.max(0, Math.hypot(x, z) - LEVEL_RADIUS) * HILL_SLOPE;

function createGround(snow: Sprite): GroundMesh {
  const geometry = new THREE.PlaneGeometry(64, 48, 24, 24);
  geometry.rotateX(-Math.PI / 2);
  const vertices = geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i);
    const z = vertices.getZ(i);
    const beyondLevel = Math.max(0, Math.hypot(x, z) - LEVEL_RADIUS);
    const bumps = Math.sin(x * 1.3 + z) * 0.25 * Math.min(beyondLevel / 4, 1);
    vertices.setY(i, bumps + hillHeight(x, z));
  }
  return new THREE.Mesh(
    geometry,
    createMaterial(snow.texture, { repeat: [26, 20], spotlight: true }),
  );
}

function createRug(sprite: Sprite): GroundMesh {
  // Few polygons on purpose: the texture warps more.
  const geometry = new THREE.PlaneGeometry(4.6, 2.2, 3, 2);
  geometry.rotateX(-Math.PI / 2);
  const rug = new THREE.Mesh(geometry, createMaterial(sprite.texture, { repeat: [2, 1] }));
  rug.position.set(0, 0.03, 0.35);
  return rug;
}
