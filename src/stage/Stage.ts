/** The 3D scene. Reacts to what happens in the game but knows nothing about the rules. */
import * as THREE from 'three';
import { sharedUniforms } from '../ps1/shaders.ts';
import { SUN_X, createSky } from '../ps1/sky.ts';
import { createSnowfall } from '../ps1/snowfall.ts';
import type { Sprites } from '../sprites.ts';
import { CHRISTMAS, type Look } from '../story/looks.ts';
import { CameraRig } from './CameraRig.ts';
import { ELF_RIG, SANTA_RIG } from './characters.ts';
import { ChristmasTree } from './ChristmasTree.ts';
import { Confetti } from './Confetti.ts';
import { Puppet, type Costume, type Mood } from './Puppet.ts';
import { Scenery } from './Scenery.ts';
import { WeatherFader } from './weather.ts';

export type Singer = 'santa' | 'elf';

export interface StageFrame {
  seconds: number;
  deltaSeconds: number;
  /** Position in the music, in beats. Everybody dances to this. */
  beat: number;
  singer: Singer | null;
  /** 0 is normal light, 1 is complete darkness. */
  darkness?: number;
  /** How much the ground shakes, from 0 to 1. */
  shake?: number;
  /** The way of the star from the tree (0) to the place of the sun (1). */
  starFlight?: number;
}

/** The eyes light up when it is this dark. */
const GLOWING_EYES_DARKNESS = 0.6;
const PHRASE_REACTION_SECONDS = 0.7;
/** The mouth stays open for this long in a short syllable. */
const SYLLABLE_SECONDS = 0.2;
/** The star is this far from the camera when it becomes the sun. */
const SUN_DISTANCE = 16;

function starOf({ tree, isParty, isConcert }: Look): 'gold' | 'ice' | 'none' {
  if (tree === 'bonfire') return 'none';
  if (tree !== 'metal' || isParty) return 'gold';
  return isConcert ? 'none' : 'ice';
}

export class Stage {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly cameraRig = new CameraRig();
  private readonly puppets: Record<Singer, Puppet>;
  private readonly tree: ChristmasTree;
  private readonly scenery: Scenery;
  private readonly confetti = new Confetti();
  private readonly weather = new WeatherFader();
  private readonly sprites: Sprites;
  private look: Look = CHRISTMAS;
  private singer: Singer | null = null;
  private roundResult: 'won' | 'lost' | null = null;
  private phraseReaction: { mood: Mood; until: number } = { mood: 'neutral', until: 0 };

