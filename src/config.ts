/** Game balance. Change these to make the game easier, harder, faster or slower. */

/** How far from the exact beat a tap may land, in seconds. */
export const HIT_WINDOW = { perfect: 0.055, good: 0.12 };

export const POINTS = { perfectNote: 100, goodNote: 50, flawlessPhrase: 300, passedPhrase: 100 };

/** Share of a phrase's notes that must be hit to earn an ornament. */
export const PHRASE_PASS_RATIO = 0.6;

/** Above this share a failed phrase is called "weak" instead of "failed". */
export const PHRASE_WEAK_RATIO = 0.3;

/** How many hit notes one stray tap cancels out. Discourages mashing the screen. */
export const STRAY_TAP_PENALTY = 0.5;

/** Share of the song's phrases that must earn an ornament to win the round. */
export const ORNAMENTS_TO_WIN_RATIO = 10 / 16;

/** Share of the notes that must be hit in a won song for one, two and three stars. */
export const STAR_RATIOS = [0.6, 0.8, 0.95];

/** Beats per minute added on every new round, and the upper limit. */
export const TEMPO = { increasePerRound: 10, max: 146 };

/** The two-button songs. */
export const METAL = {
  /** Tighter than in the sung songs, because the notes are closer to each other. */
  hitWindow: { perfect: 0.045, good: 0.1 },
  points: { perfect: 100, good: 50 },
  /** The multiplier grows by one after this many notes in a row, up to the maximum. */
  notesPerMultiplier: 10,
  maxMultiplier: 4,
  /** Energy is between 0 and 1. The song ends if it runs out. */
  energy: { start: 0.6, perfect: 0.02, good: 0.012, missed: -0.035, stray: -0.02 },
};

/** The strummed songs. */
export const STRUM = {
  ...METAL,
  /** A swipe is not as exact as a press. */
  hitWindow: { perfect: 0.06, good: 0.13 },
  /** The chord may be this much late or released this much early, in seconds. */
  chordTolerance: 0.14,
};
