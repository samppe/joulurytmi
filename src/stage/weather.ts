/** The colors of the sky and the strength of the wind in each part of the show. */
import { sharedUniforms } from '../ps1/shaders.ts';
import type { Look } from '../story/looks.ts';

interface Weather {
  fog: string;
  sky: string;
  auroraLow: string;
  auroraHigh: string;
  moonRadius: number;
  isFullMoon: boolean;
  wind: number;
}

const CHRISTMAS: Weather = {
  fog: '#2c3c7c',
  sky: '#090a26',
  auroraLow: '#14bf73',
  auroraHigh: '#7326b3',
  moonRadius: 13,
  isFullMoon: false,
  wind: 0,
};

const STORM: Weather = {
  fog: '#1c2c54',
  sky: '#04060f',
  auroraLow: '#3c78b4',
  auroraHigh: '#1c2c64',
  moonRadius: 34,
  isFullMoon: true,
  wind: 1,
};

const WEATHERS: Record<Look['sky'], Weather> = {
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
  party: { ...STORM, auroraLow: '#30f0a0', auroraHigh: '#c040e0', moonRadius: 20, wind: 0.05 },
  polarNight: { ...STORM, fog: '#2c1c3c', auroraLow: '#a02848', auroraHigh: '#481c60', wind: 0.4 },
};

export function setWeather(name: Look['sky']) {
  const weather = WEATHERS[name];
  sharedUniforms.uFogColor.value.set(weather.fog);
  sharedUniforms.uSkyColor.value.set(weather.sky);
  sharedUniforms.uAuroraLow.value.set(weather.auroraLow);
  sharedUniforms.uAuroraHigh.value.set(weather.auroraHigh);
  sharedUniforms.uMoonRadius.value = weather.moonRadius;
  sharedUniforms.uMoonFullness.value = weather.isFullMoon ? 1 : 0;
  sharedUniforms.uWind.value = weather.wind;
}
