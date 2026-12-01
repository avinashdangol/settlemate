import type { Locale } from "../config";
import { en, type Messages } from "./en";
import { pl } from "./pl";
import { ne } from "./ne";
import { hi } from "./hi";
import { uk } from "./uk";

export type { Messages };

export const messages: Record<Locale, Messages> = { en, pl, ne, hi, uk };
