import { always } from "./always";
import { countersinkBit } from "./countersink-bit";
import type { Tool } from "../../types";
import type { ToolRule } from "./definition";
import { miterSaw } from "./miter-saw";
import { pocketHoleJig } from "./pocket-hole-jig";
import { sheetGoodCutting } from "./sheet-good-cutting";

/** Every Tool rule the Engine applies, in Tool List order. Adding a rule means adding it here. */
export const toolRules: readonly ToolRule[] = [always, pocketHoleJig, countersinkBit, sheetGoodCutting, miterSaw];

/** Every tool any Tool rule can add, de-duplicated by id, in Tool List order. */
export const knownTools: readonly Tool[] = [...new Map(toolRules.flatMap((rule) => rule.tools).map((t) => [t.id, t])).values()];
