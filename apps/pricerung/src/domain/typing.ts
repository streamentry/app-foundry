/** What the app holds, what the keyboard last reported, and what the field was last given. */
export type TypingState = { value: string; typed: string; given: string };

/** How long the keyboard must be quiet before the text goes back to the field. */
export const QUIET_MS = 400;

/**
 * The text prop for a field. React Native on iOS rewrites the field each time that prop changes, even to the text
 * already there, and keys still waiting are lost: "10 lb" became "1 lb". So typing is not written back until it pauses.
 */
export const handBack = ({ value, typed, given }: TypingState): { value: string } | { defaultValue: string } =>
  value === typed && value !== given ? { defaultValue: given } : { value };

/** Milliseconds until the field should be given `value`, or null when it already has it. */
export const handBackDelay = ({ value, typed, given }: TypingState): number | null =>
  value === typed ? (value === given ? null : QUIET_MS) : 0;
