/**
 * @file apps/backend/scripts/verify/binding-load-check.cjs
 * @description CI load check for the optional native `@open-spaced-repetition/binding` package
 *   (Epic 45 / Story 45-05). Run with `node -e "$(cat ...)"` from the repo root on each platform leg.
 *   It fits a deterministic synthetic fixture with FSRS-6 and asserts 21 finite weights, the
 *   contract `@mandarin/srs-core` validates. A load or compute failure exits non-zero.
 */
const {
  computeParameters,
  FSRSBindingItem,
  FSRSBindingReview,
} = require("@open-spaced-repetition/binding");

// Deterministic linear congruential generator: the same fixture on every runner.
let seed = 42;
const next = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

const items = [];
for (let i = 0; i < 3000; i++) {
  const length = 2 + Math.floor(next() * 6);
  const reviews = [];
  for (let j = 0; j < length; j++) {
    const rating = 1 + Math.floor(next() * 4);
    reviews.push(new FSRSBindingReview(rating, j === 0 ? 0 : 1 + Math.floor(next() * 40)));
  }
  items.push(new FSRSBindingItem(reviews));
}

computeParameters(items, { modelVersion: "FSRS-6", enableShortTerm: true })
  .then((weights) => {
    const ok =
      Array.isArray(weights) &&
      weights.length === 21 &&
      weights.every((weight) => Number.isFinite(weight));
    console.log("binding FSRS-6 weights: " + weights.length + ", all finite: " + ok);
    if (!ok) {
      console.error(
        "Failed to validate FSRS-6 weights from the binding: expected 21 finite numbers",
      );
      process.exit(1);
    }
  })
  .catch((error) => {
    console.error("Failed to load the binding or compute FSRS-6 parameters: " + error.message);
    process.exit(1);
  });
