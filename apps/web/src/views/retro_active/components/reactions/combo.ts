/** Every one of them gets a sound and sparks, then every tenth. */
const FIRST_MILESTONES = [5, 10];

/** The last milestone passed when a combo grows; a few +1 come at once. */
export const getMilestone = (before: number, after: number): number | null => {
  const milestones = [
    ...FIRST_MILESTONES,
    ...Array.from({ length: Math.floor(after / 10) }, (_, i) => (i + 1) * 10),
  ];
  const passed = milestones.filter((it) => it > before && it <= after);
  return passed.length > 0 ? Math.max(...passed) : null;
};

export type ComboTier = 0 | 1 | 2 | 3;

export const getComboTier = (count: number): ComboTier => {
  if (count >= 20) return 3;
  if (count >= 10) return 2;
  return count >= 5 ? 1 : 0;
};