  constructor(canvas: HTMLCanvasElement, sprites: Sprites) {
    this.sprites = sprites;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'low-power',
    });
    this.renderer.setPixelRatio(1);
    this.puppets = {
      santa: new Puppet(this.santaCostume(), SANTA_RIG, sprites.props.shadow),
      elf: new Puppet(this.elfCostume(), ELF_RIG, sprites.props.shadow),
    };
    this.tree = new ChristmasTree(sprites.tree, sprites.goldTree);
    this.scenery = new Scenery(sprites);
    this.wear(CHRISTMAS);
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

  /** Changes everything at once. */
  wear(look: Look) {
    this.look = look;
    this.puppets.santa.wear(this.santaCostume());
    this.puppets.elf.wear(this.elfCostume());
    this.wearAroundCharacters(look);
  }

  /** The characters change their clothes when they turn around the next time. */
  wearSoon(look: Look) {
    if (look === this.look) return;
    this.look = look;
    this.puppets.santa.wearOnNextSpin(this.santaCostume());
    this.puppets.elf.wearOnNextSpin(this.elfCostume());
    this.wearAroundCharacters(look);
  }

  private wearAroundCharacters(look: Look) {
    this.tree.wear(this.sprites[`${look.tree}Tree`], starOf(look));
    this.scenery.wear(look);
    this.cameraRig.showsBand = look.drums !== 'none';
    this.cameraRig.leavesRoomForButtons = look.isConcert;
    this.weather.change(look.sky);
  }

  private santaCostume(): Costume {
    const { santa, metalSanta, summerSanta, accessories } = this.sprites;
    const isMetal = this.look.santa === 'metal';
    const instruments = {
      microphone: undefined,
      bass: isMetal ? accessories.metalBass : accessories.bass,
      accordion: accessories.accordion,
    };
    return {
      sprites: { christmas: santa, metal: metalSanta, summer: summerSanta }[this.look.santa],
      instrument: instruments[this.look.santaInstrument],
      isAccordion: this.look.santaInstrument === 'accordion',
      sunglasses: this.look.sunglasses ? accessories.sunglasses : undefined,
      bangsHead: isMetal,
    };
  }

  private elfCostume(): Costume {
    const { elf, metalElf, summerElf, accessories } = this.sprites;
    const isMetal = this.look.elf === 'metal';
    const guitar = isMetal ? accessories.metalGuitar : accessories.guitar;
    return {
      sprites: { christmas: elf, metal: metalElf, summer: summerElf }[this.look.elf],
      instrument: this.look.elfInstrument === 'guitar' ? guitar : undefined,
      bangsHead: isMetal,
    };
  }

  startRound() {
    this.tree.reset();
    this.tree.isLit = this.look.isParty;
    this.roundResult = null;
  }

  sing(singer: Singer, seconds: number) {
    this.openMouth(singer, seconds);
    this.puppets[singer].jerk(seconds);
  }

  /** Only the mouth moves, when the body is busy playing. */
  openMouth(singer: Singer, seconds: number, duration = SYLLABLE_SECONDS) {
    this.puppets[singer].openMouth(seconds, duration);
  }

  /** A band member plays a note that the player hit. */
  strum(singer: Singer, seconds: number) {
    this.puppets[singer].jerk(seconds);
    if (this.look.isParty) this.confetti.burst(singer === 'santa' ? -1.1 : 1.1, 2.2, 1, 3);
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

  finishRound(won: boolean, seconds: number) {
    if (this.look.starGlint) this.tree.glint(seconds);
    this.roundResult = won ? 'won' : 'lost';
    this.tree.isLit = won;
    if (won && (this.look.isParty || !this.look.isConcert)) this.confetti.burst(0, 4.5, 0, 36);
  }

  /** The music stops and the lights of the tree go out. The ornaments stay. */
  startTransformation() {
    this.roundResult = null;
    this.tree.isLit = false;
  }

  finishTransformation(look: Look) {
    this.wear(look);
    this.tree.isLit = true;
    this.confetti.burst(0, 4.5, 0, 36);
  }

  render(frame: StageFrame) {
    const { seconds, deltaSeconds, beat, singer } = frame;
    const { darkness = 0, shake = 0, starFlight = 0 } = frame;
    this.weather.update(deltaSeconds);
    this.cameraRig.shake = shake;
    sharedUniforms.uDarkness.value = darkness;
    const areEyesGlowing = darkness > GLOWING_EYES_DARKNESS;
    const { santa, elf } = this.puppets;
    for (const part of [santa, elf, this.tree, this.scenery]) part.setEyesGlowing(areEyesGlowing);

    if (singer && singer !== this.singer) this.puppets[singer].spin(seconds);
    this.singer = singer;

    sharedUniforms.uTime.value = seconds;
    const santaMood = this.roundResult === 'won' ? 'happy' : 'neutral';
    const elfMood = this.elfMood(seconds);
    this.puppets.santa.update(seconds, beat, singer === 'santa', santaMood);
    this.puppets.elf.update(seconds, beat, singer === 'elf', elfMood);
    const sunHeight = sharedUniforms.uSunHeight.value;
    this.tree.flyStar(starFlight, this.cameraRig.placeInPicture(SUN_X, sunHeight, SUN_DISTANCE));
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
