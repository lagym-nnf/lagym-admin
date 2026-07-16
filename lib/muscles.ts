// Canonical muscle groups — slugs are stored in exercises.target_muscles and
// map 1:1 to the highlightable regions of the mobile app's body map SVGs.
export const MUSCLE_GROUPS = [
  { slug: "chest", label: "Chest" },
  { slug: "shoulders", label: "Shoulders" },
  { slug: "traps", label: "Traps" },
  { slug: "lats", label: "Lats (Upper Back)" },
  { slug: "lower_back", label: "Lower Back" },
  { slug: "biceps", label: "Biceps" },
  { slug: "triceps", label: "Triceps" },
  { slug: "forearms", label: "Forearms" },
  { slug: "abs", label: "Abs" },
  { slug: "glutes", label: "Glutes" },
  { slug: "quads", label: "Quads" },
  { slug: "hamstrings", label: "Hamstrings" },
  { slug: "calves", label: "Calves" },
] as const;

export type MuscleSlug = (typeof MUSCLE_GROUPS)[number]["slug"];

const labelBySlug = new Map<string, string>(
  MUSCLE_GROUPS.map((m) => [m.slug, m.label])
);

export function muscleLabel(slug: string): string {
  return labelBySlug.get(slug) ?? slug;
}

export function isCanonicalMuscle(value: string): boolean {
  return labelBySlug.has(value);
}
