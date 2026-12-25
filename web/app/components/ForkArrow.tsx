import { type RefObject, useEffect, useState } from "react";
import { type Curve, curvePath, type Fork, forkedArrow, headingAtEnd, type Point } from "../../shared/arrow-path.ts";

/** How long the reader has with the text before the arrow appears. */
const DELAY_MS = 2500;
/** The space left between the arrow and what it starts from and points at. */
const GAP = 14;

/** Just right of the text's longest line, level with its middle. */
function besideText(element: HTMLElement): Point {
  const range = document.createRange();
  range.selectNodeContents(element);
  const lines = [...range.getClientRects()];
  const box = element.getBoundingClientRect();
  return { x: Math.max(...lines.map((line) => line.right)) + GAP, y: box.top + box.height / 2 };
}

/** The arrow from the text to just below each target that is on screen. */
function measure(text: HTMLElement | null, elements: readonly HTMLElement[]): Fork | null {
  if (!text) return null;
  const targets = elements
    .map((element) => element.getBoundingClientRect())
    .filter((box) => box.width > 0)
    .map((box) => ({ x: box.left + box.width / 2, y: box.bottom + GAP }));
  return forkedArrow(besideText(text), targets);
}

/** The arrowhead at the end of a curve. */
function Head({ curve }: { curve: Curve }) {
  return (
    <path
      className="arrow-head"
      d="M -14 -11 L 2 0 L -14 11"
      transform={`translate(${curve.to.x} ${curve.to.y}) rotate(${headingAtEnd(curve)})`}
    />
  );
}

/**
 * An arrow that draws itself from a text in a dialog to the buttons it talks
 * about. It belongs inside the dialog: nothing outside shows above a modal's
 * backdrop.
 */
export function ForkArrow({
  text,
  targets,
}: {
  text: RefObject<HTMLElement | null>;
  /** read when the arrow is drawn; must be the same function on every render */
  targets: () => HTMLElement[];
}) {
  const [fork, setFork] = useState<Fork | null>(null);

  useEffect(() => {
    const update = () => setFork(measure(text.current, targets()));
    let timer: number | undefined = window.setTimeout(() => {
      timer = undefined;
      update();
    }, DELAY_MS);
    const resized = () => {
      if (timer === undefined) update();
    };
    window.addEventListener("resize", resized);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", resized);
    };
  }, [text, targets]);

  if (!fork) return null;

  return (
    <svg id="fork-arrow" aria-hidden="true" className="fork-arrow">
      <path className="arrow-stroke arrow-trunk" d={curvePath(fork.trunk)} pathLength={1} />
      {fork.branches.length === 0 && <Head curve={fork.trunk} />}
      {fork.branches.map((branch, index) => (
        <g key={`${branch.to.x} ${branch.to.y}`} className={index === 0 ? "arrow-first" : "arrow-second"}>
          <path className="arrow-stroke" d={curvePath(branch)} pathLength={1} />
          <Head curve={branch} />
        </g>
      ))}
    </svg>
  );
}
