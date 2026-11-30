// Builds the fused two-digit number words of Tamil, Kannada and Malayalam (21 to 99)
// from each language's regular joining rule, so the lexicon does not carry 72 hand-typed words.
// `signs` maps an initial independent vowel to its dependent vowel sign.
export function fusedNumbers({ tens, units, signs, join }) {
  const result = [];
  for (const [stem, base] of tens) {
    units.forEach((unit, index) => {
      const [first] = unit;
      const vowel = Object.hasOwn(signs, first);
      const forms = join(stem, unit, vowel ? signs[first] + unit.slice(first.length) : null);
      for (const form of forms) result.push([form, base + index + 1]);
    });
  }
  return result;
}

// Fused thousands and hundreds such as Tamil "ஐயாயிரம்" (5000) expand to a digit and a scale.
export const scaled = (scale, words) => Object.fromEntries(
  Object.entries(words).map(([word, digit]) => [word, [String(digit), scale]]));
