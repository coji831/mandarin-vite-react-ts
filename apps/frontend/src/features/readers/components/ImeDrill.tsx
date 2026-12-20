/**
 * @file components/ImeDrill.tsx
 * @description Container for the Pinyin-IME drill (Epic 40 / Story 40-7).
 *
 * Wires `useImeDrill` into the presentational `ImeDrillView`. The server decides
 * correctness (see `useImeDrill`); this component only forwards the hook's state.
 */
import { useImeDrill } from "../hooks/useImeDrill";
import { ImeDrillView } from "./ImeDrillView";

export type ImeDrillProps = {
  /** The character to drill. Remount with `key={glyph}` when it changes. */
  glyph: string;
};

export function ImeDrill({ glyph }: ImeDrillProps) {
  const drill = useImeDrill(glyph);
  return <ImeDrillView {...drill} />;
}
