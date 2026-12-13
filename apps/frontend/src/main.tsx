import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
// Spine's two stylesheets, in `@layer spine`, so every rule below still wins while components migrate.
import "@coji831/spine-tokens/spine.css";
import "@coji831/spine-react/style.css";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
