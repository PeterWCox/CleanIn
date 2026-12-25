import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AccountSettingsPage, configureExtensionSurface } from "@petercoxhatesbridges/extension-ui";
import { App } from "./App";
import { createCleanInAccountSettings } from "../accountSettings";

const showAccountSettings =
  typeof chrome !== "undefined" && chrome.runtime?.id &&
  new URLSearchParams(location.search).has("settings-sync");
configureExtensionSurface(showAccountSettings ? "page" : "popup");
if (!showAccountSettings && typeof chrome !== "undefined" && chrome.runtime?.id) {
  void chrome.runtime.sendMessage({ type: "PROJECTPETE_PREFS_OPENED" }).catch(() => {});
}
const root = document.getElementById("root");
if (!root) throw new Error("CleanIn popup root is missing");
createRoot(root).render(
  <StrictMode>
    {showAccountSettings ? (
      <AccountSettingsPage
        controller={createCleanInAccountSettings(false)}
        productName="CleanLinkedIn"
      />
    ) : <App />}
  </StrictMode>,
);
