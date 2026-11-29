/**
 * SHA-256 of each template rendered from commit e721205, before P7 moved the
 * backdrop into `drawSceneBackground`. Shared by the parity script and the
 * regression test so both measure the same thing.
 */
export const P7_BASELINE: Record<string, string> = {
  "minimal-01": "e0bf6216fc9879370dd13f70227a8c53cd82f2b5a032b28e5aa092a094458193",
  "bold-01": "dccf3396ff78909519f2443d821bcb3e7685cec33a324f7ecf56adf4f750fb8b",
  "editorial-01": "1b55ebf0ecea9546ed397b72c96927acb01690d794813e95360780d273ed9121",
  "dark-01": "1d400ccdd7bedde9bf983faf16f4266f9323baf50a018dd7034f2bca32e33a11",
  "signal-01": "759fc748dcb479e62f33b8f5a8ba57c1290c053f888e6eba248d7d6c79e15e62",
  "vault-01": "ada40e9fc586667059b0e2c8c1626cbb5a7be52c76e94f0908c898cb1bc1836f",
  "paper-01": "bab9e0c36baeffc4babd3ee4ad2dec58be6adf5c01c39b6c4a5f2cbc86aa944b",
  "spread-01": "63703b29285a864fc5adcdb5d42b612f64b6b00d1b7cde8f865fcc5424948516",
  "pop-01": "10d930e5d44da6e2fcc02fd666586bbfcc482432544eeb6dce28bd0492f974e4",
  "bubble-01": "08cbdb70e4e6ea23196c889f5c029f8105bb76569f48c969759690cb84b1a588",
  "grid-01": "2c53bb9c23badb2087c23d21474c466ed61c4299d58e6ff8d713ada3ebc0a601",
  "direct-01": "05f11edf9313cbd4668a95db97fc1161f1cc8ddd7395a9033983a24e6ac185e1",
};

/**
 * FNV-1a of the raw RGBA pixels of the same pre-P7 renders. Raw pixels are a
 * better fit for Vitest than PNG bytes (no `node:crypto`) and cannot drift with
 * an encoder change.
 */
export const P7_BASELINE_PIXELS: Record<string, string> = {
  "minimal-01": "3244a01a",
  "bold-01": "cb175290",
  "editorial-01": "6539c3b5",
  "dark-01": "ab0139a2",
  "signal-01": "e17beb4b",
  "vault-01": "5bfe1c1e",
  "paper-01": "63eb0a76",
  "spread-01": "6624b250",
  "pop-01": "5de0c6aa",
  "bubble-01": "a1ccd04f",
  "grid-01": "75c575c5",
  "direct-01": "2561fe5d",
};

