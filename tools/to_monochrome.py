#!/usr/bin/env python3
"""Draws the dark blue tile backs of a map in black on white, in place.

Terrain tiles, cubes, tokens and the teal tile backs keep their colors.
OpenCV hue is half the degrees.

Usage: to_monochrome.py <map.png>...
"""

import sys
from pathlib import Path

import cv2
import numpy as np


# Waves and spikes are too much like the art of a terrain tile to tell apart by color, so the
# maps that have them are named here.
# These have nothing but blue backs: the whole map is drawn.
ALL_BLUE = {"rise-from-exile", "rise-from-exile-3p", "rise-from-exile-6p", "rise-from-exile-short"}
# These have teal backs as well.
BLUE_AND_TEAL = {"mystical_foreland"}


# The underground tile has teeth all over it. Their shapes are remembered here, as corners of
# polygons in thousandths of the width of the tile, from its center. The tile is found by these
# shapes, at any size and turned any way.
OUTLINE = [
    (-167, -473), (-330, -386), (-330, -191), (-500, -93), (-500, 97), (-331, 193), (-329, 388),
    (-163, 473), (5, 386), (175, 473), (333, 387), (333, 195), (500, 95), (500, -92), (333, -191),
    (333, -381), (169, -471), (-2, -383),
]
TEETH = [
    [
        (45, 239), (7, 381), (100, 437), (127, 445), (131, 453), (164, 471), (175, 471),
        (181, 459), (148, 388), (142, 388), (132, 427), (113, 425), (102, 368), (52, 244),
    ],
    [
        (302, 172), (296, 174), (266, 255), (238, 385), (220, 442), (324, 382), (324, 223),
    ],
    [
        (-356, 138), (-364, 164), (-342, 176), (-350, 140),
    ],
    [
        (-260, 85), (-300, 238), (-318, 242), (-325, 235), (-325, 379), (-221, 444), (-163, 472),
        (-52, 410), (-45, 399), (-90, 337), (-107, 297), (-113, 299), (-155, 386), (-163, 393),
        (-180, 392), (-191, 330), (-215, 260), (-254, 85),
    ],
    [
        (351, -169), (375, -51), (383, -44), (411, -135),
    ],
    [
        (41, -397), (39, -390), (49, -377), (74, -312), (95, -235), (101, -235), (150, -362),
        (169, -385), (184, -422), (201, -422), (216, -379), (225, -320), (262, -205), (272, -150),
        (279, -146), (325, -239), (324, -379), (170, -470),
    ],
    [
        (-1, -376), (-164, -470), (-322, -382), (-326, -186), (-337, -176), (-328, -147),
        (-323, -147), (-308, -210), (-273, -307), (-249, -348), (-231, -410), (-215, -410),
        (-193, -376), (-146, -258), (-133, -198), (-127, -198), (-118, -239), (-107, -324),
        (-79, -385), (-61, -388), (-29, -303), (-22, -309),
    ],
]
# Where its numeral is: half the width and half the height of the box.
NUMERAL = (330, 100)


# Maps whose round portrait keeps its golden ring instead of a ragged black and white one.
PORTRAITS = {"castle_sicilian_dragon", "castle_two_knights_defense"}


def square(size):
    return np.ones((size, size), np.uint8)


def dilate(mask, size):
    return cv2.dilate(mask.astype(np.uint8), square(size)) > 0


def components(mask):
    """Label image and statistics of the connected parts of a mask; label 0 is the rest."""
    n, labels, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), connectivity=8)
    return n, labels, stats


def pick(labels, keep):
    keep[0] = False
    return keep[labels]


def share(labels, n, mask):
    """How much of each labelled part lies in the mask."""
    total = np.maximum(np.bincount(labels.ravel(), minlength=n), 1)
    return np.bincount(labels.ravel(), weights=mask.ravel(), minlength=n) / total


def filled(mask, smallest):
    """The patches of a mask of at least a size, each grown to its convex hull."""
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    hulls = np.zeros(mask.shape, np.uint8)
    for contour in contours:
        if cv2.contourArea(contour) >= smallest:
            cv2.drawContours(hulls, [cv2.convexHull(contour)], 0, 1, cv2.FILLED)
    return hulls


