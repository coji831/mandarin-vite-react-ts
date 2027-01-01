/**
 * @file components/SpeakLaterView.tsx
 * @description The `speak-later` frame (Epic 56 Story 56-5): what `/speak` shows after "Can't speak now". Nothing is
 *   counted and the prompt is kept.
 */
import { Link } from "react-router-dom";
import { Alert, Button } from "@coji831/spine-react";
import { read_page, speak_page } from "shared/constants";
import { BACK_TO_SPEAK_LABEL, LATER_NOTICE, READ_SOMETHING_LABEL } from "../constants";

export function SpeakLaterView() {
  return (
    <>
      <Alert tone="neutral" title={LATER_NOTICE} />
      <Button asChild variant="primary" className="w-full">
        <Link to={speak_page}>{BACK_TO_SPEAK_LABEL}</Link>
      </Button>
      <Button asChild variant="secondary" className="w-full">
        <Link to={read_page}>{READ_SOMETHING_LABEL}</Link>
      </Button>
    </>
  );
}
