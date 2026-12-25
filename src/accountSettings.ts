import {
  createAccountSettingsController,
  createChromeAccountSettingsStore,
} from "@petercoxhatesbridges/extension-ui";
import { defaultSettings, validSetting } from "./popup/settings";

const keys = Object.keys(defaultSettings).filter(
  (key) => key !== "hideNewPositionPosts",
);

export function createCleanInAccountSettings(automatic = true) {
  return createAccountSettingsController({
    product: "cleanin",
    browser: chrome,
    automatic,
    keys,
    store: createChromeAccountSettingsStore({
      storage: chrome.storage,
      storageArea: "sync",
      keys,
      validate(settings) {
        if (Object.entries(settings).some(([key, value]) => !validSetting(key, value)))
          throw new Error("Invalid CleanLinkedIn account preferences");
      },
    }),
  });
}
