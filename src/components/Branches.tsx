import React from 'react';
import Svg, { G, Path } from 'react-native-svg';
import { leafGreen } from '../theme';
import { useTheme } from '../ThemeContext';

const WIDTH = 260;
const HEIGHT = 124;
/** A leaf of length 1, pointing right from its stalk. */
const LEAF = 'M0 0C0.22 -0.3 0.66 -0.3 1 0C0.66 0.24 0.22 0.24 0 0Z';
const LEAF_ANGLE = 48;

type Point = [x: number, y: number];
interface Branch {
  /** A Bézier curve from the top edge to the tip. */
  curve: [Point, Point, Point, Point];
  leaves: number;
  leafLength: number;
}

const BRANCHES: Branch[] = [
  {
    curve: [
      [206, -6],
      [202, 40],
      [180, 76],
      [142, 102],
    ],
    leaves: 10,
    leafLength: 29,
  },
  {
    curve: [
      [132, -6],
      [128, 20],
      [112, 42],
      [84, 56],
    ],
    leaves: 7,
    leafLength: 23,
  },
  {
    curve: [
      [246, -6],
      [250, 22],
      [246, 48],
      [232, 72],
    ],
    leaves: 7,
    leafLength: 23,
  },
];

/** The point a fraction `t` of the way along, and the direction there. */
function along(curve: Branch['curve'], t: number) {
  const u = 1 - t;
  const [x, y] = [0, 1].map(axis => {
    const [a, b, c, d] = curve.map(point => point[axis]);
    return u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d;
  });
  const [dx, dy] = [0, 1].map(axis => {
    const [a, b, c, d] = curve.map(point => point[axis]);
    return u * u * (b - a) + 2 * u * t * (c - b) + t * t * (d - c);
  });
  return { x, y, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
}

/** Leafy branches hanging from the top edge of the parent, on the right. */
export function Branches() {
  const { isDark } = useTheme().theme;
  const color = leafGreen(isDark);
  return (
    <Svg
      width={WIDTH}
      height={HEIGHT}
      // On the whole drawing, so that overlapping leaves don't add up.
      opacity={isDark ? 0.3 : 0.24}
    >
      {BRANCHES.map(({ curve, leaves, leafLength }, i) => {
        const [start, ...rest] = curve.map(point => point.join(' '));
        return (
          <G key={i}>
            <Path
              d={`M${start}C${rest.join(' ')}`}
              stroke={color}
              strokeWidth={2}
              strokeLinecap="round"
              fill="none"
            />
            {Array.from({ length: leaves }, (_, leaf) => {
              const t = (leaf + 0.6) / (leaves - 0.4);
              const { x, y, angle } = along(curve, t);
              const isTip = leaf === leaves - 1;
              const side = leaf % 2 === 0 ? 1 : -1;
              const turn = isTip ? 0 : side * LEAF_ANGLE;
              const length = leafLength * (1 - 0.35 * t);
              return (
                <Path
                  key={leaf}
                  d={LEAF}
                  fill={color}
                  transform={`translate(${x} ${y}) rotate(${
                    angle + turn
                  }) scale(${length})`}
                />
              );
            })}
          </G>
        );
      })}
    </Svg>
  );
}
