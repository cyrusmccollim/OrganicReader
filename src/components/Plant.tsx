import React from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { ACCENT_COLORS, accentShade, leafGreen } from '../theme';
import { useTheme } from '../ThemeContext';

/** A plant opens its flower at this age, and a bigger one every time it recurs. */
const DAYS_TO_FLOWER = 7;

/** Drawn in units that are slightly smaller on screen. */
const SCALE = 0.92;
const DRAWING_WIDTH = 60;
const CENTER = DRAWING_WIDTH / 2;
export const PLANT_WIDTH = DRAWING_WIDTH * SCALE;
const LEAF = 'M0 0C4 -7 12 -7 16 0C12 4 4 4 0 0Z';

const COLOR_IDS = ['rose', 'amber', 'lavender', 'dusk'] as const;
const colorOf = (id: string) => ACCENT_COLORS.find(color => color.id === id)!;

function stemHeight(age: number, seed: number): number {
  return age < DAYS_TO_FLOWER ? 6 + age * 11 : 78 + ((seed * 7) % 5) * 6;
}

/** Room above the stem for its leaves, bud or flower. */
const headroom = (age: number) => (age < DAYS_TO_FLOWER ? 14 : 28);

export function plantHeight(age: number, seed: number): number {
  return (stemHeight(age, seed) + headroom(age)) * SCALE;
}

interface Props {
  /** In days, from 1. */
  age: number;
  /** Any whole number. Picks the kind of flower, its colour and its posture. */
  seed: number;
}

/** Stands on the bottom edge. */
export function Plant({ age, seed }: Props) {
  const { isDark } = useTheme().theme;
  const green = leafGreen(isDark);
  const colorId = COLOR_IDS[seed % COLOR_IDS.length];
  const petals = accentShade(colorOf(colorId), isDark);
  const center = accentShade(
    colorOf(colorId === 'amber' ? 'dusk' : 'amber'),
    isDark,
  );

  const top = headroom(age);
  const height = stemHeight(age, seed) + top;
  const lean = ((seed % 3) - 1) * 5;
  const tip = { x: CENTER + lean, y: top };
  const bend = { x: CENTER - lean, y: (height + top) / 2 };

  /** The point a fraction `t` of the way up the stem. */
  const along = (t: number) => ({
    x: (1 - t) ** 2 * CENTER + 2 * t * (1 - t) * bend.x + t ** 2 * tip.x,
    y: (1 - t) ** 2 * height + 2 * t * (1 - t) * bend.y + t ** 2 * tip.y,
  });

  const flowers = age >= DAYS_TO_FLOWER;
  const leafCount = Math.min(age - 1, 4);

  return (
    <Svg
      width={PLANT_WIDTH}
      height={height * SCALE}
      viewBox={`0 0 ${DRAWING_WIDTH} ${height}`}
    >
      <Path
        d={`M${CENTER} ${height}Q${bend.x} ${bend.y} ${tip.x} ${tip.y}`}
        stroke={green}
        strokeWidth={2.5}
        strokeLinecap="round"
        fill="none"
      />
      {Array.from({ length: leafCount }, (_, i) => {
        const { x, y } = along(0.2 + (0.55 * i) / Math.max(1, leafCount - 1));
        const side = (i + seed) % 2 === 0 ? 1 : -1;
        return (
          <Path
            key={i}
            d={LEAF}
            fill={green}
            transform={`translate(${x} ${y}) scale(${side} 1) rotate(-32)`}
          />
        );
      })}

      <G transform={`translate(${tip.x} ${tip.y})`}>
        {!flowers && (
          <>
            <Path d={LEAF} fill={green} transform="scale(0.8) rotate(-38)" />
            <Path
              d={LEAF}
              fill={green}
              transform="scale(-0.8 0.8) rotate(-38)"
            />
            {age >= DAYS_TO_FLOWER - 2 && (
              <Ellipse cy={-5} rx={4.5} ry={7} fill={petals} />
            )}
          </>
        )}
        {flowers && (
          <G scale={age % DAYS_TO_FLOWER === 0 ? 1.75 : 1.25}>
            <Flower kind={seed % 3} petals={petals} center={center} />
          </G>
        )}
      </G>
    </Svg>
  );
}

function Flower({
  kind,
  petals,
  center,
}: {
  kind: number;
  petals: string;
  center: string;
}) {
  if (kind === 0) {
    return (
      <>
        <Path
          d="M-10 -11Q-5 -8 0 -15Q5 -8 10 -11Q12 5 0 5Q-12 5 -10 -11Z"
          fill={petals}
        />
        <Path d="M-4 -9Q0 -17 4 -9Q5 1 0 4Q-5 1 -4 -9Z" fill={center} />
      </>
    );
  }
  const count = kind === 1 ? 5 : 10;
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <Ellipse
          key={i}
          cy={-8.5}
          rx={kind === 1 ? 5.5 : 2.4}
          ry={kind === 1 ? 6 : 6.5}
          fill={petals}
          transform={`rotate(${(360 / count) * i})`}
        />
      ))}
      <Circle r={kind === 1 ? 4 : 4.5} fill={center} />
    </>
  );
}
