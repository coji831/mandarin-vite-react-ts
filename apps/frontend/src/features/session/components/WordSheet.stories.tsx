/**
 * WordSheet stories — one word opened in the shared Sheet (Epic 51 / Story 51-3). The lookup
 * is served by MSW, so each story shows one lookup state: ready, no-row, loading and no track.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { http, HttpResponse, delay } from "msw";
import { withRouter } from "../../../../.storybook/decorators";
import { WordSheet } from "./WordSheet";

const lookupHandler = (body: object, status = 200) =>
  http.get("*/v1/readers/words/:glyph", () => HttpResponse.json(body, { status }));

const NI = {
  glyph: "你",
  wordId: "word-ni",
  pinyin: "nǐ",
  toneNumbers: [3],
  gloss: "you",
  saveDimension: "recognition",
};

const meta: Meta<typeof WordSheet> = {
  title: "Features/Session/WordSheet",
  component: WordSheet,
  tags: ["autodocs"],
  decorators: [withRouter(["/session"])],
  parameters: { layout: "fullscreen" },
  args: { isOpen: true, onClose: () => {}, glyph: "你" },
};

export default meta;
type Story = StoryObj<typeof WordSheet>;

/** Ready — the word, pinyin and gloss; Play and Save enabled. */
export const Default: Story = {
  name: "Ready",
  parameters: { msw: { handlers: [lookupHandler(NI)] } },
};

/** Missing — the glyph has no word row; the gloss line reads "No definition yet". */
export const Missing: Story = {
  name: "No definition",
  args: { glyph: "喝" },
  parameters: { msw: { handlers: [lookupHandler({}, 404)] } },
};

/** Loading — the lookup never resolves; the gloss line shows a skeleton. */
export const Loading: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get("*/v1/readers/words/:glyph", async () => {
          await delay("infinite");
          return HttpResponse.json(NI);
        }),
      ],
    },
  },
};

/** No track — the lookup grants no save dimension; Save is disabled with a link to choose a goal. */
export const NoTrack: Story = {
  name: "No track",
  parameters: { msw: { handlers: [lookupHandler({ ...NI, saveDimension: null })] } },
};
