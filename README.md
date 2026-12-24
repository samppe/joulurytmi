# Joulurytmi

A one-tap Christmas rhythm game in the style of early PlayStation games. Santa sings a line, you
repeat its rhythm by tapping the screen, and the tree gets an ornament for every line you get right.

The whole game is a single HTML file that works offline. Play it at
<https://samppe.github.io/joulurytmi/>.

## Commands

You need Node.js 24 or newer. Run `npm install` first.

| Command             | What it does                                              |
| ------------------- | --------------------------------------------------------- |
| `npm run build`     | Checks types, runs the tests and writes `docs/index.html` |
| `npm run serve`     | Serves the built game at <http://localhost:8080>          |
| `npm test`          | Runs the tests of the rules and the songs                 |
| `npm run typecheck` | Checks the types                                          |
| `npm run format`    | Formats the code                                          |

GitHub Pages publishes the `docs` folder, so remember to build before you commit.

## How the code is organized

```
main.ts ──> Game ──> rules/ ──> song/       what happens: timing, score, winning
              │
              │ events: noteHit, ornamentEarned, roundFinished ...
              │
              ├────> audio/                 what you hear
              ├────> stage/ ──> ps1/        what you see in 3D
              └────> hud/                   texts and the timeline
```

- **`rules/RhythmRound.ts`** contains the rules. It is told the time and the taps, and it answers
  with a list of events. It does not know about sound, graphics or the browser.
- **`Game.ts`** moves between the title, the song and the result, and passes the events on.
- **`audio/`, `stage/` and `hud/`** react to the events. They never change the score.
- **`song/`** explains how songs are written and laid out in time. **`songs/`** holds the songs.
- **`sprites.ts`** loads the images in `assets/`.

Time in a song is measured in steps. A step is a sixteenth note, so a bar has 16 of them. Each
phrase takes two bars: Santa's call and the player's response.

## Common changes

### Add a song or change the lyrics

Copy `src/songs/kulkuset.ts`, change it and add it to the list in `src/songs/index.ts`. Each round
plays the next song in the list.

```ts
phrases: [
  phrase('HO HO HO',       'x... x... x... ....'),
  phrase('HY-VÄÄ JOU-LUA', 'x... x... x... x...'),
],
```

Hyphens separate syllables. Each `x` is the step where a syllable is sung, so there must be as many
of them as there are syllables, at least two steps apart. The characters can sing any Finnish text.
Their pitches come from `chords`: one major or minor chord per bar, such as `C`, `F#` or `Am`.

A song has 1–16 phrases. `npm test` tells you which phrase has a mistake in it.

### Edit the graphics

Edit the PNG files in `assets/` with any image editor and build again. Turn off smoothing
(anti-aliasing) to keep the pixels sharp.

- Characters consist of separate pieces that the game moves at the joints. If you change the size of
  a piece or move its joint, update its pivot in `src/sprites.ts`. The pieces are joined together in
  `src/stage/characters.ts`.
- `ornament.png` and `star.png` are pale because the game colors them.
- The sky, the snowfall, the confetti and the font are made in code.

### Change the difficulty

Timing windows, points, the winning limit and the tempo are in `src/config.ts`. The starting tempo
of each song is in the song's own file.
