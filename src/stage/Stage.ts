/** The 3D scene. Reacts to what happens in the game but knows nothing about the rules. */
import * as THREE from 'three';
import { sharedUniforms } from '../ps1/shaders.ts';
import { createSky } from '../ps1/sky.ts';
import { createSnowfall } from '../ps1/snowfall.ts';
import type { Sprites } from '../sprites.ts';
import { CameraRig } from './CameraRig.ts';
import { ELF_RIG, SANTA_RIG } from './characters.ts';
import { ChristmasTree } from './ChristmasTree.ts';
import { Confetti } from './Confetti.ts';
import { Puppet, type Mood } from './Puppet.ts';
import { Scenery } from './Scenery.ts';

export type Singer = 'santa' | 'elf';

export interface StageFrame {
  seconds: number;
  deltaSeconds: number;
  /** Position in the music, in beats. Everybody dances to this. */
  beat: number;
  singer: Singer | null;
}

const PHRASE_REACTION_SECONDS = 0.7;

export class Stage {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly cameraRig = new CameraRig();
  private readonly puppets: Record<Singer, Puppet>;
  private readonly tree: ChristmasTree;
  private readonly scenery: Scenery;
  private readonly confetti = new Confetti();
  private singer: Singer | null = null;
  private roundResult: 'won' | 'lost' | null = null;
  private phraseReaction: { mood: Mood; until: number } = { mood: 'neutral', until: 0 };

  constructor(canvas: HTMLCanvasElement, sprites: Sprites) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'low-power',
    });
    this.renderer.setPixelRatio(1);
    this.puppets = {
      santa: new Puppet(sprites.santa, SANTA_RIG, sprites.scenery.shadow),
      elf: new Puppet(sprites.elf, ELF_RIG, sprites.scenery.shadow),
    };
    this.tree = new ChristmasTree(sprites.tree);
    this.scenery = new Scenery(sprites.scenery);
    this.scene.add(
      createSky(),
      createSnowfall(),
      this.scenery.object,
      this.puppets.santa.object,
      this.puppets.elf.object,
      this.tree.object,
      this.confetti.object,
    );
  }

  resize(width: number, height: number) {
    this.renderer.setSize(width, height, false);
    sharedUniforms.uResolution.value.set(width, height);
    this.cameraRig.resize(width, height);
    // Resizing clears the picture, and nothing would redraw it during a pause.
    this.renderer.render(this.scene, this.cameraRig.camera);
  }

  startRound() {
    this.tree.reset();
    this.roundResult = null;
  }

  sing(singer: Singer, seconds: number) {
    this.puppets[singer].sing(seconds);
  }

  celebrateHit(isPerfect: boolean) {
    this.confetti.burst(1.1, 1.7, 1, isPerfect ? 6 : 2);
  }

  addOrnament(index: number, golden: boolean, seconds: number) {
    this.tree.addOrnament(index, golden, seconds);
  }

  reactToPhrase(passed: boolean, seconds: number) {
    this.phraseReaction = {
      mood: passed ? 'happy' : 'sad',
      until: seconds + PHRASE_REACTION_SECONDS,
    };
  }

  finishRound(won: boolean) {
    this.roundResult = won ? 'won' : 'lost';
    this.tree.isLit = won;
    if (won) this.confetti.burst(0, 4.5, 0, 36);
  }

  render({ seconds, deltaSeconds, beat, singer }: StageFrame) {
    if (singer && singer !== this.singer) this.puppets[singer].spin(seconds);
    this.singer = singer;

    sharedUniforms.uTime.value = seconds;
    const santaMood = this.roundResult === 'won' ? 'happy' : 'neutral';
    const elfMood = this.elfMood(seconds);
    this.puppets.santa.update(seconds, beat, singer === 'santa', santaMood);
    this.puppets.elf.update(seconds, beat, singer === 'elf', elfMood);
    this.tree.update(seconds, beat, elfMood === 'happy');
    this.scenery.update(beat);
    this.confetti.update(deltaSeconds);
    this.cameraRig.update(seconds, deltaSeconds, beat, singer);
    this.renderer.render(this.scene, this.cameraRig.camera);
  }

  private elfMood(seconds: number): Mood {
    if (this.roundResult) return this.roundResult === 'won' ? 'happy' : 'sad';
    return seconds < this.phraseReaction.until ? this.phraseReaction.mood : 'neutral';
  }
}
