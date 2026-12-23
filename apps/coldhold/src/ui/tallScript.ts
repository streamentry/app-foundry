/**
 * Scripts that stack marks above and below their letters: Arabic, the scripts of India and Sri Lanka, Thai, Lao, Burmese
 * and Khmer. They need more height than a line set for Latin letters.
 */
const TALL = /[\u0600-\u06FF]|[\u0750-\u077F]|[\u0900-\u0DFF]|[\u0E00-\u0EFF]|[\u1000-\u109F]|[\u1780-\u17FF]/;

/** Whether the content of a text element has such letters. It looks at the words, not at the app's language: a unit name can be in any. */
export function hasTallScript(content: unknown): boolean {
  if (typeof content === 'string') return TALL.test(content);
  return Array.isArray(content) && content.some(hasTallScript);
}

/**
 * The style for `content`. Letters taller than a fixed line are cut off; without one, the line takes its height from the
 * script's own font. Takes and returns one flat object: in an array, React Native misses that a line height went away.
 */
export function lineStyle<S extends { lineHeight?: number | undefined }>(style: S | undefined, content: unknown): S | undefined {
  return style && hasTallScript(content) ? { ...style, lineHeight: undefined } : style;
}
