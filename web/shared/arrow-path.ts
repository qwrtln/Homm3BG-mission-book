// The strokes of a forked arrow: one curve towards a group of targets, then one from its tip to each.

export interface Point {
  x: number;
  y: number;
}

/** A quadratic Bezier curve. */
export interface Curve {
  from: Point;
  control: Point;
  to: Point;
}

export interface Fork {
  trunk: Curve;
  branches: Curve[];
}

/** How far below the lowest target the trunk stops. */
const DROP = 80;
/** How far left of a lone target the trunk stops, so that its branch still has a bend. */
const ASIDE = 60;

/**
 * The curves from `start` to targets above and to the right of it. The trunk
 * leaves sideways and arrives going up. Each branch turns off it at a right
 * angle, sideways, and meets its target going straight up.
 *
 * @returns null when there is no target, or no room for that shape
 */
export function forkedArrow(start: Point, targets: readonly Point[]): Fork | null {
  if (targets.length === 0) return null;
  const middle = targets.reduce((sum, target) => sum + target.x, 0) / targets.length;
  const x = targets.length === 1 ? middle - ASIDE : middle;
  const tip = { x, y: Math.max(...targets.map((target) => target.y)) + DROP };
  if (tip.x - start.x < DROP / 2 || start.y - tip.y < DROP / 2) return null;
  return {
    trunk: { from: start, control: { x: tip.x, y: start.y }, to: tip },
    branches: targets.map((to) => ({ from: tip, control: { x: to.x, y: tip.y }, to })),
  };
}

/** The SVG path of a curve. */
export function curvePath({ from, control, to }: Curve): string {
  return `M ${from.x} ${from.y} Q ${control.x} ${control.y} ${to.x} ${to.y}`;
}

/** Which way a curve is heading where it ends, in degrees clockwise from east. */
export function headingAtEnd({ control, to }: Curve): number {
  return (Math.atan2(to.y - control.y, to.x - control.x) * 180) / Math.PI;
}
