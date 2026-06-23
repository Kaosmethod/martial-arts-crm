export const SKILL_LEVELS = ["introduced", "novice", "adapt", "expert", "mastered"] as const;
export type SkillLevel = (typeof SKILL_LEVELS)[number];

export function skillLevelLabel(level: string): string {
  const labels: Record<string, string> = {
    introduced: "Introduced",
    novice: "Novice",
    adapt: "Adapt",
    expert: "Expert",
    mastered: "Mastered",
  };
  return labels[level] || level;
}
