/**
 * @file GuestUpsell.tsx
 * @description Presentational sign-in upsell card for guest-gated features.
 * Bug 2: shared primitive — callers gate on `useAuth().isAuthenticated` and
 * render this in place of registered-only / write actions (Generate, Edit,
 * Save to Review, etc.). No auth logic lives here.
 *
 * Visual weight matches ReviewPromptCard (Box variant="dark" + primary CTA).
 * CTA navigates to `register_page` by default; override via `to`, and forward
 * router location state (e.g. `{ from }` for return-to-origin) via `state`.
 */
import { useNavigate } from "react-router-dom";
import { Box } from "@coji831/spine-react";
import { Button } from "shared/components";
import { register_page } from "shared/constants";
import { Icon } from "../Icon/Icon";
import type { IconName } from "../Icon/Icon";

export type GuestUpsellProps = {
  /** Card heading (e.g. "Mnemonic stories"). */
  title: string;
  /** Supporting copy explaining the registered-user benefit. */
  description: string;
  /** Leading icon from the sanctioned Icon set (e.g. "lock"). */
  icon?: IconName;
  /** CTA label. Defaults to "Create an account to unlock ▸". */
  ctaLabel?: string;
  /** Route to navigate to on CTA click. Defaults to the register page. */
  to?: string;
  /** Optional router location state forwarded on CTA navigation. */
  state?: unknown;
};

export function GuestUpsell({
  title,
  description,
  icon,
  ctaLabel = "Create an account to unlock ▸",
  to = register_page,
  state,
}: GuestUpsellProps) {
  const navigate = useNavigate();

  return (
    <Box variant="dark" padding="lg" className="flex-col gap-md">
      <h2 className="font-2xl fw-700 text-primary m-0 flex-center gap-xs">
        {icon && <Icon name={icon} size={20} aria-hidden />}
        <span>{title}</span>
      </h2>
      <p className="font-sm text-secondary m-0 lh-normal">{description}</p>

      <Button
        variant="primary"
        onClick={() => (state === undefined ? navigate(to) : navigate(to, { state }))}
      >
        {ctaLabel}
      </Button>
    </Box>
  );
}
