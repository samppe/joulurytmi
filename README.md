# Joulurytmi

A one-tap Christmas rhythm game in the style of early PlayStation games. Santa sings a line, you
repeat its rhythm by tapping the screen, and the tree gets an ornament for every line you get right.

After five songs the show turns into winter metal, and the game changes too: notes come down two
lanes, and you press the left and right button with your thumbs. On a keyboard, use the arrow keys
or F and J. Santa can growl and the elf
sing along: turn the vocals and their words on below the metal songs in the song menu, or with L.

After five metal songs the ice breaks and it is Midsummer. Now you strum: swipe up or down anywhere on
the screen when an arrow reaches the strings, and hold a chord button with your left thumb. On a
keyboard, strum with the up and down arrows and hold the chords with D and F. This chapter has one
song so far.

The instructions on the screen fit the device. They change as soon as the player touches the screen or
presses a key. On a keyboard, Space starts and taps, Esc pauses and B goes from a pause to the songs.

Winning a song opens the next one in the song menu. The game remembers the best score of every song
and rates it with up to three stars.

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
- **`rules/MetalRound.ts`** contains the rules of the two-button songs in the same way.
- **`rules/StrumRound.ts`** contains the rules of the strummed songs. What it shares with the
  two-button songs is in `BandRound.ts`.
- **`rules/stars.ts`** turns the result of any kind of song into stars.
- **`Progress.ts`** remembers the best results in the browser's `localStorage`. They are stored by the
  title of the song, so changing a title loses its record.
- **`Settings.ts`** remembers whether the vocals of the metal songs are on. They are off at first.
- **`Game.ts`** moves between the title, the song menu, the songs, the results, the transformations
  and the ending, and passes the events on. A lost song is played again.
- **`audio/`, `stage/` and `hud/`** react to the events. They never change the score.
- **`audio/Singer.ts`** sings the lyrics. There are no recordings: `vocalCords.ts` makes the clean or
  growling sound of the throat, `speechSounds.ts` describes how the mouth is held in each letter, and
  `VocalTract.ts` puts them together.
- **`InputDevice.ts`** finds out whether the player uses touch or a keyboard. The instructions for both
  are in `CONTROLS` in `hud/texts.ts`.
- **`StrumHands.ts`** turns the movements of two thumbs into strums and chords.
- **`song/`** explains how songs are written and laid out in time. **`songs/`** holds the songs.
- **`songs/catalog.ts`** has the program of the whole show in order: the songs of each chapter and
  the transformations between the chapters.
- **`story/`** describes how the show changes: `looks.ts` tells what everybody looks and sounds like
  during each song. `blackMetal.ts` and `midsummer.ts` have the timing of the transformations.
- **`sprites.ts`** loads the images in `assets/`.

Time in a song is measured in steps. A step is a sixteenth note, so a bar has 16 of them. Each
phrase takes two bars: Santa's call and the player's response.

## Common changes

### Add a song or change the lyrics

Copy `src/songs/kulkuset.ts`, change it and add it to the list in `src/songs/index.ts`. Winning
a song leads to the next one in the list. Add a look for the new song to `src/story/looks.ts` too.
To hear a certain song first, even if it is not open yet, open the game with its number:
<http://localhost:8080/?song=3>.

```ts
phrases: [
  phrase('HO HO HO',       'x... x... x... ....'),
  phrase('HY-VÄÄ JOU-LUA', 'x... x... x... x...'),
],
```

Hyphens separate syllables. Each `x` is the step where a syllable is sung, so there must be as many
of them as there are syllables, at least two steps apart. The characters can sing any Finnish text.

There are two ways to use the melody:

- **`singsMelody: true`** (see `joulupuu.ts`): the characters sing the melody. Write one bar of
  melody and chords per phrase. Each syllable gets the note that is sounding on its step, so you can
  change the lyrics and the rhythm without touching the melody. Write the melody in the octave of
  the bells, from about C5 to E6; Santa sings it two octaves lower and the elf one octave lower.
- **Without it** (see `kulkuset.ts`): the bells play the melody in the background, one bar at a
  time, and the characters sing notes of the chords.

`chords` has one major or minor chord per bar, such as `C`, `F#` or `Am`. Two chords in the same bar
are written `F-C`.

A song has 1–16 phrases. `npm test` tells you which phrase has a mistake in it.

### Add or change a two-button song

