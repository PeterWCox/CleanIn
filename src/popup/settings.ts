import {
  SettingsController as SharedSettingsController,
  type FilterAction,
  type SettingsStore as SharedSettingsStore,
} from "@petercoxhatesbridges/extension-ui";

export type { FilterAction };

const filterDefaults = {
  hideSuggested: true,
  hideNewPositionPosts: false, // Retired; retained for legacy backup compatibility.
  hidePromoted: true,
  hidePromotedBy: true,
  hideMilestones: false,
  hidePhotos: false,
  hideVideos: false,
  hideLinks: false,
  hideLinkedInNews: true,
  hidePuzzles: true,
  hideSidebarAds: true,
};
export type FilterKey = keyof typeof filterDefaults;
type FilterActions = Partial<Record<FilterKey, FilterAction>>;

export const defaultSettings = {
  ...filterDefaults,
  transparentMode: false,
  filterActions: {} as FilterActions,
};
export type Settings = typeof defaultSettings;

function isFilterAction(value: unknown): value is FilterAction {
  return value === "show" || value === "fade" || value === "hide";
}

function isActionMap(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

const filterKeys = Object.keys(filterDefaults) as FilterKey[];

export function readSettings(raw: Record<string, unknown>): Settings {
  const settings: Settings = { ...defaultSettings, filterActions: {} };
  const actions = isActionMap(raw.filterActions) ? raw.filterActions : {};
  for (const key of filterKeys) {
    if (typeof raw[key] === "boolean") settings[key] = raw[key];
    if (isFilterAction(actions[key]))
      settings.filterActions[key] = actions[key];
  }
  if (typeof raw.transparentMode === "boolean")
    settings.transparentMode = raw.transparentMode;
  return settings;
}

export function getFilterAction(
  settings: Settings,
  key: FilterKey,
): FilterAction {
  if (key === "hideNewPositionPosts") return "show";
  const override = settings.filterActions[key];
  if (override) return override;
  if (!settings[key]) return "show";
  // Legacy transparent mode only applied to cards, leaving attachments collapsed.
  const attachment =
    key === "hidePhotos" ||
    key === "hideVideos" ||
    key === "hideLinks" ||
    key === "hideMilestones";
  return settings.transparentMode && !attachment ? "fade" : "hide";
}

export function actionPatch(
  settings: Settings,
  key: FilterKey | readonly FilterKey[],
  action: FilterAction,
): Partial<Settings> {
  const filterActions = { ...settings.filterActions };
  const patch: Partial<Settings> = { filterActions };
  for (const filter of typeof key === "string" ? [key] : key) {
    patch[filter] = action !== "show";
    filterActions[filter] = action;
  }
  return patch;
}
export type SettingsStore = SharedSettingsStore<Settings>;
export function createSettingsStore(): SettingsStore {
  if (
    typeof chrome !== "undefined" &&
    chrome.storage?.sync &&
    chrome.runtime?.id
  ) {
    return {
      read: () =>
        new Promise((resolve, reject) =>
          chrome.storage.sync.get(defaultSettings, (raw) => {
            const error = chrome.runtime.lastError;
            if (error) reject(new Error(error.message));
            else resolve(readSettings(raw));
          }),
        ),
      save: (settings) =>
        new Promise((resolve, reject) =>
          chrome.runtime.sendMessage(
            { type: "UPDATE_SETTINGS", settings },
            (response) => {
              const error = chrome.runtime.lastError;
              if (error) reject(new Error(error.message));
              else if (!response?.ok)
                reject(
                  new Error(response?.error ?? "Could not save preferences"),
                );
              else resolve();
            },
          ),
        ),
      subscribe: (listener) => {
        const onChanged = (
          changes: Record<string, chrome.storage.StorageChange>,
          area: string,
        ) => {
          if (
            area === "sync" &&
            Object.keys(changes).some((key) => key in defaultSettings)
          )
            listener();
        };
        chrome.storage.onChanged.addListener(onChanged);
        return () => chrome.storage.onChanged.removeListener(onChanged);
      },
    };
  }
  // The localhost preview owns separate demo preferences, never extension storage.
  const key = "cleanin-preview-settings";
  return {
    read: async () =>
      readSettings(JSON.parse(localStorage.getItem(key) ?? "{}")),
    save: async (settings) =>
      localStorage.setItem(key, JSON.stringify(settings)),
    subscribe: (listener) => {
      const onStorage = (event: StorageEvent) => {
        if (event.key === key) listener();
      };
      window.addEventListener("storage", onStorage);
      return () => window.removeEventListener("storage", onStorage);
    },
  };
}
export class SettingsController extends SharedSettingsController<Settings> {
  constructor(private readonly settingsStore: SettingsStore) {
    super(defaultSettings, settingsStore);
  }

  exportData = async (): Promise<Record<string, unknown>> => {
    await this.flush();
    return { ...(await this.settingsStore.read()) };
  };
  importData = async (data: Record<string, unknown>) => {
    const entries = Object.entries(data);
    if (
      !entries.length ||
      entries.some(([key, value]) => {
        if (key === "filterActions") {
          return (
            !isActionMap(value) ||
            Object.entries(value).some(
              ([filter, action]) =>
                !Object.hasOwn(filterDefaults, filter) ||
                !isFilterAction(action),
            )
          );
        }
        return (
          !Object.hasOwn(defaultSettings, key) || typeof value !== "boolean"
        );
      })
    )
      throw new Error("Backup contains invalid or unsupported settings.");
    await this.flush(true);
    const current = await this.settingsStore.read();
    const filterActions = { ...current.filterActions };
    // Legacy backups replace the settings they include, including their action overrides.
    for (const key of filterKeys) {
      if (Object.hasOwn(data, key)) delete filterActions[key];
    }
    await this.update(readSettings({ ...current, filterActions, ...data }));
    await this.flush();
  };
}
