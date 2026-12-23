/**
 * Shared geometry for the raw → Play circular card fan.
 *
 * Everything here is pure: the SSR/no-WebGL fallback, the Three.js scene and
 * the unit tests all use the same layout. One card width is "1" world unit, so
 * the numbers do not depend on the viewport.
 */

export interface TransformPair {
  id: string;
  rawSrc: string;
  playSrc: string;
  rawAlt: string;
  playAlt: string;
}

/** The seven matched pairs, in conveyor order. */
export const TRANSFORM_PAIRS: TransformPair[] = [
  {
    id: "dark-01",
    rawSrc: "/landing/transform/raw-budget.webp",
    playSrc: "/landing/transform/play-dark-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Budget screen: June spending by category.",
    playAlt: "Finished Google Play screenshot: dark template with the headline “Money, made clear” over the Budget screen.",
  },
  {
    id: "editorial-01",
    rawSrc: "/landing/transform/raw-card.webp",
    playSrc: "/landing/transform/play-editorial-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Card screen: available balance and card settings.",
    playAlt: "Finished Google Play screenshot: cream editorial template with the headline “Your money, front and centre” over the Card screen.",
  },
  {
    id: "tint-01",
    rawSrc: "/landing/transform/raw-goals.webp",
    playSrc: "/landing/transform/play-tint-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Goals screen: $1,240 saved of $2,000 for a Trip to Kyoto.",
    playAlt: "Finished Google Play screenshot: green template with the headline “Every dollar, accounted for” over the Goals screen.",
  },
  {
    id: "bold-01",
    rawSrc: "/landing/transform/raw-today.webp",
    playSrc: "/landing/transform/play-bold-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar home screen: total balance and recent activity.",
    playAlt: "Finished Google Play screenshot: teal template with the headline “Spend less, save more” over the home screen.",
  },
  {
    id: "signal-01",
    rawSrc: "/landing/transform/raw-insights.webp",
    playSrc: "/landing/transform/play-signal-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Insights screen: $2,184 spent in June.",
    playAlt: "Finished Google Play screenshot: blue template with the headline “Your whole wallet, in one view.” over the Insights screen.",
  },
  {
    id: "pop-01",
    rawSrc: "/landing/transform/raw-profile.webp",
    playSrc: "/landing/transform/play-pop-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Account screen for Alex Morgan.",
    playAlt: "Finished Google Play screenshot: violet template with the headline “Every spend, sorted.” over the Account screen.",
  },
  {
    id: "bubble-01",
    rawSrc: "/landing/transform/raw-activity.webp",
    playSrc: "/landing/transform/play-bubble-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Activity screen: $486.20 spent this week.",
    playAlt: "Finished Google Play screenshot: pink template with the headline “Goals you will actually hit” over the Activity screen.",
  },
];

/** Index of the pair that sits on the beam in the settled frame. */
export const TRANSFORM_CENTRE_PAIR_INDEX = TRANSFORM_PAIRS.findIndex(
  (p) => p.id === "bold-01",
);

/** True 9:16 card shape shared by every generated raw capture and Play render. */
export const TRANSFORM_ASPECT = 540 / 960;
export const TRANSFORM_CARD_HEIGHT = 1 / TRANSFORM_ASPECT;

/** Card pitch in card widths: one card plus a small air gap. */
export const TRANSFORM_CARD_GAP = 0.075;
export const TRANSFORM_STEP = 1 + TRANSFORM_CARD_GAP;
/** Seconds one card takes to travel one pitch. */
export const TRANSFORM_DRIFT_PERIOD = 4.8;
export const TRANSFORM_DRIFT_SPEED = TRANSFORM_STEP / TRANSFORM_DRIFT_PERIOD;

/**
 * Circular fan: every card is a flat panel standing on the inside of a
 * vertical cylinder and facing its axis, with the camera on the axis in
 * front of the centre card. The centre is farthest away because the whole
 * cylinder is pushed back from the camera by TRANSFORM_RETREAT; cards toward
 * either edge come closer, grow and turn inward, matching the reference's
 * circular direction. The whole loop lives between the camera and the wall.
 */
