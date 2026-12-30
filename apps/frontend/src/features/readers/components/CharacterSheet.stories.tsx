/**
 * CharacterSheet stories — one character of a tapped word in the shared Sheet (Epic 54 / Story
 * 54-4). The lookup and the decomposition are served by MSW, so each story shows one state:
 * ready with a radical part, no card (Save disabled), no parts, loading and error.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { http, HttpResponse, delay } from "msw";
import { withRouter } from "../../../../.storybook/decorators";
import { CharacterSheet } from "./CharacterSheet";

const XI = {
  glyph: "喜",
  wordId: "word-xi",
  pinyin: "xǐ",
  toneNumbers: [3],
  gloss: "to like",
  saveDimension: "digital_recognition",
};

const XI_PARTS = {
  glyph: "喜",
  components: [
    { glyph: "吉", type: "remaining", meaning: null, isRadical: false },
    { glyph: "口", type: "semantic", meaning: "mouth", isRadical: true },
  ],
};

const lookupHandler = (body: object, status = 200) =>
  http.get("*/v1/readers/words/:glyph", () => HttpResponse.json(body, { status }));

const decompositionHandler = (body: object, status = 200) =>
  http.get("*/v1/characters/:glyph/decomposition", () => HttpResponse.json(body, { status }));

const meta: Meta<typeof CharacterSheet> = {
  title: "Features/Readers/CharacterSheet",
  component: CharacterSheet,
  tags: ["autodocs"],
  decorators: [withRouter(["/read/passage"])],
  parameters: { layout: "fullscreen" },
  args: {
    isOpen: true,
    onClose: () => {},
    glyph: "喜",
    source: { glyph: "喜欢", pinyin: "xǐhuan", gloss: "to like" },
  },
};

export default meta;
type Story = StoryObj<typeof CharacterSheet>;

/** Ready — the From line, the parts with the radical linked, Play and Save enabled. */
export const Default: Story = {
  parameters: {
    msw: { handlers: [lookupHandler(XI), decompositionHandler(XI_PARTS)] },
  },
};

/** No card — the dictionary has no row for the character; Save is disabled with the reason. */
export const NoCard: Story = {
  name: "No card",
  args: { glyph: "欢", source: { glyph: "喜欢", pinyin: "xǐhuan", gloss: "to like" } },
  parameters: {
    msw: {
      handlers: [
        lookupHandler({}, 404),
        decompositionHandler({
          glyph: "欢",
          components: [{ glyph: "欠", type: "remaining", meaning: "to owe", isRadical: false }],
        }),
      ],
    },
  },
};

/** No parts — the character has no decomposition; the Parts line is hidden. */
export const NoParts: Story = {
  name: "No parts",
  parameters: {
    msw: { handlers: [lookupHandler(XI), decompositionHandler({ glyph: "喜", components: [] })] },
  },
};

/** Loading — the decomposition never resolves; the parts line shows a skeleton. */
export const Loading: Story = {
  parameters: {
    msw: {
      handlers: [
        lookupHandler(XI),
        http.get("*/v1/characters/:glyph/decomposition", async () => {
          await delay("infinite");
          return HttpResponse.json(XI_PARTS);
        }),
      ],
    },
  },
};

/** Error — the decomposition request fails; the sheet offers a retry. */
export const Error: Story = {
  parameters: {
    msw: { handlers: [lookupHandler(XI), decompositionHandler({ error: "boom" }, 500)] },
  },
};
