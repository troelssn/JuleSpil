import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* Last line of defence for errors outside the screens (header, tab bar). Data stays saved. */}
    <ErrorBoundary onRecover={() => window.location.reload()}>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
