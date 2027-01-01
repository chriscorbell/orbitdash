import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "@chriscorbell/motif";
import "@chriscorbell/motif/styles.css";
import "./styles.css";
import { App } from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider storageKey="orbitdash.theme">
      <App />
    </ThemeProvider>
  </StrictMode>
);
