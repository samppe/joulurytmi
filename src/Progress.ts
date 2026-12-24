/** The best result of every song, remembered between visits when the browser allows it. */
const STORAGE_KEY = 'joulurytmi.songs';

export interface SongRecord {
  readonly score: number;
  readonly stars: number;
  readonly won: boolean;
}

const NOT_PLAYED: SongRecord = { score: 0, stars: 0, won: false };

export class Progress {
  private readonly records = readStoredRecords();

  recordOf(title: string): SongRecord {
    return this.records.get(title) ?? NOT_PLAYED;
  }

  /** Keeps the best of each part of the result. Returns true if the score is a new record. */
  save(title: string, result: SongRecord): boolean {
    const best = this.recordOf(title);
    this.records.set(title, {
      score: Math.max(best.score, result.score),
      stars: Math.max(best.stars, result.stars),
      won: best.won || result.won,
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(this.records)));
    } catch {
      // Private browsing may forbid storage. The records then last until the page is closed.
    }
    return result.score > best.score;
  }

  /** Winning a song opens the next one. The first one is always open. */
  countUnlocked(titles: readonly string[]): number {
    const lastWon = titles.findLastIndex((title) => this.recordOf(title).won);
    return Math.min(lastWon + 2, titles.length);
  }
}

function readStoredRecords(): Map<string, SongRecord> {
  try {
    const stored: Record<string, Partial<SongRecord>> = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? '{}',
    );
    return new Map(
      Object.entries(stored).map(([title, { score, stars, won }]) => [
        title,
        { score: Number(score) || 0, stars: Number(stars) || 0, won: won === true },
      ]),
    );
  } catch {
    return new Map();
  }
}
