export type Store = "apple" | "play";

/** Export profile. iOS gets marketing art; Play gets policy-safe output. */
export type Profile = "ios" | "play";

/**
 * One accepted screenshot size for a store.
 *
 * Sizes are grouped: a store may accept several pixel sizes for the same device
 * class (e.g. iPhone Dynamic Island medium is 1179x2556 *or* 1206x2622). A group
 * is satisfied by producing any one of its sizes.
 */
export interface SizeSpec {
  id: string;
  store: Store;
  group: string;
  deviceClass: string;
  label: string;
  width: number;
  height: number;
  note?: string;
}

export interface StoreRules {
  store: Store;
  minCount: number;
  maxCount: number;
  /** Apple rejects PNGs with transparency. Play allows it for screenshots. */
  allowAlpha: boolean;
  maxBytes?: number;
  minSide?: number;
  maxSide?: number;
  /** Longest side / shortest side. */
  maxAspect?: number;
  /** When true, an asset must match a known SizeSpec exactly. */
  exactSizes: boolean;
  /** Groups that a complete set is expected to contain. */
  requiredGroups: string[];
  featuredAsset?: SizeSpec;
  lastVerified: string;
}

export interface AssetMeta {
  id?: string;
  store: Store;
  width: number;
  height: number;
  bytes: number;
  hasAlpha: boolean;
}

export type IssueCode =
  | "size"
  | "alpha"
  | "aspect"
  | "count"
  | "bytes"
  | "required"
  | "textArea"
  | "claim";

export interface ValidationIssue {
  code: IssueCode;
  severity: "error" | "warning";
  message: string;
  assetId?: string;
}

export interface SetValidation {
  ok: boolean;
  issues: ValidationIssue[];
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
