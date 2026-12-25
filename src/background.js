chrome.runtime.onInstalled.addListener(ensureContentScriptsOnLinkedInTabs);
chrome.runtime.onStartup.addListener(ensureContentScriptsOnLinkedInTabs);
chrome.runtime.onInstalled.addListener(() => chrome.storage.sync.remove('hideSidebarPhrases'));

chrome.tabs.onActivated.addListener(({ tabId }) => {
  ensureContentScriptOnTab(tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" || changeInfo.url) {
    ensureContentScriptOnTab(tabId, tab);
  }
});

// Listen for messages from content script or popup
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "GET_SETTINGS") {
    chrome.storage.sync.get(defaultSettings, (settings) => {
      sendResponse({ settings });
    });
    return true; // Keep channel open for async response
  }

  if (message.type === "UPDATE_SETTINGS") {
    const { settings } = message;
    if (!validSettingsPatch(settings)) {
      sendResponse({ ok: false, error: "Invalid preferences" });
      return;
    }
    chrome.storage.sync.set(settings, () => {
      const error = chrome.runtime.lastError;
      if (error) {
        sendResponse({ ok: false, error: error.message || "Could not save preferences" });
        return;
      }
      sendResponse({ ok: true });
    });
    return true;
  }
});

function ensureContentScriptsOnLinkedInTabs() {
  chrome.tabs.query(
    {
      url: [
        "https://www.linkedin.com/",
        "https://www.linkedin.com/feed",
        "https://www.linkedin.com/feed/",
        "https://www.linkedin.com/feed/*",
      ],
    },
    (tabs) => {
      for (const tab of tabs) {
        ensureContentScriptOnTab(tab.id, tab);
      }
    }
  );
}

function ensureContentScriptOnTab(tabId, tab = null) {
  if (!tabId) return;

  if (!tab) {
    chrome.tabs.get(tabId, (currentTab) => {
      if (chrome.runtime.lastError || !currentTab?.url) return;
      ensureContentScriptOnTab(tabId, currentTab);
    });
    return;
  }

  // Chrome may omit URLs outside our host permissions. Wait for another tab
  // event instead of repeatedly looking up a URL we cannot access.
  if (!tab.url || !isLinkedInFeedUrl(tab.url)) return;

  chrome.tabs.sendMessage(tabId, { type: "PING" }, () => {
    if (!chrome.runtime.lastError) return;

    chrome.scripting.executeScript({
      target: { tabId },
      files: ["features/hideFeed.js", "features/hideSidebar.js", "content.js"],
    }).catch(() => {
      // The tab may be gone, still loading, or outside the extension's host permissions.
    });
  });
}

function isLinkedInFeedUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.hostname === "www.linkedin.com" && (parsed.pathname === "/" || /^\/feed(?:\/|$)/.test(parsed.pathname));
  } catch {
    return false;
  }
}

function notifyLinkedInTabs(settings) {
  chrome.tabs.query(
    {
      url: [
        "https://www.linkedin.com/",
        "https://www.linkedin.com/feed",
        "https://www.linkedin.com/feed/",
        "https://www.linkedin.com/feed/*",
      ],
    },
    (tabs) => {
      for (const tab of tabs) {
        chrome.tabs.sendMessage(tab.id, { type: "SETTINGS_UPDATED", settings }).catch(() => {
          // Tab may not have content script loaded yet — safe to ignore
        });
      }
    }
  );
}

const defaultSettings = {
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
  transparentMode: false,
  filterActions: {},
};

// Changes can come from the popup, Chrome Sync, or ProjectPete.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "sync" || !Object.keys(changes).some((key) => Object.hasOwn(defaultSettings, key))) return;
  chrome.storage.sync.get(defaultSettings, (settings) => {
    if (!chrome.runtime.lastError) notifyLinkedInTabs(settings);
  });
});

function validSettingsPatch(settings) {
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) return false;
  return Object.entries(settings).every(([key, value]) => {
    if (key !== 'filterActions') return Object.hasOwn(defaultSettings, key) && typeof value === 'boolean';
    return value && typeof value === 'object' && !Array.isArray(value) &&
      Object.entries(value).every(([filter, action]) =>
        filter !== 'transparentMode' && typeof defaultSettings[filter] === 'boolean' &&
        ['show', 'fade', 'hide'].includes(action));
  });
}
