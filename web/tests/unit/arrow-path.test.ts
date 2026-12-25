import assert from "node:assert/strict";
import { test } from "node:test";
import { curvePath, forkedArrow, headingAtEnd } from "../../shared/arrow-path.ts";

test("the trunk stops short of the targets, and a branch runs from its tip to each", () => {
  const targets = [
    { x: 700, y: 60 },
    { x: 800, y: 60 },
  ];
  const fork = forkedArrow({ x: 400, y: 500 }, targets);
  assert.ok(fork);
  assert.deepEqual(fork.trunk.to, { x: 750, y: 140 });
  assert.deepEqual(
    fork.branches.map((branch) => [branch.from, branch.to]),
    targets.map((target) => [fork.trunk.to, target]),
  );
  assert.equal(headingAtEnd(fork.trunk), -90);
  assert.match(curvePath(fork.trunk), /^M 400 500 Q 750 500 750 140$/);
  // Off the trunk sideways, into the target straight up.
  assert.ok(fork.branches.every((branch) => branch.control.y === branch.from.y));
  assert.deepEqual(fork.branches.map(headingAtEnd), [-90, -90]);
});

test("a lone target gets one curve all the way, with no fork", () => {
  const fork = forkedArrow({ x: 400, y: 500 }, [{ x: 700, y: 60 }]);
  assert.ok(fork);
  assert.equal(curvePath(fork.trunk), "M 400 500 Q 700 500 700 60");
  assert.deepEqual(fork.branches, []);
});

test("no arrow without a target, or without room for it", () => {
  assert.equal(forkedArrow({ x: 400, y: 500 }, []), null);
  assert.equal(forkedArrow({ x: 400, y: 500 }, [{ x: 300, y: 60 }]), null);
  assert.equal(forkedArrow({ x: 400, y: 90 }, [{ x: 700, y: 60 }]), null);
});
