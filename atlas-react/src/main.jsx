import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App";
import { AuthProvider } from "./auth/AuthContext";
import { ToastProvider } from "./components/Feedback";
import "./index.css";
import { APP_NAME, APP_SUFFIX } from "./config";
import { applyPrefs, loadPrefs } from "./prefs";

applyPrefs(loadPrefs());
document.title = `${APP_NAME} ${APP_SUFFIX}`;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>
);
