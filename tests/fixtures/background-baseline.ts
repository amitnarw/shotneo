/**
 * SHA-256 of each template rendered from commit e721205, before P7 moved the
 * backdrop into `drawSceneBackground`. Shared by the parity script and the
 * regression test so both measure the same thing.
 *
 * Round 1 of the benchmark loop (docs/24) intentionally raised subhead sizes
 * in the five featured templates, so their entries were rebaselined to the
 * new approved renders. The other seven still assert true pre-P7 parity.
 */
export const P7_BASELINE: Record<string, string> = {
  "minimal-01": "4c3dbed5347fb8d55df7815069de53a55e27c452d32096f7313053b8aa0c5434",
  "bold-01": "d780c6c03fe2073b5d43f361150ebdcb210b30de748c83c9d5cfd627345fbbcc",
  "editorial-01": "2a8b24f01bc0cbd1f93d00cd0c97fb7f02e7ab66d4038dc5459087ae2edfb780",
  "dark-01": "1d400ccdd7bedde9bf983faf16f4266f9323baf50a018dd7034f2bca32e33a11",
  "signal-01": "4e722dcecc39ea7c78553df869f9bca638bf73b0107f8dac9cbed1012cb8e311",
  "vault-01": "ada40e9fc586667059b0e2c8c1626cbb5a7be52c76e94f0908c898cb1bc1836f",
  "paper-01": "bab9e0c36baeffc4babd3ee4ad2dec58be6adf5c01c39b6c4a5f2cbc86aa944b",
  "spread-01": "63703b29285a864fc5adcdb5d42b612f64b6b00d1b7cde8f865fcc5424948516",
  "pop-01": "10d930e5d44da6e2fcc02fd666586bbfcc482432544eeb6dce28bd0492f974e4",
  "bubble-01": "3c65f465af7b4fdcbcf4079b56a75dc2ffc15dadca7565308f7755a0b19e4796",
  "grid-01": "2c53bb9c23badb2087c23d21474c466ed61c4299d58e6ff8d713ada3ebc0a601",
  "direct-01": "05f11edf9313cbd4668a95db97fc1161f1cc8ddd7395a9033983a24e6ac185e1",
};

/**
 * FNV-1a of the raw RGBA pixels of the same pre-P7 renders. Raw pixels are a
 * better fit for Vitest than PNG bytes (no `node:crypto`) and cannot drift with
 * an encoder change.
 */
export const P7_BASELINE_PIXELS: Record<string, string> = {
  "minimal-01": "cf422076",
  "bold-01": "b97639ea",
  "editorial-01": "4cae2fd1",
  "dark-01": "ab0139a2",
  "signal-01": "533bc217",
  "vault-01": "5bfe1c1e",
  "paper-01": "63eb0a76",
  "spread-01": "6624b250",
  "pop-01": "5de0c6aa",
  "bubble-01": "81f4214b",
  "grid-01": "75c575c5",
  "direct-01": "2561fe5d",
};

