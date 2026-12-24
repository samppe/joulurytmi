/** Rates a finished song with zero to three stars. */
import { STAR_RATIOS } from '../config.ts';

interface FinishedRound {
  readonly won: boolean;
  readonly hits: number;
  readonly notes: readonly unknown[];
}

export function starsFor({ won, hits, notes }: FinishedRound): number {
  if (!won) return 0;
  return STAR_RATIOS.filter((ratio) => hits / notes.length >= ratio).length;
}
