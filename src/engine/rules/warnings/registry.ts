import { bayTooSmall } from "./bay-too-small";
import type { BuildWarningRule } from "./definition";
import { shelfSag } from "./shelf-sag";
import { tipOver } from "./tip-over";

/** Every Build Warning rule the Engine applies, in order. Adding a rule means adding it here. */
export const buildWarningRules: readonly BuildWarningRule[] = [shelfSag, tipOver, bayTooSmall];
