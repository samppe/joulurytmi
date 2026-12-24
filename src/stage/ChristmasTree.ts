/** The dancing tree. Ornaments fly to it from the elf, and the star lights up after a win. */
import * as THREE from 'three';
import { createPaper, showSprite, type Paper } from '../ps1/materials.ts';
import { ORNAMENT_PLACES, STAR_PLACE, type Sprites } from '../sprites.ts';
import { bounceAt, easeInOut } from '../motion.ts';

const PIXELS_PER_UNIT = 46;
const FLIGHT_SECONDS = 0.6;
/** Near the elf, relative to the tree. */
const FLIGHT_START = new THREE.Vector3(1.08, 1.4, 2);
const BLINK = { interval: 3.7, duration: 0.13 };

const GOLD = '#ffd23c';
const ORNAMENT_COLORS = ['#ff3c50', '#50a0ff', '#ff70c0', '#ff9030'];
const STAR_COLORS = { off: '#6c7090', on: GOLD, bright: '#fff6b0' };

interface Ornament {
  readonly paper: Paper;
  readonly place: THREE.Vector3;
  /** Null until the ornament has been earned. */
  earnedAt: number | null;
}

export class ChristmasTree {
  readonly object = new THREE.Group();
  isLit = false;
  private readonly sprites: Sprites['tree'];
  private readonly tree: Paper;
  private readonly star: Paper;
  private readonly ornaments: Ornament[];

  constructor(sprites: Sprites['tree']) {
    this.sprites = sprites;
    this.object.position.set(0, 0, -1.4);

    this.tree = createPaper(sprites.smile, PIXELS_PER_UNIT);
    this.object.add(this.tree);

    this.ornaments = ORNAMENT_PLACES.map((place) => {
      const paper = createPaper(sprites.ornament, 50);
      paper.visible = false;
      this.object.add(paper);
      return { paper, place: this.toTreePosition(place, 0.06), earnedAt: null };
    });

    this.star = createPaper(sprites.star, PIXELS_PER_UNIT);
    this.star.position.copy(this.toTreePosition(STAR_PLACE, 0.08));
    this.object.add(this.star);
  }

  reset() {
    this.isLit = false;
    for (const ornament of this.ornaments) {
      ornament.paper.visible = false;
      ornament.earnedAt = null;
    }
  }

  addOrnament(index: number, golden: boolean, seconds: number) {
    const ornament = this.ornaments[index];
    const color = golden ? GOLD : ORNAMENT_COLORS[index % ORNAMENT_COLORS.length];
    ornament.paper.material.uniforms.uColor.value.set(color);
    ornament.paper.visible = true;
    ornament.earnedAt = seconds;
  }

  update(seconds: number, beat: number, isHappy: boolean) {
    const bounce = bounceAt(beat);
    this.object.rotation.z = Math.sin((beat * Math.PI) / 2) * 0.035;
    this.object.scale.y = 0.98 + bounce * 0.03;
    showSprite(this.tree, this.currentFace(seconds, isHappy));
    this.ornaments.forEach((ornament, index) => {
      this.updateOrnament(ornament, index, seconds, beat);
    });
    this.updateStar(seconds, beat);
  }

  private currentFace(seconds: number, isHappy: boolean) {
    if (this.isLit || isHappy) return this.sprites.sing;
    return seconds % BLINK.interval < BLINK.duration ? this.sprites.blink : this.sprites.smile;
  }

  private updateOrnament(ornament: Ornament, index: number, seconds: number, beat: number) {
    if (ornament.earnedAt === null) return;
    const { paper, place } = ornament;
    const flight = easeInOut((seconds - ornament.earnedAt) / FLIGHT_SECONDS);
    paper.position.lerpVectors(FLIGHT_START, place, flight);
    paper.position.y += Math.sin(flight * Math.PI) * 1.2;
    paper.rotation.y = (1 - flight) * 9;

    const isTwinkling = this.isLit
      ? (Math.floor(beat * 2) + index) % 2 === 1
      : (Math.floor(beat) + index) % 4 === 0;
    paper.scale.setScalar(flight < 1 ? 1.6 - flight * 0.6 : isTwinkling ? 1.22 : 1);
  }

  private updateStar(seconds: number, beat: number) {
    const isBright = Math.floor(beat * 2) % 2 === 1;
    const color = !this.isLit ? STAR_COLORS.off : isBright ? STAR_COLORS.bright : STAR_COLORS.on;
    this.star.material.uniforms.uColor.value.set(color);
    this.star.scale.setScalar(this.isLit ? 1.5 + bounceAt(beat) * 0.25 : 1);
    this.star.rotation.y = this.isLit ? seconds * 3 : 0;
  }

  /** Converts a pixel of the tree image to a position on the tree. */
  private toTreePosition([x, y]: readonly [number, number], z: number): THREE.Vector3 {
    const { pivot } = this.sprites.smile;
    return new THREE.Vector3((x - pivot.x) / PIXELS_PER_UNIT, (pivot.y - y) / PIXELS_PER_UNIT, z);
  }
}
