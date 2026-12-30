/**
 * @file e2e/layout.mjs
 * @description Where things sit, which the text and button checks do not show: which controls share a
 * row, which of those are equal in width, and which are centred. Read the same way from a wireframe
 * frame and from the built screen, then compared label by label.
 */

/** Runs in the page (`evaluate`): boxes of the titles and buttons under `root`, by their label. */
export function readLayout(root) {
  const flat = (value) => value.replace(/\s+/g, "");
  const column = root.getBoundingClientRect();
  const boxes = {};
  for (const el of root.querySelectorAll("h1:not(.sp-sr-only), button, a.btn")) {
    const label = flat(el.getAttribute("aria-label") ?? el.textContent);
    const box = el.getBoundingClientRect();
    if (!label || box.width === 0 || box.height === 0 || el.closest("nav, details")) continue;
    // A label used twice cannot be matched between the two sides.
    boxes[label] =
      label in boxes
        ? null
        : {
            top: box.top,
            bottom: box.bottom,
            width: box.width,
            centred: Math.abs(box.left + box.right - column.left - column.right) <= 16,
          };
  }
  return boxes;
}

const sameRow = (a, b) => a.top < b.bottom && a.bottom > b.top;
const sameWidth = (a, b) => Math.abs(a.width - b.width) <= 4;

/** The differences between two results of `readLayout`, over the labels both have. */
export function compareLayout(wanted, built) {
  const labels = Object.keys(wanted).filter((label) => wanted[label] && built[label]);
  const failures = [];
  labels.forEach((first, at) => {
    for (const second of labels.slice(at + 1)) {
      const frame = sameRow(wanted[first], wanted[second]);
      if (frame !== sameRow(built[first], built[second])) {
        failures.push(
          `layout: "${first}" and "${second}" ${frame ? "share a row" : "are on separate rows"} in the frame`,
        );
      } else if (frame && sameWidth(wanted[first], wanted[second])) {
        if (!sameWidth(built[first], built[second]))
          failures.push(`layout: "${first}" and "${second}" are equal in width in the frame`);
      }
    }
    if (wanted[first].centred && !built[first].centred)
      failures.push(`layout: "${first}" is centred in the frame`);
  });
  return failures;
}
