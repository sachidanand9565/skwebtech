export interface TeamMember {
  id: string;
  name: string;
  position: string;
  /** Uploaded file URL; empty shows the member's initials instead */
  image: string;
  /** Lower numbers are shown first on the About page */
  sortOrder: number;
}

/** "Riya Sharma" → "RS" — shown when a member has no photo */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const last = words.length > 1 ? words[words.length - 1] : '';
  return ((Array.from(words[0])[0] ?? '') + (Array.from(last)[0] ?? '')).toUpperCase();
}
