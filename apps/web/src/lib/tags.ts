/** "work, Trip, work" becomes ["work", "Trip"]. Case-insensitive duplicates are dropped. */
export function parseTags(input: string): string[] {
  const tags = new Map<string, string>();
  for (const part of input.split(",")) {
    const tag = part.trim();
    const key = tag.toLowerCase();
    if (tag && !tags.has(key)) tags.set(key, tag);
  }
  return [...tags.values()];
}

/** The reverse of parseTags, for filling an input. */
export function formatTags(tags: string[]): string {
  return tags.join(", ");
}
