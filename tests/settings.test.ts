import { describe, it, expect, vi } from "vitest";
import {
  SettingsController,
  defaultSettings,
  readSettings,
  createSettingsStore,
  actionPatch,
  getFilterAction,
  type Settings,
  type SettingsStore,
} from "../src/popup/settings";
function fixture(initial: Partial<Settings> = {}) {
  let settings = { ...defaultSettings, ...initial };
  const listeners = new Set<() => void>();
  const store: SettingsStore = {
    read: vi.fn(async () => ({ ...settings })),
    save: vi.fn(async (next) => {
      settings = { ...next };
      listeners.forEach((l) => l());
    }),
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  return {
    store,
    controller: new SettingsController(store),
    external(next: Partial<Settings>) {
      settings = { ...settings, ...next };
      listeners.forEach((l) => l());
    },
  };
}
describe("preferences persistence", () => {
  it("retains defaults and valid legacy values", () => {
    expect(
      readSettings({
        hidePromoted: false,
        hidePromotedBy: true,
        hidePuzzles: false,
        transparentMode: "false",
      }),
    ).toEqual({ ...defaultSettings, hidePromoted: false, hidePuzzles: false });
  });
  it("loads existing values without writing storage", async () => {
    const { controller, store } = fixture({
      hideSuggested: false,
      transparentMode: true,
    });
    await controller.load();
    expect(controller.getSnapshot().settings.hideSuggested).toBe(false);
    expect(controller.getSnapshot().settings.transparentMode).toBe(true);
    expect(store.save).not.toHaveBeenCalled();
  });
  it("interprets legacy fades without changing attachment or disabled filter behavior", () => {
    const settings = readSettings({
      transparentMode: true,
      hidePhotos: true,
      hideLinks: true,
      hidePromotedBy: false,
      filterActions: {
        hidePromoted: "unknown",
        hidePuzzles: "hide",
        unknown: "fade",
      },
    });
    expect(getFilterAction(settings, "hideSuggested")).toBe("fade");
    expect(getFilterAction(settings, "hidePromoted")).toBe("fade");
    expect(getFilterAction(settings, "hidePromotedBy")).toBe("show");
    expect(getFilterAction(settings, "hidePhotos")).toBe("hide");
    expect(getFilterAction(settings, "hideLinks")).toBe("hide");
    expect(getFilterAction(settings, "hideNewPositionPosts")).toBe("show");
    expect(getFilterAction(settings, "hidePuzzles")).toBe("hide");
    expect(settings.filterActions).toEqual({ hidePuzzles: "hide" });
  });
  it("saves independent actions and restores them from a backup", async () => {
    const { controller, store } = fixture({ transparentMode: true });
    await controller.load();
    await controller.update(
      actionPatch(controller.getSnapshot().settings, "hideSuggested", "hide"),
    );
    await controller.update(
      actionPatch(
        controller.getSnapshot().settings,
        ["hidePromoted", "hidePromotedBy"],
        "show",
      ),
    );
    await controller.update(
      actionPatch(controller.getSnapshot().settings, "hideLinks", "fade"),
    );
    const backup = await controller.exportData();
    await controller.importData({ hideSuggested: false });
    expect(getFilterAction(await store.read(), "hideSuggested")).toBe("show");
    expect(getFilterAction(await store.read(), "hideLinks")).toBe("fade");
    await controller.importData(backup);
    expect(await store.read()).toEqual(backup);
    expect(backup).toMatchObject({
      hideSuggested: true,
      hidePromoted: false,
      hidePromotedBy: false,
      hideLinks: true,
      filterActions: {
        hideSuggested: "hide",
        hidePromoted: "show",
        hidePromotedBy: "show",
        hideLinks: "fade",
      },
    });
  });
  it("queues rapid changes so an older write cannot overwrite a newer one", async () => {
    const { controller, store } = fixture();
    await controller.load();
    let release!: () => void;
    vi.mocked(store.save).mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
    );
    const first = controller.update({ hideSuggested: false });
    const second = controller.update({ hidePuzzles: false });
    await Promise.resolve();
    expect(store.save).toHaveBeenCalledTimes(1);
    release();
    await Promise.all([first, second]);
    expect(store.save).toHaveBeenLastCalledWith({
      ...defaultSettings,
      hideSuggested: false,
      hidePuzzles: false,
    });
    expect(controller.getSnapshot().status).toBe("Saved");
  });
  it("shows a load failure and supports retry", async () => {
    const { controller, store } = fixture();
    vi.mocked(store.read).mockRejectedValueOnce(new Error("Read failed"));
    await controller.load();
    expect(controller.getSnapshot()).toMatchObject({
      loading: false,
      ready: false,
      loadError: true,
    });
    await controller.load();
    expect(controller.getSnapshot()).toMatchObject({
      ready: true,
      loadError: false,
    });
  });
  it("shows save failures and can retry the same preferences", async () => {
    const { controller, store } = fixture();
    await controller.load();
    vi.mocked(store.save).mockRejectedValueOnce(new Error("Quota"));
    await controller.update({ transparentMode: true });
    expect(controller.getSnapshot().saveError).toBe(true);
    await controller.update({});
    expect(controller.getSnapshot().status).toBe("Saved");
    expect(store.save).toHaveBeenLastCalledWith({
      ...defaultSettings,
      transparentMode: true,
    });
  });
  it("continues the save queue after a rejected earlier write", async () => {
    const { controller, store } = fixture();
    await controller.load();
    vi.mocked(store.save).mockRejectedValueOnce(new Error("Offline"));
    await Promise.all([
      controller.update({ hideSuggested: false }),
      controller.update({ hideSidebarAds: false }),
    ]);
    expect(controller.getSnapshot()).toMatchObject({
      status: "Saved",
      saveError: false,
    });
    expect(store.save).toHaveBeenLastCalledWith({
      ...defaultSettings,
      hideSuggested: false,
      hideSidebarAds: false,
    });
  });
  it("reflects sync-storage updates from another popup and unsubscribes", async () => {
    const { controller, external } = fixture();
    const stop = controller.start();
    await Promise.resolve();
    external({ hidePuzzles: false });
    await Promise.resolve();
    expect(controller.getSnapshot().settings.hidePuzzles).toBe(false);
    stop();
    external({ hidePuzzles: true });
    await Promise.resolve();
    expect(controller.getSnapshot().settings.hidePuzzles).toBe(false);
  });
  it("exports persisted values and restores both promoted flags independently", async () => {
    const { controller, store } = fixture({
      hidePromoted: false,
      hidePromotedBy: true,
    });
    await controller.load();
    const backup = await controller.exportData();
    await controller.update({ hidePromoted: true, hidePromotedBy: false });
    await controller.importData(backup);
    expect(await store.read()).toEqual(backup);
    expect(controller.getSnapshot().settings).toEqual(backup);
  });
  it("rejects empty, unknown and invalid settings before writing", async () => {
    const { controller, store } = fixture();
    await controller.load();
    for (const data of [
      {},
      { unknown: true },
      { hidePuzzles: "false" },
      { hidePuzzles: false, extra: true },
      { filterActions: null },
      { filterActions: [] },
      { filterActions: { unknown: "fade" } },
      { filterActions: { hidePuzzles: "remove" } },
    ]) {
      await expect(controller.importData(data)).rejects.toThrow(
        "invalid or unsupported",
      );
    }
    expect(store.save).not.toHaveBeenCalled();
  });
  it("waits for queued writes and reports save failures during backup operations", async () => {
    const { controller, store } = fixture();
    await controller.load();
    let release!: () => void;
    vi.mocked(store.save).mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
    );
    const pending = controller.update({ hidePuzzles: false });
    await Promise.resolve();
    const exporting = controller.exportData();
    release();
    await pending;
    await exporting;
    vi.mocked(store.save).mockRejectedValueOnce(new Error("Quota"));
    await expect(controller.importData({ hidePuzzles: true })).rejects.toThrow(
      "could not be saved",
    );
    await expect(controller.exportData()).rejects.toThrow("could not be saved");
  });
  it("allows retrying a restore after a save fails", async () => {
    const { controller, store } = fixture();
    await controller.load();
    vi.mocked(store.save).mockRejectedValueOnce(new Error("Quota"));
    await expect(controller.importData({ hidePuzzles: false })).rejects.toThrow(
      "could not be saved",
    );
    await expect(controller.exportData()).rejects.toThrow("could not be saved");
    await controller.importData({ hidePuzzles: false });
    expect((await store.read()).hidePuzzles).toBe(false);
    expect(controller.getSnapshot().saveError).toBe(false);
  });
  it("uses the existing Chrome message contract and propagates storage errors", async () => {
    const sendMessage = vi.fn((_message, callback) =>
      callback({ ok: false, error: "Quota exceeded" }),
    );
    vi.stubGlobal("chrome", {
      runtime: { id: "cleanin", sendMessage },
      storage: {
        sync: {
          get: (_defaults: unknown, callback: (s: Settings) => void) =>
            callback(defaultSettings),
        },
        onChanged: { addListener: vi.fn(), removeListener: vi.fn() },
      },
    });
    try {
      const store = createSettingsStore();
      expect(await store.read()).toEqual(defaultSettings);
      await expect(store.save(defaultSettings)).rejects.toThrow(
        "Quota exceeded",
      );
      expect(sendMessage.mock.calls[0][0]).toEqual({
        type: "UPDATE_SETTINGS",
        settings: defaultSettings,
      });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
