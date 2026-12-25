import { buttScrews } from "./butt-screws";
import type { HardwareRule } from "./definition";
import { pocketHoleScrews } from "./pocket-hole-screws";
import { woodGlue } from "./wood-glue";

/** Every Hardware rule the Engine applies. Adding a rule means adding it here. */
export const hardwareRules: readonly HardwareRule[] = [pocketHoleScrews, buttScrews, woodGlue];
