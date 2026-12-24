/** What the player has chosen, remembered between visits when the browser allows it. */
const STORAGE_KEY = 'joulurytmi.metalVocals';

export class Settings {
  /** The singing and the words of the two-button songs. */
  private areVocalsOn = readStoredChoice();

  get hasMetalVocals(): boolean {
    return this.areVocalsOn;
  }

  toggleMetalVocals() {
    this.areVocalsOn = !this.areVocalsOn;
    try {
      localStorage.setItem(STORAGE_KEY, this.areVocalsOn ? 'on' : 'off');
    } catch {
      // Private browsing may forbid storage. The choice then lasts until the page is closed.
    }
  }
}

function readStoredChoice(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
}
