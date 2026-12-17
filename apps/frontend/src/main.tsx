import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { AppErrorBoundary, installGlobalErrorCapture } from "shared/errors";
// Spine's two stylesheets, in `@layer spine`, so every rule below still wins while components migrate.
import "@coji831/spine-tokens/spine.css";
import "@coji831/spine-react/style.css";
import "./index.css";

// Story 33-6: global capture listeners are installed once (guard + StrictMode safe).
installGlobalErrorCapture();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
);
