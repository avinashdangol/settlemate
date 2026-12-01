/**
 * SettleMate must not collect PESEL or passport numbers. A PESEL is 11 digits;
 * we refuse any message containing 11 digits in a row (optionally separated by
 * single spaces or dashes) before it is stored or sent to the AI. International
 * phone numbers (+48 …) are allowed.
 */
const ELEVEN_DIGITS = /(?<![\d+])\d(?:[ -]?\d){10}(?!\d)/;

export function containsPeselLikeNumber(text: string): boolean {
  return ELEVEN_DIGITS.test(text);
}
