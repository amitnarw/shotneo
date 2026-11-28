/**
 * Every threshold the analyzer uses, in one object.
 *
 * They were chosen against the fixture set in `tests/fixtures/screens/`, which is
 * deliberately synthetic: clear rows, clear bars, clear keyboards. Real screenshots
 * are messier, so these are a starting point to tune, not physical constants.
 */
export const THRESHOLDS = {
  /** A gradient above this counts as an edge when computing density. */
  edgeLevel: 0.09,
  /** Fraction of sampled pixels that must be edges for "busy". */
  busyEdgeDensity: 0.18,
  /** textHeavy, per spec. */
  textHeavyEdgeDensity: 0.5,
  /** Palette: near-white and near-black are chrome, not brand. */
  whiteLuma: 0.94,
  blackLuma: 0.06,
  /** A near-extreme colour is kept only above this share of pixels. */
  extremeShare: 0.4,
  paletteSampleWidth: 64,
  paletteK: 5,
  paletteIterations: 8,
  /** CIE76 distance under which two clusters are the same colour. */
  paletteMergeDeltaE: 8,
  isDarkLuma: 0.4,
  /** dHash: below this Hamming distance two screens are the same screen. */
  duplicateDistance: 6,
  /** Empty state: centre uniformity. */
  emptyEdgeDensity: 0.045,
  emptyColourVariance: 0.03,
  /** Whole-image edge density under which the screen is genuinely empty. */
  emptyOverallEdgeDensity: 0.028,
  /** Error: share of saturated red pixels. */
  errorRedShare: 0.08,
  /** Keyboard: rows of the bottom region with this much edge energy. */
  keyboardRows: 3,
  keyboardBandEnergy: 0.02,
  /** Login/splash: at most this many colour clusters. */
  splashClusters: 2,
  splashEdgeDensity: 0.06,
  /** Ranking weights, `docs/06-analyzer.md §6`. */
  weightUniqueness: 0.3,
  weightRichness: 0.25,
  weightHero: 0.2,
  weightFlow: 0.15,
  weightArtifacts: 0.25,
  weightTextHeavy: 0.1,
  /** Kind classification: below this confidence the screen is "unknown". */
  kindConfidence: 0.35,
} as const;
