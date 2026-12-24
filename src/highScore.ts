const STORAGE_KEY = 'joulurytmi.best';

/** The best score so far, remembered between visits when the browser allows it. */
export class HighScore {
  value = readStoredScore();

  record(score: number) {
    this.value = Math.max(this.value, score);
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, `${this.value}`);
    } catch {
      // Private browsing may forbid storage. The score then lasts until the page is closed.
    }
  }
}

function readStoredScore(): number {
  try {
    return Number(localStorage.getItem(STORAGE_KEY)) || 0;
  } catch {
    return 0;
  }
}
