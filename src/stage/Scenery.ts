/** The landscape around the characters: snow in the winter, a lake shore in the summer. */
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

/** The lake begins behind the first trees, and a forest grows on the other side. */
const LAKE = { nearZ: -7.2, farZ: -16.5, width: 80, nearY: 0.3, farY: 1.2 };
/** This tree would hide the view to the lake. */
const TREE_ON_SHORE = 0;
const FAR_SHORE = { pixelsPerUnit: 15, copies: [-2, -1, 0, 1, 2] };
const PIER = { x: -3, z: -8.6, width: 0.8, length: 3.2, aboveWater: 0.12 };
const LANTERNS = { y: 4.5, z: -1.7, pixelsPerUnit: 34 };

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
  private readonly floor: GroundMesh;
  private readonly lake = new THREE.Group();
  private readonly lanterns: Paper;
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
    const { christmasLandscape: landscape, props, drums } = sprites;
    this.ground = createGround(landscape.ground);
    this.floor = createFloor(landscape.floor);
    this.object.add(this.ground, this.floor, this.lake);
    this.fillLake(sprites);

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
    const { y, z, pixelsPerUnit } = LANTERNS;
    this.lanterns = this.place(props.lanterns, pixelsPerUnit, 0, y, z);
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
    const { sprites } = this;
    const { props } = sprites;
    const { smallTree, otherSmallTree } = sprites[`${look.forest}Landscape`];
    this.smallTrees.forEach((tree, index) => {
      showSprite(tree, index % 2 === 0 ? smallTree : otherSmallTree);
      const isOnLand = tree.position.z > LAKE.nearZ && index !== TREE_ON_SHORE;
      tree.visible = !look.hasLake || isOnLand;
    });
    showSprite(this.cabin, sprites[`${look.cabin}Landscape`].cabin);
    showSprite(this.floor, sprites[`${look.floor}Landscape`].floor);
    showSprite(this.ground, sprites[`${look.ground}Landscape`].ground);
    this.lake.visible = look.hasLake;
    this.lanterns.visible = look.hasLanterns;

    this.snowmanLook = look.snowman;
    const [x, z] = look.drums === 'none' ? SNOWMAN.alone : SNOWMAN.drumming;
    this.snowman.position.set(x, 0, z);
    for (const [name, drums] of Object.entries(this.drums)) drums.visible = name === look.drums;

    const hasWall = look.amplifiers === 'wall';
    for (const stack of this.amplifierWall) stack.visible = hasWall;
    const [yellowGift, redGift, purpleGift] = this.gifts;
    showSprite(purpleGift, look.amplifiers === 'none' ? props.giftPurple : props.amplifier);
    showSprite(redGift, look.floor === 'summer' ? props.crate : props.giftRed);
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
    this.lanterns.rotation.z = swayAt(beat / 2) * 0.015;
  }

  private fillLake({ props, summerLandscape }: Sprites) {
    const { nearZ, farZ, width, nearY, farY } = LAKE;
    const water = new THREE.PlaneGeometry(width, nearZ - farZ, 20, 3);
    water.rotateX(-Math.PI / 2);
    water.translate(0, 0, (nearZ + farZ) / 2);
    // Level water would be only a thin line, so it is tilted towards the camera.
    const vertices = water.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      vertices.setY(i, waterHeight(vertices.getZ(i)));
    }
    this.lake.add(new THREE.Mesh(water, createMaterial(props.water.texture, { repeat: [24, 3] })));

    const pier = new THREE.PlaneGeometry(PIER.width, PIER.length, 1, 2);
    pier.rotateX(-Math.PI / 2);
    const planks = createMaterial(summerLandscape.floor.texture, { repeat: [1, 3] });
    const pierMesh = new THREE.Mesh(pier, planks);
    pierMesh.position.set(PIER.x, waterHeight(PIER.z) + PIER.aboveWater, PIER.z);
    pierMesh.rotation.x = Math.atan2(farY - nearY, nearZ - farZ);
    this.lake.add(pierMesh);

    const { pixelsPerUnit, copies } = FAR_SHORE;
    const copyWidth = props.farShore.width / pixelsPerUnit;
    for (const copy of copies) {
      const forest = createPaper(props.farShore, pixelsPerUnit);
      forest.position.set(copy * copyWidth, farY, farZ);
      this.lake.add(forest);
    }
  }

  private place(sprite: Sprite, pixelsPerUnit: number, x: number, y: number, z: number): Paper {
    const paper = createPaper(sprite, pixelsPerUnit);
    paper.position.set(x, y, z);
    this.object.add(paper);
    return paper;
  }
}

const waterHeight = (z: number) =>
  LAKE.nearY + ((LAKE.nearZ - z) / (LAKE.nearZ - LAKE.farZ)) * (LAKE.farY - LAKE.nearY);

const hillHeight = (x: number, z: number) =>
  Math.max(0, Math.hypot(x, z) - LEVEL_RADIUS) * HILL_SLOPE;

function createGround(sprite: Sprite): GroundMesh {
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
    createMaterial(sprite.texture, { repeat: [26, 20], spotlight: true }),
  );
}

function createFloor(sprite: Sprite): GroundMesh {
  // Few polygons on purpose: the texture warps more.
  const geometry = new THREE.PlaneGeometry(4.6, 2.2, 3, 2);
  geometry.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(geometry, createMaterial(sprite.texture, { repeat: [2, 1] }));
  floor.position.set(0, 0.03, 0.35);
  return floor;
}