export const TRANSFORM_FIGURES = 11;
export const TRANSFORM_RADIUS = 4.5;
export const TRANSFORM_CAMERA = 5;
/** How far the cylinder's near point sits behind the beam plane. */
export const TRANSFORM_RETREAT = 1;
/** Angle between neighbouring cards (their chord equals one card pitch). */
export const TRANSFORM_PITCH = 2 * Math.asin(TRANSFORM_STEP / (2 * TRANSFORM_RADIUS));
/** Local z of the image face, in card widths. */
export const TRANSFORM_FRONT_Z = 0.04;

/** Number of figures rendered in the SSR/no-WebGL fallback strip. */
export const TRANSFORM_FALLBACK_FIGURES = 11;

/** Wrap a loop coordinate into [-span / 2, span / 2). */
export function transformWrapU(u: number, span: number): number {
  if (span <= 0) return 0;
  return ((((u + span / 2) % span) + span) % span) - span / 2;
}

/** Pair id per figure: the pairs cycle with the beam pair at the middle. */
export function transformFigurePairIds(
  count: number,
  pairs: readonly TransformPair[] = TRANSFORM_PAIRS,
  centrePairIndex: number = TRANSFORM_CENTRE_PAIR_INDEX,
): string[] {
  const centre = (count - 1) / 2;
  return Array.from({ length: count }, (_, i) => {
    const idx =
      (((i - centre + centrePairIndex) % pairs.length) + pairs.length) %
      pairs.length;
    return pairs[idx]!.id;
  });
}

/** Weight of the beam's olive wash at a card's signed distance from the beam. */
export function transformGreenWeight(signedSteps: number): number {
  const a = Math.abs(signedSteps);
  if (a <= 0.45) return 1;
  if (a >= 1.2) return 0;
  const t = (a - 0.45) / 0.75;
  return 1 - t * t * (3 - 2 * t);
}

export interface CardPose {
  /** Card centre offset from the beam, in card widths. */
  x: number;
  /** Card centre toward the camera, in card widths (0 on the beam). */
  z: number;
  /** Turn around the vertical axis, radians (left cards positive). */
  rotateY: number;
}

/** Circular-wall pose for a card at loop offset u (in card pitches). */
export function transformCardPose(u: number): CardPose {
  const theta = u * TRANSFORM_PITCH;
  if (theta === 0) return { x: 0, z: -TRANSFORM_RETREAT, rotateY: 0 };
  return {
    x: TRANSFORM_RADIUS * Math.sin(theta),
    z: TRANSFORM_RADIUS * (1 - Math.cos(theta)) - TRANSFORM_RETREAT,
    rotateY: -theta,
  };
}

/** Perspective size multiplier for a card at its cylinder depth. */
export function transformCardScale(z: number): number {
  return TRANSFORM_CAMERA / (TRANSFORM_CAMERA - z);
}

/** Screen-x offset of a card centre, in card widths from the beam. */
export function transformProjectedX(pose: CardPose): number {
  return pose.x * transformCardScale(pose.z);
}

/**
 * Fraction of the card width where raw ends and Play begins (0 = all Play,
 * 1 = all raw). The beam is the world x = 0 plane; solve for the local x at
 * the image face under the card's yaw, so the split lands exactly on the
 * screen-centre beam.
 */
export function transformSplitFraction(
  x: number,
  rotateY: number,
  frontZ: number = TRANSFORM_FRONT_Z,
): number {
  const cos = Math.cos(rotateY);
  if (!Number.isFinite(x) || Math.abs(cos) < 0.01) {
    return x < 0 ? 1 : 0;
  }
  const localX = -(x + frontZ * Math.sin(rotateY)) / cos;
  return Math.max(0, Math.min(1, localX + 0.5));
}

/** Where the beam crosses a card, as a CSS clip percentage. */
export function transformSplitPercent(
  x: number,
  rotateY: number,
  frontZ: number = TRANSFORM_FRONT_Z,
): number {
  return transformSplitFraction(x, rotateY, frontZ) * 100;
}
