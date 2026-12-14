/**
 * SHA-256 of each template rendered from commit e721205, before P7 moved the
 * backdrop into `drawSceneBackground`. Shared by the parity script and the
 * regression test so both measure the same thing.
 *
 * Round 1 of the benchmark loop (docs/24) intentionally raised subhead sizes
 * in the five featured templates, so their entries were rebaselined to the
 * new approved renders. The other seven still assert true pre-P7 parity.
 *
 * Premium rebuild Batch 1 (docs/24) rebaselined the same five again for
 * deliberate default changes: wordmark layer behind the device, per-word
 * sticker-chip / mixed-voice emphasis defaults, solid disc (bold), progress
 * bars (signal), stronger bubble field with per-panel drift (bubble),
 * satellite crop-cards (editorial), and hero bleed. The other seven legacy
 * templates are still byte-identical to their pre-P7 renders (verified by
 * scripts/hash-probe.ts at rebaseline time) and remain untouched pins.
 */
export const P7_BASELINE: Record<string, string> = {
  "minimal-01": "4a19c27251277684f8cbadea585bf3a37633dba96105b652209a0d9b0d62a91d",
  "bold-01": "2f89e0c75813a88d6c542e34a824776b6e90a60fee67eadeb1885b88af40bf8f",
  "editorial-01": "3e38d0d0e8aa8488ed03028e0c016f6939756b4279560a54a470714b2ed2f217",
  "dark-01": "1d400ccdd7bedde9bf983faf16f4266f9323baf50a018dd7034f2bca32e33a11",
  "signal-01": "64ce04d424dee5cfb8b9509bd2478d262ecf5b155cbebb447c61f292f9680808",
  "vault-01": "ada40e9fc586667059b0e2c8c1626cbb5a7be52c76e94f0908c898cb1bc1836f",
  "paper-01": "bab9e0c36baeffc4babd3ee4ad2dec58be6adf5c01c39b6c4a5f2cbc86aa944b",
  "spread-01": "63703b29285a864fc5adcdb5d42b612f64b6b00d1b7cde8f865fcc5424948516",
  "pop-01": "10d930e5d44da6e2fcc02fd666586bbfcc482432544eeb6dce28bd0492f974e4",
  "bubble-01": "76b382105f61108b9415a089b4f45ae00453a3e08eeb3d0e08c0614ef1d65fd6",
  "grid-01": "2c53bb9c23badb2087c23d21474c466ed61c4299d58e6ff8d713ada3ebc0a601",
  "direct-01": "05f11edf9313cbd4668a95db97fc1161f1cc8ddd7395a9033983a24e6ac185e1",
};

/**
 * FNV-1a of the raw RGBA pixels of the same pre-P7 renders. Raw pixels are a
 * better fit for Vitest than PNG bytes (no `node:crypto`) and cannot drift with
 * an encoder change.
 */
export const P7_BASELINE_PIXELS: Record<string, string> = {
  "minimal-01": "ddcefe99",
  "bold-01": "2c7e3cf1",
  "editorial-01": "b48ca6e3",
  "dark-01": "ab0139a2",
  "signal-01": "4e90349b",
  "vault-01": "5bfe1c1e",
  "paper-01": "63eb0a76",
  "spread-01": "6624b250",
  "pop-01": "5de0c6aa",
  "bubble-01": "650e83fe",
  "grid-01": "75c575c5",
  "direct-01": "2561fe5d",
};

