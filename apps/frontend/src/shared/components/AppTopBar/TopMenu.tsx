/**
 * TopMenu — the top bar's Menu button and its sheet (Epic 50 Story 50-3).
 *
 * Holds what is not daily: Library, Assistant, Settings and, for a guest, the
 * two account actions. Sign out and Profile are on the Settings page.
 *
 * The sheet closes on any navigation: a link click (the current page included)
 * and a change of history entry such as browser Back.
 */
import { useCallback, useState, type MouseEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@coji831/spine-react";
import {
  assistant_page,
  library_page,
  login_page,
  register_page,
  settings_page,
  start_page,
  start_tone,
} from "shared/constants";
import { Sheet } from "../Sheet/Sheet";

type MenuItem = { label: string; to: string; keepsOrigin?: boolean };

const GUEST_ITEMS: MenuItem[] = [
  { label: "Create account", to: register_page, keepsOrigin: true },
  { label: "Sign in", to: login_page, keepsOrigin: true },
];

/** Shown to every visitor. */
const ITEMS: MenuItem[] = [
  { label: "Library", to: library_page },
  { label: "Assistant", to: assistant_page },
];

/** Signed-in only: a guest has no path to the goal choice or listening practice (Epic 52). */
const SIGNED_IN_ITEMS: MenuItem[] = [
  { label: "Learning goal", to: start_page },
  { label: "Listening practice", to: start_tone },
];

const SETTINGS_ITEM: MenuItem = { label: "Settings", to: settings_page };

type TopMenuLinksProps = {
  isAuthenticated: boolean;
  /** Runs on every item click. */
  onSelect?: () => void;
};

/** The sheet's contents. */
export function TopMenuLinks({ isAuthenticated, onSelect }: TopMenuLinksProps) {
  const location = useLocation();
  const current = location.pathname.replace(/(.)\/+$/, "$1");
  // Login and Register send the visitor back to the page they were on.
  const from = location.pathname + location.search;
  const items = isAuthenticated
    ? [...ITEMS, ...SIGNED_IN_ITEMS, SETTINGS_ITEM]
    : [...GUEST_ITEMS, ...ITEMS, SETTINGS_ITEM];

  return (
    <div className="flex flex-col gap-sm">
      <nav className="flex flex-col gap-sm" aria-label="Menu">
        {items.map((item) => (
          <Button key={item.to} asChild variant="secondary" className="top-menu__item">
            <Link
              to={item.to}
              state={item.keepsOrigin ? { from } : undefined}
              aria-current={current === item.to ? "page" : undefined}
              onClick={onSelect}
            >
              {item.label}
            </Link>
          </Button>
        ))}
      </nav>
      {isAuthenticated && (
        <p className="font-sm text-secondary m-0">Signed in. Sign out is in Settings.</p>
      )}
    </div>
  );
}

type TopMenuProps = { isAuthenticated: boolean };

export function TopMenu({ isAuthenticated }: TopMenuProps) {
  const { key } = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [seenKey, setSeenKey] = useState(key);
  if (seenKey !== key) {
    setSeenKey(key);
    setIsOpen(false);
  }

  const open = (event: MouseEvent<HTMLButtonElement>) => {
    // Safari does not focus a clicked button; the sheet returns focus to
    // whatever held it on open.
    event.currentTarget.focus();
    setIsOpen(true);
  };
  const close = useCallback(() => setIsOpen(false), []);

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        size="md"
        className="top-menu__button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={open}
      >
        Menu
      </Button>
      <Sheet isOpen={isOpen} onClose={close} title="Menu">
        <TopMenuLinks isAuthenticated={isAuthenticated} onSelect={close} />
      </Sheet>
    </>
  );
}
