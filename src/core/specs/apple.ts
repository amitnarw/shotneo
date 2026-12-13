import type { SizeSpec, StoreRules } from "./types";

/**
 * Apple App Store screenshot sizes.
 *
 * Verified against App Store Connect Help, December 2026.
 * Re-verify before launch: https://developer.apple.com/help/app-store-connect/
 *
 * Notes:
 * - Upload the largest accepted resolution; App Store Connect downscales.
 * - PNGs with an alpha channel are rejected.
 * - The currently listed required class is "Dynamic Island (medium)".
 * - iPhone Duo sizes are required from April 2027 for apps built with the
 *   iOS 27.1 SDK or later.
 */

const lastVerified = "2026-12-13";

function spec(
  id: string,
  group: string,
  deviceClass: string,
  label: string,
  width: number,
  height: number,
  note?: string,
): SizeSpec {
  return { id, store: "apple", group, deviceClass, label, width, height, ...(note ? { note } : {}) };
}

export const APPLE_SIZES: SizeSpec[] = [
  // Dynamic Island — medium (currently the required class)
  spec("apple.iphone.di-medium.1179", "apple.iphone.di-medium", "iPhone Dynamic Island (medium)", "iPhone 6.1\" / 6.3\"", 1179, 2556, "Primary required class"),
  spec("apple.iphone.di-medium.1206", "apple.iphone.di-medium", "iPhone Dynamic Island (medium)", "iPhone 6.3\" (alt)", 1206, 2622),

  // Dynamic Island — large (largest accepted)
  spec("apple.iphone.di-large.1320", "apple.iphone.di-large", "iPhone Dynamic Island (large)", "iPhone 6.9\"", 1320, 2868, "Largest accepted; downscaled by App Store Connect"),
  spec("apple.iphone.di-large.1290", "apple.iphone.di-large", "iPhone Dynamic Island (large)", "iPhone 6.7\"", 1290, 2796),
  spec("apple.iphone.di-large.1260", "apple.iphone.di-large", "iPhone Dynamic Island (large)", "iPhone 6.5\"", 1260, 2736),

  // Face ID — large (legacy)
  spec("apple.iphone.faceid.1284", "apple.iphone.faceid-large", "iPhone Face ID (large)", "iPhone 6.7\" legacy", 1284, 2778),
  spec("apple.iphone.faceid.1242", "apple.iphone.faceid-large", "iPhone Face ID (large)", "iPhone 6.5\" legacy", 1242, 2688),

  // Face ID — medium
  spec("apple.iphone.faceid-med.1170", "apple.iphone.faceid-medium", "iPhone Face ID (medium)", "iPhone 6.1\" (Face ID)", 1170, 2532),
  spec("apple.iphone.faceid-med.1125", "apple.iphone.faceid-medium", "iPhone Face ID (medium)", "iPhone 5.8\"", 1125, 2436),
  spec("apple.iphone.faceid-med.1080", "apple.iphone.faceid-medium", "iPhone Face ID (medium)", "iPhone 6.1\" (compact)", 1080, 2340),

  // Home button — large (legacy)
  spec("apple.iphone.home.1242", "apple.iphone.homebutton-large", "iPhone Home button (large)", "iPhone 8 Plus", 1242, 2208),

  // Home button — medium (legacy)
  spec("apple.iphone.home-med.750", "apple.iphone.homebutton-medium", "iPhone Home button (medium)", "iPhone SE / 8", 750, 1334),

  // Landscape variants (accepted sizes with width/height swapped)
  spec("apple.iphone.di-medium.land1179", "apple.iphone.di-medium-landscape", "iPhone Dynamic Island (medium) landscape", "iPhone 6.1\" / 6.3\" landscape", 2556, 1179),
  spec("apple.iphone.di-medium.land1206", "apple.iphone.di-medium-landscape", "iPhone Dynamic Island (medium) landscape", "iPhone 6.3\" landscape", 2622, 1206),
  spec("apple.iphone.di-large.land1260", "apple.iphone.di-large-landscape", "iPhone Dynamic Island (large) landscape", "iPhone 6.5\" landscape", 2736, 1260),
  spec("apple.iphone.di-large.land1290", "apple.iphone.di-large-landscape", "iPhone Dynamic Island (large) landscape", "iPhone 6.7\" landscape", 2796, 1290),
  spec("apple.iphone.di-large.land1320", "apple.iphone.di-large-landscape", "iPhone Dynamic Island (large) landscape", "iPhone 6.9\" landscape", 2868, 1320),
  spec("apple.iphone.faceid.land1284", "apple.iphone.faceid-large-landscape", "iPhone Face ID (large) landscape", "iPhone 6.7\" landscape", 2778, 1284),
  spec("apple.iphone.faceid.land1242", "apple.iphone.faceid-large-landscape", "iPhone Face ID (large) landscape", "iPhone 6.5\" landscape", 2688, 1242),
  spec("apple.iphone.faceid-med.land1170", "apple.iphone.faceid-medium-landscape", "iPhone Face ID (medium) landscape", "iPhone 6.1\" landscape", 2532, 1170),
  spec("apple.iphone.home.land1242", "apple.iphone.homebutton-large-landscape", "iPhone Home button (large) landscape", "iPhone 8 Plus landscape", 2208, 1242),

  // iPad 13"
  spec("apple.ipad.13.2064", "apple.ipad.13", "iPad 13\"", "iPad Pro 13\"", 2064, 2752),
  spec("apple.ipad.13.2048", "apple.ipad.13", "iPad 13\"", "iPad Pro 12.9\"", 2048, 2732),

  // iPad 11"
  spec("apple.ipad.11.1488", "apple.ipad.11", "iPad 11\"", "iPad Pro 11\"", 1488, 2266),
  spec("apple.ipad.11.1512", "apple.ipad.11", "iPad 11\"", "iPad Air 11\"", 1512, 2316),
  spec("apple.ipad.11.1668a", "apple.ipad.11", "iPad 11\"", "iPad Pro 11\" (2nd)", 1668, 2420),
  spec("apple.ipad.11.1668b", "apple.ipad.11", "iPad 11\"", "iPad Pro 11\" (3rd)", 1668, 2388),
  spec("apple.ipad.11.1640", "apple.ipad.11", "iPad 11\"", "iPad 10.9\"", 1640, 2360),

  // iPad 10.5"
  spec("apple.ipad.10.1668", "apple.ipad.10", "iPad 10.5\"", "iPad 10.5\"", 1668, 2224),

  // iPad landscape variants
  spec("apple.ipad.13.land2064", "apple.ipad.13-landscape", "iPad 13\" landscape", "iPad Pro 13\" landscape", 2752, 2064),
  spec("apple.ipad.13.land2048", "apple.ipad.13-landscape", "iPad 13\" landscape", "iPad Pro 12.9\" landscape", 2732, 2048),

  // iPhone Duo (foldable) — required from April 2027 for iOS 27.1 SDK+ builds
  spec("apple.iphone.duo.outer", "apple.iphone.duo", "iPhone Duo (outer)", "Duo cover screen", 1398, 2034, "Required from April 2027"),
  spec("apple.iphone.duo.inner", "apple.iphone.duo", "iPhone Duo (inner)", "Duo inner screen", 2007, 2853, "Required from April 2027"),
  spec("apple.iphone.duo.outer.land", "apple.iphone.duo-landscape", "iPhone Duo (outer) landscape", "Duo cover landscape", 2034, 1398, "Required from April 2027"),
  spec("apple.iphone.duo.inner.land", "apple.iphone.duo-landscape", "iPhone Duo (inner) landscape", "Duo inner landscape", 2853, 2007, "Required from April 2027"),
];

export const APPLE_RULES: StoreRules = {
  store: "apple",
  minCount: 1,
  maxCount: 10,
  allowAlpha: false,
  exactSizes: true,
  requiredGroups: ["apple.iphone.di-medium"],
  lastVerified,
};
