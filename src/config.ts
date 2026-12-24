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

/** Beats per minute added on every new round, and the upper limit. */
export const TEMPO = { increasePerRound: 10, max: 146 };
