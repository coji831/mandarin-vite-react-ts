/**
 * @file shared/errors/AppErrorBoundary.tsx
 * @description Root error boundary for the whole app (Epic 33 / Story 33-6;
 * architect D15, UIUX Surface 1).
 *
 * Wraps `<App />` in `main.tsx` — above the router and the app shell — so an
 * uncaught render error anywhere renders a usable full-page fallback instead
 * of blanking the document. The fallback is the `empty` archetype composition:
 * `PageShell archetype="empty" as="main"` (outside AppLayout, so it owns the
 * `main` landmark) → `PageStack size="default"` → `ErrorScreen` with the one
 * `h1` and a "Reload page" action. No router dependency, no hooks — the
 * fallback itself must never throw.
 *
 * `componentDidCatch` forwards to `captureClientError` with source
 * `"react-boundary"`; the consent gate lives inside that module, so nothing
 * is sent without opt-in.
 */
import { Component, type ReactNode } from "react";
import { ErrorScreen, PageShell, PageStack } from "shared/components";
import { captureClientError } from "./clientErrorCapture";

export type AppErrorBoundaryProps = { children: ReactNode };

type AppErrorBoundaryState = { error: Error | null };

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error): void {
    try {
      captureClientError(error, "react-boundary");
    } catch {
      // Capturing is best-effort — a boundary must never re-throw.
    }
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  render() {
    if (this.state.error) {
      return (
        <PageShell archetype="empty" as="main">
          <PageStack size="default">
            <ErrorScreen
              headingLevel="h1"
              retryLabel="Reload page"
              title="Something went wrong"
              error="Something went wrong while showing this page. Reloading usually fixes it."
              onRetry={this.handleReload}
            />
          </PageStack>
        </PageShell>
      );
    }
    return this.props.children;
  }
}
