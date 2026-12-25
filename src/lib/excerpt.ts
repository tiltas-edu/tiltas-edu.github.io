/** The start of a task text for a card: cut between words, with "…" only when something was cut. */
export function excerpt(text: string, max = 90) {
  if (text.length <= max) return text;
  // One character more, so a word that ends exactly at the limit stays.
  return `${text.slice(0, max + 1).replace(/\s+\S*$/, '').slice(0, max).replace(/[\s,;:–-]+$/, '')} …`;
}
