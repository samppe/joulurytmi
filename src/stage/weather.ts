/** The sky, the snow and the wind in each part of the show. */
import { sharedUniforms } from '../ps1/shaders.ts';
import type { Sky } from '../story/looks.ts';

interface Weather {
  fog: string;
  sky: string;
  auroraLow: string;
  auroraHigh: string;
  moonRadius: number;
  isFullMoon: boolean;
  /** Share of the stars' normal brightness. */
  stars: number;
  /** Zero hides the sun. */
  sunRadius: number;
  /** The middle of the sun as a share of the picture's height. */
  sunHeight: number;
  wind: number;
  /** Share of the snowflakes that are in the air. */
  snow: number;
  /** Zero stops the flakes in the air. */
  snowSpeed: number;
  /** How long it takes to change from the previous weather. */
  fadeSeconds: number;
}

const BLACK = '#000';

const CHRISTMAS: Weather = {
  fog: '#2c3c7c',
  sky: '#090a26',
  auroraLow: '#14bf73',
  auroraHigh: '#7326b3',
  moonRadius: 13,
  isFullMoon: false,
  stars: 1,
  sunRadius: 0,
  sunHeight: 0.7,
  wind: 0,
  snow: 1,
  snowSpeed: 1,
  fadeSeconds: 0,
};

const STORM: Weather = {
  ...CHRISTMAS,
  fog: '#1c2c54',
  sky: '#04060f',
  auroraLow: '#3c78b4',
  auroraHigh: '#1c2c64',
  moonRadius: 34,
  isFullMoon: true,
  wind: 1,
};

const PARTY: Weather = {
  ...STORM,
  auroraLow: '#30f0a0',
  auroraHigh: '#c040e0',
  moonRadius: 20,
  wind: 0.05,
};

const MIDSUMMER: Weather = {
  ...PARTY,
  fog: '#ffbe78',
  sky: '#5c88d0',
  auroraLow: BLACK,
  auroraHigh: BLACK,
  moonRadius: 0,
  stars: 0,
  sunRadius: 20,
  wind: 0,
  snow: 0,
};

const WEATHERS: Record<Sky, Weather> = {
  christmas: CHRISTMAS,
  cold: { ...CHRISTMAS, fog: '#263672', auroraLow: '#2878d8', auroraHigh: '#6a2cd0', wind: 0.12 },
  metal: STORM,
  aurora: { ...STORM, auroraLow: '#20d890', auroraHigh: '#187888', moonRadius: 16, wind: 0.2 },
  frozenHell: {
    ...STORM,
    fog: '#4c1420',
    sky: '#140408',
    auroraLow: '#ff4818',
    auroraHigh: '#a01020',
    moonRadius: 22,
    wind: 0.8,
  },
  party: PARTY,
  polarNight: { ...STORM, fog: '#2c1c3c', auroraLow: '#a02848', auroraHigh: '#481c60', wind: 0.4 },
  stillness: { ...PARTY, snowSpeed: 0 },
  dawn: {
    ...PARTY,
    fog: '#e07848',
    sky: '#3c3470',
    auroraLow: BLACK,
    auroraHigh: BLACK,
    moonRadius: 0,
    stars: 0.3,
    snowSpeed: 0,
    fadeSeconds: 2.6,
  },
  thaw: { ...MIDSUMMER, fog: '#ffa860', sky: '#5868b0', sunRadius: 0, fadeSeconds: 2 },
  midsummer: MIDSUMMER,
  // The sun of the northern summer only dips behind the forest.
  sunset: { ...MIDSUMMER, fog: '#ff8058', sky: '#40408c', sunHeight: 0.5, fadeSeconds: 7 },
};

export class WeatherFader {
  private weather = CHRISTMAS;
  private fadedSeconds = 0;

  change(name: Sky) {
    if (WEATHERS[name] === this.weather) return;
    this.weather = WEATHERS[name];
    this.fadedSeconds = 0;
    this.update(0);
  }

  /** Moves the current values towards the new weather at an even speed. */
  update(deltaSeconds: number) {
    const { weather } = this;
    const secondsLeft = weather.fadeSeconds - this.fadedSeconds;
    const share = secondsLeft <= 0 ? 1 : Math.min(1, deltaSeconds / secondsLeft);
    this.fadedSeconds += deltaSeconds;

    const uniforms = sharedUniforms;
    uniforms.uFogColor.value.lerp(target.set(weather.fog), share);
    uniforms.uSkyColor.value.lerp(target.set(weather.sky), share);
    uniforms.uAuroraLow.value.lerp(target.set(weather.auroraLow), share);
    uniforms.uAuroraHigh.value.lerp(target.set(weather.auroraHigh), share);
    const fade = (uniform: { value: number }, value: number) => {
      uniform.value += (value - uniform.value) * share;
    };
    fade(uniforms.uMoonRadius, weather.moonRadius);
    fade(uniforms.uStars, weather.stars);
    fade(uniforms.uSunRadius, weather.sunRadius);
    fade(uniforms.uSunHeight, weather.sunHeight);
    fade(uniforms.uSnow, weather.snow);
    uniforms.uMoonFullness.value = weather.isFullMoon ? 1 : 0;
    uniforms.uWind.value = weather.wind;
    uniforms.uSnowTime.value += deltaSeconds * weather.snowSpeed;
  }
}

const target = sharedUniforms.uFogColor.value.clone();
