import { BRAND_FAMILIES } from "./brands";
import { CLASSIC_FAMILIES } from "./classics";
import { MOOD_FAMILIES } from "./moods";
import { PROTOLABS_FAMILIES } from "./protolabs";
import type { ThemeFamily, ThemeFamilyGroup } from "./types";

/** Gallery order. */
export const THEME_FAMILY_GROUPS: ThemeFamilyGroup[] = ["protoLabs", "Classics", "Moods", "Brands"];

/** Every built-in theme family, in gallery order. */
export const THEME_FAMILIES: ThemeFamily[] = [...PROTOLABS_FAMILIES, ...CLASSIC_FAMILIES, ...MOOD_FAMILIES, ...BRAND_FAMILIES];
