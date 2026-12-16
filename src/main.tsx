import React from "react";
import ReactDOM from "react-dom/client";
import App from "./app/App";
import { ErrorBoundary } from "./app/ErrorBoundary";
import { applyEditorStyle } from "./services/editorPrefs";
import { installCloseGuard } from "./services/closeGuard";
import { applyTheme, loadTheme } from "./services/theme";
import "./styles/global.css";

applyTheme(loadTheme());
applyEditorStyle();
installCloseGuard();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