These songs are in `src/songs/metal/`. A song is a list of sections, each with its own tempo:

```ts
{
  bars: 4,
  tempo: [140, 150],
  drums: 'gallop',
  riff: 'E2:4 e2:2 e2:2 G2:8',
  lead: 'B4:8 G4:8',
  tremolo: true,
  buttons: 'L...R...L.R.B...',
  vocals: [
    santa('LU-MI-TÖI-DEN SO-TU-RI', 'x... x... x... x... | x... x... x... ....'),
    rest(1),
    elf('LU-MI TU-LEE', 'x... x... x... x...'),
  ],
}
```

- `riff` has notes and their lengths in steps. `E2` is a ringing power chord, `e2` a short muted
  note and `-` a rest. `E2:2/3` is one note of a triplet. `lead` is the melody guitar.
- `buttons` has one character per step: `L`, `R`, `B` for both, or a dot.
- `riff`, `lead` and `buttons` repeat until the section ends. Their length must be full bars.
- `vocals` has the lines of the section one after another, without repeating. `santa` growls, `elf`
  sings, `both` is for the two of them and `rest(1)` is one bar without words. The words and the
  rhythm are written like in the first songs, but a line can last several bars.
- The vocals are heard and shown only when they are turned on in the song menu.
- The words need no melody. Santa follows `riff` and the elf follows `lead`, so each syllable gets the
  note that is sounding on its step.
- The drum patterns are in `src/song/BandSong.ts`. The volumes of the voices are in the beginning of
  `src/audio/Singer.ts`.

Add a new song to `src/songs/metal/index.ts` and its look to `METAL_SONG_LOOKS` in
`src/story/looks.ts`. Open <http://localhost:8080/?song=7> to begin from the first of these songs.

### Add or change a strummed song

These songs are in `src/songs/summer/`. They have sections like the two-button songs, but other rows:

```ts
{
  bars: 2,
  tempo: 120,
  drums: 'polka',
  lead: 'D5:2 D5:2 D5:2 E5:2 F5:4 D5:4',
  harmony: 'Dm Dm',
  strums: 'D...D.U.D...D...',
  chords: '1122',
}
```

- `lead` is the accordion. `harmony` has one chord per two beats, for the bass and the guitar.
- `strums` has one character per step: `D` for down, `U` for up, or a dot.
- `chords` has one character per beat: `1` or `2` for the button to hold, or a dot for none. Leave
  the row out to play without the chord buttons.

Add a new song to `src/songs/summer/index.ts` and its look to `SUMMER_SONG_LOOKS` in
`src/story/looks.ts`.

### Change the metal hints

Every song adds small hints of what is coming. They are listed in `src/story/looks.ts`, where each
song has a look for its beginning and another from the fifth phrase on. Hints stay for the following
songs. To move a hint to another song, move its line.

### Change the transformations

Open <http://localhost:8080/?song=6> to see the one into black metal,
<http://localhost:8080/?song=12> to see the one into Midsummer and
<http://localhost:8080/?song=13> to play the song after it. The changes and their times are in
`src/story/blackMetal.ts` and `src/story/midsummer.ts`, and the music is in
`src/audio/blackMetalScore.ts` and `src/audio/midsummerScore.ts`.

### Edit the graphics

Edit the PNG files in `assets/` with any image editor and build again. Turn off smoothing
(anti-aliasing) to keep the pixels sharp.

- Characters consist of separate pieces that the game moves at the joints. If you change the size of
  a piece or move its joint, update its pivot in `src/sprites.ts`. The pieces are joined together in
  `src/stage/characters.ts`.
- `assets/metal/` has the black metal versions and `assets/summer/` the Midsummer versions. They use
  the same pivots as the Christmas versions, so keep the joints in the same places.
- `ornament.png` and `star.png` are pale because the game colors them.
- The sky, the snowfall, the confetti and the font are made in code.

### Change the version number

The title screen shows the `version` in `package.json`. To raise it, run
`npm version minor --no-git-tag-version` and build the game.

### Change the difficulty

Timing windows, points, the winning limit and the tempo are in `src/config.ts`. The starting tempo
of each song is in the song's own file. `METAL` in `config.ts` has the settings of the band's
songs, such as how much energy a missed note takes, and `STRUM` has the timing of the strummed ones. `STAR_RATIOS` tells what
share of the notes each star needs.
