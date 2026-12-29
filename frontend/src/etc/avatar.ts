// Users without a profile picture get their initials on a color made from
// their name. Names may be missing, or a single word, so nothing here assumes two.

export function initials(fullName?: string): string {
  const words = (fullName ?? "").trim().split(/\s+/);
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("");
}

export function avatarColor(fullName?: string): string {
  let hue = 0;
  for (const letter of fullName ?? "") {
    hue = (hue * 31 + letter.codePointAt(0)!) % 360;
  }
  // Dark enough for the white initials on every hue
  return `hsl(${hue}, 60%, 30%)`;
}
