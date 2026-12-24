export type NoteResult = 'pending' | 'good' | 'perfect' | 'missed';

/** One syllable the player has to tap. */
export interface Note {
  readonly phraseIndex: number;
  readonly syllableIndex: number;
  readonly step: number;
  /** Seconds from the start of the song. */
  readonly time: number;
  result: NoteResult;
}

export type Accuracy = 'perfect' | 'early' | 'late';
export type PhraseRating = 'flawless' | 'passed' | 'weak' | 'failed';

/** Everything that can happen during a round. The rules report these, others react to them. */
export type GameEvent =
  | { type: 'santaSang' }
  | { type: 'noteHit'; note: Readonly<Note>; accuracy: Accuracy }
  | { type: 'strayTap' }
  | { type: 'phraseFinished'; rating: PhraseRating }
  | { type: 'ornamentEarned'; ornamentIndex: number; golden: boolean }
  | { type: 'roundFinished'; won: boolean };
