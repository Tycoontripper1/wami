/**
 * A link that can be shown for a picture the API returned: full https links pass
 * through, and anything else gives undefined so the screen shows initials or a
 * placeholder.
 */
export function absoluteUrl(value?: string | null): string | undefined {
  if (!value || typeof value !== 'string') return undefined;
  // The API sends full https links (or null) for every photo now.
  if (/^https?:\/\//i.test(value)) return value;
  return undefined;
}

export function initials(name?: string | null): string {
  return (name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
}
