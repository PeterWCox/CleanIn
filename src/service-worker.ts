import "./background.js";
import { createCleanInAccountSettings } from "./accountSettings";

const accountSettings = createCleanInAccountSettings();
accountSettings.start();

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "PROJECTPETE_PREFS_OPENED") return;
  void accountSettings.sync().then(() => sendResponse());
  return true;
});