def underground_shapes(shape, pose):
    """The tile, its teeth and the box of its numeral, drawn at a place: x, y, angle and width."""
    x, y, angle, width = pose
    turn = np.array([[np.cos(angle), -np.sin(angle)], [np.sin(angle), np.cos(angle)]])

    def draw(polygons):
        mask = np.zeros(shape, np.uint8)
        moved = [np.float32(p) @ turn.T * (width / 1000) + (x, y) for p in polygons]
        # Coordinates in sixteenths of a pixel.
        cv2.fillPoly(mask, [np.round(p * 16).astype(np.int32) for p in moved], 1, cv2.LINE_8, 4)
        return mask > 0

    across, down = NUMERAL
    box = [(-across, -down), (across, -down), (across, down), (-across, down)]
    return draw([OUTLINE]), draw(TEETH), draw([box])


def fit_underground(warm, navy, contour):
    """Lay the remembered teeth on a patch of the map; how well they fit, and where."""
    left, top, across, down = cv2.boundingRect(contour)
    margin = max(across, down) // 4
    left, top = max(left - margin, 0), max(top - margin, 0)
    window = (slice(top, top + down + 2 * margin), slice(left, left + across + 2 * margin))
    warm, navy = warm[window], navy[window]

    def score(pose):
        tile, teeth, box = underground_shapes(warm.shape, pose)
        # Only what is gold or blue counts: a token or a star says nothing about the teeth.
        known = tile & ~box & (warm | navy)
        either = ((teeth | warm) & known).sum()
        return (teeth & warm & known).sum() / either if either else 0

    # A first guess from the middle and the size of the patch, then turn it all the way round.
    moments = cv2.moments(contour)
    remembered = cv2.moments(np.int32(OUTLINE))
    width = 1000 * np.sqrt(moments["m00"] / remembered["m00"])
    guess = [moments["m10"] / moments["m00"] - left, moments["m01"] / moments["m00"] - top, 0, width]
    pose = max(([*guess[:2], angle, width] for angle in np.radians(range(0, 360, 4))), key=score)

    # Then move, turn and resize in ever smaller steps while the fit gets better.
    best = score(pose)
    steps = [width / 40, width / 40, np.radians(2), width / 40]
    for _ in range(5):
        better = True
        while better:
            better = False
            for i, step in enumerate(steps):
                for move in (step, -step):
                    tried = list(pose)
                    tried[i] += move
                    if (result := score(tried)) > best:
                        pose, best, better = tried, result, True
        steps = [step / 2 for step in steps]
    return best, (pose[0] + left, pose[1] + top, pose[2], pose[3])


