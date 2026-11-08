export const MAX_POLLS = 8;
/** 1.5s, 2.5s, 3.5s … capped at 8s */
export function pollDelayMs(n: number): number {
  return Math.min(8000, 1500 + n * 1000);
}
