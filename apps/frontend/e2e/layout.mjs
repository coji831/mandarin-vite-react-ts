/**
 * @file e2e/layout.mjs
 * @description Where things sit, which the text and button checks do not show: which controls share a
 * row, which of those are equal in width, and which are centred. Read the same way from a wireframe
 * frame and from the built screen, then compared label by label.
 */

/** Runs in the page (`evaluate`): whether the surface behind `root` is dark or light. */
export function readTone(root) {
  for (let el = root; el; el = el.parentElement) {
    const [r, g, b, a = 1] = (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) ?? []).map(
      Number,
    );
    if (r !== undefined && a > 0.5)
      return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128 ? "dark" : "light";
  }
  return "light";
}

/** Runs in the page (`evaluate`): boxes of the titles and buttons under `root`, by their label. */
export function readLayout(root) {
  const flat = (value) => value.replace(/\s+/g, "");
  const column = root.getBoundingClientRect();
  const boxes = {};
  for (const el of root.querySelectorAll("h1:not(.sp-sr-only), button, a.btn")) {
    const label = flat(el.getAttribute("aria-label") ?? el.textContent);
    let box = el.getBoundingClientRect();
    // A heading's box often fills its row; what is seen is where its words are.
    if (el.tagName === "H1") {
      const words = document.createRange();
      words.selectNodeContents(el);
      box = words.getBoundingClientRect();
    }
    if (!label || box.width === 0 || box.height === 0 || el.closest("nav, details")) continue;
    // A label used twice cannot be matched between the two sides.
    boxes[label] =
      label in boxes
        ? null
        : {
            heading: el.tagName === "H1",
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
        // Equal widths are a property of controls: a title's words matching a button's width is chance.
        const heading = wanted[first].heading || wanted[second].heading;
        if (!heading && !sameWidth(built[first], built[second]))
          failures.push(`layout: "${first}" and "${second}" are equal in width in the frame`);
      }
    }
    // Something beside a Back button can land near the middle by the length of its words; that is not centring.
    const alone = labels.every(
      (other) => other === first || !sameRow(wanted[first], wanted[other]),
    );
    // A control the frame does not draw (a second character's button) takes part of the row.
    const extra = Object.keys(built).some(
      (other) => !(other in wanted) && built[other] && sameRow(built[first], built[other]),
    );
    if (alone && !extra && wanted[first].centred && !built[first].centred)
      failures.push(`layout: "${first}" is centred in the frame`);
  });
  return failures;
}
