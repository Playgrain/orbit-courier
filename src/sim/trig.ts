// Sine and cosine from basic arithmetic only. Browsers may differ in the last
// digits of Math.sin and Math.cos, which would break replays.

export const TAU = 6.283185307179586;
const HALF_PI = 1.5707963267948966;

/** Taylor series, accurate to about 1e-15 for |x| <= pi/4. */
function sinCore(x: number): number {
  const q = x * x;
  return (
    x * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - (q / 110) * (1 - (q / 156) * (1 - q / 210)))))))
  );
}

function cosCore(x: number): number {
  const q = x * x;
  return 1 - (q / 2) * (1 - (q / 12) * (1 - (q / 30) * (1 - (q / 56) * (1 - (q / 90) * (1 - (q / 132) * (1 - q / 182))))));
}

export function sin(x: number): number {
  const quarter = Math.floor(x / HALF_PI + 0.5);
  const rest = x - quarter * HALF_PI;
  const side = quarter - 4 * Math.floor(quarter / 4);
  if (side === 0) return sinCore(rest);
  if (side === 1) return cosCore(rest);
  if (side === 2) return -sinCore(rest);
  return -cosCore(rest);
}

export function cos(x: number): number {
  return sin(x + HALF_PI);
}
