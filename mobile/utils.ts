export function getScoreColor(score: number | null): string {
  if (score === null) return "#6B6B6B";
  if (score >= 70) return "#3D7A5C";
  if (score >= 40) return "#D9A441";
  return "#C1473A";
}

export function getScoreTextColor(score: number | null): string {
  return score !== null && score >= 40 && score < 70 ? "#141414" : "white";
}
