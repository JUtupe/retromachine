/** How alike each two texts are, by their index: 1 is the same text. */
export type Similarity = number[][];

/**
 * Joins the most alike groups first, for as long as their texts are on average
 * at least `threshold` alike. Returns the indexes of the texts in each group;
 * texts that are not like any other are left out.
 */
export const groupBySimilarity = (
  similarity: Similarity,
  threshold: number,
): number[][] => {
  const groups = similarity.map((_, index) => [index]);

  const compare = (first: number[], second: number[]) => {
    let sum = 0;
    for (const a of first) for (const b of second) sum += similarity[a][b];
    return sum / (first.length * second.length);
  };

  for (;;) {
    let best = { score: threshold, first: -1, second: -1 };
    for (let first = 0; first < groups.length; first++) {
      for (let second = first + 1; second < groups.length; second++) {
        const score = compare(groups[first], groups[second]);
        if (score >= best.score) best = { score, first, second };
      }
    }
    if (best.first === -1) break;
    const [joined] = groups.splice(best.second, 1);
    groups[best.first].push(...joined);
  }

  return groups.filter((group) => group.length > 1);
};

/** Compares vectors of length 1. */
export const compareVectors = (vectors: ArrayLike<number>[]): Similarity =>
  vectors.map((first) =>
    vectors.map((second) => {
      let sum = 0;
      for (let i = 0; i < first.length; i++) sum += first[i] * second[i];
      return sum;
    }),
  );

const countTrigrams = (text: string) => {
  const words = text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ");
  const padded = ` ${words.trim()} `;
  const counts = new Map<string, number>();
  for (let i = 0; i < padded.length - 2; i++) {
    const trigram = padded.slice(i, i + 3);
    counts.set(trigram, (counts.get(trigram) ?? 0) + 1);
  }
  const length = Math.hypot(...counts.values());
  return { counts, length };
};

/** Compares the letters, so it finds the same words but not the same meaning. */
export const compareLetters = (texts: string[]): Similarity => {
  const trigrams = texts.map(countTrigrams);
  return trigrams.map((first) =>
    trigrams.map((second) => {
      let sum = 0;
      for (const [trigram, count] of first.counts) {
        sum += count * (second.counts.get(trigram) ?? 0);
      }
      return sum / (first.length * second.length || 1);
    }),
  );
};
