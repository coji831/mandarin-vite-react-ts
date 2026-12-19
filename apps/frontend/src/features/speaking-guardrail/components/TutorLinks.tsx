/**
 * @file components/TutorLinks.tsx
 * @description Plain outbound tutor links (Epic 37 Story 37-6). Native anchors
 * with `rel="noopener noreferrer"`, labelled "external", no tracking parameter.
 */
import { Box, TextLink } from "@coji831/spine-react";
import { SPEAKING_TUTOR_LINKS } from "@mandarin/shared-constants";

export const TUTOR_LINKS_TITLE = "Speak with a tutor";
export const TUTOR_LINKS_BODY = "Book a live conversation on an external tutoring site.";

export function TutorLinks() {
  return (
    <Box variant="card" className="flex flex-col gap-sm speaking-prompt__section">
      <h2 className="font-lg fw-600 text-primary m-0">{TUTOR_LINKS_TITLE}</h2>
      <p className="font-md text-secondary m-0">{TUTOR_LINKS_BODY}</p>
      <div className="flex flex-col gap-xs">
        {SPEAKING_TUTOR_LINKS.map((link) => (
          <div key={link.id}>
            <TextLink asChild>
              <a href={link.url} target="_blank" rel="noopener noreferrer">
                {`${link.label} (external)`}
              </a>
            </TextLink>
          </div>
        ))}
      </div>
    </Box>
  );
}
