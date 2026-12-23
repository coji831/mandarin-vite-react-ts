/**
 * @file components/StrokeRulesList.tsx
 * @description Stroke order rules list component
 * Story 18.4: Stroke Order Reference & Animations
 */

import { Box } from "@coji831/spine-react";
import type { StrokeOrderRule } from "../../types";
import { useHanzi } from "shared/hooks";

export interface StrokeRulesListProps {
  rules: StrokeOrderRule[];
}

/**
 * Renders a list of stroke order rules with number, name, example character, and description.
 */
export function StrokeRulesList({ rules }: StrokeRulesListProps) {
  const { text, lang } = useHanzi();
  return (
    <Box variant="dark-alt" padding="xs" className="stroke-rules-container flex-col">
      {rules.map((rule) => (
        <Box key={rule.id} variant="card" className="stroke-rule-card flex-center gap-xs p-xs">
          <span className="stroke-rule-number font-sm shrink-0 fw-700 text-primary">
            {rule.number}.
          </span>
          <span className="stroke-rule-name font-sm whitespace-nowrap fw-600 text-secondary">
            {text(rule.name)}
          </span>
          <span lang={lang} className="stroke-rule-example font-lg shrink-0 fw-500 text-primary">
            {text(rule.example)}
          </span>
          <span className="stroke-rule-desc font-xs font-italic text-muted">
            ({text(rule.description)})
          </span>
        </Box>
      ))}
    </Box>
  );
}
