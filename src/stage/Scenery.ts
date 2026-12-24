/** The snowy landscape around the characters. */
import * as THREE from 'three';
import { createMaterial, createPaper, showSprite, type Paper } from '../ps1/materials.ts';
import type { Sprite, Sprites } from '../sprites.ts';
import { bounceAt, swayAt } from '../motion.ts';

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

export class Scenery {
  readonly object = new THREE.Group();
  private readonly sprites: Sprites['scenery'];
  private readonly smallTrees: Paper[];
  private readonly snowman: Paper;

  constructor(sprites: Sprites['scenery']) {
    this.sprites = sprites;
    this.object.add(createGround(sprites.snow), createRug(sprites.rug));

    this.smallTrees = SMALL_TREES.map(([x, z], index) => {
      // Three different sizes.
      const pixelsPerUnit = 36 - (index % 3) * 6;
      return this.place(sprites.smallTree, pixelsPerUnit, x, hillHeight(x, z) - 0.1, z);
    });
    this.place(sprites.cabin, 42, 3.1, 0.05, -6.4);
    this.snowman = this.place(sprites.snowmanClosed, 62, -2.35, 0, -1.7);
    this.place(sprites.giftYellow, 58, -1.5, 0, -0.95);
    this.place(sprites.giftRed, 58, 1.55, 0, -0.8);
    this.place(sprites.giftPurple, 58, 2.15, 0, -1.1);
  }

  update(beat: number) {
    this.smallTrees.forEach((tree, index) => {
      tree.rotation.z = Math.sin((beat * Math.PI) / 2 + index) * 0.05;
    });
    const bounce = bounceAt(beat);
    this.snowman.rotation.z = -swayAt(beat) * 0.08;
    this.snowman.scale.y = 0.96 + bounce * 0.06;
    const { snowmanOpen, snowmanClosed } = this.sprites;
    showSprite(this.snowman, bounce > 0.75 ? snowmanOpen : snowmanClosed);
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

function createGround(snow: Sprite): THREE.Mesh {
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

function createRug(sprite: Sprite): THREE.Mesh {
  // Few polygons on purpose: the texture warps more.
  const geometry = new THREE.PlaneGeometry(4.6, 2.2, 3, 2);
  geometry.rotateX(-Math.PI / 2);
  const rug = new THREE.Mesh(geometry, createMaterial(sprite.texture, { repeat: [2, 1] }));
  rug.position.set(0, 0.03, 0.35);
  return rug;
}
