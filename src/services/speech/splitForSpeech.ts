const FIRST_PART_MIN = 30;
const LATER_PART_MIN = 200;

/**
 * Split a reply at sentence ends, so the first sentence can play while the rest is prepared.
 * Short sentences are joined, because each part needs its own request.
 */
export const splitForSpeech = (text: string): string[] => {
  const sentences = text
    .replace(/([.!?]["')\]]*)\s+/g, '$1\n')
    .split('\n')
    .map(sentence => sentence.trim())
    .filter(Boolean);

  const parts: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    current = current ? `${current} ${sentence}` : sentence;
    if (current.length >= (parts.length === 0 ? FIRST_PART_MIN : LATER_PART_MIN)) {
      parts.push(current);
      current = '';
    }
  }
  if (current) parts.push(current);
  return parts;
};
