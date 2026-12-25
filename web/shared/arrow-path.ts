// The strokes of a forked arrow: one curve towards a group of targets, then one from its tip to each.
// A lone target gets a single curve.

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
  /** empty when the trunk itself reaches a lone target */
  branches: Curve[];
}

/** How far below the lowest target the trunk stops. */
const DROP = 80;
/** The least width and height an arrow needs to read as a curve. */
const ROOM = 40;

/**
 * The curves from `start` to targets above and to the right of it. The trunk
 * leaves sideways and arrives going up. Each branch turns off it at a right
 * angle, sideways, and meets its target going straight up. A lone target has no
 * branch: the trunk runs all the way to it.
 *
 * @returns null when there is no target, or no room for that shape
 */
export function forkedArrow(start: Point, targets: readonly Point[]): Fork | null {
  if (targets.length === 0) return null;
  const middle = targets.reduce((sum, target) => sum + target.x, 0) / targets.length;
  const lone = targets.length === 1;
  const tip = { x: middle, y: Math.max(...targets.map((target) => target.y)) + (lone ? 0 : DROP) };
  if (tip.x - start.x < ROOM || start.y - tip.y < ROOM) return null;
  return {
    trunk: { from: start, control: { x: tip.x, y: start.y }, to: tip },
    branches: lone ? [] : targets.map((to) => ({ from: tip, control: { x: to.x, y: tip.y }, to })),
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
