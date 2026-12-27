/**
 * PageLinks — a row of plain links to other pages (Epic 50 Story 50-4).
 *
 * Keeps every page reachable while today's pages wait for their rebuild. The
 * owning epic replaces a row with its own layout.
 */
import { Link } from "react-router-dom";
import { TextLink } from "@coji831/spine-react";
import "./PageLinks.css";

export type PageLink = { label: string; to: string };

export type PageLinksProps = {
  /** Accessible name of the navigation landmark; unique on its page. */
  label: string;
  links: readonly PageLink[];
};

export function PageLinks({ label, links }: PageLinksProps) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-md">
      {links.map((link) => (
        <TextLink asChild key={link.to} className="page-links__link">
          <Link to={link.to}>{link.label}</Link>
        </TextLink>
      ))}
    </nav>
  );
}