def underground_tiles(h, s, v, solid):
    """Where the blue underground tiles lie."""
    warm = solid & ((h <= 45) | (h >= 175)) & (s >= 50)
    navy = solid & (h >= 105) & (h <= 140) & (s >= 70) & (v <= 175)
    # The light outlines of the tiles part each one from its neighbors.
    outlines = dilate((s < 70) & (v > 110), 3)
    n, labels, stats = components(solid & ~outlines)
    area = stats[:, cv2.CC_STAT_AREA]
    likely = (area >= 3000) & (share(labels, n, navy) > 0.4) & (share(labels, n, warm) > 0.12)
    likely[0] = False

    found = []
    for i in np.flatnonzero(likely):
        contours, _ = cv2.findContours((labels == i).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        fit, pose = fit_underground(warm, navy, max(contours, key=cv2.contourArea))
        if fit > 0.75:
            found.append(pose)
    return found


def draw_underground(img, h, s, v, pose):
    """Black teeth, numeral and outline on white. A token lying on the tile stays."""
    tile, teeth, box = underground_shapes(h.shape, pose)
    width = pose[3]

    # The numeral is read from the map: it is the gold in the middle.
    warm = (((h <= 45) | (h >= 175)) & (s >= 25) & (v >= 110)).astype(np.uint8) * 255
    warm = cv2.resize(warm, None, fx=3, fy=3, interpolation=cv2.INTER_LINEAR)
    warm = cv2.resize(np.where(warm >= 128, 0, 255).astype(np.uint8), h.shape[::-1], interpolation=cv2.INTER_AREA)
    ink = np.where(box & ~dilate(teeth, 3), warm, 255).astype(np.uint8)

    smooth = underground_shapes((h.shape[0] * 3, h.shape[1] * 3), (pose[0] * 3, pose[1] * 3, pose[2], width * 3))[1]
    smooth = cv2.resize(np.where(smooth, 0, 255).astype(np.uint8), h.shape[::-1], interpolation=cv2.INTER_AREA)
    ink = np.minimum(ink, smooth)

    outline, _ = cv2.findContours(tile.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cv2.drawContours(ink, outline, -1, 0, max(2, round(width / 60)), cv2.LINE_AA)

    # A token is a large patch that is neither gold nor blue.
    other = tile & ~((h <= 45) | (h >= 175)) & ~((h >= 105) & (h <= 150))
    token = cv2.morphologyEx(other.astype(np.uint8), cv2.MORPH_OPEN, square(max(5, int(width / 20))))
    paint = dilate(tile, 3) & ~dilate(filled(token, 0) | hex_tokens(h, s, v), 3)
    img[..., :3][paint] = np.dstack([ink] * 3)[paint]


def tile_backs(h, s, v, solid):
    # The dark blue of a tile back.
    navy = solid & (h >= 105) & (h <= 140) & (s >= 70) & (v >= 3) & (v <= 175)
    opened = cv2.morphologyEx(navy.astype(np.uint8), cv2.MORPH_OPEN, square(3))

    # Keep large and dark areas only: blue shadows in the art of a colored tile are small or light.
    n, labels, stats = components(opened)
    brightness = np.bincount(labels.ravel(), weights=v.ravel(), minlength=n) / np.maximum(
        stats[:, cv2.CC_STAT_AREA], 1
    )
    back = pick(labels, (stats[:, cv2.CC_STAT_AREA] >= 1500) & (brightness < 110))

    # The black corners of a tile.
    dark = solid & (v < 45) & (h >= 100) & (h <= 150) & dilate(back, 9) & ~back
    n, labels, stats = components(dark)
    back |= pick(labels, stats[:, cv2.CC_STAT_AREA] < 3000)
    return navy, back


def hex_tokens(h, s, v):
    """Hexes that lie on a back as tokens: pale blue whirlpools and green fields."""
    pale_blue = (h >= 90) & (h <= 112) & (s >= 30) & (v >= 140)
    green = (h >= 30) & (h <= 55) & (s >= 60) & (v >= 50)
    token = cv2.morphologyEx((pale_blue | green).astype(np.uint8), cv2.MORPH_OPEN, square(5))
    return filled(token, 500)


def figures(h, s, v, solid, portraits):
    """What stays in color although it is near the blue: round portraits and the purple figure."""
    kept = np.zeros(h.shape, np.uint8)

    # A portrait has a golden ring, as wide as it is high and empty in the middle.
    gold = (solid & (h >= 10) & (h <= 35) & (s >= 50) & (v >= 90)).astype(np.uint8)
    contours, _ = cv2.findContours(gold, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    for contour in contours if portraits else []:
        x, y, width, height = cv2.boundingRect(contour)
        radius = cv2.minEnclosingCircle(contour)[1]
        # A circle fills more of the circle around it than the hex rim of a terrain tile does.
        round_outside = cv2.contourArea(contour) > 0.9 * np.pi * radius**2
        if width >= 40 and abs(width - height) <= width // 10 and round_outside:
            if gold[y : y + height, x : x + width].mean() < 0.35:
                cv2.drawContours(kept, [contour], 0, 1, cv2.FILLED)

    # The figure is a brighter purple than any back.
    purple = (solid & (h >= 122) & (h <= 150) & (s >= 80) & (v >= 150)).astype(np.uint8)
    purple = cv2.morphologyEx(purple, cv2.MORPH_CLOSE, square(9))
    # Stars are purple too, but small.
    n, labels, stats = components(purple)
    figure = pick(labels, stats[:, cv2.CC_STAT_AREA] >= 2000)

    # With its shaded creases, but not the back inside the purple hex it stands on: that is darker.
    n, labels, stats = components(~figure)
    creases = pick(labels, stats[:, cv2.CC_STAT_AREA] < 150) & figure.any()
    back = (h >= 105) & (h <= 128) & (v < 120)
    kept[(figure | creases) & ~back] = 1
    return kept > 0


def blue_side_and_tokens(h, s, v, solid, back):
    """For a map with teal backs, which stay: what is nearer to blue than to teal, and what to keep."""
    teal = solid & (h >= 60) & (h <= 100) & (s >= 60)
    teal = cv2.morphologyEx(teal.astype(np.uint8), cv2.MORPH_OPEN, square(5)) > 0

    def distance(mask):
        return cv2.distanceTransform(1 - mask.astype(np.uint8), cv2.DIST_L2, 5)

    # Closed, the blue also covers the waves and spikes drawn on it.
    closed = cv2.morphologyEx(back.astype(np.uint8), cv2.MORPH_CLOSE, square(61)) > 0
    blue = solid & (distance(closed & ~dilate(teal, 9)) < distance(teal))

    border = ((h < 5) | (h > 172)) & (s > 150) & (v > 150)
    return blue & ~border, teal | dilate(hex_tokens(h, s, v), 3)


def convert(path):
    img = cv2.imread(path, cv2.IMREAD_UNCHANGED)
    if img is None:
        sys.exit(f"{path}: cannot read the picture")
    bgr, alpha = img[..., :3], img[..., 3]
    h, s, v = cv2.split(cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV).astype(int))
    solid = alpha > 8

    navy, back = tile_backs(h, s, v, solid)
    underground = underground_tiles(h, s, v, solid)
    tiles = [underground_shapes(h.shape, pose)[0] for pose in underground]
    for tile in tiles:
        back &= ~tile
    gold = solid & (h >= 12) & (h <= 35) & (s >= 50) & (v >= 90)
    near = dilate(back, 15)

    # Numerals and stars lie on a back: take gold and tiny things in, leave cubes and tokens alone.
    n, labels, stats = components(near & solid & ~back)
    area = stats[:, cv2.CC_STAT_AREA]
    # A numeral is compact; the golden rim around a terrain tile is long.
    long_side = np.maximum(stats[:, cv2.CC_STAT_WIDTH], stats[:, cv2.CC_STAT_HEIGHT])
    mask = back | pick(labels, (area < 120) | ((share(labels, n, gold) > 0.3) & (long_side < 250)))

    # A numeral under a cube touches it: judge its gold alone.
    n, labels, stats = components(gold & ~mask)
    ring = dilate(labels > 0, 7) & ~(labels > 0)
    spread = cv2.dilate(labels.astype(np.float32), square(7)).astype(int) * ring
    mask |= pick(labels, (stats[:, cv2.CC_STAT_AREA] < 2000) & (share(spread, n, back) > 0.5))

    # The blue caught between the strokes of a numeral.
    n, labels, stats = components(navy & ~mask)
    ring = dilate(labels > 0, 5) & ~(labels > 0)
    spread = cv2.dilate(labels.astype(np.float32), square(5)).astype(int) * ring
    mask |= pick(labels, (stats[:, cv2.CC_STAT_AREA] < 600) & (share(spread, n, gold | mask) > 0.6))

    name = Path(path).stem
    if name in ALL_BLUE:
        mask |= solid
    elif name in BLUE_AND_TEAL:
        blue, keep = blue_side_and_tokens(h, s, v, solid, back)
        mask = (mask | blue) & ~keep

    # What the drawing closes in: the middle of thick numerals and outlines, and the glow of stars.
    n, labels, stats = components(solid & ~mask)
    ring = dilate(labels > 0, 3) & ~(labels > 0)
    spread = cv2.dilate(labels.astype(np.float32), square(3)).astype(int) * ring
    closed_in = share(spread, n, mask) > 0.9
    area = stats[:, cv2.CC_STAT_AREA]
    thick = np.zeros(n)
    np.maximum.at(thick, labels.ravel(), cv2.distanceTransform((labels > 0).astype(np.uint8), cv2.DIST_L2, 3).ravel())
    gilded = (share(labels, n, (h >= 10) & (h <= 40)) > 0.8) & (area < 8000)
    white = (share(labels, n, s < 60) > 0.8) & (thick <= 4)
    glow = (share(labels, n, (h >= 100) & (h <= 160)) > 0.7) & (area < 1500)
    mask |= pick(labels, closed_in & ((area < 150) | gilded | white | glow))

    # The middle of a wide outline is farther from the blue than the drawing reaches.
    white = solid & (s < 60) & (v > 150)
    thin = white & (cv2.morphologyEx(white.astype(np.uint8), cv2.MORPH_OPEN, square(9)) == 0)
    mask |= thin & dilate(mask, 9)

    mask = dilate(mask, 3)
    if name in BLUE_AND_TEAL:
        mask &= ~keep
    mask &= ~figures(h, s, v, solid, name in PORTRAITS)

    # White paper; what is light on a back is black ink. One decision per pixel, so no colored fringes.
    # Threshold at three times the size and scale back, so small numerals keep their shape.
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    big = cv2.resize(gray, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)
    big = np.where(big >= 110, 0, 255).astype(np.uint8)
    ink = cv2.resize(big, gray.shape[::-1], interpolation=cv2.INTER_AREA)

    # The thin light outlines of the tiles would print faint: draw them wider.
    n, labels, stats = components((ink < 128) & mask & (s < 60))
    long_side = np.maximum(stats[:, cv2.CC_STAT_WIDTH], stats[:, cv2.CC_STAT_HEIGHT])
    ink[dilate(pick(labels, long_side >= 60), 3) & mask] = 0

    for tile in tiles:
        mask &= ~tile
    img[..., :3][mask] = np.dstack([ink] * 3)[mask]
    for pose in underground:
        draw_underground(img, h, s, v, pose)
    cv2.imwrite(path, img)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    for name in sys.argv[1:]:
        convert(name)
